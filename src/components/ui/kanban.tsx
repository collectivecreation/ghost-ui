"use client";

import "./foundation.css";
import "./kanban.css";
import * as React from "react";
import { GripVertical } from "lucide-react";
import { cn } from "@/lib/utils";
import { IconButton } from "./button";
import { DragDropProvider, useDragDropState, useDragSource, useDropTarget } from "./internal/drag-drop";
import { applyKanbanColumnMove, applyKanbanMove, assertKanbanValue, kanbanMoveError, kanbanPreviewOffset, type KanbanColumnMove, type KanbanColumnValue, type KanbanMove, type KanbanMovePermission } from "./kanban-model";

export { applyKanbanMove, applyKanbanColumnMove } from "./kanban-model";
export type { KanbanColumnValue, KanbanMove, KanbanColumnMove, KanbanMovePermission } from "./kanban-model";

type Origin = { source: string; columnId: string | null; confirmed?: boolean };
type ItemRegistration = { textValue: string; disabled: boolean; ref: React.RefObject<HTMLLIElement | null> };
type MovePreview = { move: KanbanMove; height: number; gap: number; value: readonly KanbanColumnValue[] };
interface KanbanContextValue {
  value: readonly KanbanColumnValue[];
  readOnly: boolean;
  canMoveColumns: boolean;
  items: React.MutableRefObject<Map<string, ItemRegistration>>;
  origin: React.MutableRefObject<Origin | null>;
  getMovePermission: (move: KanbanMove) => KanbanMovePermission;
  moveItem: (move: KanbanMove) => boolean;
  moveColumn: (move: KanbanColumnMove) => boolean;
  announce: (message: string) => void;
  rememberFocus: (kind: "item" | "column", id: string) => void;
  preview: MovePreview | null;
  previewMove: (move: KanbanMove | null) => void;
  clearPreview: (columnId?: string, retainTarget?: boolean) => void;
  captureDrop: (columnId: string) => void;
}

const Context = React.createContext<KanbanContextValue | null>(null);
const ColumnContext = React.createContext<{ id: string; headingId: string } | null>(null);
const ItemContext = React.createContext<{ id: string; textValue: string; disabled: boolean; ref: React.RefObject<HTMLLIElement | null>; dragProps: ReturnType<typeof useDragSource>["dragProps"] } | null>(null);
const transportId = (...parts: (string | null)[]) => JSON.stringify(parts);

function decodeId(id: string): (string | null)[] | null {
  try {
    const value: unknown = JSON.parse(id);
    return Array.isArray(value) && value.every(item => typeof item === "string" || item === null) ? value : null;
  } catch { return null; }
}

export function useKanban() {
  const context = React.useContext(Context);
  if (!context) throw new Error("Kanban parts must be inside Kanban.");
  return { value: context.value, readOnly: context.readOnly, getMovePermission: context.getMovePermission, moveItem: context.moveItem, moveColumn: context.moveColumn };
}

function useContextValue() {
  const context = React.useContext(Context);
  if (!context) throw new Error("Kanban parts must be inside Kanban.");
  return context;
}

function useColumn() {
  const column = React.useContext(ColumnContext);
  if (!column) throw new Error("This Kanban part must be inside KanbanColumn.");
  return column;
}

export interface KanbanProps extends Omit<React.ComponentPropsWithoutRef<"div">, "onChange"> {
  value: readonly KanbanColumnValue[];
  onMove?: (move: KanbanMove) => void;
  onColumnMove?: (move: KanbanColumnMove) => void;
  getMovePermission?: (move: KanbanMove) => KanbanMovePermission;
  readOnly?: boolean;
  variant?: "subtle" | "ghost";
  size?: "base" | "sm";
}

