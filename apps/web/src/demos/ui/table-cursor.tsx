import * as React from "react";
import { tableFeatures, useTable } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table } from "@/components/ui/table";
import { Pagination } from "@/components/ui/pagination";
import { Select } from "@/components/ui/select";
import { ChevronDown } from "lucide-react";
import { DataViewNotice } from "./table-grid-controls";
import { sourceFixtures, type Source } from "./table-source-data";
const features = tableFeatures({});
const columns = [
  { accessorKey: "name", header: "Source" },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }: { row: { original: Source } }) => (
      <Badge
        size="md"
        tone={
          row.original.status === "Ready"
            ? "success"
            : row.original.status === "Failed"
              ? "error"
              : "neutral"
        }
      >
        {row.original.status}
      </Badge>
    ),
  },
  { accessorKey: "owner", header: "Owner" },
];
export default function TableCursorDemo({
  failFirstNext = false,
}: {
  failFirstNext?: boolean;
}) {
  const [pageSize, setPageSize] = React.useState(6);
  const [page, setPage] = React.useState({
    offset: 0,
    rows: sourceFixtures.slice(0, pageSize),
  });
  const [pending, setPending] = React.useState(false);
  const [failedOffset, setFailedOffset] = React.useState<number | null>(null);
  const attemptedFailure = React.useRef(false);
  const generation = React.useRef(0);
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  React.useEffect(
    () => () => {
      clearTimeout(timer.current);
      generation.current++;
    },
    [],
  );
  const request = (offset: number) => {
    if (pending) return;
    const id = ++generation.current;
    setPending(true);
    setFailedOffset(null);
    timer.current = setTimeout(() => {
      if (id !== generation.current) return;
      setPending(false);
      if (failFirstNext && offset > 0 && !attemptedFailure.current) {
        attemptedFailure.current = true;
        setFailedOffset(offset);
        return;
      }
      setPage({
        offset,
        rows: sourceFixtures.slice(offset, offset + pageSize),
      });
    }, 400);
  };
  const table = useTable({
    features,
    columns,
    data: page.rows,
    getRowId: (row) => row.id,
  });
  return (
    <div style={{ display: "grid", gap: "var(--space-4)", minWidth: 0 }}>
      {failFirstNext && failedOffset !== null && <DataViewNotice tone="warning" role="status" actions={<Button size="xs" variant="ghost" disabled={pending} onClick={() => request(failedOffset)}>Retry</Button>}>Couldn’t load the next page. Showing previous results.</DataViewNotice>}
      <Table
        aria-label="Sources with cursor pagination"
        aria-busy={pending || undefined}
        rowHeight={56}
      >
        <Table.Data table={table} />
      </Table>
      <footer className="ui-data-view-footer"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: "var(--muted-foreground)" }}>
          <Select.Root items={[{ value: "3", label: "3 rows" }, { value: "6", label: "6 rows" }]} value={String(pageSize)} onValueChange={(value) => { if (value) { const nextSize = Number(value); setPageSize(nextSize); setPage({ offset: 0, rows: sourceFixtures.slice(0, nextSize) }); setFailedOffset(null); } }}>
            <Select.Trigger compact data-control-size="xs" aria-label="Rows per page"><Select.Value /><Select.Icon><ChevronDown aria-hidden="true" size={14} /></Select.Icon></Select.Trigger>
            <Select.Portal><Select.Positioner><Select.Popup>{[3, 6].map((size) => <Select.Item key={size} value={String(size)}><Select.ItemText>{size} rows</Select.ItemText><Select.ItemIndicator /></Select.Item>)}</Select.Popup></Select.Positioner></Select.Portal>
          </Select.Root>
          <span>{page.rows.length ? `${page.offset + 1}–${page.offset + page.rows.length} of ${sourceFixtures.length}` : "0 results"}</span>
        </div>
        <Pagination variant="previous-next" page={Math.floor(page.offset / pageSize) + 1} pageCount={Math.ceil(sourceFixtures.length / pageSize)} labels={{ navigation: "Cursor source pages" }} onPageChange={(next) => request((next - 1) * pageSize)} />
      </footer>
    </div>
  );
}
export function TableCursorErrorDemo() {
  return <TableCursorDemo failFirstNext />;
}
