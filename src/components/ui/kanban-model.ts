export interface KanbanColumnValue {
  id: string;
  itemIds: readonly string[];
}

export interface KanbanMove {
  itemId: string;
  fromColumnId: string;
  toColumnId: string;
  beforeId: string | null;
}

export interface KanbanColumnMove {
  columnId: string;
  beforeColumnId: string | null;
}

export type KanbanMovePermission =
  | { allowed: true }
  | { allowed: false; reason: string };

/** Visual displacement only; the caller's order does not change during a drag. */
export function kanbanPreviewOffset(value: readonly KanbanColumnValue[], move: KanbanMove, id: string, distance: number): number {
  if (id === move.itemId) return 0;
  const from = value.find(column => column.id === move.fromColumnId);
  const to = value.find(column => column.id === move.toColumnId);
  if (!from || !to) return 0;
  const source = from.itemIds.indexOf(move.itemId);
  if (source < 0) return 0;
  const removed = from.itemIds.indexOf(id) > source && from.itemIds.includes(id) ? -distance : 0;
  const remaining = to.itemIds.filter(item => item !== move.itemId);
  const anchor = move.beforeId === null ? remaining.length : remaining.indexOf(move.beforeId);
  return removed + (anchor >= 0 && remaining.indexOf(id) >= anchor ? distance : 0);
}

export function assertKanbanValue(value: readonly KanbanColumnValue[]): void {
  const columns = new Set<string>();
  const items = new Set<string>();
  if (!Array.isArray(value)) throw new Error("Kanban value must be an ordered array of columns.");
  for (const column of value) {
    if (!column || typeof column.id !== "string" || !column.id.trim() || !Array.isArray(column.itemIds))
      throw new Error("Kanban columns need a nonempty string id and an itemIds array.");
    if (columns.has(column.id)) throw new Error(`Duplicate Kanban column: ${column.id}`);
    columns.add(column.id);
    for (const id of column.itemIds) {
      if (typeof id !== "string" || !id.trim()) throw new Error("Kanban item IDs must be nonempty strings.");
      if (items.has(id)) throw new Error(`Duplicate Kanban item: ${id}`);
      items.add(id);
    }
  }
}

export function kanbanMoveError(value: readonly KanbanColumnValue[], move: KanbanMove): string | null {
  if (!move || typeof move.itemId !== "string" || typeof move.fromColumnId !== "string" || typeof move.toColumnId !== "string" || !(move.beforeId === null || typeof move.beforeId === "string")) return "This move is not valid.";
  const from = value.find(column => column.id === move.fromColumnId);
  if (!from?.itemIds.includes(move.itemId)) return "This task has moved or is no longer available.";
  const to = value.find(column => column.id === move.toColumnId);
  if (!to) return "This stage is no longer available.";
  if (move.beforeId !== null && !to.itemIds.includes(move.beforeId)) return "This position is no longer available.";
  return null;
}

/** Apply one confirmed command without changing caller objects. Stale moves keep the current value. */
export function applyKanbanMove<T extends KanbanColumnValue>(value: readonly T[], move: KanbanMove): readonly T[] {
  assertKanbanValue(value);
  if (kanbanMoveError(value, move)) return value;
  const from = value.find(column => column.id === move.fromColumnId)!;
  const to = value.find(column => column.id === move.toColumnId)!;
  if (from === to && move.beforeId === move.itemId) return value;
  const remaining = from.itemIds.filter(id => id !== move.itemId);
  const next = from === to ? [...remaining] : [...to.itemIds];
  const index = move.beforeId === null ? next.length : next.indexOf(move.beforeId);
  next.splice(index, 0, move.itemId);
  if (from === to && next.every((id, position) => id === from.itemIds[position])) return value;
  return value.map(column => {
    if (column.id === to.id) return { ...column, itemIds: next };
    if (column.id === from.id) return { ...column, itemIds: remaining };
    return column;
  });
}

export function applyKanbanColumnMove<T extends KanbanColumnValue>(value: readonly T[], move: KanbanColumnMove): readonly T[] {
  assertKanbanValue(value);
  if (!move || typeof move.columnId !== "string" || !(move.beforeColumnId === null || typeof move.beforeColumnId === "string")) return value;
  const column = value.find(item => item.id === move.columnId);
  if (!column || move.beforeColumnId === move.columnId) return value;
  const next = value.filter(item => item.id !== move.columnId);
  const index = move.beforeColumnId === null ? next.length : next.findIndex(item => item.id === move.beforeColumnId);
  if (index < 0) return value;
  next.splice(index, 0, column);
  return next.every((item, position) => item === value[position]) ? value : next;
}