export const Kanban = React.forwardRef<HTMLDivElement, KanbanProps>(function Kanban({ value, onMove, onColumnMove, getMovePermission: permission, readOnly = false, variant = "subtle", size = "base", className, children, ...props }, ref) {
  React.useMemo(() => assertKanbanValue(value), [value]);
  const items = React.useRef(new Map<string, ItemRegistration>());
  const origin = React.useRef<Origin | null>(null);
  const root = React.useRef<HTMLDivElement | null>(null);
  const focus = React.useRef<{ kind: "item" | "column"; id: string } | null>(null);
  const [message, setMessage] = React.useState("");
  const [preview, setPreview] = React.useState<MovePreview | null>(null);
  const previewRef = React.useRef<MovePreview | null>(null);
  const dropRef = React.useRef<MovePreview | null>(null);
  const clearPreview = React.useCallback((columnId?: string, retainTarget = false) => {
    if (columnId && previewRef.current?.move.toColumnId !== columnId) return;
    if (!retainTarget) { previewRef.current = null; if (!columnId) dropRef.current = null; }
    setPreview(null);
  }, []);
  const captureDrop = (columnId: string) => {
    if (previewRef.current?.move.toColumnId === columnId) dropRef.current = previewRef.current;
  };
  const announce = React.useCallback((text: string) => setMessage(text), []);
  const rememberFocus = React.useCallback((kind: "item" | "column", id: string) => { focus.current = { kind, id }; }, []);
  React.useLayoutEffect(() => {
    clearPreview();
    const pending = focus.current;
    if (!pending) return;
    focus.current = null;
    const target = Array.from(root.current?.querySelectorAll<HTMLElement>("[data-kanban-handle]") ?? []).find(node => node.dataset.kanbanHandle === pending.kind && node.dataset.value === pending.id);
    const focusTarget = target?.matches(":disabled") ? target.closest<HTMLElement>(".ui-kanban__item") : target;
    focusTarget?.focus({ preventScroll: true });
  }, [value, clearPreview]);
  const getPermission = (move: KanbanMove): KanbanMovePermission => {
    if (readOnly || !onMove) return { allowed: false, reason: "This board is read only." };
    const problem = kanbanMoveError(value, move);
    if (problem) return { allowed: false, reason: problem };
    if (items.current.get(move.itemId)?.disabled) return { allowed: false, reason: "This task cannot move while it is unavailable or saving." };
    return permission?.(move) ?? { allowed: true };
  };
  const moveItem = (move: KanbanMove) => {
    const result = getPermission(move);
    if (!result.allowed) { announce(result.reason); return false; }
    if (applyKanbanMove(value, move) === value) return false;
    if (origin.current) origin.current.confirmed = true;
    rememberFocus("item", move.itemId);
    onMove!(move);
    announce(`Move requested for ${items.current.get(move.itemId)?.textValue ?? move.itemId}.`);
    return true;
  };
  const moveColumn = (move: KanbanColumnMove) => {
    if (readOnly || !onColumnMove || applyKanbanColumnMove(value, move) === value) return false;
    if (origin.current) origin.current.confirmed = true;
    rememberFocus("column", move.columnId);
    onColumnMove(move);
    announce("Stage order change requested.");
    return true;
  };
  const previewMove = (move: KanbanMove | null) => {
    if (!move || !getPermission(move).allowed) { clearPreview(); return; }
    const item = items.current.get(move.itemId)?.ref.current;
    if (!item) return;
    const next = { move, value, height: item.getBoundingClientRect().height, gap: parseFloat(getComputedStyle(item).getPropertyValue("--ui-kanban-item-gap")) || 0 };
    const old = previewRef.current;
    if (old && Object.keys(move).every(key => move[key as keyof KanbanMove] === old.move[key as keyof KanbanMove])) return;
    previewRef.current = next;
    setPreview(next);
  };
  const getDragMove = (source: string, target: string): KanbanMove | KanbanColumnMove | null => {
    const a = decodeId(source), b = decodeId(target);
    if (!a || !b || typeof a[1] !== "string") return null;
    if (a[0] === "item" && b[0] === "surface" && typeof b[1] === "string") {
      const from = origin.current?.source === source ? origin.current.columnId : null;
      const candidate = (dropRef.current ?? previewRef.current)?.move;
      return from && candidate?.itemId === a[1] && candidate.fromColumnId === from && candidate.toColumnId === b[1] ? candidate : null;
    }
    if (a[0] !== b[0]) return null;
    if (a[0] === "column" && b.length === 2 && (b[1] === null || typeof b[1] === "string")) return { columnId: a[1], beforeColumnId: b[1] };
    if (a[0] !== "item" || b.length !== 3 || typeof b[1] !== "string" || !(b[2] === null || typeof b[2] === "string")) return null;
    const from = origin.current?.source === source ? origin.current.columnId : null;
    return from ? { itemId: a[1], fromColumnId: from, toColumnId: b[1], beforeId: b[2] } : null;
  };
  const canDrop = (source: string, target: string) => {
    const move = getDragMove(source, target);
    if (!move) return false;
    return "itemId" in move ? getPermission(move).allowed && applyKanbanMove(value, move) !== value : !readOnly && !!onColumnMove && applyKanbanColumnMove(value, move) !== value;
  };
  const onDrop = (source: string, target: string) => {
    if (origin.current?.confirmed) return;
    const move = getDragMove(source, target);
    if (move) { if ("itemId" in move) moveItem(move); else moveColumn(move); }
  };
  const context = { value, readOnly: readOnly || !onMove, canMoveColumns: !readOnly && !!onColumnMove, items, origin, getMovePermission: getPermission, moveItem, moveColumn, announce, rememberFocus, preview: preview?.value === value ? preview : null, previewMove, clearPreview, captureDrop };
  return <Context.Provider value={context}><DragDropProvider canDrop={canDrop} onDrop={onDrop}>
    <div {...props} ref={node => { root.current = node; if (typeof ref === "function") ref(node); else if (ref) ref.current = node; }} className={cn("ui-kanban", className)} data-variant={variant} data-size={size} data-readonly={context.readOnly || undefined}>
      <DragLifecycle />
      {children}
      <div className="ui-kanban__announcement" role="status" aria-live="polite" aria-atomic="true">{message}</div>
    </div>
  </DragDropProvider></Context.Provider>;
});

