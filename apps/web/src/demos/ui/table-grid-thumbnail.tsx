import * as React from "react";
import { tableFeatures, useTable } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { DataGrid } from "@/components/ui/data-grid";
import { Table } from "@/components/ui/table";
import "./table-grid-thumbnail.css";
const features = tableFeatures({});
const sourceRows = [
  { id: "handbook", name: "Handbook.pdf", short: "Handbook", status: "Ready" },
  { id: "help", name: "Help center", short: "Help center", status: "Syncing" },
];
const companyRows = [
  { id: "northstar", data: { name: "Northstar", summary: "Analytics" } },
  { id: "parallel", data: { name: "Parallel", summary: "Running…" } },
];
function ThumbnailFrame({
  children,
}: {
  children: (width: number) => React.ReactNode;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [width, setWidth] = React.useState(0);
  React.useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    setWidth(node.clientWidth);
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver((entries) =>
      setWidth(entries[0]?.contentRect.width ?? 0),
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return (
    <div
      className="table-grid-thumbnail-boundary"
      ref={ref}
      inert
      aria-hidden="true"
    >
      <div className="table-grid-thumbnail">
        <div className="table-grid-thumbnail__specimen">{children(width)}</div>
      </div>
    </div>
  );
}
function SourceSpecimen({ width }: { width: number }) {
  const narrow = width <= 240;
  const table = useTable({
    features,
    data: sourceRows,
    getRowId: (row) => row.id,
    columns: [
      {
        id: "name",
        accessorFn: (row) => (narrow ? row.short : row.name),
        header: "Source",
        meta: { widthMode: "fill" as const },
      },
      ...(!narrow
        ? [
            {
              accessorKey: "status",
              header: "Status",
              cell: ({
                row,
              }: {
                row: { original: (typeof sourceRows)[number] };
              }) => (
                <Badge
                  size="md"
                  tone={row.original.status === "Ready" ? "success" : "neutral"}
                >
                  {row.original.status}
                </Badge>
              ),
            },
          ]
        : []),
    ],
  });
  return (
    <Table
      aria-label="Knowledge source thumbnail"
      tabIndex={-1}
      rowHeight={52}
      headerHeight={32}
      cellPaddingInline={12}
    >
      <Table.Data table={table} getRowProps={() => ({ hover: false })} />
    </Table>
  );
}
function CompanySpecimen({ width }: { width: number }) {
  const narrow = width <= 240;
  const available = Math.min(264, Math.max(1, width - (narrow ? 16 : 32)));
  return (
    <DataGrid
      rows={companyRows}
      columns={[
        {
          id: "name",
          label: "Company",
          width: narrow ? available - 26 : 100,
          minWidth: 1,
        },
        ...(!narrow
          ? [
              {
                id: "summary",
                label: "AI summary",
                width: available - 130,
                minWidth: 1,
              },
            ]
          : []),
      ]}
      ariaLabel="Company enrichment thumbnail"
      readOnly
      rowHeight={52}
      headerHeight={32}
      rowHeaderWidth={narrow ? 24 : 28}
      minColumnWidth={1}
      frozenColumnId=""
    />
  );
}
export function TableThumbnail() {
  return (
    <ThumbnailFrame>
      {(width) => <SourceSpecimen width={width} />}
    </ThumbnailFrame>
  );
}
export function DataGridThumbnail() {
  return (
    <ThumbnailFrame>
      {(width) => <CompanySpecimen width={width} />}
    </ThumbnailFrame>
  );
}
