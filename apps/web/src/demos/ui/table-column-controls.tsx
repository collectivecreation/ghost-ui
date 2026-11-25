import * as React from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronsUpDown,
  Building2,
  BriefcaseBusiness,
  ChevronDown,
  Ellipsis,
  Hash,
  Users,
} from "lucide-react";
import { Button, IconButton } from "@/components/ui/button";
import {
  DataGrid,
  type DataGridColumn,
  type DataGridReorderChange,
  type DataGridRow,
  type DataGridSortDirection,
} from "@/components/ui/data-grid";
import { Dialog } from "@/components/ui/dialog";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Table } from "@/components/ui/table";
import { TooltipHint } from "@/components/ui/tooltip";

type Account = {
  company: string;
  owner: string;
  stage: string;
  employees: number;
};
const rows: readonly Account[] = [
  {
    company: "Northstar Analytics",
    owner: "Jordan Lee",
    stage: "Qualified",
    employees: 124,
  },
  {
    company: "Parallel Workspace",
    owner: "Avery Cole",
    stage: "Contacted",
    employees: 86,
  },
  {
    company: "Orbit Developer Tools",
    owner: "Jordan Lee",
    stage: "Lead",
    employees: 52,
  },
  {
    company: "Forma Operations",
    owner: "Sam Rivera",
    stage: "Qualified",
    employees: 210,
  },
  { company: "Arc Studio", owner: "Avery Cole", stage: "Lead", employees: 34 },
];
type ColumnId = keyof Account;
type Sort = {
  id: ColumnId;
  direction: Exclude<DataGridSortDirection, "none">;
} | null;
const initialLabels: Record<ColumnId, string> = {
  company: "Company",
  owner: "Owner",
  stage: "Stage",
  employees: "Employees",
};
const fieldIcons: Record<ColumnId, React.ReactNode> = {
  company: <Building2 aria-hidden="true" />,
  owner: <Users aria-hidden="true" />,
  stage: <BriefcaseBusiness aria-hidden="true" />,
  employees: <Hash aria-hidden="true" />,
};
const initialOrder: ColumnId[] = ["company", "owner", "stage", "employees"];
function sortedRows(data: readonly Account[], sort: Sort) {
  if (!sort) return [...data];
  const result = [...data].sort((a, b) => {
    const left = a[sort.id],
      right = b[sort.id];
    const compared =
      typeof left === "number" && typeof right === "number"
        ? left - right
        : String(left).localeCompare(String(right));
    return sort.direction === "ascending" ? compared : -compared;
  });
  return result;
}
function move(order: readonly ColumnId[], id: ColumnId, delta: -1 | 1) {
  const index = order.indexOf(id),
    target = index + delta;
  if (index < 0 || target < 0 || target >= order.length) return [...order];
  const next = [...order];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

function ColumnMenu({
  id,
  label,
  sort,
  onSort,
  onMove,
  onRename,
  onHide,
  canLeft,
  canRight,
}: {
  id: string;
  label: string;
  sort: Sort;
  onSort: (sort: Sort) => void;
  onMove: (delta: -1 | 1) => void;
  onRename: () => void;
  onHide: () => void;
  canLeft: boolean;
  canRight: boolean;
}) {
  const direction = sort?.id === id ? sort.direction : null;
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        render={
          <IconButton
            type="button"
            variant="ghost"
            size="icon-xs"
            data-column-menu-id={id}
            aria-label={`${label} column actions`}
            icon={<Ellipsis aria-hidden="true" />}
          />
        }
      />
      <DropdownMenu.Portal>
        <DropdownMenu.Positioner>
          <DropdownMenu.Popup>
            <DropdownMenu.Item
              onClick={() =>
                onSort({ id: id as ColumnId, direction: "ascending" })
              }
            >
              Sort ascending
            </DropdownMenu.Item>
            <DropdownMenu.Item
              onClick={() =>
                onSort({ id: id as ColumnId, direction: "descending" })
              }
            >
              Sort descending
            </DropdownMenu.Item>
            <DropdownMenu.Item
              disabled={!direction}
              onClick={() => onSort(null)}
            >
              Clear sort
            </DropdownMenu.Item>
            <DropdownMenu.Separator />
            <DropdownMenu.Item disabled={!canLeft} onClick={() => onMove(-1)}>
              Move left
            </DropdownMenu.Item>
            <DropdownMenu.Item disabled={!canRight} onClick={() => onMove(1)}>
              Move right
            </DropdownMenu.Item>
            <DropdownMenu.Separator />
            <DropdownMenu.Item onClick={onRename}>
              Rename column
            </DropdownMenu.Item>
            <DropdownMenu.Item disabled={id === "company"} onClick={onHide}>
              Hide column
            </DropdownMenu.Item>
          </DropdownMenu.Popup>
        </DropdownMenu.Positioner>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

function RenameDialog({
  open,
  value,
  label,
  onOpenChange,
  onValueChange,
  onSave,
  finalFocus,
}: {
  open: boolean;
  value: string;
  label: string;
  onOpenChange: (open: boolean) => void;
  onValueChange: (value: string) => void;
  onSave: () => void;
  finalFocus: React.ComponentProps<typeof Dialog.Popup>["finalFocus"];
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop />
        <Dialog.Viewport>
          <Dialog.Popup finalFocus={finalFocus}>
            <Dialog.Header>
              <Dialog.Title>Rename column</Dialog.Title>
            </Dialog.Header>
            <Dialog.Core>
              <label style={{ display: "grid", gap: "var(--space-1)" }}>
                <span>Column name</span>
                <Input
                  aria-label={`Rename ${label} column`}
                  value={value}
                  onChange={(event) => onValueChange(event.target.value)}
                />
              </label>
            </Dialog.Core>
            <Dialog.Footer>
              <Button variant="ghost" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button variant="solid" disabled={!value.trim()} onClick={onSave}>
                Save name
              </Button>
            </Dialog.Footer>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function ColumnsRestore({
  hidden,
  labels,
  onRestore,
}: {
  hidden: readonly ColumnId[];
  labels: Record<ColumnId, string>;
  onRestore: (id: ColumnId) => void;
}) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        render={
          <Button
            variant="outline"
            style={{ justifySelf: "start", width: "fit-content" }}
            trailingIcon={<ChevronDown aria-hidden="true" />}
          >
            Columns{hidden.length ? ` · ${hidden.length} hidden` : ""}
          </Button>
        }
      />
      <DropdownMenu.Portal>
        <DropdownMenu.Positioner>
          <DropdownMenu.Popup>
            <DropdownMenu.Group>
            <DropdownMenu.GroupLabel>Hidden columns</DropdownMenu.GroupLabel>
            {hidden.length ? (
              hidden.map((id) => (
                <DropdownMenu.Item key={id} onClick={() => onRestore(id)}>
                  {labels[id]}
                </DropdownMenu.Item>
              ))
            ) : (
              <DropdownMenu.Item disabled>
                All columns are visible
              </DropdownMenu.Item>
            )}
            </DropdownMenu.Group>
          </DropdownMenu.Popup>
        </DropdownMenu.Positioner>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

export function TableColumnControlsDemo() {
  const host = React.useRef<HTMLDivElement>(null);
  const renameOrigin = React.useRef<HTMLElement | null>(null);
  const [labels, setLabels] = React.useState(initialLabels);
  const [order, setOrder] = React.useState(initialOrder);
  const [visible, setVisible] = React.useState<ColumnId[]>(initialOrder);
  const [sort, setSort] = React.useState<Sort>(null);
  const [renaming, setRenaming] = React.useState<ColumnId | null>(null);
  const [draft, setDraft] = React.useState("");
  const shown = order.filter((id) => visible.includes(id));
  const sorted = sortedRows(rows, sort);
  const rename = (id: ColumnId) => {
    renameOrigin.current = host.current?.querySelector<HTMLElement>(`[data-column-menu-id="${id}"]`) ?? null;
    setRenaming(id);
    setDraft(labels[id]);
  };
  const saveRename = () => {
    if (renaming && draft.trim())
      setLabels((current) => ({ ...current, [renaming]: draft.trim() }));
    setRenaming(null);
  };
  return (
    <div ref={host} style={{ display: "grid", gap: "var(--space-3)", minWidth: 0 }}>
      <ColumnsRestore
        hidden={order.filter((id) => !visible.includes(id))}
        labels={labels}
        onRestore={(id) => setVisible((current) => [...current, id])}
      />
      <Table.Root layout="scroll" aria-label="Account column controls">
        <Table.Header>
          <Table.Row>
            {shown.map((id) => {
              const index = shown.indexOf(id),
                direction = sort?.id === id ? sort.direction : null;
              return (
                <Table.Head
                  key={id}
                  style={{ width: id === "company" ? undefined : id === "employees" ? 200 : 180 }}
                  aria-sort={
                    direction === "ascending"
                      ? "ascending"
                      : direction === "descending"
                        ? "descending"
                        : "none"
                  }
                >
                  <span
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "var(--space-2)",
                      minWidth: 0,
                    }}
                  >
                    <span
                      data-slot="table-column-field-icon"
                      aria-hidden="true"
                      style={{
                        display: "inline-flex",
                        flex: "none",
                        color: "var(--muted-foreground)",
                      }}
                    >
                      {fieldIcons[id]}
                    </span>
                    <TooltipHint content={labels[id]}><span
                      style={{
                        minWidth: 0,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                        flex: "1 1 auto",
                      }}
                    >
                      {labels[id]}
                    </span></TooltipHint>
                    <IconButton
                      data-slot="table-column-sort-status"
                      variant="ghost"
                      size="icon-xs"
                      aria-label={`Sort by ${labels[id]}`}
                      onClick={() => setSort(direction === "ascending" ? { id, direction: "descending" } : direction === "descending" ? null : { id, direction: "ascending" })}
                      icon={direction === "ascending" ? (
                        <ArrowUp />
                      ) : direction === "descending" ? (
                        <ArrowDown />
                      ) : <ChevronsUpDown />}
                    />
                    <ColumnMenu
                      id={id}
                      label={labels[id]}
                      sort={sort}
                      onSort={setSort}
                      onMove={(delta) =>
                        setOrder((current) => {
                          const changed = move(shown, id, delta);
                          let nextIndex = 0;
                          return current.map((item) => shown.includes(item) ? changed[nextIndex++] : item);
                        })
                      }
                      onRename={() => rename(id)}
                      onHide={() =>
                        setVisible((current) =>
                          current.length > 1 && id !== "company"
                            ? current.filter((column) => column !== id)
                            : current,
                        )
                      }
                      canLeft={index > 0}
                      canRight={index < shown.length - 1}
                    />
                  </span>
                </Table.Head>
              );
            })}
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {sorted.map((account) => (
            <Table.Row key={account.company}>
              {shown.map((id) => (
                <Table.Cell key={id} alignment={id === "employees" ? "numeric" : undefined}>{String(account[id])}</Table.Cell>
              ))}
            </Table.Row>
          ))}
        </Table.Body>
      </Table.Root>
      <RenameDialog
        open={renaming !== null}
        value={draft}
        label={renaming ? labels[renaming] : "column"}
        onOpenChange={(open) => {
          if (!open) setRenaming(null);
        }}
        onValueChange={setDraft}
        onSave={saveRename}
        finalFocus={() => renameOrigin.current?.isConnected ? renameOrigin.current : host.current?.querySelector<HTMLElement>("button") ?? null}
      />
    </div>
  );
}

export function DataGridColumnControlsDemo() {
  const host = React.useRef<HTMLDivElement>(null);
  const renameOrigin = React.useRef<HTMLElement | null>(null);
  const [labels, setLabels] = React.useState(initialLabels);
  const [visible, setVisible] = React.useState<ColumnId[]>(initialOrder);
  const [order, setOrder] = React.useState(initialOrder);
  const [sort, setSort] = React.useState<Sort>(null);
  const [renaming, setRenaming] = React.useState<ColumnId | null>(null);
  const [draft, setDraft] = React.useState("");
  const dataRows = sortedRows(rows, sort).map((account) => ({
    id: account.company,
    data: account,
  }));
  const columns: DataGridColumn<Account>[] = order
    .filter((id) => visible.includes(id))
    .map((id) => ({
      id,
      label: <>{fieldIcons[id]}<span>{labels[id]}</span></>,
      ariaLabel: labels[id],
      sortable: true,
      hideable: id !== "company",
      align: id === "employees" ? "end" : "start",
      sortDirection: sort?.id === id ? sort.direction : "none",
      render: (value) => value,
    }));
  const reorder = (change: DataGridReorderChange) => {
    if (change.axis === "column")
      setOrder((current) => {
        const changed = change.ids.filter((id): id is ColumnId => initialOrder.includes(id as ColumnId));
        let nextIndex = 0;
        return current.map((id) => visible.includes(id) ? changed[nextIndex++] ?? id : id);
      });
  };
  const renameColumn = (id: string) => {
    if (initialOrder.includes(id as ColumnId)) {
      const column = id as ColumnId;
      renameOrigin.current = host.current?.querySelector<HTMLElement>(`[role="columnheader"][data-grid-column-id="${id}"] button[aria-label$="column actions"]`) ?? null;
      setRenaming(column);
      setDraft(labels[column]);
    }
  };
  const requestSort = (id: string, direction: DataGridSortDirection) =>
    setSort(direction === "none" ? null : { id: id as ColumnId, direction });
  const hideColumn = (id: string) =>
    setVisible((current) =>
      current.length > 1 && id !== "company"
        ? current.filter((column) => column !== id)
        : current,
    );
  const saveRename = () => {
    if (renaming && draft.trim())
      setLabels((current) => ({ ...current, [renaming]: draft.trim() }));
    setRenaming(null);
  };
  return (
    <div ref={host} style={{ display: "grid", gap: "var(--space-3)", minWidth: 0 }}>
      <ColumnsRestore
        hidden={order.filter((id) => !visible.includes(id))}
        labels={labels}
        onRestore={(id) => setVisible((current) => [...current, id])}
      />
      <DataGrid
        rows={dataRows as readonly DataGridRow<Account>[]}
        columns={columns}
        ariaLabel="Account columns"
        rowNumbers={false}
        onColumnsReorder={reorder}
        onColumnSortChange={requestSort}
        onColumnRename={renameColumn}
        onColumnHide={hideColumn}
      />
      <RenameDialog
        open={renaming !== null}
        value={draft}
        label={renaming ? labels[renaming] : "column"}
        onOpenChange={(open) => {
          if (!open) setRenaming(null);
        }}
        onValueChange={setDraft}
        onSave={saveRename}
        finalFocus={() => renameOrigin.current?.isConnected ? renameOrigin.current : host.current?.querySelector<HTMLElement>("button") ?? null}
      />
    </div>
  );
}