function DragLifecycle() {
  const { activeId } = useDragDropState();
  const context = useContextValue();
  const previous = React.useRef<string | null>(null);
  React.useLayoutEffect(() => {
    if (activeId && activeId !== previous.current) {
      const source = decodeId(activeId);
      const columnId = source?.[0] === "item" ? context.value.find(column => column.itemIds.includes(source[1]!))?.id ?? null : null;
      context.origin.current = { source: activeId, columnId };
      context.clearPreview();
      context.announce("Move started. Use Tab to choose a position, Enter to move, or Escape to cancel.");
    }
    if (!activeId && previous.current) {
      context.clearPreview(undefined, true);
      if (!context.origin.current?.confirmed) context.announce("Move ended.");
      // Native drop payloads resolve after drag end; retain the source until the next drag.
    }
    previous.current = activeId;
  }, [activeId, context]);
  return null;
}

export const KanbanBoard = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<"div">>(function KanbanBoard({ className, ...props }, ref) {
  return <div {...props} ref={ref} className={cn("ui-kanban__board", className)} />;
});

export interface KanbanColumnProps extends React.ComponentPropsWithoutRef<"section"> { value: string }
export const KanbanColumn = React.forwardRef<HTMLElement, KanbanColumnProps>(function KanbanColumn({ value, className, onDragEnter, onDragOver, onDragLeave, onDrop, onFocus, ...props }, ref) {
  const root = useContextValue(), headingId = React.useId();
  const target = React.useRef<HTMLElement | null>(null);
  const { activeId } = useDragDropState();
  const { dropProps } = useDropTarget({ id: transportId("surface", value), disabled: root.readOnly, ref: target });
  const preview = (y?: number) => {
    const source = activeId ? decodeId(activeId) : null;
    const from = root.origin.current?.columnId;
    if (source?.[0] !== "item" || typeof source[1] !== "string" || !from) return;
    const ids = root.value.find(column => column.id === value)!.itemIds.filter(id => id !== source[1]);
    const beforeId = y === undefined ? null : ids.find(id => {
      const item = root.items.current.get(id)?.ref.current;
      return item && y < item.parentElement!.getBoundingClientRect().top + item.offsetTop + item.offsetHeight / 2;
    }) ?? null;
    root.previewMove({ itemId: source[1], fromColumnId: from, toColumnId: value, beforeId });
  };
  if (!root.value.some(column => column.id === value)) throw new Error(`Unknown Kanban column: ${value}`);
  return <ColumnContext.Provider value={{ id: value, headingId }}><section {...dropProps} tabIndex={activeId ? 0 : -1} aria-labelledby={headingId} {...props} ref={node => { target.current = node; if (typeof ref === "function") ref(node); else if (ref) ref.current = node; }} data-value={value} data-drop-target={root.preview?.move.toColumnId === value || undefined} className={cn("ui-kanban__column", className)} onDragEnter={event => {
    onDragEnter?.(event);
    if (event.defaultPrevented) return;
    preview(event.clientY);
    dropProps.onDragEnter?.(event);
  }} onDragOver={event => {
    onDragOver?.(event);
    if (event.defaultPrevented) return;
    preview(event.clientY);
    dropProps.onDragOver?.(event);
  }} onDragLeave={event => {
    onDragLeave?.(event);
    dropProps.onDragLeave?.(event);
    const rect = event.currentTarget.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) root.clearPreview(value);
  }} onFocus={event => {
    onFocus?.(event);
    dropProps.onFocus?.(event);
  }} onDrop={event => {
    onDrop?.(event);
    if (event.defaultPrevented) return;
    // The native leave/end events can precede asynchronous payload resolution.
    root.captureDrop(value);
    dropProps.onDrop?.(event);
  }} /></ColumnContext.Provider>;
});

