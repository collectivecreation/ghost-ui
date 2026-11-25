import * as React from "react";
import {
  columnFilteringFeature,
  columnOrderingFeature,
  columnPinningFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  createFilteredRowModel,
  createSortedRowModel,
  filterFn_includesString,
  globalFilteringFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type ColumnDef,
} from "@tanstack/react-table";
import { ChevronDown, FileText, Plus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { DataViewToolbar, type DataViewTableController } from "./table-grid-controls";
import { DemoFilters, DemoFilterChips, matchesPredicates, type DemoPredicate } from "./table-grid-filters";
import {
  DataGrid,
  DataGridFormulaBar,
  type DataGridCellRef,
  type DataGridColumn,
  type DataGridRow,
  type DataGridSelection,
  type DataGridEditState,
} from "@/components/ui/data-grid";

type WorkRow = {
  title: string;
  owner: string;
  lane: string;
  due: string;
  hours: number | "";
};
const initialRows: readonly DataGridRow<WorkRow>[] = [
  {
    id: "website",
    data: {
      title: "Website refresh",
      owner: "Maya Chen",
      lane: "Design",
      due: "2026-10-07",
      hours: 8,
    },
  },
  {
    id: "billing",
    data: {
      title: "Billing handoff",
      owner: "Noah Williams",
      lane: "Operations",
      due: "2026-10-08",
      hours: 5,
    },
  },
  {
    id: "launch",
    data: {
      title: "Launch checklist",
      owner: "Avery Johnson",
      lane: "Engineering",
      due: "2026-10-09",
      hours: 12,
    },
  },
  {
    id: "research",
    data: {
      title: "Research synthesis",
      owner: "Sofia Patel",
      lane: "Research",
      due: "2026-10-12",
      hours: 6,
    },
  },
  {
    id: "partner",
    data: {
      title: "Partner review",
      owner: "Liam Smith",
      lane: "Marketing",
      due: "2026-10-13",
      hours: 4,
    },
  },
];

function validDate(value: string) {
  const date = new Date(value + "T00:00:00Z");
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(date.valueOf()) &&
    date.toISOString().slice(0, 10) === value
  );
}
function formatDate(value: unknown) {
  if (!value) return "";
  const date = new Date(String(value) + "T00:00:00Z");
  return Number.isFinite(date.valueOf())
    ? new Intl.DateTimeFormat("en", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      }).format(date)
    : String(value);
}
const columns: readonly DataGridColumn<WorkRow>[] = [
  {
    id: "title",
    label: "Work item",
    widthMode: "fit",
    editable: true,
    validate: (value) => (value.trim() ? undefined : "Enter a work item."),
  },
  { id: "owner", label: "Owner", editable: true },
  {
    id: "lane",
    label: "Lane",
    editable: true,
  },
  {
    id: "due",
    label: "Due date",
    editable: true,
    validate: (value) => (validDate(value) ? undefined : "Enter a date."),
    render: formatDate,
  },
  {
    id: "hours",
    label: "Hours",
    align: "end",
    editable: true,
    validate: (value) =>
      value.trim() !== "" &&
      Number.isFinite(Number(value)) &&
      Number(value) >= 0
        ? undefined
        : "Enter a finite number of 0 or more.",
  },
];

const workPlanEditors = {
  lane: ({ value, commit, cancel }) => (
    <Select.Root
      value={value}
      items={[
        "Design",
        "Operations",
        "Engineering",
        "Research",
        "Marketing",
        "Planning",
      ].map((value) => ({ value, label: value }))}
      onValueChange={(next) => {
        if (next !== null) commit(next);
      }}
    >
      <Select.Trigger
        aria-label="Edit lane"
        onKeyDown={(event) => {
          if (event.key === "Escape") cancel();
        }}
      >
        <Select.Value />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            {[
              "Design",
              "Operations",
              "Engineering",
              "Research",
              "Marketing",
              "Planning",
            ].map((lane) => (
              <Select.Item key={lane} value={lane}>
                <Select.ItemText>{lane}</Select.ItemText>
                <Select.ItemIndicator />
              </Select.Item>
            ))}
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  ),
  due: ({ value, onChange, commit, cancel, error }) => (
    <Input
      variant="ghost"
      type="date"
      aria-label="Edit due date"
      aria-invalid={error ? true : undefined}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          commit();
        } else if (event.key === "Escape") {
          event.preventDefault();
          cancel();
        }
      }}
    />
  ),
} satisfies Partial<Record<string, DataGridColumn<WorkRow>["renderEditor"]>>;

