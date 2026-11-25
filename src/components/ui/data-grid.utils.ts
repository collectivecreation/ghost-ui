import type {
  DataGridCellRef,
  DataGridSelection,
  DataGridValue,
} from "./data-grid.types";

/** Stable tuple encoding supports arbitrary caller row and column IDs. */
export function cellKey(position: DataGridCellRef): string {
  return JSON.stringify([position.rowId, position.columnId]);
}

export function clampColumnWidth(
  value: number,
  min: number,
  max?: number,
): number {
  const lower = Number.isFinite(min) ? Math.max(1, min) : 96;
  const width = Number.isFinite(value) ? value : lower;
  const upper =
    max !== undefined && Number.isFinite(max) ? Math.max(lower, max) : Infinity;
  return Math.max(lower, Math.min(width, upper));
}

export function selectionBetween(
  anchor: DataGridCellRef | null,
  focus: DataGridCellRef | null,
  rows: readonly string[],
  columns: readonly string[],
  valueFor: (rowId: string, columnId: string) => DataGridValue,
): DataGridSelection {
  if (!anchor || !focus)
    return { cells: [], anchor, focus, count: 0, numericSum: 0 };
  const ar = rows.indexOf(anchor.rowId),
    fr = rows.indexOf(focus.rowId),
    ac = columns.indexOf(anchor.columnId),
    fc = columns.indexOf(focus.columnId);
  if (ar < 0 || fr < 0 || ac < 0 || fc < 0)
    return { cells: [], anchor, focus, count: 0, numericSum: 0 };
  const cells: DataGridCellRef[] = [];
  let numericSum = 0;
  for (let r = Math.min(ar, fr); r <= Math.max(ar, fr); r++)
    for (let c = Math.min(ac, fc); c <= Math.max(ac, fc); c++) {
      const cell = { rowId: rows[r], columnId: columns[c] };
      cells.push(cell);
      const value = valueFor(cell.rowId, cell.columnId);
      if (typeof value === "number" && Number.isFinite(value))
        numericSum += value;
    }
  return {
    cells,
    anchor,
    focus,
    count: cells.length,
    numericSum: Number.isFinite(numericSum) ? numericSum : null,
  };
}

/** Logical edges of one selected cell, used to draw one range boundary. */
export function selectionEdges(
  position: DataGridCellRef,
  anchor: DataGridCellRef | null,
  focus: DataGridCellRef | null,
  rows: readonly string[],
  columns: readonly string[],
) {
  if (!anchor || !focus)
    return { top: false, bottom: false, start: false, end: false };
  const row = rows.indexOf(position.rowId),
    column = columns.indexOf(position.columnId);
  const ar = rows.indexOf(anchor.rowId),
    fr = rows.indexOf(focus.rowId),
    ac = columns.indexOf(anchor.columnId),
    fc = columns.indexOf(focus.columnId);
  if ([row, column, ar, fr, ac, fc].some((index) => index < 0))
    return { top: false, bottom: false, start: false, end: false };
  return {
    top: row === Math.min(ar, fr),
    bottom: row === Math.max(ar, fr),
    start: column === Math.min(ac, fc),
    end: column === Math.max(ac, fc),
  };
}