export type KanbanColumnStatus = "not-started" | "ongoing" | "pending" | "success" | "blocked";
const statusLabels: Record<KanbanColumnStatus, string> = { "not-started": "Not started", ongoing: "Ongoing", pending: "Pending", success: "Complete", blocked: "Blocked" };
export interface KanbanColumnHeaderProps extends Omit<React.ComponentPropsWithoutRef<"div">, "title"> { label: React.ReactNode; status?: KanbanColumnStatus }
export const KanbanColumnHeader = React.forwardRef<HTMLDivElement, KanbanColumnHeaderProps>(function KanbanColumnHeader({ label, status, children, className, ...props }, ref) {
  const column = useColumn();
  return <div {...props} ref={ref} className={cn("ui-kanban__header", className)}>{status && <span role="img" aria-label={statusLabels[status]} className="ui-kanban__status" data-status={status} />}<h3 id={column.headingId} className="ui-kanban__heading">{label}</h3>{children}</div>;
});

export const KanbanItems = React.forwardRef<HTMLUListElement, React.ComponentPropsWithoutRef<"ul">>(function KanbanItems({ className, children, style, ...props }, ref) {
  const column = useColumn(), root = useContextValue(), preview = root.preview;
  const move = preview?.move, isTarget = move?.toColumnId === column.id;
  const remaining = root.value.find(item => item.id === column.id)!.itemIds.filter(id => id !== move?.itemId);
  const anchor = move?.beforeId ? root.items.current.get(move.beforeId)?.ref.current : null;
  const last = root.items.current.get(remaining.at(-1) ?? "")?.ref.current;
  const offset = anchor ? kanbanPreviewOffset(root.value, move!, move!.beforeId!, preview!.height + preview!.gap) : last && move ? kanbanPreviewOffset(root.value, move, remaining.at(-1)!, preview!.height + preview!.gap) : 0;
  const top = !isTarget || !preview ? 0 : anchor ? anchor.offsetTop + offset - preview.height - preview.gap : last ? last.offsetTop + last.offsetHeight + preview.gap + offset : 0;
  return <ul aria-labelledby={column.headingId} {...props} ref={ref} className={cn("ui-kanban__items", className)} style={{ ...style, paddingBottom: isTarget && move.fromColumnId !== column.id ? preview!.height + preview!.gap : style?.paddingBottom }}>{children}{isTarget && <li aria-hidden="true" className="ui-kanban__placeholder" style={{ top, height: preview!.height }} />}</ul>;
});

