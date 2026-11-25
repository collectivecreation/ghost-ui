import {
  columnFilteringFeature,
  createFilteredRowModel,
  createPaginatedRowModel,
  filterFn_includesString,
  globalFilteringFeature,
  rowPaginationFeature,
  tableFeatures,
  useTable,
} from "@tanstack/react-table";
import { ChevronDown } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge, BadgeGroup } from "@/components/ui/badge";
import { DataViewFind } from "./table-grid-controls";
import { Pagination } from "@/components/ui/pagination";
import { Select } from "@/components/ui/select";
import { Table } from "@/components/ui/table";

type Person = {
  id: string;
  name: string;
  email: string;
  initials: string;
  role: string;
  team: string[];
  location: string;
  status: "Active" | "Away";
  updated: string;
};
const people: Person[] = [
  {
    id: "maya",
    name: "Maya Chen",
    email: "maya@example.com",
    initials: "MC",
    role: "Product design",
    team: ["Core", "Web"],
    location: "New York",
    status: "Active",
    updated: "Today",
  },
  {
    id: "noah",
    name: "Noah Williams",
    email: "noah@example.com",
    initials: "NW",
    role: "Engineering",
    team: ["Platform", "API"],
    location: "London",
    status: "Away",
    updated: "Yesterday",
  },
  {
    id: "avery",
    name: "Avery Johnson",
    email: "avery@example.com",
    initials: "AJ",
    role: "Operations",
    team: ["Finance", "Ops"],
    location: "Austin",
    status: "Active",
    updated: "Sep 28",
  },
];
const features = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  rowPaginationFeature,
  filteredRowModel: createFilteredRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  filterFns: { includesString: filterFn_includesString },
});
function PersonIdentity({ person }: { person: Person }) {
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "var(--space-3)",
      }}
    >
      <Avatar.Root
        style={{
          width: "calc(var(--space-8) + var(--space-1))",
          height: "calc(var(--space-8) + var(--space-1))",
        }}
        aria-label={person.name}
      >
        <Avatar.Fallback>{person.initials}</Avatar.Fallback>
      </Avatar.Root>
      <span style={{ display: "grid", gap: "calc(var(--space-1) / 2)" }}>
        <span>{person.name}</span>
        <span
          style={{
            color: "var(--muted-foreground)",
            fontSize: "var(--font-size-xs)",
            lineHeight: "calc(var(--font-size-xs) * 1.5)",
          }}
        >
          {person.email}
        </span>
      </span>
    </span>
  );
}
const columns = [
  {
    id: "person",
    accessorFn: (person: Person) => `${person.name} ${person.email}`,
    header: "Person",
    cell: ({ row }: { row: { original: Person } }) => (
      <PersonIdentity person={row.original} />
    ),
  },
  {
    accessorKey: "role",
    header: "Role",
    cell: ({ row }: { row: { original: Person } }) => (
      <Badge size="md">{row.original.role}</Badge>
    ),
  },
  {
    id: "team",
    accessorFn: (person: Person) => person.team.join(" "),
    header: "Team",
    cell: ({ row }: { row: { original: Person } }) => (
      <BadgeGroup
        style={{
          flexWrap: "wrap",
          gap: "calc(var(--space-1) * 1.5)",
        }}
      >
        {row.original.team.map((team) => (
          <Badge key={team} size="md">
            {team}
          </Badge>
        ))}
      </BadgeGroup>
    ),
  },
  { accessorKey: "location", header: "Location" },
  { accessorKey: "status", header: "Status" },
  {
    accessorKey: "updated",
    header: "Updated",
    meta: { alignment: "end" as const },
    cell: ({ row }: { row: { original: Person } }) => (
      <span style={{ color: "var(--muted-foreground)" }}>
        {row.original.updated}
      </span>
    ),
  },
];
const pageSizes = [
  { value: "2", label: "2 per page" },
  { value: "20", label: "20 per page" },
];

export default function TablePeopleDemo() {
  const table = useTable({
    features,
    columns,
    data: people,
    getRowId: (person) => person.id,
    globalFilterFn: "includesString",
    initialState: { pagination: { pageIndex: 0, pageSize: 20 } },
  });
  const filteredCount = table.getFilteredRowModel().rows.length;
  const pagination = table.state.pagination;
  const visibleCount = table.getRowModel().rows.length;
  const first = visibleCount
    ? pagination.pageIndex * pagination.pageSize + 1
    : 0;
  const last = first ? first + visibleCount - 1 : 0;
  return (
    <div style={{ display: "grid", gap: "var(--space-4)", minWidth: 0 }}>
      <div
        data-preview-wide
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "var(--space-3)",
        }}
      >
        <DataViewFind query={String(table.state.globalFilter ?? "")} queryLabel="Search people" onQueryChange={(value) => { table.setGlobalFilter(value); table.setPageIndex(0); }} />
        <span
          style={{ color: "var(--muted-foreground)" }}
          role="status"
          aria-live="polite"
        >
          {filteredCount} {filteredCount === 1 ? "teammate" : "teammates"}
        </span>
      </div>
      <Table
        aria-label="People"
        headerHeight={52}
        rowHeight={82}
        cellPaddingInline={16}
        headerFontSize={12}
      >
        <colgroup>
          <col style={{ width: 340 }} />
          <col style={{ width: 180 }} />
          <col style={{ width: 220 }} />
          <col style={{ width: 200 }} />
          <col style={{ width: 140 }} />
          <col />
        </colgroup>
        <Table.Data table={table} emptyContent="No people match your search." />
      </Table>
      <footer className="ui-data-view-footer">
        <div className="ui-data-view-footer__size">
          <Select.Root
            items={pageSizes}
            value={String(pagination.pageSize)}
            onValueChange={(value) => {
              if (value !== null) {
                table.setPageSize(Number(value));
                table.setPageIndex(0);
              }
            }}
          >
            <Select.Trigger compact data-control-size="xs" aria-label="Rows per page">
              <Select.Value />
              <Select.Icon>
                <ChevronDown aria-hidden="true" size={14} />
              </Select.Icon>
            </Select.Trigger>
            <Select.Portal>
              <Select.Positioner>
                <Select.Popup>
                  {pageSizes.map((size) => (
                    <Select.Item key={size.value} value={size.value}>
                      <Select.ItemText>{size.label}</Select.ItemText>
                      <Select.ItemIndicator />
                    </Select.Item>
                  ))}
                </Select.Popup>
              </Select.Positioner>
            </Select.Portal>
          </Select.Root>
          <span className="ui-data-view-footer__range">{visibleCount ? `${first}–${last} of ${filteredCount} teammates` : "0 teammates"}</span>
        </div>
          {table.getPageCount() > 1 ? (
            <Pagination
              variant="previous-next"
              page={pagination.pageIndex + 1}
              pageCount={table.getPageCount()}
              onPageChange={(page) => table.setPageIndex(page - 1)}
              labels={{ navigation: "People pages" }}
            />
          ) : null}
      </footer>
    </div>
  );
}
