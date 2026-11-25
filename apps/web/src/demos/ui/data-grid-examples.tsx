import * as React from "react";
import { FileText } from "lucide-react";
import {
  DataGrid,
  type DataGridColumn,
  type DataGridRow,
  type DataGridSelection,
} from "@/components/ui/data-grid";

type ExampleRow = { task: string; owner: string; hours: number; due?: string };
type Feature =
  | "validation"
  | "range"
  | "row-reorder"
  | "column-reorder"
  | "resize"
  | "frozen"
  | "frozen-row"
  | "icon-row-header"
  | "sorting"
  | "no-row-numbers"
  | "empty"
  | "readonly"
  | "long-narrow";

const startingRows: readonly DataGridRow<ExampleRow>[] = [
  { id: "plan", data: { task: "Plan research", owner: "Maya Chen", hours: 3, due: "Wed 07 Oct" } },
  {
    id: "review",
    data: { task: "Review findings", owner: "Noah Williams", hours: 5, due: "Thu 08 Oct" },
  },
  {
    id: "share",
    data: { task: "Share the summary", owner: "Avery Johnson", hours: 2, due: "Fri 09 Oct" },
  },
];
const baseColumns: readonly DataGridColumn<ExampleRow>[] = [
  {
    id: "task",
    label: "Task",
    editable: true,
    validate: (value) => (value.trim() ? undefined : "Enter a task name."),
  },
  { id: "owner", label: "Owner" },
  {
    id: "hours",
    label: "Hours",
    align: "end",
    editable: true,
    validate: (value) =>
      value.trim() && Number.isFinite(Number(value)) && Number(value) >= 0
        ? undefined
        : "Enter a number of 0 or more.",
  },
];
export function DataGridFeatureExample({ feature }: { feature: Feature }) {
  const [rows, setRows] = React.useState(startingRows);
  const [columns, setColumns] = React.useState(baseColumns);
  const [sortDirection, setSortDirection] = React.useState<
    "ascending" | "descending" | "none"
  >("none");
  const [selection, setSelection] = React.useState<DataGridSelection | null>(
    null,
  );
  const readOnly = feature === "readonly";
  const isEmpty = feature === "empty";
  const longRows: readonly DataGridRow<ExampleRow>[] = [
    {
      id: "long",
      data: {
        task: "Prepare a detailed handoff with the complete research context, decisions, and next actions",
        owner: "Alexandra Montgomery-Smith",
        hours: 12,
      },
    },
  ];
  const featureColumns =
    feature === "frozen"
      ? [...columns, { id: "due", label: "Due" }].map((column, index) => ({ ...column, frozen: index < 2 }))
      : feature === "sorting"
        ? columns.map((column) => ({
            ...column,
            sortable: column.id === "task",
            sortDirection:
              column.id === "task" ? sortDirection : ("none" as const),
          }))
        : feature === "long-narrow"
          ? columns
              .slice(0, 2)
              .map((column) => ({ ...column, width: 260, wrap: true }))
          : columns;

  function edit(change: { rowId: string; columnId: string; value: string }) {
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
    );
  }
  function reorder(change: { axis: "row" | "column"; ids: readonly string[] }) {
    if (change.axis === "row")
      setRows((current) =>
        change.ids.flatMap((id) => {
          const row = current.find((item) => item.id === id);
          return row ? [row] : [];
        }),
      );
    else
      setColumns((current) =>
        change.ids.flatMap((id) => {
          const column = current.find((item) => item.id === id);
          return column ? [column] : [];
        }),
      );
  }
  function resize(change: { columnId: string; width: number }) {
    setColumns((current) =>
      current.map((column) =>
        column.id === change.columnId
          ? { ...column, width: change.width }
          : column,
      ),
    );
  }
  const activeRows = isEmpty ? [] : feature === "long-narrow" ? longRows : rows;
  const selectedNumbers =
    selection?.cells.flatMap((cell) => {
      if (cell.columnId !== "hours") return [];
      const value = rows.find((row) => row.id === cell.rowId)?.data.hours;
      return typeof value === "number" ? [value] : [];
    }) ?? [];
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "var(--space-2)",
        minWidth: 0,
      }}
    >
      {feature === "range" && selection && selection.count > 1 ? (
        <output aria-live="polite">
          {selection.count} cells · sum {selection.numericSum ?? "out of range"}{" "}
          · average{" "}
          {selection.numericSum === null || selectedNumbers.length === 0
            ? "out of range"
            : (
                selectedNumbers.reduce((sum, value) => sum + value, 0) /
                selectedNumbers.length
              ).toFixed(2)}
        </output>
      ) : null}
      <div
        style={
          feature === "long-narrow"
            ? { width: 390, maxWidth: "100%", overflow: "hidden" }
            : feature === "frozen"
              ? { width: 480, maxWidth: "100%" }
            : undefined
        }
      >
        <DataGrid
          rows={activeRows}
          columns={featureColumns}
          ariaLabel={`${feature} example grid`}
          rowNumbers={feature !== "no-row-numbers"}
          readOnly={readOnly}
          frozenRowId={feature === "frozen-row" ? "plan" : undefined}
          renderRowHeader={
            feature === "icon-row-header"
              ? () => <FileText size={14} aria-hidden="true" />
              : undefined
          }
          style={feature === "frozen-row" ? { maxHeight: 150 } : undefined}
          onCellEdit={
            !readOnly && (feature === "validation" || feature === "range")
              ? edit
              : undefined
          }
          onRowsReorder={
            !readOnly && feature === "row-reorder" ? reorder : undefined
          }
          onColumnsReorder={
            !readOnly && feature === "column-reorder" ? reorder : undefined
          }
          onColumnResize={
            !readOnly && feature === "resize" ? resize : undefined
          }
          onSelectionChange={feature === "range" ? setSelection : undefined}
          onSort={
            feature === "sorting"
              ? () => {
                  const next =
                    sortDirection === "ascending" ? "descending" : "ascending";
                  setSortDirection(next);
                  setRows((current) =>
                    [...current].sort(
                      (a, b) =>
                        (next === "ascending" ? 1 : -1) *
                        a.data.task.localeCompare(b.data.task),
                    ),
                  );
                }
              : undefined
          }
        />
      </div>
    </div>
  );
}

export default function DataGridExamples() {
  return <DataGridFeatureExample feature="validation" />;
}
