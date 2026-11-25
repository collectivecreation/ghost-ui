import * as React from "react";
import {
  columnFilteringFeature,
  columnOrderingFeature,
  columnPinningFeature,
  columnVisibilityFeature,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  filterFn_includesString,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
} from "@tanstack/react-table";
import {
  ArrowDown,
  ArrowDownUp,
  ArrowUp,
  ChevronDown,
  FileText,
  Globe,
  Plus,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { Popover } from "@/components/ui/popover";
import { Select } from "@/components/ui/select";
import { Table } from "@/components/ui/table";
import { DataViewNotice, DataViewToolbar, type DataViewTableController } from "./table-grid-controls";
import {
  DemoFilters,
  DemoFilterChips,
  matchesPredicates,
  type DemoPredicate,
} from "./table-grid-filters";
import { sourceFixtures, type Source } from "./table-source-data";

const features = tableFeatures({
  columnFilteringFeature,
  columnOrderingFeature,
  columnPinningFeature,
  globalFilteringFeature,
  columnVisibilityFeature,
  rowSortingFeature,
  rowPaginationFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  filterFns: { includesString: filterFn_includesString },
});
const tools: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "var(--space-3)",
  flexWrap: "wrap",
};
const filterFields = [
  {
    id: "status",
    label: "Status",
    options: ["Ready", "Syncing", "Queued", "Failed", "Paused"],
  },
  {
    id: "connection",
    label: "Source",
    options: ["Uploaded file", "Website", "Google Drive"],
  },
];
const owners = ["Maya Chen", "Noah Williams", "Sofia Patel"];