const workFeatures = tableFeatures({
  columnFilteringFeature,
  columnOrderingFeature,
  columnPinningFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  globalFilteringFeature,
  rowSortingFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  filterFns: { includesString: filterFn_includesString },
});

export function DataGridExample({
  editors = workPlanEditors,
  scene = "default",
  formula = false,
  frozenRow = false,
  iconRows = false,
  narrow = false,
  actions = "menu",
  actionsSide = "end",
}: {
  editors?: Partial<Record<string, DataGridColumn<WorkRow>["renderEditor"]>> | null;
  scene?: "default" | "editing" | "reorder" | "empty" | "readonly";
  formula?: boolean;
  frozenRow?: boolean;
  iconRows?: boolean;
  narrow?: boolean;
  actions?: false | "menu" | "buttons";
  actionsSide?: "start" | "end";
}) {
  const [rows, setRows] = React.useState(initialRows);
  const [selection, setSelection] = React.useState<DataGridSelection | null>(
    null,
  );
  const [editState, setEditState] = React.useState<DataGridEditState | null>(
    null,
  );
  const [active, setActive] = React.useState<
    | (DataGridCellRef & {
        value: string | number | boolean | null | undefined;
      })
    | null
  >(null);
  const [formulaDraft, setFormulaDraft] = React.useState<{ key: string; value: string; error?: string } | null>(null);
  const [summaryMethods, setSummaryMethods] = React.useState<Record<string, "count" | "sum" | "min" | "max" | "average">>({});
  const serial = React.useRef(0);
  const [predicates, setPredicates] = React.useState<readonly DemoPredicate[]>([]);
  const host = React.useRef<HTMLDivElement>(null);
  const filteredRows = React.useMemo(() => rows.filter((row) => matchesPredicates(row.data, predicates)), [rows, predicates]);
  const data = React.useMemo(() => filteredRows.map((row) => row.data), [filteredRows]);
  const filterFields = [{ id: "lane", label: "Lane", options: ["Design", "Operations", "Engineering", "Research", "Marketing", "Planning"] }, { id: "owner", label: "Owner", options: [...new Set(initialRows.map((row) => row.data.owner))] }];
  const definitions = React.useMemo<ColumnDef<typeof workFeatures, WorkRow>[]>(
    () =>
      columns.map((column) => ({
        id: column.id,
        accessorFn: (row) => row[column.id as keyof WorkRow],
        header: column.label as string,
        size: column.width,
        minSize: 96,
        maxSize: 640,
        enableSorting: column.id === "title" || column.id === "hours",
        meta: { dataGrid: { ...column, renderEditor: editors?.[column.id] } },
      })),
    [editors],
  );
  const table = useTable({
    sortDescFirst: false,
    features: workFeatures,
    data: scene === "empty" ? [] : data,
    columns: definitions,
    getRowId: (_row, index) => filteredRows[index].id,
    globalFilterFn: "includesString",
    initialState: { columnPinning: { start: ["title"], end: [] } },
  });
  const toolbarController: DataViewTableController = {
    get columns() { return table.getAllLeafColumns().map((column) => ({ id: column.id, label: String(column.columnDef.header), visible: column.getIsVisible(), pinned: column.getIsPinned(), canHide: column.id !== "title", sortable: column.getCanSort() })); },
    setColumnVisible: (id, visible) => table.getColumn(id)?.toggleVisibility(visible),
    moveColumn: (id, direction) => { const ids = table.getAllLeafColumns().map((column) => column.id); const at = ids.indexOf(id); const to = at + direction; if (at < 0 || to < 0 || to >= ids.length) return; [ids[at], ids[to]] = [ids[to], ids[at]]; table.setColumnOrder(ids); },
    setColumnPin: (id, side) => table.getColumn(id)?.pin(side),
    get sorting() { return table.state.sorting; }, setSorting: (sorting) => table.setSorting([...sorting]),
  };
  const visible = table.getRowModel().rows;
  const savedTotal = visible.reduce(
    (sum, row) =>
      sum + (typeof row.original.hours === "number" ? row.original.hours : 0),
    0,
  );
  const selectedHours =
    selection?.cells
      .filter((cell) => cell.columnId === "hours")
      .flatMap((cell) => {
        const value = rows.find((row) => row.id === cell.rowId)?.data.hours;
        return typeof value === "number" ? [value] : [];
      }) ?? [];
  const sum = selectedHours.reduce((total, value) => total + value, 0);
  const activeIndex = visible.findIndex((row) => row.id === active?.rowId);
  const visibleColumns = table.getVisibleLeafColumns();
  const activeColumnIndex = visibleColumns.findIndex((column) => column.id === active?.columnId);
  const cellAddress = (row: number, column: number) => {
    let n = column + 1;
    let letters = "";
    while (n > 0) {
      n -= 1;
      letters = String.fromCharCode(65 + (n % 26)) + letters;
      n = Math.floor(n / 26);
    }
    return `${letters}${row + 1}`;
  };
  const formulaKey = active ? `${active.rowId}:${active.columnId}` : "";
  const summaryCells = React.useMemo(() => Object.fromEntries(columns.map((column) => {
    const method = summaryMethods[column.id] ?? (column.id === "hours" ? "sum" : "count");
    const sourceValues = visible.map((row) => row.original[column.id as keyof WorkRow]);
    const present = sourceValues.filter((value) => value !== null && value !== undefined && String(value).trim() !== "");
    const numeric = present.map((value) => typeof value === "number" ? value : Number(value)).filter(Number.isFinite);
    let result: string;
    if (method === "count") result = String(present.length);
    else if (!numeric.length) result = "—";
    else if (method === "sum") result = String(numeric.reduce((a, b) => a + b, 0));
    else if (method === "min") result = String(Math.min(...numeric));
    else if (method === "max") result = String(Math.max(...numeric));
    else result = (numeric.reduce((a, b) => a + b, 0) / numeric.length).toFixed(2);
    return [column.id, <div key={column.id} className="ui-data-grid__summary" data-align={column.id === "hours" ? "end" : undefined}>
      <Select.Root value={method} items={[{ value: "count", label: "Count" }, { value: "sum", label: "Sum" }, { value: "min", label: "Min" }, { value: "max", label: "Max" }, { value: "average", label: "Average" }]} onValueChange={(value) => { if (value) setSummaryMethods((current) => ({ ...current, [column.id]: value as typeof method })); }}>
        <Select.Trigger variant="ghost" compact aria-label={`${String(column.label)} summary`}><Select.Value /><span data-slot="summary-result" aria-label={`${method} ${String(column.label)}: ${result}`}>{result}</span><Select.Icon><ChevronDown size={14} aria-hidden="true" /></Select.Icon></Select.Trigger>
        <Select.Portal><Select.Positioner><Select.Popup>{[{ value: "count", label: "Count" }, { value: "sum", label: "Sum" }, { value: "min", label: "Min" }, { value: "max", label: "Max" }, { value: "average", label: "Average" }].map((item) => <Select.Item key={item.value} value={item.value}><Select.ItemText>{item.label}</Select.ItemText><Select.ItemIndicator /></Select.Item>)}</Select.Popup></Select.Positioner></Select.Portal>
      </Select.Root></div>];
  })), [columns, summaryMethods, visible]);
  return (
    <div
      ref={host}
      data-preview-wide
      style={{
        display: "grid",
        gap: "var(--space-4)",
        minWidth: 0,
        ...(narrow ? { width: 390, maxWidth: "100%" } : {}),
      }}
    >
      {scene === "default" || scene === "readonly" ? (
        <DataViewToolbar controller={toolbarController} query={String(table.state.globalFilter ?? "")} queryLabel="Search work plan" onQueryChange={(value) => table.setGlobalFilter(value)} filter={<DemoFilters fields={filterFields} value={predicates} onChange={setPredicates} />} chips={<DemoFilterChips fields={filterFields} value={predicates} onChange={setPredicates} />} addAction={scene === "readonly" ? undefined : <Button variant="subtle" size="xs" leadingIcon={<Plus />} onClick={() => host.current?.querySelector<HTMLButtonElement>('[data-slot="data-grid-add-row"]')?.click()}>Add work item</Button>} />
      ) : null}
      {formula ? (
        <DataGridFormulaBar
          rowLabel={
            active && activeIndex >= 0 && activeColumnIndex >= 0 ? cellAddress(activeIndex, activeColumnIndex) : visible.length ? "A1" : "—"
          }
          value={formulaDraft?.key === formulaKey ? formulaDraft.value : active?.value ?? visible[0]?.original.title ?? ""}
          error={formulaDraft?.key === formulaKey ? formulaDraft.error : undefined}
          onValueChange={scene === "readonly" || !active ? undefined : (value) => {
            const row = rows.find((item) => item.id === active.rowId);
            const column = columns.find((item) => item.id === active.columnId);
            if (!row || !column) return;
            const error = column.validate?.(value, row);
            setFormulaDraft({ key: formulaKey, value, error: error ? String(error) : undefined });
            if (error) return;
            const nextValue = column.id === "hours" ? (value.trim() === "" ? "" : Number(value)) : value;
            setRows((current) => current.map((item) => item.id === row.id ? { ...item, data: { ...item.data, [column.id]: nextValue } } : item));
          }}
        />
      ) : null}
      <DataGrid
        table={table}
        ariaLabel={
          scene === "readonly" ? "Read-only work plan" : "Weekly work plan"
        }
        readOnly={scene === "readonly"}
        frozenRowId={frozenRow ? "website" : undefined}
        renderRowHeader={
          iconRows ? () => <FileText size={14} aria-hidden="true" /> : undefined
        }
        style={frozenRow ? { maxHeight: 200 } : undefined}
        onCellEdit={(change) =>
          setRows((current) =>
            current.map((row) =>
              row.id === change.rowId
                ? {
                    ...row,
                    data: {
                      ...row.data,
                      [change.columnId]:
                        change.columnId === "hours"
                          ? Number(change.value)
                          : change.value,
                    },
                  }
                : row,
            ),
          )
        }
        onEditStateChange={setEditState}
        onActiveCellChange={setActive}
        cellActions={actions}
        cellActionsSide={actionsSide}
        footerCells={summaryCells}
        onSelectionChange={setSelection}
        onRowsReorder={
          scene === "readonly"
            ? undefined
            : (change) => {
                table.resetSorting();
                setRows((current) => {
                  const ids = new Set(change.ids);
                  const ordered = change.ids.flatMap((id) => {
                    const row = current.find((row) => row.id === id);
                    return row ? [row] : [];
                  });
                  let next = 0;
                  return current.map((row) =>
                    ids.has(row.id) ? ordered[next++] : row,
                  );
                });
              }
        }
        showAddRow={scene === "default" || scene === "empty"}
        onAddRow={() => {
          let id = `work-${++serial.current}`;
          while (rows.some((row) => row.id === id)) id = `work-${++serial.current}`;
          table.setGlobalFilter("");
          setPredicates([]);
          setRows((current) => [...current, { id, data: { title: "", owner: "", lane: "", due: "", hours: "" } }]);
          return id;
        }}
      />
      {(editState || (selection && selection.count > 1)) ? <footer
        style={{
          display: "flex",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "var(--space-2)",
          color: "var(--muted-foreground)",
          fontSize: "var(--font-size-xs)",
        }}
      >

        <span role="status">
          {editState
            ? `${editState.error ? "Invalid change" : "Editing"} · ${savedTotal} saved hours`
            : selection && selection.count > 1
              ? `Count ${selection.count} · Average ${selectedHours.length ? (sum / selectedHours.length).toFixed(2) : "—"} · Sum ${Number.isFinite(sum) ? sum : "out of range"}`
              : null}
        </span>
      </footer> : null}
    </div>
  );
}

export function ReadOnlyWorkPlanDemo() {
  return <DataGridExample scene="readonly" editors={null} />;
}

export default function WorkPlanDemo() {
  return <DataGridExample />;
}
