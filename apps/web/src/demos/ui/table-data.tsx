import {
  createSortedRowModel,
  rowSortingFeature,
  tableFeatures,
  useTable,
} from "@tanstack/react-table";
import { ArrowDown, ArrowDownUp, ArrowUp } from "lucide-react";
import { Table } from "@/components/ui/table";
import { Button } from "@/components/ui/button";

type Work = {
  id: string;
  title: string;
  owner: string;
  lane: string;
  hours: number;
};
const rows: Work[] = [
  {
    id: "research",
    title: "Research synthesis",
    owner: "Sofia Patel",
    lane: "Research",
    hours: 6,
  },
  {
    id: "partner",
    title: "Partner review",
    owner: "Liam Smith",
    lane: "Marketing",
    hours: 4,
  },
  {
    id: "website",
    title: "Website refresh",
    owner: "Maya Chen",
    lane: "Design",
    hours: 8,
  },
  {
    id: "billing",
    title: "Billing handoff",
    owner: "Noah Williams",
    lane: "Operations",
    hours: 5,
  },
  {
    id: "launch",
    title: "Launch checklist",
    owner: "Avery Johnson",
    lane: "Engineering",
    hours: 12,
  },
];
const SortHeader = ({
  column,
  label,
}: {
  column: {
    getIsSorted: () => false | "asc" | "desc";
    toggleSorting: () => void;
  };
  label: string;
}) => {
  const icon =
    column.getIsSorted() === "asc" ? (
      <ArrowUp aria-hidden="true" />
    ) : column.getIsSorted() === "desc" ? (
      <ArrowDown aria-hidden="true" />
    ) : (
      <ArrowDownUp aria-hidden="true" />
    );
  return (
    <Button
      type="button"
      variant="ghost"
      data-slot="table-sort-trigger"
      onClick={() => column.toggleSorting()}
      trailingIcon={icon}
      aria-label={
        "Sort by " +
        label.toLowerCase() +
        (column.getIsSorted()
          ? ", " + (column.getIsSorted() === "asc" ? "ascending" : "descending")
          : "")
      }
    >
      <span className="ui-table__sort-label">{label}</span>
    </Button>
  );
};
const columns = [
  {
    accessorKey: "title",
    header: ({
      column,
    }: {
      column: Parameters<typeof SortHeader>[0]["column"];
    }) => <SortHeader column={column} label="Work item" />,
  },
  { accessorKey: "owner", header: "Owner" },
  { accessorKey: "lane", header: "Lane" },
  {
    accessorKey: "hours",
    header: ({
      column,
    }: {
      column: Parameters<typeof SortHeader>[0]["column"];
    }) => <SortHeader column={column} label="Hours" />,
    meta: { alignment: "numeric" as const },
  },
];
const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
});

export default function TableSortingDemo() {
  const table = useTable({
    features,
    columns,
    data: rows,
    sortDescFirst: false,
  });
  return (
    <Table aria-label="Sortable work items" headerFontSize={12}>
      <Table.Data table={table} />
    </Table>
  );
}
