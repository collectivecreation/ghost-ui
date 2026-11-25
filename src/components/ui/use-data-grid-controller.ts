import * as React from "react";
import type {
  DataGridCellRef,
  DataGridColumn,
  DataGridEditChange,
  DataGridEditState,
  DataGridRow,
  DataGridValue,
  DataGridReorderChange,
  DataGridColumnResizeChange,
} from "./data-grid.types";

export type DataGridEditing = DataGridEditState;
export interface DataGridControllerOptions<T extends object> {
  initial: DataGridCellRef | null;
  rows: readonly DataGridRow<T>[];
  columns: readonly DataGridColumn<T>[];
  onRowsReorder?: (change: DataGridReorderChange) => void;
  onColumnsReorder?: (change: DataGridReorderChange) => void;
  onColumnResize?: (change: DataGridColumnResizeChange) => void;
  onCellEdit?: (change: DataGridEditChange<T>) => void;
  onEditStateChange?: (state: DataGridEditState | null) => void;
  valueFor: (rowId: string, columnId: string) => DataGridValue;
  focusCell: (position: DataGridCellRef) => void;
}

/** Owns stable-ID focus/range state and validated edit transactions. */
export function useDataGridController<T extends object>({
  initial,
  rows,
  columns,
  onCellEdit,
  onEditStateChange,
  onRowsReorder,
  onColumnsReorder,
  onColumnResize,
  valueFor,
  focusCell,
}: DataGridControllerOptions<T>) {
  const [active, setActive] = React.useState<DataGridCellRef | null>(initial);
  const [anchor, setAnchor] = React.useState<DataGridCellRef | null>(null);
  const [focus, setFocus] = React.useState<DataGridCellRef | null>(null);
  const [editing, setEditing] = React.useState<DataGridEditing | null>(null);
  const editReceipt = React.useRef<string | undefined>(undefined);
  React.useEffect(() => {
    if (!onEditStateChange) {
      editReceipt.current = undefined;
      return;
    }
    const key = JSON.stringify(editing);
    if (editReceipt.current === key) return;
    editReceipt.current = key;
    onEditStateChange(editing ? { ...editing } : null);
  }, [editing, onEditStateChange]);
  const [dragging, setDragging] = React.useState<{
    axis: "row" | "column";
    id: string;
  } | null>(null);
  const rowIds = React.useMemo(() => rows.map((row) => row.id), [rows]);
  const columnIds = React.useMemo(
    () => columns.map((column) => column.id),
    [columns],
  );
  const validPosition = React.useCallback(
    (position: DataGridCellRef | null) =>
      position &&
      rowIds.includes(position.rowId) &&
      columnIds.includes(position.columnId)
        ? position
        : null,
    [columnIds, rowIds],
  );
  React.useEffect(() => {
    const next =
      validPosition(active) ??
      (rowIds[0] && columnIds[0]
        ? { rowId: rowIds[0], columnId: columnIds[0] }
        : null);
    if (JSON.stringify(next) !== JSON.stringify(active)) setActive(next);
    const nextAnchor = anchor ? (validPosition(anchor) ?? next) : null,
      nextFocus = focus ? (validPosition(focus) ?? next) : null;
    if (JSON.stringify(nextAnchor) !== JSON.stringify(anchor))
      setAnchor(nextAnchor);
    if (JSON.stringify(nextFocus) !== JSON.stringify(focus))
      setFocus(nextFocus);
    if (editing && !validPosition(editing)) setEditing(null);
  }, [active, anchor, columnIds, editing, focus, rowIds, validPosition]);
  React.useEffect(() => {
    if (!editing) return;
    const row = rows.find((item) => item.id === editing.rowId),
      column = columns.find((item) => item.id === editing.columnId);
    if (
      !row ||
      !column ||
      (typeof column.editable === "function"
        ? !column.editable(row)
        : column.editable !== true) ||
      !onCellEdit ||
      !Object.is(
        valueFor(editing.rowId, editing.columnId),
        editing.originalValue,
      )
    ) {
      setEditing(null);
      const next =
        validPosition(active) ??
        (rowIds[0] && columnIds[0]
          ? { rowId: rowIds[0], columnId: columnIds[0] }
          : null);
      if (next) focusCell(next);
    }
  }, [
    active,
    columnIds,
    columns,
    editing,
    focusCell,
    onCellEdit,
    rowIds,
    rows,
    validPosition,
    valueFor,
  ]);
  const startEdit = React.useCallback(
    (position: DataGridCellRef) => {
      const row = rows.find((item) => item.id === position.rowId),
        column = columns.find((item) => item.id === position.columnId);
      if (
        !row ||
        !column ||
        !onCellEdit ||
        !(typeof column.editable === "function"
          ? column.editable(row)
          : column.editable === true)
      )
        return;
      const value = valueFor(position.rowId, position.columnId);
      setEditing({
        ...position,
        draft: String(value ?? ""),
        originalValue: value,
      });
    },
    [columns, onCellEdit, rows, valueFor],
  );
  const cancelEdit = React.useCallback(() => {
    const position = editing && {
      rowId: editing.rowId,
      columnId: editing.columnId,
    };
    setEditing(null);
    if (position) focusCell(position);
  }, [editing, focusCell]);
  const commitEdit = React.useCallback(
    (value?: string) => {
      if (!editing || !onCellEdit) return;
      const row = rows.find((item) => item.id === editing.rowId),
        column = columns.find((item) => item.id === editing.columnId);
      if (
        !row ||
        !column ||
        !(typeof column.editable === "function"
          ? column.editable(row)
          : column.editable === true) ||
        !Object.is(
          valueFor(editing.rowId, editing.columnId),
          editing.originalValue,
        )
      ) {
        setEditing(null);
        return;
      }
      const draft = value ?? editing.draft;
      const validation = column.validate?.(draft, row);
      if (validation) {
        setEditing((current) =>
          current ? { ...current, error: String(validation) } : current,
        );
        return;
      }
      onCellEdit({
        row,
        column,
        rowId: editing.rowId,
        columnId: editing.columnId,
        previousValue: editing.originalValue,
        value: draft,
      });
      const position = { rowId: editing.rowId, columnId: editing.columnId };
      setEditing(null);
      focusCell(position);
    },
    [columns, editing, focusCell, onCellEdit, rows, valueFor],
  );
  const resize = React.useCallback(
    (change: DataGridColumnResizeChange) => {
      onColumnResize?.(change);
    },
    [onColumnResize],
  );
  const reorder = React.useCallback(
    (axis: "row" | "column", sourceId: string, targetId: string) => {
      const ids = axis === "row" ? [...rowIds] : [...columnIds],
        from = ids.indexOf(sourceId),
        to = ids.indexOf(targetId);
      if (from < 0 || to < 0 || from === to) return;
      ids.splice(from, 1);
      ids.splice(to, 0, sourceId);
      const change = { axis, ids, sourceId, targetId };
      if (axis === "row") onRowsReorder?.(change);
      else onColumnsReorder?.(change);
      setDragging(null);
    },
    [rowIds, columnIds, onRowsReorder, onColumnsReorder],
  );
  const moveOne = React.useCallback(
    (axis: "row" | "column", id: string, delta: number) => {
      const ids = axis === "row" ? rowIds : columnIds,
        target = ids[ids.indexOf(id) + delta];
      if (target) reorder(axis, id, target);
    },
    [rowIds, columnIds, reorder],
  );
  return {
    resize,
    dragging,
    setDragging,
    reorder,
    moveOne,
    active,
    setActive,
    anchor,
    setAnchor,
    focus,
    setFocus,
    editing,
    setEditing,
    startEdit,
    cancelEdit,
    commitEdit,
  };
}
