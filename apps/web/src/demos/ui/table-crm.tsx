import * as React from "react";
import {
  columnFilteringFeature,
  createFilteredRowModel,
  createSortedRowModel,
  filterFn_equalsString,
  filterFn_includesString,
  globalFilteringFeature,
  rowSelectionFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
} from "@tanstack/react-table";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  Filter,
  Search,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { InputGroup } from "@/components/ui/input-group";
import { Popover } from "@/components/ui/popover";
import { Select } from "@/components/ui/select";
import { Table } from "@/components/ui/table";

type Contact = {
  id: string;
  name: string;
  company: string;
  stage: string;
  owner: string;
  contacted: string;
  value: number;
};
const contacts: Contact[] = [
  {
    id: "maya",
    name: "Maya Chen",
    company: "Northstar",
    stage: "Qualified",
    owner: "Alex Morgan",
    contacted: "18 Oct 2026",
    value: 24000,
  },
  {
    id: "noah",
    name: "Noah Williams",
    company: "Parallel",
    stage: "Contacted",
    owner: "Alex Morgan",
    contacted: "17 Oct 2026",
    value: 12000,
  },
  {
    id: "avery",
    name: "Avery Johnson",
    company: "Orbit",
    stage: "Lead",
    owner: "Alex Morgan",
    contacted: "16 Oct 2026",
    value: 8000,
  },
  {
    id: "sofia",
    name: "Sofia Patel",
    company: "Forma",
    stage: "Qualified",
    owner: "Alex Morgan",
    contacted: "15 Oct 2026",
    value: 18000,
  },
  {
    id: "liam",
    name: "Liam Smith",
    company: "Arc Studio",
    stage: "Lead",
    owner: "Alex Morgan",
    contacted: "14 Oct 2026",
    value: 6000,
  },
  {
    id: "isabella",
    name: "Isabella Garcia",
    company: "Kindred",
    stage: "Contacted",
    owner: "Alex Morgan",
    contacted: "13 Oct 2026",
    value: 15000,
  },
];
const features = tableFeatures({
  rowSelectionFeature,
  columnFilteringFeature,
  globalFilteringFeature,
  rowSortingFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  filterFns: {
    equalsString: filterFn_equalsString,
    includesString: filterFn_includesString,
  },
});
const group: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  flexWrap: "wrap",
  gap: "var(--space-2)",
};
const toolbar: React.CSSProperties = {
  ...group,
  justifyContent: "space-between",
  gap: "var(--space-3)",
};
const stages = ["Lead", "Contacted", "Qualified", "Customer"].map((value) => ({
  value,
  label: value,
}));