export interface KanbanItemProps extends React.ComponentPropsWithoutRef<"li"> { value: string; textValue: string; pending?: boolean; disabled?: boolean }
export const KanbanItem = React.forwardRef<HTMLLIElement, KanbanItemProps>(function KanbanItem({ value, textValue, pending = false, disabled = false, draggable = true, className, children, style, onDragStart, onDragEnd, onDrag, onPointerDown, onPointerDownCapture, ...props }, ref) {
  const context = useContextValue(), column = useColumn();
  const itemRef = React.useRef<HTMLLIElement | null>(null);
  const { activeId } = useDragDropState();
  const unavailable = pending || disabled || context.readOnly;
  const canDrag = !unavailable && draggable !== false && draggable !== "false";
  const { dragProps } = useDragSource({ id: transportId("item", value), disabled: !canDrag });
  const pointerTarget = React.useRef<Element | null>(null);
  const preview = context.preview;
  const offset = preview ? kanbanPreviewOffset(context.value, preview.move, value, preview.height + preview.gap) : 0;
  if (!context.value.find(item => item.id === column.id)?.itemIds.includes(value)) throw new Error(`Kanban item ${value} does not belong to ${column.id}.`);
  React.useLayoutEffect(() => {
    context.items.current.set(value, { textValue, disabled: unavailable, ref: itemRef });
    return () => { context.items.current.delete(value); };
  }, [context.items, value, textValue, unavailable]);
  return <ItemContext.Provider value={{ id: value, textValue, disabled: !canDrag, ref: itemRef, dragProps }}><li tabIndex={-1} {...props} draggable={canDrag} ref={node => { itemRef.current = node; if (typeof ref === "function") ref(node); else if (ref) ref.current = node; }} className={cn("ui-kanban__item", className)} data-value={value} data-dragging={activeId === transportId("item", value) || undefined} data-preview-hidden={preview?.move.itemId === value || undefined} data-sort-preview={!!preview || undefined} data-pending={pending || undefined} data-disabled={disabled || undefined} aria-busy={pending || undefined} style={{ ...style, transform: offset ? `translateY(${offset}px) ${style?.transform ?? ""}` : style?.transform }} onPointerDownCapture={event => {
    pointerTarget.current = event.target as Element;
    onPointerDownCapture?.(event);
  }} onPointerDown={event => {
    onPointerDown?.(event);
    if (!event.defaultPrevented && !pointerTarget.current?.closest("[data-kanban-handle]")) dragProps.onPointerDown?.(event);
  }} onDragStart={event => {
    onDragStart?.(event);
    const target = pointerTarget.current ?? event.target as Element;
    if (!canDrag || (target.closest('button,input,textarea,select,a[href],summary,[role="button"],[role="link"],[contenteditable]:not([contenteditable="false"]),[data-no-drag]') && !target.closest('[data-kanban-handle="item"]'))) { event.preventDefault(); return; }
    if (event.defaultPrevented) return;
    dragProps.onDragStart?.(event);
  }} onDrag={event => { onDrag?.(event); if (!event.defaultPrevented) dragProps.onDrag?.(event); }} onDragEnd={event => { onDragEnd?.(event); dragProps.onDragEnd?.(event); pointerTarget.current = null; }}>{children}</li></ItemContext.Provider>;
});

type HandleProps = Omit<React.ComponentPropsWithoutRef<typeof IconButton>, "icon" | "aria-label" | "aria-labelledby"> & { "aria-label"?: string; icon?: React.ReactNode };
export const KanbanItemHandle = React.forwardRef<HTMLButtonElement, HandleProps>(function KanbanItemHandle({ icon, size = "icon-xs", variant = "ghost", className, disabled, onDragStart, ...props }, ref) {
  const item = React.useContext(ItemContext);
  if (!item) throw new Error("KanbanItemHandle must be inside KanbanItem.");
  const { dragProps } = item;
  return <IconButton {...dragProps} {...props} ref={ref} size={size} variant={variant} disabled={disabled || item.disabled} icon={icon ?? <GripVertical />} aria-label={props["aria-label"] ?? `Move ${item.textValue}`} data-kanban-handle="item" data-value={item.id} className={cn("ui-kanban__handle", className)} onDragStart={event => {
    onDragStart?.(event);
    if (event.defaultPrevented) return;
    dragProps.onDragStart?.(event);
    if (!event.defaultPrevented && item.ref.current) {
      const rect = item.ref.current.getBoundingClientRect();
      event.dataTransfer.setDragImage(item.ref.current, event.clientX - rect.left, event.clientY - rect.top);
    }
  }} children={undefined} />;
});

