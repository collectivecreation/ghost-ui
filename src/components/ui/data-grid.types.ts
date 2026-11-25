import * as React from "react";
import type {
  ReactTable,
  TableFeatures,
  RowData,
  CellData,
} from "@tanstack/react-table";

export type DataGridRowId = string;
export type DataGridColumnId = string;
export type DataGridSortDirection = "ascending" | "descending" | "none";
export type DataGridValidation = string | undefined | null | false;
export type DataGridRow<T extends object = Record<string, unknown>> = {
  id: DataGridRowId;
  data: T;
};
export type DataGridValue = string | number | boolean | null | undefined;

export interface DataGridColumn<T extends object = Record<string, unknown>> {
  id: DataGridColumnId;
  label: React.ReactNode;
  width?: number;
  /** Fit the widest content, or receive remaining space. Explicit width wins. */
  widthMode?: "fit" | "fill";
  minWidth?: number;
  maxWidth?: number;
  /** Allow long content to wrap; default false clips with an ellipsis. */
  wrap?: boolean;
  frozen?: boolean;
  /** Logical pin edge; populated from TanStack column pinning. */
  frozenSide?: "start" | "end";
  sortable?: boolean;
  /** Disable the hide action for a caller-designated identity column. */
  hideable?: boolean;
  sortDirection?: DataGridSortDirection;
  editable?: boolean | ((row: DataGridRow<T>) => boolean);
  validate?: (value: string, row: DataGridRow<T>) => DataGridValidation;
  getValue?: (row: DataGridRow<T>) => DataGridValue;
  /** Optional caller-composed editor. Grid keeps focus, validation and commit/cancel ownership. */
  renderEditor?: (context: DataGridEditorContext<T>) => React.ReactNode;
  render?: (
    value: DataGridValue,
    row: DataGridRow<T>,
    column: DataGridColumn<T>,
  ) => React.ReactNode;
  /** Explicit caller-owned provenance; content is never inspected to infer AI impact. */
  isAIAffected?: (row: DataGridRow<T>) => boolean;
  align?: "start" | "center" | "end";
  ariaLabel?: string;
}

export interface DataGridEditorContext<
  T extends object = Record<string, unknown>,
> {
  row: DataGridRow<T>;
  column: DataGridColumn<T>;
  value: string;
  error?: string;
  onChange: (value: string) => void;
  commit: (value?: string) => void;
  cancel: () => void;
}

export interface DataGridCellRef {
  rowId: DataGridRowId;
  columnId: DataGridColumnId;
}
/** Read-only transaction snapshot for caller-owned formula and saved-value feedback. */
export type DataGridEditState = Readonly<
  DataGridCellRef & {
    draft: string;
    originalValue: DataGridValue;
    error?: string;
  }
>;
export interface DataGridSelection {
  cells: readonly DataGridCellRef[];
  anchor: DataGridCellRef | null;
  focus: DataGridCellRef | null;
  count: number;
  numericSum: number | null;
}
export interface DataGridEditChange<
  T extends object = Record<string, unknown>,
> {
  row: DataGridRow<T>;
  column: DataGridColumn<T>;
  rowId: string;
  columnId: string;
  previousValue: DataGridValue;
  value: string;
}
export interface DataGridColumnResizeChange {
  columnId: string;
  width: number;
  previousWidth: number;
  committed: boolean;
}
export interface DataGridReorderChange {
  axis: "row" | "column";
  ids: readonly string[];
  sourceId: string;
  targetId: string;
}
export interface DataGridProps<
  T extends object = Record<string, unknown>,
> extends Omit<React.ComponentPropsWithRef<"div">, "children" | "onSelect"> {
  rows: readonly DataGridRow<T>[];
  columns: readonly DataGridColumn<T>[];
  /** Suppress edits, creation, reorder and resize, retaining navigation/inspection. */
  readOnly?: boolean;
  /** Body height, default 48px. Long/wrapped content may grow. */
  rowHeight?: number;
  /** Column heading height, default 44px. */
  headerHeight?: number;
  /** Row header gutter width, default 64px. */
  rowHeaderWidth?: number;
  renderRowHeader?: (row: DataGridRow<T>, index: number) => React.ReactNode;
  /** Stable ID of the row frozen immediately below the heading. */
  frozenRowId?: string;
  ariaLabel?: string;
  /** Optional first-cell content in a blank creation row. Caller owns its input and save action. */
  addRowContent?: React.ReactNode;
  emptyContent?: React.ReactNode;
  addRowLabel?: React.ReactNode;
  rowNumbers?: boolean;
  showAddRow?: boolean;
  onAddRow?: () => string | void;
  /** Optional aligned caller-owned summary cells, keyed by visible column ID. */
  footerCells?: Readonly<Record<string, React.ReactNode>>;
  /** Optional cell-local Copy/Edit actions. Disabled by default. */
  cellActions?: false | "menu" | "buttons";
  cellActionsSide?: "start" | "end";
  onActiveCellChange?: (
    cell: (DataGridCellRef & { value: DataGridValue }) | null,
  ) => void;
  frozenColumnId?: string;
  minColumnWidth?: number;
  onCellEdit?: (change: DataGridEditChange<T>) => void;
  onEditStateChange?: (state: DataGridEditState | null) => void;
  onRowsReorder?: (change: DataGridReorderChange) => void;
  onColumnsReorder?: (change: DataGridReorderChange) => void;
  onColumnResize?: (change: DataGridColumnResizeChange) => void;
  /** Request a specific sort direction; caller owns the sort state. */
  onColumnSortChange?: (columnId: string, direction: DataGridSortDirection) => void;
  /** Request a rename flow; caller owns its dialog and column identity policy. */
  onColumnRename?: (columnId: string) => void;
  /** Request hiding a column; caller owns visibility and identity policy. */
  onColumnHide?: (columnId: string) => void;
  onSelectionChange?: (selection: DataGridSelection) => void;
  onSort?: (columnId: string) => void;
  className?: string;
  children?: never;
}

/** A caller-created TanStack instance is the data/feature authority. */
export interface DataGridTableProps<
  TFeatures extends TableFeatures,
  T extends object,
> extends Omit<DataGridProps<T>, "rows" | "columns"> {
  table: ReactTable<TFeatures, T, unknown>;
  rows?: never;
  columns?: never;
}

/** Cell presentation/editor policy; TanStack column definitions own data features. */
export type DataGridColumnMeta<T extends object> = Omit<
  DataGridColumn<T>,
  "id" | "label" | "width" | "minWidth" | "maxWidth"
>;

declare module "@tanstack/table-core" {
  interface ColumnMeta<
    in out TFeatures extends TableFeatures,
    in out TData extends RowData,
    TValue extends CellData = CellData,
  > {
    dataGrid?: DataGridColumnMeta<TData & object>;
  }
}