export default function TableCrmDemo() {
  const [rows, setRows] = React.useState(contacts);
  const [filterOpen, setFilterOpen] = React.useState(false);
  const [draftStage, setDraftStage] = React.useState("Customer");
  const columns = [
    {
      id: "selection",
      header: "",
      cell: ({
        row,
      }: {
        row: {
          id: string;
          original: Contact;
          getIsSelected: () => boolean;
          toggleSelected: (checked: boolean) => void;
        };
      }) => (
        <Checkbox.Root
          aria-label={`Select ${row.original.name}`}
          checked={row.getIsSelected()}
          onCheckedChange={(checked) => row.toggleSelected(checked)}
        >
          <Checkbox.Indicator />
        </Checkbox.Root>
      ),
    },
    { accessorKey: "name", header: "Contact" },
    { accessorKey: "company", header: "Company" },
    {
      accessorKey: "stage",
      header: "Stage",
      filterFn: "equalsString" as const,
      cell: ({ row }: { row: { original: Contact } }) => (
        <Badge size="md">{row.original.stage}</Badge>
      ),
    },
    {
      accessorKey: "owner",
      header: "Owner",
      filterFn: "equalsString" as const,
    },
    { accessorKey: "contacted", header: "Last contact" },
    {
      accessorKey: "value",
      header: "Deal value",
      meta: { alignment: "numeric" as const },
      cell: ({ row }: { row: { original: Contact } }) =>
        new Intl.NumberFormat("en-US", {
          style: "currency",
          currency: "USD",
          maximumFractionDigits: 0,
        }).format(row.original.value),
    },
  ];
  const table = useTable({
    features,
    columns,
    data: rows,
    getRowId: (row) => row.id,
    globalFilterFn: "includesString",
    initialState: { columnFilters: [{ id: "owner", value: "Alex Morgan" }] },
  });
  const visible = table.getRowModel().rows;
  const selected = table.getSelectedRowModel().rows;
  const visibleSelected = visible.filter((row) => row.getIsSelected()).length;
  const owner = String(
    table.getColumn("owner")!.getFilterValue() ?? "Alex Morgan",
  );
  const stage = table.getColumn("stage")!.getFilterValue();
  function assign(nextOwner: string) {
    const ids = new Set(selected.map((row) => row.id));
    setRows((current) =>
      current.map((row) =>
        ids.has(row.id) ? { ...row, owner: nextOwner } : row,
      ),
    );
    table.resetRowSelection();
  }
  function exportSelected() {
    const quote = (value: unknown) =>
      `"${String(value).replaceAll('"', '""')}"`;
    const csv = [
      ["Contact", "Company", "Stage", "Owner", "Deal value"],
      ...selected.map((row) => [
        row.original.name,
        row.original.company,
        row.original.stage,
        row.original.owner,
        row.original.value,
      ]),
    ]
      .map((row) => row.map(quote).join(","))
      .join("\r\n");
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
    );
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "selected-contacts.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  }
  return (
    <div
      data-preview-wide
      style={{ display: "grid", gap: "var(--space-4)", minWidth: 0 }}
    >
      <div style={toolbar}>
        {selected.length ? (
          <>
            <span role="status">{selected.length} contacts selected</span>
            <div style={group}>
              <DropdownMenu.Root>
                <DropdownMenu.Trigger
                  render={<Button size="sm" variant="outline" />}
                >
                  Assign owner
                </DropdownMenu.Trigger>
                <DropdownMenu.Portal>
                  <DropdownMenu.Positioner align="end">
                    <DropdownMenu.Popup>
                      {["Alex Morgan", "Noah Williams"].map((name) => (
                        <DropdownMenu.Item
                          key={name}
                          onClick={() => assign(name)}
                        >
                          {name}
                        </DropdownMenu.Item>
                      ))}
                    </DropdownMenu.Popup>
                  </DropdownMenu.Positioner>
                </DropdownMenu.Portal>
              </DropdownMenu.Root>
              <Button size="sm" variant="outline" onClick={exportSelected}>
                Export
              </Button>
              <Button
                size="sm"
                variant="ghost"
                leadingIcon={<X />}
                onClick={() => table.resetRowSelection()}
              >
                Clear selection
              </Button>
            </div>
          </>
        ) : (
          <>
            <DropdownMenu.Root>
              <DropdownMenu.Trigger
                render={
                  <Button
                    size="sm"
                    variant="ghost"
                    leadingIcon={<ChevronDown />}
                  />
                }
              >
                All contacts
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Positioner align="start">
                  <DropdownMenu.Popup>
                    <DropdownMenu.Item
                      onClick={() => {
                        table.setGlobalFilter("");
                        table.getColumn("stage")!.setFilterValue(undefined);
                      }}
                    >
                      All contacts
                    </DropdownMenu.Item>
                  </DropdownMenu.Popup>
                </DropdownMenu.Positioner>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
            <div style={group}>
              <InputGroup.Root style={{ width: 220, maxWidth: "100%" }}>
                <InputGroup.Addon>
                  <Search />
                </InputGroup.Addon>
                <InputGroup.Control
                  aria-label="Search contacts"
                  placeholder="Search contacts"
                  value={String(table.state.globalFilter ?? "")}
                  onChange={(event) =>
                    table.setGlobalFilter(event.target.value)
                  }
                />
              </InputGroup.Root>
              <Popover.Root open={filterOpen} onOpenChange={setFilterOpen}>
                <Popover.Trigger
                  render={
                    <Button
                      size="sm"
                      variant="outline"
                      leadingIcon={<Filter />}
                    />
                  }
                >
                  Filter
                </Popover.Trigger>
                <Popover.Portal>
                  <Popover.Positioner align="end">
                    <Popover.Popup
                      style={{ width: 300, maxWidth: "calc(100vw - 2rem)" }}
                    >
                      <Popover.Arrow />
                      <Popover.Title>Filter contacts</Popover.Title>
                      <div style={{ display: "grid", gap: "var(--space-3)" }}>
                        <span style={group}>
                          Stage{" "}
                          <span style={{ color: "var(--muted-foreground)" }}>
                            is
                          </span>
                        </span>
                        <Select.Root
                          items={stages}
                          value={draftStage}
                          onValueChange={(value) => {
                            if (value) setDraftStage(value);
                          }}
                        >
                          <Select.Trigger aria-label="Filter stage">
                            <Select.Value />
                            <Select.Icon>
                              <ChevronDown />
                            </Select.Icon>
                          </Select.Trigger>
                          <Select.Portal>
                            <Select.Positioner>
                              <Select.Popup>
                                {stages.map((item) => (
                                  <Select.Item
                                    key={item.value}
                                    value={item.value}
                                  >
                                    <Select.ItemText>
                                      {item.label}
                                    </Select.ItemText>
                                    <Select.ItemIndicator />
                                  </Select.Item>
                                ))}
                              </Select.Popup>
                            </Select.Positioner>
                          </Select.Portal>
                        </Select.Root>
                        <Button
                          size="sm"
                          variant="solid"
                          onClick={() => {
                            table
                              .getColumn("stage")!
                              .setFilterValue(draftStage);
                            setFilterOpen(false);
                          }}
                        >
                          Apply filter
                        </Button>
                      </div>
                    </Popover.Popup>
                  </Popover.Positioner>
                </Popover.Portal>
              </Popover.Root>
            </div>
          </>
        )}
      </div>
      <div style={group}>
        <DropdownMenu.Root>
          <DropdownMenu.Trigger render={<Button size="sm" variant="subtle" />}>
            Owner is {owner}
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Positioner align="start">
              <DropdownMenu.Popup>
                <DropdownMenu.RadioGroup
                  value={owner}
                  onValueChange={(value) => {
                    table.getColumn("owner")!.setFilterValue(value);
                    table.resetRowSelection();
                  }}
                >
                  {["Alex Morgan", "Noah Williams"].map((name) => (
                    <DropdownMenu.RadioItem key={name} value={name}>
                      {name}
                      <DropdownMenu.RadioItemIndicator>
                        <Check />
                      </DropdownMenu.RadioItemIndicator>
                    </DropdownMenu.RadioItem>
                  ))}
                </DropdownMenu.RadioGroup>
              </DropdownMenu.Popup>
            </DropdownMenu.Positioner>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
        {stage ? (
          <Button
            size="sm"
            variant="subtle"
            trailingIcon={<X />}
            onClick={() => table.getColumn("stage")!.setFilterValue(undefined)}
          >
            Stage is {String(stage)}
          </Button>
        ) : null}
      </div>
      <Table aria-label="CRM contacts" rowHeight={40} headerHeight={40}>
        <Table.Data
          table={table}
          getHeaderProps={(header) =>
            header.column.id === "selection"
              ? {
                  alignment: "center",
                  children: (
                    <Checkbox.Root
                      aria-label="Select all visible contacts"
                      checked={
                        visible.length > 0 && visibleSelected === visible.length
                      }
                      indeterminate={
                        visibleSelected > 0 && visibleSelected < visible.length
                      }
                      disabled={!visible.length}
                      onCheckedChange={(checked) =>
                        table.setRowSelection((current) => {
                          const next = { ...current };
                          for (const row of visible) {
                            if (checked) next[row.id] = true;
                            else delete next[row.id];
                          }
                          return next;
                        })
                      }
                    >
                      <Checkbox.Indicator />
                    </Checkbox.Root>
                  ),
                }
              : header.column.id === "value"
                ? {
                    children: (
                      <Button
                        type="button"
                        variant="ghost"
                        data-slot="table-sort-trigger"
                        aria-label="Sort deal value"
                        onClick={() => header.column.toggleSorting()}
                        trailingIcon={
                          header.column.getIsSorted() === "desc" ? (
                            <ArrowDown />
                          ) : (
                            <ArrowUp />
                          )
                        }
                      >
                        <span className="ui-table__sort-label">Deal value</span>
                      </Button>
                    ),
                  }
                : {}
          }
          getCellProps={(cell) =>
            cell.column.id === "selection" ? { alignment: "center" } : {}
          }
          emptyContent={
            <span>
              No contacts match
              {stage ? ` Stage is ${String(stage)}` : " this search"}.{" "}
              <Button
                size="sm"
                variant="ghost"
                onClick={() =>
                  stage
                    ? table.getColumn("stage")!.setFilterValue(undefined)
                    : table.setGlobalFilter("")
                }
              >
                {stage ? "Remove Stage filter" : "Clear search"}
              </Button>
            </span>
          }
        />
      </Table>
      <footer
        style={{
          ...toolbar,
          color: "var(--muted-foreground)",
          fontSize: "var(--font-size-xs)",
        }}
      >
        <span>{visible.length} contacts</span>
        <span>USD</span>
      </footer>
    </div>
  );
}