export const KanbanColumnHandle = React.forwardRef<HTMLButtonElement, HandleProps>(function KanbanColumnHandle({ icon, size = "icon-xs", variant = "ghost", disabled, className, ...props }, ref) {
  const context = useContextValue(), column = useColumn();
  const { dragProps } = useDragSource({ id: transportId("column", column.id), disabled: disabled || !context.canMoveColumns });
  return <IconButton {...dragProps} {...props} ref={ref} size={size} variant={variant} disabled={disabled || !context.canMoveColumns} icon={icon ?? <GripVertical />} aria-label={props["aria-label"] ?? "Move stage"} data-kanban-handle="column" data-value={column.id} className={cn("ui-kanban__handle", className)} children={undefined} />;
});

export interface KanbanDropIndicatorProps extends Omit<React.ComponentPropsWithoutRef<"div">, "children"> { beforeId?: string | null; label?: string }
export const KanbanDropIndicator = React.forwardRef<HTMLDivElement, KanbanDropIndicatorProps>(function KanbanDropIndicator({ beforeId = null, label, className, ...props }, ref) {
  const column = useColumn(), context = useContextValue();
  const { activeId } = useDragDropState();
  const source = activeId ? decodeId(activeId) : null;
  const target = React.useRef<HTMLDivElement | null>(null);
  const error = source?.[0] === "item" && typeof source[1] === "string" && context.origin.current?.columnId
    ? context.getMovePermission({ itemId: source[1], fromColumnId: context.origin.current.columnId, toColumnId: column.id, beforeId }) : null;
  const visible = source?.[0] === "item" && !context.readOnly && error?.allowed !== false;
  const { dropProps, isDropTarget } = useDropTarget({ id: transportId("item", column.id, beforeId), disabled: context.readOnly || error?.allowed === false, ref: target });
  const index = context.value.find(item => item.id === column.id)?.itemIds.indexOf(beforeId ?? "") ?? -1;
  const name = label ?? `Move to ${column.id}, ${beforeId === null ? "last position" : `position ${index + 1}`}`;
  return <li role="presentation" className="ui-kanban__drop-slot" data-active={visible || undefined}><div {...dropProps} {...props} ref={node => { target.current = node; if (typeof ref === "function") ref(node); else if (ref) ref.current = node; }} aria-label={name} aria-hidden={!visible || undefined} role="button" tabIndex={visible ? 0 : -1} className={cn("ui-kanban__drop-indicator", className)} data-drop-target={isDropTarget || undefined}><span aria-hidden="true" /></div></li>;
});

export interface KanbanColumnDropIndicatorProps extends Omit<React.ComponentPropsWithoutRef<"div">, "children"> { beforeColumnId?: string | null; label?: string }
export const KanbanColumnDropIndicator = React.forwardRef<HTMLDivElement, KanbanColumnDropIndicatorProps>(function KanbanColumnDropIndicator({ beforeColumnId = null, label = "Move stage here", className, ...props }, ref) {
  const { activeId } = useDragDropState(), context = useContextValue();
  const visible = !!activeId && decodeId(activeId)?.[0] === "column" && context.canMoveColumns;
  const target = React.useRef<HTMLDivElement | null>(null);
  const { dropProps, isDropTarget } = useDropTarget({ id: transportId("column", beforeColumnId), disabled: !context.canMoveColumns, ref: target });
  return <div className="ui-kanban__column-drop-slot" data-active={visible || undefined}><div {...dropProps} {...props} ref={node => { target.current = node; if (typeof ref === "function") ref(node); else if (ref) ref.current = node; }} aria-label={label} aria-hidden={!visible || undefined} role="button" tabIndex={visible ? 0 : -1} className={cn("ui-kanban__column-drop", className)} data-drop-target={isDropTarget || undefined} /></div>;
});
