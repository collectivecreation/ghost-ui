import * as React from "react";
import {
  columnPinningFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  columnResizingFeature,
  tableFeatures,
  useTable,
} from "@tanstack/react-table";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Table } from "@/components/ui/table";

type Work = {
  id: string;
  title: string;
  owner: string;
  lane: string;
  due: string;
  hours: number;
};
const rows: Work[] = [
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
];
const columns = [
  { accessorKey: "title", header: "Work item", size: 240 },
  { accessorKey: "owner", header: "Owner", size: 176 },
  { accessorKey: "lane", header: "Lane", size: 128 },
  { accessorKey: "due", header: "Due", size: 136 },
  {
    accessorKey: "hours",
    header: "Hours",
    size: 72,
    meta: { alignment: "numeric" as const },
  },
];
type ResizeColumn = {
  id: string;
  getSize: () => number;
  columnDef: { minSize?: number; maxSize?: number };
};
type SizingTable = {
  setColumnSizing: (
    updater: (sizing: Record<string, number>) => Record<string, number>,
  ) => void;
};
function ResizeColumnHeading({
  column,
  table,
  label,
}: {
  column: ResizeColumn;
  table: SizingTable;
  label: string;
}) {
  const size = column.getSize();
  return (
    <>
      {label}
      <Table.ResizeHandle
        axis="column"
        value={size}
        min={column.columnDef.minSize ?? 40}
        max={column.columnDef.maxSize ?? 1200}
        onValueChange={(value) =>
          table.setColumnSizing((current) => ({
            ...current,
            [column.id]: value,
          }))
        }
        aria-label={`Resize ${label} column`}
      />
    </>
  );
}
const resizeColumns = columns.map((definition) => ({
  ...definition,
  header: (context: { column: ResizeColumn; table: SizingTable }) => (
    <ResizeColumnHeading
      column={context.column}
      table={context.table}
      label={String(definition.header)}
    />
  ),
}));
const features = tableFeatures({
  columnVisibilityFeature,
  columnPinningFeature,
  columnSizingFeature,
  columnResizingFeature,
});

export default function TableColumnsDemo() {
  const table = useTable({ features, columns, data: rows });
  const frozen = table.state.columnPinning?.start?.length === 2;
  return (
    <div style={{ display: "grid", gap: "12px", minWidth: 0, width: "100%", maxWidth: 640 }}>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "12px",
          alignItems: "center",
        }}
      >
        {(["owner", "lane", "due", "hours"] as const).map((id) => (
          <label
            key={id}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              fontSize: "14px",
            }}
          >
            <Checkbox.Root
              aria-label={`Show ${id} column`}
              checked={table.getColumn(id)?.getIsVisible?.() ?? true}
              onCheckedChange={(checked) =>
                table.getColumn(id)?.toggleVisibility?.(checked === true)
              }
            >
              <Checkbox.Indicator />
            </Checkbox.Root>
            {id[0].toUpperCase() + id.slice(1)}
          </label>
        ))}
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() =>
            table.setColumnPinning(
              frozen
                ? { start: [], end: [] }
                : { start: ["title", "owner"], end: [] },
            )
          }
        >
          {frozen ? "Unfreeze first two columns" : "Freeze first two columns"}
        </Button>
      </div>
        <Table
          aria-label="Column visibility and frozen columns"
          variant="outline"
          headerFontSize={12}
        >
          <Table.Data table={table} />
        </Table>
    </div>
  );
}

export function TableResizableColumnsDemo() {
  const table = useTable({ features, columns: resizeColumns, data: rows });
  return (
      <Table variant="outline" aria-label="Resizable work item columns" headerFontSize={12} style={{ maxWidth: 640 }}>
        <Table.Data
          table={table}
          getHeaderProps={(header) => ({
            style: { position: "relative", width: header.column.getSize() },
          })}
        />
      </Table>
  );
}

export function TableFrozenEdgesDemo() {
  const table = useTable({
    features,
    columns,
    data: rows,
    getRowId: (row) => row.id,
    initialState: { columnPinning: { start: ["title"], end: ["hours"] } },
  });
  return (
    <div style={{ maxWidth: 640, minWidth: 0 }}>
      <Table aria-label="Frozen first and last columns">
        <Table.Data table={table} />
      </Table>
    </div>
  );
}

export function TableResizableRowsDemo() {
  const [heights, setHeights] = React.useState<Record<string, number>>({
    website: 40,
    billing: 40,
    launch: 40,
  });
  return (
    <Table aria-label="Resizable work item rows" headerFontSize={12}>
      <Table.Header>
        <Table.Row>
          <Table.Head>Work item</Table.Head>
          <Table.Head>Owner</Table.Head>
          <Table.Head>Lane</Table.Head>
          <Table.Head alignment="numeric">Hours</Table.Head>
        </Table.Row>
      </Table.Header>
      <Table.Body>
        {rows.map((row) => (
          <Table.Row key={row.id} height={heights[row.id]}>
            <Table.Head scope="row">{row.title}</Table.Head>
            <Table.Cell>{row.owner}</Table.Cell>
            <Table.Cell>{row.lane}</Table.Cell>
            <Table.Cell alignment="numeric" style={{ position: "relative" }}>
              {row.hours}
              <Table.ResizeHandle
                axis="row"
                value={heights[row.id]}
                min={32}
                max={240}
                step={8}
                onValueChange={(value) =>
                  setHeights((current) => ({ ...current, [row.id]: value }))
                }
                aria-label={`Resize ${row.title} row`}
              />
            </Table.Cell>
          </Table.Row>
        ))}
      </Table.Body>
    </Table>
  );
}

export function TableColumnWidthsDemo() {
  const table = useTable({
    features: tableFeatures({}),
    data: rows,
    columns: [
      {
        accessorKey: "title",
        header: "Work item",
        meta: { widthMode: "fill" as const },
      },
      {
        accessorKey: "owner",
        header: "Owner",
        meta: { widthMode: "fit" as const },
      },
      {
        accessorKey: "hours",
        header: "Hours",
        meta: { widthMode: "fit" as const, alignment: "numeric" as const },
      },
    ],
  });
  return (
    <Table aria-label="Work item column widths">
      <Table.Data table={table} />
    </Table>
  );
}
