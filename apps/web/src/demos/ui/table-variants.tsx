import * as React from "react";
import {
  columnFilteringFeature,
  createFilteredRowModel,
  filterFn_includesString,
  globalFilteringFeature,
  tableFeatures,
  useTable,
} from "@tanstack/react-table";
import { Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InputGroup } from "@/components/ui/input-group";
import { Popover } from "@/components/ui/popover";
import {
  Table,
  type TableDensity,
  type TableVariant,
} from "@/components/ui/table";

const startingRows = [
  {
    id: "website",
    title: "Website refresh",
    owner: "Maya Chen",
    lane: "Design",
    due: "Wed 07 Oct",
    hours: 8,
  },
  {
    id: "billing",
    title: "Billing handoff",
    owner: "Noah Williams",
    lane: "Operations",
    due: "Thu 08 Oct",
    hours: 5,
  },
  {
    id: "launch",
    title: "Launch checklist",
    owner: "Avery Johnson",
    lane: "Engineering",
    due: "Fri 09 Oct",
    hours: 12,
  },
  {
    id: "research",
    title: "Research synthesis",
    owner: "Sofia Patel",
    lane: "Research",
    due: "Mon 12 Oct",
    hours: 6,
  },
  {
    id: "partner",
    title: "Partner review",
    owner: "Liam Smith",
    lane: "Marketing",
    due: "Tue 13 Oct",
    hours: 4,
  },
];
const features = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  filteredRowModel: createFilteredRowModel(),
  filterFns: { includesString: filterFn_includesString },
});
const columns = [
  { accessorKey: "title", header: "Work item" },
  { accessorKey: "owner", header: "Owner" },
  { accessorKey: "lane", header: "Lane" },
  { accessorKey: "due", header: "Due" },
  {
    accessorKey: "hours",
    header: "Hours",
    meta: { alignment: "numeric" as const },
  },
];

export function TableVariantDemo({
  variant = "ghost",
  density = "default",
}: {
  variant?: TableVariant;
  density?: TableDensity;
}) {
  const [rows, setRows] = React.useState(startingRows);
  const [open, setOpen] = React.useState(false);
  const [title, setTitle] = React.useState("");
  const serial = React.useRef(0);
  const table = useTable({
    features,
    data: rows,
    columns,
    getRowId: (row) => row.id,
    globalFilterFn: "includesString",
  });
  return (
    <div style={{ display: "grid", gap: "var(--space-4)", minWidth: 0 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "var(--space-3)",
          flexWrap: "wrap",
        }}
      >
        <InputGroup.Root style={{ width: 240, maxWidth: "100%" }}>
          <InputGroup.Addon>
            <Search />
          </InputGroup.Addon>
          <InputGroup.Control
            aria-label="Search work items"
            placeholder="Search work items"
            value={String(table.state.globalFilter ?? "")}
            onChange={(event) => table.setGlobalFilter(event.target.value)}
          />
        </InputGroup.Root>
        <Popover.Root open={open} onOpenChange={setOpen}>
          <Popover.Trigger
            render={<Button size="sm" variant="solid" leadingIcon={<Plus />} />}
          >
            Add work item
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Positioner align="end">
              <Popover.Popup>
                <Popover.Arrow />
                <Popover.Title>Add work item</Popover.Title>
                <form
                  style={{ display: "grid", gap: "var(--space-3)" }}
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (!title.trim()) return;
                    setRows((current) => [
                      ...current,
                      {
                        id: `new-${++serial.current}`,
                        title: title.trim(),
                        owner: "Maya Chen",
                        lane: "Planning",
                        due: "—",
                        hours: 0,
                      },
                    ]);
                    setTitle("");
                    setOpen(false);
                  }}
                >
                  <Input
                    required
                    aria-label="Work item title"
                    placeholder="Work item title"
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                  />
                  <Button type="submit" size="sm" variant="solid">
                    Add
                  </Button>
                </form>
              </Popover.Popup>
            </Popover.Positioner>
          </Popover.Portal>
        </Popover.Root>
      </div>
      <Table aria-label="Weekly work items" variant={variant} density={density}>
        <Table.Data table={table} emptyContent="No work items match." />
      </Table>
      <span
        style={{
          color: "var(--muted-foreground)",
          fontSize: "var(--font-size-xs)",
        }}
      >
        {table.getRowModel().rows.length} work items
      </span>
    </div>
  );
}

export default TableVariantDemo;
