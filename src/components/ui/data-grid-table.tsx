import * as React from "react";
import {
  columnOrderingFeature,
  columnPinningFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  tableFeatures,
  useTable,
  type Column,
  type ColumnDef,
  type ReactTable,
  type TableFeatures,
} from "@tanstack/react-table";
import type {
  DataGridColumn,
  DataGridColumnMeta,
  DataGridProps,
  DataGridTableProps,
  DataGridValue,
} from "./data-grid.types";

// Optional feature methods are tested before use: registering features stays
// caller-owned, just as it does for Table.Data.
type FeatureColumn = {
  getSize?: () => number;
  getIsVisible?: () => boolean;
  getIsPinned?: () => false | "start" | "end";
  getCanSort?: () => boolean;
  getIsSorted?: () => false | "asc" | "desc";
  toggleSorting?: (desc?: boolean) => void;
  clearSorting?: () => void;
};
type FeatureTable<TFeatures extends TableFeatures, T extends object> = {
  getPinnedVisibleLeafColumns?: (
    position: "start" | "center" | "end",
  ) => Column<TFeatures, T, unknown>[];
  setColumnOrder?: (ids: string[]) => void;
  setColumnSizing?: (
    updater: (value: Record<string, number>) => Record<string, number>,
  ) => void;
};

function TableView<TFeatures extends TableFeatures, T extends object>({
  table,
  render,
  automaticControls = true,
  ...props
}: DataGridTableProps<TFeatures, T> & {
  automaticControls?: boolean;
  render: (props: DataGridProps<T>) => React.ReactNode;
}) {
  const model = table.getRowModel();
  const rows = React.useMemo(
    () => model.rows.map((row) => ({ id: row.id, data: row.original })),
    [model.rows],
  );
  const featureTable = table as ReactTable<TFeatures, T, unknown> &
    FeatureTable<TFeatures, T>;
  const all = table.getAllLeafColumns();
  const visible = all.filter(
    (column) =>
      (column as typeof column & FeatureColumn).getIsVisible?.() !== false,
  );
  // TanStack pinning regions define visual order, including logical end pins.
  const pin = (column: Column<TFeatures, T, unknown>) =>
    (column as typeof column & FeatureColumn).getIsPinned?.();
  const ordered = featureTable.getPinnedVisibleLeafColumns
    ? [
        ...featureTable.getPinnedVisibleLeafColumns("start"),
        ...featureTable.getPinnedVisibleLeafColumns("center"),
        ...featureTable.getPinnedVisibleLeafColumns("end"),
      ]
    : [
        ...visible.filter((column) => pin(column) === "start"),
        ...visible.filter((column) => !pin(column)),
        ...visible.filter((column) => pin(column) === "end"),
      ];
  const leafHeaders = table.getHeaderGroups().at(-1)?.headers ?? [];
  const sourceRows = React.useMemo(() => new Map(model.rows.map((row) => [row.id, row])), [model.rows]);
  const sizing = (table.store.state as { columnSizing?: Record<string, number> }).columnSizing;
  const authored = new Set<string>();
  const collect = (definitions: readonly { id?: string; accessorKey?: unknown; header?: unknown; size?: number; columns?: unknown }[]): void => {
    for (const definition of definitions) {
      if (definition.columns) collect(definition.columns as Parameters<typeof collect>[0]);
      if (Number.isFinite(definition.size)) {
        const id = definition.id ?? (typeof definition.accessorKey === "string" ? definition.accessorKey.replaceAll(".", "_") : typeof definition.header === "string" ? definition.header : undefined);
        if (id) authored.add(id);
      }
    }
  };
  collect(table.options.columns as Parameters<typeof collect>[0]);
  const defaultSize = (table.options.defaultColumn as { size?: number } | undefined)?.size;
  const columns: DataGridColumn<T>[] = ordered.map((column) => {
    const feature = column as typeof column & FeatureColumn;
    const definition = column.columnDef as typeof column.columnDef & {
      size?: number;
      minSize?: number;
      maxSize?: number;
    };
    const meta = (
      definition.meta as { dataGrid?: DataGridColumnMeta<T> } | undefined
    )?.dataGrid;
    const header = leafHeaders.find((header) => header.column.id === column.id);
    const direction = feature.getIsSorted?.();
    return {
      ...meta,
      id: column.id,
      label: header ? <table.FlexRender header={header} /> : column.id,
      ariaLabel:
        meta?.ariaLabel ??
        (typeof definition.header === "string" ? definition.header : column.id),
      width: authored.has(column.id) || Number.isFinite(sizing?.[column.id]) || Number.isFinite(defaultSize)
        ? feature.getSize?.() ?? definition.size
        : undefined,
      widthMode: (definition.meta as { widthMode?: "fit" | "fill" } | undefined)?.widthMode ?? meta?.widthMode,
      minWidth: definition.minSize,
      maxWidth: definition.maxSize === Number.MAX_SAFE_INTEGER ? undefined : definition.maxSize,
      frozen:
        automaticControls && feature.getIsPinned
          ? Boolean(feature.getIsPinned())
          : meta?.frozen,
      frozenSide: pin(column) === "end" ? "end" : "start",
      sortable: feature.getCanSort?.() ?? meta?.sortable,
      sortDirection:
        direction === "asc"
          ? "ascending"
          : direction === "desc"
            ? "descending"
            : (meta?.sortDirection ?? "none"),
      getValue: (row) =>
        sourceRows.get(row.id)
          ?.getValue(column.id) as DataGridValue,
      render:
        meta?.render ??
        ((_value, row) => {
          const cell = sourceRows.get(row.id)
            ?.getAllCells()
            .find((cell) => cell.column.id === column.id);
          return cell ? <table.FlexRender cell={cell} /> : null;
        }),
    };
  });
  return render({
    ...props,
    rows,
    columns,
    // Empty string opts out of the legacy first-column-freeze default. The
    // instance's pinning feature, rather than a second policy, owns these pins.
    frozenColumnId:
      props.frozenColumnId ??
      (!automaticControls || columns.some((column) => column.frozen)
        ? undefined
        : ""),
    onSort:
      props.onSort ??
      (ordered.some(
        (column) => (column as typeof column & FeatureColumn).toggleSorting,
      )
        ? (id) =>
            (
              table.getColumn(id) as Column<TFeatures, T, unknown> &
                FeatureColumn
            ).toggleSorting?.()
        : undefined),
    onColumnSortChange:
      props.onColumnSortChange ??
      (ordered.some((column) => {
        const feature = column as typeof column & FeatureColumn;
        return feature.toggleSorting || feature.clearSorting;
      })
        ? (id, direction) => {
            const column = table.getColumn(id) as
              | (Column<TFeatures, T, unknown> & FeatureColumn)
              | undefined;
            if (!column) return;
            if (direction === "none") column.clearSorting?.();
            else column.toggleSorting?.(direction === "descending");
          }
        : undefined),
    onColumnsReorder:
      (automaticControls && featureTable.setColumnOrder) ||
      props.onColumnsReorder
        ? (change) => {
            const visibleIds = new Set(change.ids);
            let next = 0;
            // Hidden columns retain their positions and reappear predictably.
            featureTable.setColumnOrder?.(
              all.map((column) =>
                visibleIds.has(column.id) ? change.ids[next++] : column.id,
              ),
            );
            props.onColumnsReorder?.(change);
          }
        : undefined,
    onColumnResize:
      (automaticControls && featureTable.setColumnSizing) ||
      props.onColumnResize
        ? (change) => {
            featureTable.setColumnSizing?.((current) => ({
              ...current,
              [change.columnId]: change.width,
            }));
            props.onColumnResize?.(change);
          }
        : undefined,
  });
}