type Options = {
  selection?: boolean;
  initialFilters?: readonly DemoPredicate[];
  refreshError?: boolean;
};
export default function TableSourcesDemo({
  selection = false,
  initialFilters = [],
  refreshError = false,
}: Options) {
  const [sources, setSources] = React.useState(sourceFixtures);
  const [predicates, setPredicates] = React.useState(initialFilters);
  const [query, setQuery] = React.useState("");
  const [checked, setChecked] = React.useState<ReadonlySet<string>>(
    () => new Set(selection ? ["handbook", "help", "release"] : []),
  );
  const [addOpen, setAddOpen] = React.useState(false);
  const [url, setUrl] = React.useState("");
  const [error, setError] = React.useState("");
  const [assignOpen, setAssignOpen] = React.useState(false);
  const [owner, setOwner] = React.useState<string | null>(null);
  const [load, setLoad] = React.useState({
    pending: false,
    failed: refreshError,
    updatedAt: "09:42",
  });
  const serial = React.useRef(0);
  const refresh = React.useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  React.useEffect(() => () => clearTimeout(refresh.current), []);
  const changeFilters = (next: readonly DemoPredicate[]) => {
    setPredicates(next);
    setChecked(new Set());
    table.setPageIndex(0);
  };
  const updateChecked = (id: string, next: boolean) =>
    setChecked((current) => {
      const result = new Set(current);
      next ? result.add(id) : result.delete(id);
      return result;
    });
  const checkedRef = React.useRef(checked);
  checkedRef.current = checked;
  const columns = React.useMemo(
    () => [
      ...(selection
        ? [
            {
              id: "checked",
              header: () => {
                const page = table.getRowModel().rows;
                const count = page.filter((r) =>
                  checkedRef.current.has(r.id),
                ).length;
                return (
                  <Checkbox.Root
                    aria-label="Select rows on this page"
                    checked={page.length > 0 && count === page.length}
                    indeterminate={count > 0 && count < page.length}
                    disabled={!page.length}
                    onCheckedChange={(next) =>
                      setChecked(
                        next ? new Set(page.map((r) => r.id)) : new Set(),
                      )
                    }
                  >
                    <Checkbox.Indicator />
                  </Checkbox.Root>
                );
              },
              cell: ({ row }: { row: { id: string; original: Source } }) => (
                <Checkbox.Root
                  aria-label={`Select ${row.original.name}`}
                  checked={checkedRef.current.has(row.id)}
                  onCheckedChange={(next) => updateChecked(row.id, next)}
                >
                  <Checkbox.Indicator />
                </Checkbox.Root>
              ),
            },
          ]
        : []),
      {
        id: "name",
        accessorFn: (source: Source) => `${source.name} ${source.detail}`,
        header: "Source",
        cell: ({ row }: { row: { original: Source } }) => (
          <span
            style={{
              display: "flex",
              gap: 8,
              alignItems: "center",
              minWidth: 0,
            }}
          >
            {row.original.connection === "Website" ? (
              <Globe size={14} style={{ flexShrink: 0 }} aria-hidden />
            ) : (
              <FileText size={14} style={{ flexShrink: 0 }} aria-hidden />
            )}
            <span style={{ display: "grid", minWidth: 0 }}>
              <span>{row.original.name}</span>
              <span
                style={{
                  color: "var(--muted-foreground)",
                  fontSize: 12,
                  lineHeight: "18px",
                }}
              >
                {row.original.detail}
              </span>
            </span>
          </span>
        ),
      },
      { accessorKey: "connection", header: "Connection" },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }: { row: { original: Source } }) => (
          <Badge
            size="md"
            dot
            tone={
              row.original.status === "Failed"
                ? "error"
                : row.original.status === "Ready"
                  ? "success"
                  : row.original.status === "Paused"
                    ? "warning"
                    : "neutral"
            }
          >
            {row.original.status}
          </Badge>
        ),
      },
      { accessorKey: "activity", header: "Last activity" },
      { accessorKey: "owner", header: "Owner" },
      {
        id: "actions",
        header: "",
        cell: ({ row }: { row: { original: Source } }) =>
          ["Failed", "Paused"].includes(row.original.status) ? (
            <Button
              variant="ghost"
              size="sm"
              aria-label={`${row.original.status === "Failed" ? "Retry" : "Resume"} ${row.original.name}`}
              onClick={() =>
                setSources((current) =>
                  current.map((source) =>
                    source.id === row.original.id
                      ? { ...source, status: "Queued" }
                      : source,
                  ),
                )
              }
            >
              {row.original.status === "Failed" ? "Retry" : "Resume"}
            </Button>
          ) : null,
      },
    ],
    [selection],
  );
  const filteredSources = React.useMemo(
    () => sources.filter((source) => matchesPredicates(source, predicates)),
    [sources, predicates],
  );
  const table = useTable({
    features,
    columns,
    data: filteredSources,
    autoResetPageIndex: false,
    getRowId: (source) => source.id,
    globalFilterFn: "includesString",
    initialState: { pagination: { pageIndex: 0, pageSize: 6 } },
    state: { globalFilter: query },
    onGlobalFilterChange: (next) => {
      setQuery((current) =>
        typeof next === "function" ? next(current) : next,
      );
      setChecked(new Set());
      table.setPageIndex(0);
    },
  });
  const toolbarController: DataViewTableController = {
    get columns() { return table.getAllLeafColumns().map((column) => {
      const header = column.columnDef.header;
      const pin = table.state.columnPinning;
      return { id: column.id, label: typeof header === "string" ? header : column.id, visible: column.getIsVisible(), pinned: pin?.start.includes(column.id) ? "start" as const : pin?.end.includes(column.id) ? "end" as const : false as const, utility: ["checked", "actions"].includes(column.id), canHide: !["name", "checked", "actions"].includes(column.id), sortable: column.getCanSort() && !["checked", "actions"].includes(column.id) };
    }); },
    setColumnVisible: (id, visible) => table.getColumn(id)?.toggleVisibility(visible),
    moveColumn: (id, direction) => { const ids = table.getAllLeafColumns().map((column) => column.id); const index = ids.indexOf(id); const next = index + direction; if (index < 0 || next < 0 || next >= ids.length) return; [ids[index], ids[next]] = [ids[next]!, ids[index]!]; table.setColumnOrder(ids); },
    setColumnPin: (id, side) => { const current = table.state.columnPinning; const left = (current?.start ?? []).filter((value) => value !== id); const right = (current?.end ?? []).filter((value) => value !== id); if (side === "start") left.push(id); if (side === "end") right.push(id); table.setColumnPinning({ start: left, end: right }); },
    get sorting() { return table.state.sorting ?? []; },
    setSorting: (next) => { table.setSorting([...next]); table.setPageIndex(0); setChecked(new Set()); },
  };
  return (
    <table.Subscribe selector={(state) => state}>
      {() => {
        const total = table.getFilteredRowModel().rows.length;
        const page = table.state.pagination;
        const start = total ? page.pageIndex * page.pageSize + 1 : 0;
        const end = Math.min(total, start + page.pageSize - 1);
        return (
          <div
            data-preview-wide
            style={{ display: "grid", gap: "var(--space-4)", minWidth: 0 }}
          >
            <DataViewToolbar addAction={<>{checked.size ? <><span role="status" className="ui-sr-only">{checked.size} selected on this page</span><Popover.Root open={assignOpen} onOpenChange={setAssignOpen}>
                  <Popover.Trigger render={<Button variant="subtle" size="xs" />}>
                    Assign owner
                  </Popover.Trigger>
                  <Popover.Portal>
                    <Popover.Positioner align="end">
                      <Popover.Popup>
                        <Popover.Arrow />
                        <Popover.Title>Assign owner</Popover.Title>
                        <Select.Root
                          items={owners.map((value) => ({
                            label: value,
                            value,
                          }))}
                          value={owner}
                          onValueChange={setOwner}
                        >
                          <Select.Trigger aria-label="Owner">
                            <Select.Value placeholder="Choose owner" />
                            <Select.Icon>
                              <ChevronDown />
                            </Select.Icon>
                          </Select.Trigger>
                          <Select.Portal>
                            <Select.Positioner>
                              <Select.Popup>
                                {owners.map((name) => (
                                  <Select.Item key={name} value={name}>
                                    <Select.ItemText>{name}</Select.ItemText>
                                    <Select.ItemIndicator />
                                  </Select.Item>
                                ))}
                              </Select.Popup>
                            </Select.Positioner>
                          </Select.Portal>
                        </Select.Root>
                        <Button
                          variant="solid"
                          disabled={!owner}
                          onClick={() => {
                            if (!owner) return;
                            setSources((current) =>
                              current.map((source) =>
                                checked.has(source.id)
                                  ? { ...source, owner }
                                  : source,
                              ),
                            );
                            setChecked(new Set());
                            setAssignOpen(false);
                          }}
                        >
                          Assign {checked.size} rows
                        </Button>
                      </Popover.Popup>
                    </Popover.Positioner>
                  </Popover.Portal>
                </Popover.Root></> : null}<Popover.Root open={addOpen} onOpenChange={setAddOpen}>
                  <Popover.Trigger
                    render={<Button variant="subtle" size="xs" leadingIcon={<Plus />} />}
                  >
                    Add source
                  </Popover.Trigger>
                  <Popover.Portal>
                    <Popover.Positioner align="end">
                      <Popover.Popup>
                        <Popover.Arrow />
                        <Popover.Title>Add website</Popover.Title>
                        <form
                          style={{ display: "grid", gap: "var(--space-3)" }}
                          onSubmit={(event) => {
                            event.preventDefault();
                            let website: URL;
                            try {
                              website = new URL(url);
                              if (
                                !["http:", "https:"].includes(website.protocol)
                              )
                                throw Error();
                            } catch {
                              setError("Enter an http or https website URL.");
                              return;
                            }
                            setSources((current) => [
                              {
                                id: `added-${++serial.current}`,
                                name: website.hostname,
                                detail: "Web · awaiting sync",
                                connection: "Website",
                                status: "Queued",
                                activity: "Just added",
                                owner: "Maya Chen",
                              },
                              ...current,
                            ]);
                            table.setPageIndex(0);
                            setAddOpen(false);
                            setUrl("");
                            setError("");
                          }}
                        >
                          <Field.Root invalid={Boolean(error)}>
                            <Field.Label>Website URL</Field.Label>
                            <Input
                              value={url}
                              onChange={(event) => {
                                setUrl(event.target.value);
                                setError("");
                              }}
                              placeholder="https://docs.example.com"
                            />
                            <Field.Error>{error}</Field.Error>
                          </Field.Root>
                          <Button type="submit" variant="solid">
                            Add website
                          </Button>
                        </form>
                      </Popover.Popup>
                    </Popover.Positioner>
                  </Popover.Portal>
                </Popover.Root></>} controller={toolbarController} query={query} queryLabel="Search sources" onQueryChange={(value) => table.setGlobalFilter(value)} filter={<DemoFilters fields={filterFields} value={predicates} onChange={changeFilters} />} chips={<DemoFilterChips fields={filterFields} value={predicates} onChange={changeFilters} />} />
            {refreshError && load.failed && <DataViewNotice tone="warning" role="status" actions={<Button size="xs" variant="ghost" disabled={load.pending} onClick={() => {
              setLoad((current) => ({ ...current, pending: true }));
              refresh.current = setTimeout(() => setLoad({ pending: false, failed: false, updatedAt: "10:00" }), 400);
            }}>{load.pending ? "Refreshing…" : "Retry"}</Button>}>Couldn’t refresh · Showing results from {load.updatedAt}</DataViewNotice>}
            <Table
              aria-label="Knowledge sources"
              rowHeight={56}
              headerHeight={40}
              aria-busy={load.pending || undefined}
            >
              <Table.Data
                table={table}
                getRowProps={(row) => ({
                  selected: selection ? checked.has(row.id) : undefined,
                })}
                getHeaderProps={(header) =>
                  header.column.id === "name"
                    ? {
                        children: (
                          <Button
                            variant="ghost"
                            data-slot="table-sort-trigger"
                            aria-label="Sort by source"
                            onClick={() => {
                              header.column.toggleSorting();
                              table.setPageIndex(0);
                              setChecked(new Set());
                            }}
                            trailingIcon={
                              header.column.getIsSorted() === "asc" ? (
                                <ArrowUp />
                              ) : header.column.getIsSorted() === "desc" ? (
                                <ArrowDown />
                              ) : (
                                <ArrowDownUp />
                              )
                            }
                          >
                            <span className="ui-table__sort-label">Source</span>
                          </Button>
                        ),
                      }
                    : {}
                }
                emptyContent={
                  <span
                    style={{
                      display: "grid",
                      gap: 12,
                      justifyItems: "center",
                      paddingBlock: 24,
                    }}
                  >
                    <span>No sources match these filters</span>
                    <Button
                      variant="ghost"
                      onClick={() => {
                        const status = predicates.find(
                          (p) => p.field === "status",
                        );
                        if (status)
                          changeFilters(
                            predicates.filter((p) => p.id !== status.id),
                          );
                        else if (predicates.length)
                          changeFilters(predicates.slice(0, -1));
                        else table.setGlobalFilter("");
                      }}
                    >
                      {predicates.some((p) => p.field === "status")
                        ? "Remove Status filter"
                        : predicates.length
                          ? "Remove filter"
                          : "Clear search"}
                    </Button>
                  </span>
                }
              />
            </Table>
            <footer className="ui-data-view-footer"
              style={{
                ...tools,
                color: "var(--muted-foreground)",
              }}
            >
              <div className="ui-data-view-footer__size">
                <span className="ui-data-view-footer__range">{total ? `${start}–${end} of ${total}` : "0 results"}</span>
                <Select.Root items={[{ value: "3", label: "3 rows" }, { value: "6", label: "6 rows" }]} value={String(page.pageSize)} onValueChange={(value) => { if (value) { table.setPageSize(Number(value)); table.setPageIndex(0); setChecked(new Set()); } }}>
                  <Select.Trigger compact data-control-size="xs" aria-label="Rows per page"><Select.Value /><Select.Icon><ChevronDown aria-hidden="true" size={14} /></Select.Icon></Select.Trigger>
                  <Select.Portal><Select.Positioner><Select.Popup>{[3, 6].map((size) => <Select.Item key={size} value={String(size)}><Select.ItemText>{size} rows</Select.ItemText><Select.ItemIndicator /></Select.Item>)}</Select.Popup></Select.Positioner></Select.Portal>
                </Select.Root>
              </div>
              {table.getPageCount() > 1 && (
                <Pagination
                  page={page.pageIndex + 1}
                  pageCount={table.getPageCount()}
                  variant="previous-next"
                  onPageChange={(next) => {
                    table.setPageIndex(next - 1);
                    setChecked(new Set());
                  }}
                  labels={{ navigation: "Source pages" }}
                />
              )}
            </footer>
          </div>
        );
      }}
    </table.Subscribe>
  );
}
export function TablePageSelectionDemo() {
  return <TableSourcesDemo selection />;
}
export function TableRefreshErrorDemo() {
  return <TableSourcesDemo refreshError />;
}
export function TableFilterEmptyDemo() {
  return (
    <TableSourcesDemo
      initialFilters={[
        {
          id: "connection",
          field: "connection",
          operator: "is",
          values: ["Website"],
        },
        { id: "status", field: "status", operator: "is", values: ["Failed"] },
      ]}
    />
  );
}