export function DataGridTable<
  TFeatures extends TableFeatures,
  T extends object,
>(
  props: DataGridTableProps<TFeatures, T> & {
    automaticControls?: boolean;
    render: (props: DataGridProps<T>) => React.ReactNode;
  },
) {
  const { table } = props;
  return (
    <table.Subscribe selector={(state) => state}>
      {() => <TableView {...props} />}
    </table.Subscribe>
  );
}

const convenienceFeatures = tableFeatures({
  columnOrderingFeature,
  columnPinningFeature,
  columnSizingFeature,
  columnVisibilityFeature,
});

/** Compatibility is a TanStack configuration, never a second data engine. */
export function DataGridConvenience<T extends object>({
  render,
  ...props
}: DataGridProps<T> & {
  render: (props: DataGridProps<T>) => React.ReactNode;
}) {
  const data = React.useMemo(
    () => props.rows.map((row) => row.data),
    [props.rows],
  );
  const definitions = React.useMemo<ColumnDef<typeof convenienceFeatures, T>[]>(
    () =>
      props.columns.map((column) => ({
        id: column.id,
        header: () => column.label,
        accessorFn: (data, index) =>
          column.getValue
            ? column.getValue({ id: props.rows[index].id, data })
            : (data as Record<string, unknown>)[column.id],
        size: column.width,
        minSize: column.minWidth ?? props.minColumnWidth ?? 96,
        maxSize: column.maxWidth,
        meta: {
          dataGrid: {
            ...column,
            ariaLabel:
              column.ariaLabel ??
              (typeof column.label === "string" ? column.label : column.id),
          },
        },
      })),
    [props.columns, props.minColumnWidth, props.rows],
  );
  const table = useTable({
    features: convenienceFeatures,
    data,
    columns: definitions,
    getRowId: (_row, index) => props.rows[index].id,
  });
  const { rows: _rows, columns: _columns, ...rest } = props;
  return (
    <DataGridTable
      {...rest}
      table={table}
      render={render}
      automaticControls={false}
    />
  );
}
