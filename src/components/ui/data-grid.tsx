import * as React from "react";
import type { TableFeatures } from "@tanstack/react-table";
import {
  ArrowDown,
  ArrowUp,
  ChevronsUpDown,
  CircleAlert,
  Copy,
  Pencil,
  Ellipsis,
  GripVertical,
  Plus,
  SquareFunction,
} from "lucide-react";

import { Button, IconButton } from "./button";
import { Input } from "./input";
import { DropdownMenu } from "./dropdown-menu";
import { Tooltip, TooltipContent, TooltipProvider } from "./tooltip";
import "./data-grid.css";

import type {
  DataGridCellRef,
  DataGridColumn,
  DataGridProps,
  DataGridRow,
  DataGridValue,
  DataGridTableProps,
} from "./data-grid.types";
import { DataGridConvenience, DataGridTable } from "./data-grid-table";
import {
  cellKey,
  clampColumnWidth,
  selectionBetween,
  selectionEdges,
} from "./data-grid.utils";
import { DataGridResizeHandle } from "./data-grid-resize";
import { useDataGridController } from "./use-data-grid-controller";
export type * from "./data-grid.types";
export { cellKey, clampColumnWidth, selectionBetween } from "./data-grid.utils";

type Position = DataGridCellRef;
const DEFAULT_COLUMN_WIDTH = 180;
const MIN_COLUMN_WIDTH = 96;
const CELL_CONTROLS = "a,input,textarea,select,button,[contenteditable=true]";

function joinClass(...parts: Array<string | undefined | false>): string {
  return parts.filter(Boolean).join(" ");
}
function finite(value: number | undefined, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}
function readValue<T extends object>(
  row: DataGridRow<T>,
  column: DataGridColumn<T>,
): DataGridValue {
  if (column.getValue) return column.getValue(row);
  return (row.data as Record<string, unknown>)[column.id] as DataGridValue;
}
function uniqueRows<T extends object>(
  rows: readonly DataGridRow<T>[],
): DataGridRow<T>[] {
  const seen = new Set<string>();
  return rows.filter(
    (row): row is DataGridRow<T> =>
      typeof row?.id === "string" &&
      row.id.length > 0 &&
      !seen.has(row.id) &&
      (seen.add(row.id), true),
  );
}
function uniqueColumns<T extends object>(
  columns: readonly DataGridColumn<T>[],
): DataGridColumn<T>[] {
  const seen = new Set<string>();
  return columns.filter(
    (column): column is DataGridColumn<T> =>
      typeof column?.id === "string" &&
      column.id.length > 0 &&
      !seen.has(column.id) &&
      (seen.add(column.id), true),
  );
}

export interface DataGridFormulaBarProps extends Omit<
  React.ComponentPropsWithoutRef<"div">,
  "onChange"
> {
  rowLabel: React.ReactNode;
  value: React.ReactNode;
  onValueChange?: (value: string) => void;
  valueLabel?: string;
  error?: string;
}
export function DataGridFormulaBar({
  rowLabel,
  value,
  onValueChange,
  valueLabel = "Formula value",
  error,
  className,
  ...props
}: DataGridFormulaBarProps) {
  const generatedId = React.useId();
  const errorId = `${props.id ?? generatedId}-error`;
  return (
    <div
      {...props}
      className={joinClass("ui-data-grid__formula-bar", className)}
    >
      <span className="ui-data-grid__formula-row">{rowLabel}</span>
      <span className="ui-data-grid__formula-mark" aria-hidden="true">
        <SquareFunction />
      </span>
      {onValueChange ? (
        <Input
          variant="ghost"
          aria-label={valueLabel}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          value={String(value ?? "")}
          onChange={(event) => onValueChange(event.target.value)}
        />
      ) : (
        <span className="ui-data-grid__formula-value">{value}</span>
      )}
      {error ? <span id={errorId} className="ui-sr-only ui-data-grid__sr-only" role="alert">{error}</span> : null}
    </div>
  );
}

function DataGridView<T extends object = Record<string, unknown>>({
  rows: inputRows,
  columns: inputColumns,
  ariaLabel = "Data grid",
  addRowLabel = "Add row",
  addRowContent,
  emptyContent = "No rows to show.",
  rowNumbers = true,
  readOnly = false,
  rowHeight = 48,
  headerHeight = 44,
  rowHeaderWidth = 64,
  renderRowHeader,
  frozenRowId,
  showAddRow = false,
  onAddRow,
  footerCells,
  cellActions = false,
  cellActionsSide = "end",
  onActiveCellChange,
  frozenColumnId,
  minColumnWidth = MIN_COLUMN_WIDTH,
  onCellEdit: requestedCellEdit,
  onEditStateChange,
  onRowsReorder: requestedRowsReorder,
  onColumnsReorder: requestedColumnsReorder,
  onColumnResize: requestedColumnResize,
  onSelectionChange,
  onSort,
  onColumnSortChange,
  onColumnRename: requestedColumnRename,
  onColumnHide: requestedColumnHide,
  className,
  ref: forwardedRef,
  style,
  ...props
}: DataGridProps<T>) {
  const onCellEdit = readOnly ? undefined : requestedCellEdit;
  const onRowsReorder = readOnly ? undefined : requestedRowsReorder;
  const onColumnsReorder = readOnly ? undefined : requestedColumnsReorder;
  const onColumnResize = readOnly ? undefined : requestedColumnResize;
  const onColumnRename = readOnly ? undefined : requestedColumnRename;
  const onColumnHide = readOnly ? undefined : requestedColumnHide;
  const gutterWidth = Math.max(onRowsReorder ? 48 : 24, finite(rowHeaderWidth, 64));
  const headingHeight = Math.max(24, finite(headerHeight, 44));
  const bodyHeight = Math.max(24, finite(rowHeight, 48));
  const canAddRow =
    !readOnly && showAddRow && (addRowContent != null || onAddRow);
  const rows = React.useMemo(() => uniqueRows(inputRows), [inputRows]);
  const columns = React.useMemo(
    () => uniqueColumns(inputColumns),
    [inputColumns],
  );
  const gridRef = React.useRef<HTMLDivElement>(null),
    editorRef = React.useRef<HTMLInputElement>(null),
    pointerSelecting = React.useRef<{ id: number; fixed: Position; last: string; gripCell?: HTMLElement; moved?: boolean } | null>(null),
    pendingAddedRowId = React.useRef<string | null>(null);
  const pendingTouch = React.useRef<{
    id: number; x: number; y: number; position: Position; cell: HTMLElement;
    timer: ReturnType<typeof setTimeout>;
  } | null>(null);
  const lastTap = React.useRef<{ key: string; time: number } | null>(null);
  const [cellMenu, setCellMenu] = React.useState<{ position: Position; cell: HTMLElement } | null>(null);
  const [clipboardMessage, setClipboardMessage] = React.useState("");
  const clearTouch = React.useCallback(() => {
    if (pendingTouch.current) clearTimeout(pendingTouch.current.timer);
    pendingTouch.current = null;
  }, []);
  React.useImperativeHandle(forwardedRef, () => gridRef.current!, []);
  const rowIds = React.useMemo(() => rows.map((row) => row.id), [rows]),
    columnIds = React.useMemo(
      () => columns.map((column) => column.id),
      [columns],
    );
  const instanceId = React.useId();
  const formulaEnabled = rowNumbers;
  const [viewportWidth, setViewportWidth] = React.useState<number>();
  const [measuredWidths, setMeasuredWidths] = React.useState<ReadonlyMap<string, number>>(() => new Map());
  const [dropTarget, setDropTarget] = React.useState<string | null>(null);
  const [dragPoint, setDragPoint] = React.useState<{
    x: number;
    y: number;
  } | null>(null);
  React.useLayoutEffect(() => {
    const node = gridRef.current;
    if (!node) return;
    const measure = () => {
      setViewportWidth(node.clientWidth || undefined);
      const widths = new Map<string, number>();
      node.querySelectorAll<HTMLElement>(".ui-data-grid__header-cell").forEach((head) => {
        const width = head.getBoundingClientRect().width;
        if (width > 0) widths.set(head.dataset.gridColumnId!, width);
      });
      setMeasuredWidths((previous) => widths.size === previous.size && [...widths].every(([id, width]) => width === previous.get(id)) ? previous : widths);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    node.querySelectorAll(".ui-data-grid__header-cell").forEach((head) => observer.observe(head));
    return () => observer.disconnect();
  }, [columns]);
  React.useEffect(() => {
    const clearSelectionPointer = (event: PointerEvent) => {
      if (pointerSelecting.current?.id === event.pointerId) pointerSelecting.current = null;
      if (pendingTouch.current?.id === event.pointerId) clearTouch();
    };
    window.addEventListener("pointerup", clearSelectionPointer);
    window.addEventListener("pointercancel", clearSelectionPointer);
    return () => {
      window.removeEventListener("pointerup", clearSelectionPointer);
      window.removeEventListener("pointercancel", clearSelectionPointer);
      clearTouch();
    };
  }, [clearTouch]);

  const rowById = React.useMemo(() => new Map(rows.map((row) => [row.id, row])), [rows]);
  const columnById = React.useMemo(() => new Map(columns.map((column) => [column.id, column])), [columns]);
  const valueFor = React.useCallback(
    (rowId: string, columnId: string): DataGridValue => {
      const row = rowById.get(rowId),
        column = columnById.get(columnId);
      return row && column ? readValue(row, column) : undefined;
    },
    [columnById, rowById],
  );
  const copyCellValue = React.useCallback(async (value: DataGridValue) => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(value == null ? "" : String(value));
      setClipboardMessage("Cell copied.");
    } catch {
      setClipboardMessage("Could not copy this cell. Clipboard access is unavailable.");
    }
  }, []);
  const focusCell = React.useCallback((position: Position) => {
    requestAnimationFrame(() =>
      [
        ...(gridRef.current?.querySelectorAll<HTMLElement>(
          "[data-grid-row-id][data-grid-column-id]",
        ) ?? []),
      ]
        .find(
          (cell) =>
            cell.dataset.gridRowId === position.rowId &&
            cell.dataset.gridColumnId === position.columnId,
        )
        ?.focus(),
    );
  }, []);
  const controller = useDataGridController<T>({
    initial:
      rowIds[0] && columnIds[0]
        ? { rowId: rowIds[0], columnId: columnIds[0] }
        : null,
    rows,
    columns,
    onCellEdit,
    onEditStateChange,
    onRowsReorder,
    onColumnsReorder,
    onColumnResize,
    valueFor,
    focusCell,
  });
  const {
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
    dragging,
    setDragging,
    resize,
    reorder,
    moveOne,
  } = controller;
  React.useEffect(() => {
    if (editing) {
      const target =
        editorRef.current ??
        gridRef.current?.querySelector<HTMLElement>(
          "[data-grid-editor-wrap] input,[data-grid-editor-wrap] button,[data-grid-editor-wrap] textarea",
        );
      target?.focus();
    }
  }, [editing?.rowId, editing?.columnId]);
  React.useEffect(() => {
    const rowId = pendingAddedRowId.current;
    if (!rowId || !rowIds.includes(rowId)) return;
    pendingAddedRowId.current = null;
    const column = columns.find((candidate) =>
      typeof candidate.editable === "function"
        ? candidate.editable(rows.find((row) => row.id === rowId)!)
        : candidate.editable === true,
    );
    if (!column) return;
    const position = { rowId, columnId: column.id };
    setActive(position);
    setAnchor(position);
    setFocus(position);
    startEdit(position);
  }, [columns, rowIds, rows, setActive, setAnchor, setFocus, startEdit]);
  const selection = React.useMemo(
    () => selectionBetween(anchor, focus, rowIds, columnIds, valueFor),
    [anchor, columnIds, focus, rowIds, valueFor],
  );
  const activeReceipt = React.useRef<
    { key: string; value: DataGridValue } | null | undefined
  >(undefined);
  React.useEffect(() => {
    if (!onActiveCellChange) return;
    const next = active
      ? { key: cellKey(active), value: valueFor(active.rowId, active.columnId) }
      : null;
    const previous = activeReceipt.current;
    if (
      next === null
        ? previous === null
        : previous &&
          previous.key === next.key &&
          Object.is(previous.value, next.value)
    )
      return;
    activeReceipt.current = next;
    onActiveCellChange(
      active && next ? { ...active, value: next.value } : null,
    );
  }, [active, onActiveCellChange, valueFor]);
  const selectedKeys = React.useMemo(
    () => new Set(selection.cells.map(cellKey)),
    [selection.cells],
  );
  const selectionReceipt = React.useRef<string | undefined>(undefined);
  React.useEffect(() => {
    const receipt = JSON.stringify(selection);
    if (!onSelectionChange || selectionReceipt.current === receipt) return;
    selectionReceipt.current = receipt;
    onSelectionChange(selection);
  }, [onSelectionChange, selection]);
  const setFocusPosition = React.useCallback(
    (next: Position, extend: boolean) => {
      if (extend) {
        setActive(next);
        setFocus(next);
      } else {
        setActive(next);
        setAnchor(next);
        setFocus(next);
      }
      focusCell(next);
    },
    [focusCell],
  );
  const moveFromKey = React.useCallback(
    (position: Position, key: string, shiftKey: boolean, ctrlKey: boolean) => {
      let r = rowIds.indexOf(position.rowId),
        c = columnIds.indexOf(position.columnId);
      const rtl =
        gridRef.current &&
        getComputedStyle(gridRef.current).direction === "rtl";
      if (key === "ArrowLeft" && rtl) key = "ArrowRight";
      else if (key === "ArrowRight" && rtl) key = "ArrowLeft";
      if (key === "ArrowUp") r -= 1;
      if (key === "ArrowDown") r += 1;
      if (key === "ArrowLeft") c -= 1;
      if (key === "ArrowRight") c += 1;
      if (key === "Home") c = 0;
      if (key === "End") c = columnIds.length - 1;
      if (ctrlKey && key === "Home") {
        r = 0;
        c = 0;
      }
      if (ctrlKey && key === "End") {
        r = rowIds.length - 1;
        c = columnIds.length - 1;
      }
      r = Math.max(0, Math.min(rowIds.length - 1, r));
      c = Math.max(0, Math.min(columnIds.length - 1, c));
      if (rowIds[r] && columnIds[c])
        setFocusPosition(
          { rowId: rowIds[r], columnId: columnIds[c] },
          shiftKey,
        );
    },
    [columnIds, rowIds, setFocusPosition],
  );
  const requestedFrozen = React.useCallback(
    (column: DataGridColumn<T>, index: number) =>
      column.frozen ||
      frozenColumnId === column.id ||
      (!frozenColumnId &&
        !columns.some((candidate) => candidate.frozen !== undefined) &&
        index === 0),
    [columns, frozenColumnId],
  );
  const columnMinimum = React.useCallback((column: DataGridColumn<T>) => Math.max(
    1,
    finite(minColumnWidth, MIN_COLUMN_WIDTH),
    finite(column.minWidth, 0),
  ), [minColumnWidth]);
  const columnWidth = React.useCallback(
    (column: DataGridColumn<T>) =>
      clampColumnWidth(
        column.width ?? measuredWidths.get(column.id) ?? DEFAULT_COLUMN_WIDTH,
        columnMinimum(column),
        column.maxWidth,
      ),
    [measuredWidths, columnMinimum],
  );
  const pinnedWidth = columns.reduce(
    (sum, column, index) =>
      sum + (requestedFrozen(column, index) ? columnWidth(column) : 0),
    rowNumbers ? gutterWidth : 0,
  );
  const isFrozen = (column: DataGridColumn<T>, index: number) =>
    requestedFrozen(column, index) &&
    (viewportWidth === undefined ||
      viewportWidth >
        pinnedWidth + Math.max(1, finite(minColumnWidth, MIN_COLUMN_WIDTH)));
  const getFrozenEdge = (column: DataGridColumn<T>, index: number) => {
    if (!isFrozen(column, index)) return undefined;
    const side = column.frozenSide ?? "start";
    const neighborIndex = index + (side === "start" ? 1 : -1);
    const neighbor = columns[neighborIndex];
    return !neighbor || !isFrozen(neighbor, neighborIndex) ||
      (neighbor.frozenSide ?? "start") !== side ? side : undefined;
  };
  const frozenOffsets = React.useMemo(() => {
    const offsets = new Map<string, number>();
    let offset = formulaEnabled ? gutterWidth : 0;
    columns.forEach((column, index) => {
      if (isFrozen(column, index) && column.frozenSide !== "end") {
        offsets.set(column.id, offset);
        offset += columnWidth(column);
      }
    });
    offset = 0;
    [...columns].reverse().forEach((column) => {
      if (column.frozen && column.frozenSide === "end") {
        offsets.set(column.id, offset);
        offset += columnWidth(column);
      }
    });
    return offsets;
  }, [columnWidth, columns, formulaEnabled, gutterWidth, isFrozen]);
  const isCellEditable = (row: DataGridRow<T>, column: DataGridColumn<T>) =>
    !readOnly && Boolean(onCellEdit) && (typeof column.editable === "function" ? column.editable(row) : column.editable === true);
  const menuRow = cellMenu && rowById.get(cellMenu.position.rowId);
  const menuColumn = cellMenu && columnById.get(cellMenu.position.columnId);
  React.useEffect(() => {
    if (cellMenu && (!menuRow || !menuColumn || !cellMenu.cell.isConnected)) setCellMenu(null);
  }, [cellMenu, menuRow, menuColumn]);
  const selectCell = (position: Position, cell: HTMLElement, extend = false) => {
    setActive(position);
    if (!extend) setAnchor(position);
    setFocus(position);
    cell.focus({ preventScroll: true });
  };
  const openCellMenu = (position: Position, cell: HTMLElement) => {
    clearTouch();
    lastTap.current = null;
    if (!selectedKeys.has(cellKey(position))) selectCell(position, cell);
    setCellMenu({ position, cell });
  };
  const selectionStart = selection.cells[0];
  const selectionEnd = selection.cells.at(-1);
  const renderSelectionGrip = (corner: "start" | "end") => {
    const fixed = corner === "start" ? selectionEnd : selectionStart;
    const moving = corner === "start" ? selectionStart : selectionEnd;
    if (!fixed || !moving) return null;
    return <button
      type="button"
      className={`ui-data-grid__selection-grip ui-data-grid__selection-grip--${corner}`}
      aria-label={`Extend selection ${corner === "start" ? "start" : "end"}`}
      onPointerDown={(event) => {
        if (event.button !== 0 || event.isPrimary === false || pointerSelecting.current) return;
        event.preventDefault();
        event.stopPropagation();
        clearTouch();
        setAnchor(fixed);
        setFocus(moving);
        setActive(fixed);
        pointerSelecting.current = { id: event.pointerId, fixed, last: cellKey(moving), gripCell: event.currentTarget.closest<HTMLElement>("[role=gridcell]")! };
        gridRef.current?.setPointerCapture?.(event.pointerId);
      }}
      onDoubleClick={() => startEdit(moving)}
      onKeyDown={(event) => {
        const row = rowIds.indexOf(moving.rowId), column = columnIds.indexOf(moving.columnId);
        const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
        const delta = event.key === "ArrowUp" ? [-1, 0] : event.key === "ArrowDown" ? [1, 0]
          : event.key === "ArrowLeft" ? [0, rtl ? 1 : -1] : event.key === "ArrowRight" ? [0, rtl ? -1 : 1] : null;
        if (!delta) return;
        event.preventDefault();
        const next = { rowId: rowIds[Math.max(0, Math.min(rowIds.length - 1, row + delta[0]))], columnId: columnIds[Math.max(0, Math.min(columnIds.length - 1, column + delta[1]))] };
        setAnchor(fixed);
        setFocus(next);
        setActive(fixed);
        requestAnimationFrame(() => gridRef.current?.querySelector<HTMLElement>(`.ui-data-grid__selection-grip--${corner}`)?.focus({ preventScroll: true }));
      }}
    />;
  };
  const renderCell = (
    row: DataGridRow<T>,
    column: DataGridColumn<T>,
    cIndex: number,
  ) => {
    const position = { rowId: row.id, columnId: column.id },
      selected = selectedKeys.has(cellKey(position)),
      value = valueFor(row.id, column.id),
      isActive = active ? cellKey(active) === cellKey(position) : false,
      isEditing = editing ? cellKey(editing) === cellKey(position) : false,
      frozen = isFrozen(column, cIndex),
      width = columnWidth(column),
      errorId = `${instanceId}-error-${encodeURIComponent(cellKey(position))}`;
    const editable = isCellEditable(row, column);
    const aiAffected = column.isAIAffected?.(row) ?? false;
    const edges =
      selected
        ? selectionEdges(position, anchor, focus, rowIds, columnIds)
        : null;
    return (
      <div
        key={cellKey(position)}
        role="gridcell"
        tabIndex={isActive ? 0 : -1}
        aria-colindex={cIndex + (formulaEnabled ? 2 : 1)}
        data-range={edges ? "true" : undefined}
        data-edge-top={edges?.top || undefined}
        data-edge-bottom={edges?.bottom || undefined}
        data-edge-start={edges?.start || undefined}
        data-edge-end={edges?.end || undefined}
        aria-selected={selected}
        aria-readonly={
          !onCellEdit ||
          !(typeof column.editable === "function"
            ? column.editable(row)
            : column.editable === true)
        }
        data-grid-row-id={row.id}
        data-grid-column-id={column.id}
        data-selected={selected ? "true" : undefined}
        data-active={isActive ? "true" : undefined}
        data-origin={selected && anchor && cellKey(anchor) === cellKey(position) ? "true" : undefined}
        data-editing={isEditing || undefined}
        data-invalid={(isEditing && Boolean(editing?.error)) || undefined}
        aria-invalid={isEditing && editing?.error ? true : undefined}
        aria-describedby={isEditing && editing?.error ? errorId : undefined}
        aria-label={`${column.ariaLabel ?? String(column.label)}, row ${rowIds.indexOf(row.id) + 1}${aiAffected ? ", AI-assisted value" : ""}`}
        aria-description={aiAffected ? "This value was generated or accepted with AI assistance." : undefined}
        data-frozen={frozen ? "true" : undefined}
        data-frozen-side={frozen ? (column.frozenSide ?? "start") : undefined}
        data-frozen-edge={getFrozenEdge(column, cIndex)}
        data-wrap={column.wrap ? "true" : undefined}
        data-ai-affected={aiAffected ? "true" : undefined}
        className={joinClass(
          "ui-data-grid__cell",
          frozen && "ui-data-grid__cell--frozen",
          column.align && `ui-data-grid__cell--${column.align}`,
          aiAffected && "ui-data-ai-surface",
        )}
        style={{
          width: column.width === undefined ? undefined : width,
          minWidth: columnMinimum(column),
          maxWidth: Number.isFinite(column.maxWidth) ? Math.max(columnMinimum(column), column.maxWidth!) : undefined,
          ...(frozen
            ? {
                [column.frozenSide === "end"
                  ? "insetInlineEnd"
                  : "insetInlineStart"]: frozenOffsets.get(column.id) ?? 0,
              }
            : {}),
        }}
        onFocus={(event) => {
          if (event.target !== event.currentTarget) return;
          if (selected) return;
          setActive(position);
          setAnchor(position);
          setFocus(position);
        }}
        onPointerDown={(event) => {
          if (event.isPrimary === false) { clearTouch(); lastTap.current = null; return; }
          if (!event.currentTarget.contains(event.target as Node) ||
              (event.target as HTMLElement).closest(CELL_CONTROLS) ||
              event.button !== 0 || pointerSelecting.current || pendingTouch.current) return;
          const cell = event.currentTarget;
          if (event.pointerType === "touch" || event.pointerType === "pen") {
            pendingTouch.current = {
              id: event.pointerId, x: event.clientX, y: event.clientY, position, cell,
              timer: setTimeout(() => openCellMenu(position, cell), 500),
            };
            return;
          }
          event.preventDefault();
          selectCell(position, cell, event.shiftKey);
          pointerSelecting.current = { id: event.pointerId, fixed: event.shiftKey && anchor ? anchor : position, last: cellKey(position) };
          gridRef.current?.setPointerCapture?.(event.pointerId);
        }}
        onContextMenu={(event) => {
          if (!event.currentTarget.contains(event.target as Node) || (event.target as HTMLElement).closest(CELL_CONTROLS)) return;
          event.preventDefault();
          openCellMenu(position, event.currentTarget);
        }}
        onDoubleClick={(event) => {
          if (!event.currentTarget.contains(event.target as Node) || (event.target as HTMLElement).closest(CELL_CONTROLS)) return;
          startEdit(position);
        }}
      >
        {cIndex === 0 && !formulaEnabled && onRowsReorder && !isEditing ? (
          <span className="ui-data-grid__row-grip ui-motion-reveal-inline">
            <IconButton type="button" variant="ghost" size="icon-xs" aria-label={`Drag row ${rowIds.indexOf(row.id) + 1}`} draggable icon={<GripVertical />} />
          </span>
        ) : null}
        {isEditing ? (
          <span data-grid-editor-wrap className="ui-data-grid__editor-wrap">
            {column.renderEditor ? (
              column.renderEditor({
                row,
                column,
                value: editing?.draft ?? "",
                error: editing?.error,
                onChange: (value) =>
                  setEditing((current) =>
                    current
                      ? { ...current, draft: value, error: undefined }
                      : current,
                  ),
                commit: commitEdit,
                cancel: cancelEdit,
              })
            ) : (
              <Input
                ref={editorRef}
                variant="ghost"
                style={{ width: "100%", minWidth: 0 }}
                data-grid-editor="true"
                aria-label={`Edit ${column.ariaLabel ?? column.id}`}
                aria-invalid={editing?.error ? true : undefined}
                aria-describedby={editing?.error ? errorId : undefined}
                value={editing?.draft ?? ""}
                onChange={(event) =>
                  setEditing((current) =>
                    current
                      ? {
                          ...current,
                          draft: event.target.value,
                          error: undefined,
                        }
                      : current,
                  )
                }
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    commitEdit();
                  } else if (event.key === "Escape") {
                    event.preventDefault();
                    cancelEdit();
                  }
                }}
              />
            )}
            {editing?.error ? (
              <TooltipProvider>
                <Tooltip.Root>
                  <Tooltip.Trigger
                    type="button"
                    aria-label={`Invalid value: ${editing.error}`}
                    render={<button type="button" className="ui-data-grid__invalid-trigger" />}
                  >
                    <CircleAlert aria-hidden="true" />
                  </Tooltip.Trigger>
                  <TooltipContent side="top" className="ui-data-grid__invalid-tooltip">
                    {editing.error}
                  </TooltipContent>
                </Tooltip.Root>
              </TooltipProvider>
            ) : null}
            {editing?.error ? <span id={errorId} className="ui-sr-only ui-data-grid__sr-only" role="alert">{editing.error}</span> : null}
          </span>
        ) : (
          <span className="ui-data-grid__cell-value">
            {column.render
              ? column.render(value, row, column)
              : value === undefined || value === null
                ? ""
                : String(value)}
          </span>
        )}
        {selected && !editing && selectionStart && cellKey(selectionStart) === cellKey(position) ? renderSelectionGrip("start") : null}
        {selected && !editing && selectionEnd && cellKey(selectionEnd) === cellKey(position) ? renderSelectionGrip("end") : null}
        {(cellActions || (cIndex === 0 && onRowsReorder)) && !isEditing ? (
          <span className="ui-data-grid__cell-actions ui-data-grid__cell-actions--end">
            {cellActions === "buttons" ? <>
              {editable ? <IconButton type="button" variant="ghost" size="icon-xs" aria-label={`Edit ${column.ariaLabel ?? column.id}`} icon={<Pencil aria-hidden="true" />} onClick={() => startEdit(position)} /> : null}
              <IconButton type="button" variant="ghost" size="icon-xs" aria-label={`Copy ${column.ariaLabel ?? column.id}`} icon={<Copy aria-hidden="true" />} onClick={() => { void copyCellValue(value); }} />
            </> : null}
            <DropdownMenu.Root>
              <DropdownMenu.Trigger render={<IconButton type="button" variant="ghost" size="icon-xs" aria-label={`${column.ariaLabel ?? column.id} cell actions`} icon={<Ellipsis aria-hidden="true" />} />} />
              <DropdownMenu.Portal><DropdownMenu.Positioner><DropdownMenu.Popup>
                {editable ? <DropdownMenu.Item onClick={() => startEdit(position)}><Pencil aria-hidden="true" />Edit</DropdownMenu.Item> : null}
                <DropdownMenu.Item onClick={() => { void copyCellValue(value); }}><Copy aria-hidden="true" />Copy</DropdownMenu.Item>
                {onRowsReorder && !readOnly ? <>
                  <DropdownMenu.Separator />
                  <DropdownMenu.Item disabled={rowIds.indexOf(row.id) === 0} onClick={() => moveOne("row", row.id, -1)}><ArrowUp aria-hidden="true" />Move up</DropdownMenu.Item>
                  <DropdownMenu.Item disabled={rowIds.indexOf(row.id) === rowIds.length - 1} onClick={() => moveOne("row", row.id, 1)}><ArrowDown aria-hidden="true" />Move down</DropdownMenu.Item>
                </> : null}
              </DropdownMenu.Popup></DropdownMenu.Positioner></DropdownMenu.Portal>
            </DropdownMenu.Root>
          </span>
        ) : null}
      </div>
    );
  };
  const header = (column: DataGridColumn<T>, index: number) => {
    const frozen = isFrozen(column, index),
      width = columnWidth(column),
      direction = column.sortDirection,
      columnRichActions = Boolean(onColumnsReorder || onColumnRename || onColumnHide || (column.sortable && onColumnSortChange && !onSort));
    const canSort = column.sortable && Boolean(onSort || onColumnSortChange);
    const sortColumn = () => {
      if (onSort) onSort(column.id);
      else onColumnSortChange?.(column.id, direction === "ascending" ? "descending" : direction === "descending" ? "none" : "ascending");
    };
    const label = (
      <span className="ui-data-grid__label">
        {typeof column.label === "string" || typeof column.label === "number" ? (
          <span>{column.label}</span>
        ) : (
          column.label
        )}
      </span>
    );
    const sortIcon =
      direction === "ascending" ? (
        <ArrowUp aria-hidden="true" />
      ) : direction === "descending" ? (
        <ArrowDown aria-hidden="true" />
      ) : (
        <ChevronsUpDown aria-hidden="true" />
      );
    return (
      <div
        key={column.id}
        role="columnheader"
        aria-colindex={index + (formulaEnabled ? 2 : 1)}
        aria-sort={direction && direction !== "none" ? direction : undefined}
        data-grid-column-id={column.id}
        data-dragging={dragging?.axis === "column" && dragging.id === column.id ? "true" : undefined}
        data-align={column.align}
        data-frozen={frozen ? "true" : undefined}
        data-frozen-side={frozen ? (column.frozenSide ?? "start") : undefined}
        data-frozen-edge={getFrozenEdge(column, index)}
        data-drop-edge={
          dragging?.axis === "column" && dropTarget === column.id
            ? columnIds.indexOf(dragging.id) < index
              ? "end"
              : "start"
            : undefined
        }
        className={joinClass(
          "ui-data-grid__header-cell",
          frozen && "ui-data-grid__header-cell--frozen",
        )}
        style={{
          width: column.width === undefined ? undefined : width,
          minWidth: columnMinimum(column),
          maxWidth: Number.isFinite(column.maxWidth) ? Math.max(columnMinimum(column), column.maxWidth!) : undefined,
          ...(frozen
            ? {
                [column.frozenSide === "end"
                  ? "insetInlineEnd"
                  : "insetInlineStart"]: frozenOffsets.get(column.id) ?? 0,
              }
            : {}),
        }}
        onDragEnd={() => {
          setDragging(null);
          setDropTarget(null);
          setDragPoint(null);
        }}
        onClick={(event) => {
          if (!event.currentTarget.contains(event.target as Node)) return;
          if (canSort && !(event.target as HTMLElement).closest("button,a,input,select,textarea,[role=separator],[contenteditable=true]")) sortColumn();
        }}
        onDragStart={(event) => {
          if (
            !onColumnsReorder ||
            !(event.target as HTMLElement).closest("[draggable=true]")
          )
            return;
          setDragging({ axis: "column", id: column.id });
          event.dataTransfer.effectAllowed = "move";
          event.dataTransfer.setData("text/plain", column.id);
          setDragPoint({ x: event.clientX, y: event.clientY });
        }}
        onDragOver={(event) => {
          if (dragging?.axis === "column") {
            event.preventDefault();
            setDropTarget(column.id);
            setDragPoint({ x: event.clientX, y: event.clientY });
          }
        }}
        onDrop={(event) => {
          event.preventDefault();
          if (dragging?.axis === "column")
            reorder("column", dragging.id, column.id);
          setDropTarget(null);
          setDragPoint(null);
        }}
      >
        <span className="ui-data-grid__header-content">
          {label}
          <span className="ui-data-grid__column-tools">
            {onColumnsReorder ? (
              <IconButton
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label={`Drag ${column.ariaLabel ?? column.id} column`}
                draggable
                icon={<GripVertical />}
              />
            ) : null}
          {canSort ? (
            <IconButton
              type="button"
              variant="ghost"
              size="icon-xs"
              className="ui-data-grid__sort"
              aria-label={`Sort by ${column.ariaLabel ?? column.id}`}
              onClick={sortColumn}
              icon={sortIcon}
            />
          ) : null}
          {columnRichActions ? (
            <DropdownMenu.Root>
              <DropdownMenu.Trigger render={<IconButton type="button" variant="ghost" size="icon-xs" aria-label={`${column.ariaLabel ?? column.id} column actions`} icon={<Ellipsis aria-hidden="true" />} />} />
              <DropdownMenu.Portal><DropdownMenu.Positioner><DropdownMenu.Popup>
                {column.sortable && onColumnSortChange ? <>
                  <DropdownMenu.Item onClick={() => onColumnSortChange(column.id, "ascending")}>Sort ascending</DropdownMenu.Item>
                  <DropdownMenu.Item onClick={() => onColumnSortChange(column.id, "descending")}>Sort descending</DropdownMenu.Item>
                  <DropdownMenu.Item disabled={!direction || direction === "none"} onClick={() => onColumnSortChange(column.id, "none")}>Clear sort</DropdownMenu.Item>
                </> : null}
                {onColumnsReorder ? <>
                  <DropdownMenu.Item disabled={index === 0} onClick={() => moveOne("column", column.id, -1)}>Move left</DropdownMenu.Item>
                  <DropdownMenu.Item disabled={index === columns.length - 1} onClick={() => moveOne("column", column.id, 1)}>Move right</DropdownMenu.Item>
                </> : null}
                {onColumnRename ? <DropdownMenu.Item onClick={() => onColumnRename(column.id)}>Rename column</DropdownMenu.Item> : null}
                {onColumnHide ? <DropdownMenu.Item disabled={column.hideable === false} onClick={() => onColumnHide(column.id)}>Hide column</DropdownMenu.Item> : null}
              </DropdownMenu.Popup></DropdownMenu.Positioner></DropdownMenu.Portal>
            </DropdownMenu.Root>
          ) : null}
          </span>
        </span>
        {onColumnResize ? (
          <DataGridResizeHandle
            column={column}
            width={width}
            minWidth={columnMinimum(column)}
            onResize={resize}
          />
        ) : null}
      </div>
    );
  };
  return (
    <div
      {...props}
      ref={gridRef}
      role="grid"
      aria-label={props["aria-label"] ?? ariaLabel}
      aria-readonly={!onCellEdit}
      data-readonly={readOnly || undefined}
      style={
        {
          "--ui-data-grid-row-height": `${bodyHeight}px`,
          "--ui-data-grid-header-height": `${headingHeight}px`,
          "--ui-data-grid-row-number-width": `${gutterWidth}px`,
          "--ui-data-grid-first-column-width": `${columns[0] ? columnWidth(columns[0]) : gutterWidth}px`,
          gridTemplateColumns: [
            ...(rowNumbers ? [`${gutterWidth}px`] : []),
            ...columns.map((column, index) => column.width !== undefined || editing?.columnId === column.id
              ? `${columnWidth(column)}px`
              : column.widthMode === "fill" || (index === 0 && column.widthMode !== "fit")
                ? `minmax(max-content, ${Number.isFinite(column.maxWidth) ? `${Math.max(columnMinimum(column), column.maxWidth!)}px` : "1fr"})`
                : "max-content"),
          ].join(" "),
          ...style,
        } as React.CSSProperties
      }
      aria-rowcount={
        rows.length +
        1 +
        (rows.length === 0 ? 1 : 0) +
        (canAddRow ? 1 : 0) +
        (footerCells ? 1 : 0)
      }
      aria-colcount={columns.length + (formulaEnabled ? 1 : 0)}
      data-row-numbers={formulaEnabled ? "true" : "false"}
      data-pin-suspended={
        viewportWidth !== undefined &&
        viewportWidth <= pinnedWidth + minColumnWidth
          ? "true"
          : undefined
      }
      className={joinClass("ui-data-grid", className)}
      onPointerMove={(event) => {
        props.onPointerMove?.(event);
        if (event.defaultPrevented || !event.currentTarget.contains(event.target as Node)) return;
        const touch = pendingTouch.current;
        if (touch?.id === event.pointerId && Math.hypot(event.clientX - touch.x, event.clientY - touch.y) > 8) {
          clearTouch();
          lastTap.current = null;
        }
        const gesture = pointerSelecting.current;
        if (gesture?.id !== event.pointerId) return;
        const target = document.elementFromPoint(event.clientX, event.clientY)
          ?.closest<HTMLElement>("[role=gridcell][data-grid-row-id][data-grid-column-id]");
        if (!target || target.closest("[role=grid]") !== gridRef.current) return;
        const next = { rowId: target.dataset.gridRowId!, columnId: target.dataset.gridColumnId! };
        if (gesture.last === cellKey(next)) return;
        gesture.last = cellKey(next);
        gesture.moved = true;
        lastTap.current = null;
        setFocus(next);
      }}
      onPointerUp={(event) => {
        props.onPointerUp?.(event);
        const touch = pendingTouch.current;
        if (touch?.id === event.pointerId) {
          clearTouch();
          if (!event.defaultPrevented && Math.hypot(event.clientX - touch.x, event.clientY - touch.y) <= 8) {
            const key = cellKey(touch.position), time = Date.now();
            const doubleTap = lastTap.current?.key === key && time - lastTap.current.time <= 300;
            lastTap.current = doubleTap ? null : { key, time };
            selectCell(touch.position, touch.cell);
            if (doubleTap) startEdit(touch.position);
          } else lastTap.current = null;
        }
        const gesture = pointerSelecting.current;
        if (gesture?.id === event.pointerId) {
          if (!event.defaultPrevented && gesture.gripCell && !gesture.moved && lastTap.current?.key === gesture.last && Date.now() - lastTap.current.time <= 300) {
            const cell = gesture.gripCell;
            lastTap.current = null;
            startEdit({ rowId: cell.dataset.gridRowId!, columnId: cell.dataset.gridColumnId! });
          }
          pointerSelecting.current = null;
          if (gridRef.current?.hasPointerCapture?.(event.pointerId)) gridRef.current.releasePointerCapture(event.pointerId);
        }
      }}
      onPointerCancel={(event) => {
        props.onPointerCancel?.(event);
        if (pendingTouch.current?.id === event.pointerId) clearTouch();
        lastTap.current = null;
        if (pointerSelecting.current?.id === event.pointerId) {
          pointerSelecting.current = null;
          if (gridRef.current?.hasPointerCapture?.(event.pointerId)) gridRef.current.releasePointerCapture(event.pointerId);
        }
      }}
      onKeyDown={(event) => {
        props.onKeyDown?.(event);
        if (!event.currentTarget.contains(event.target as Node)) return;
        if (event.defaultPrevented) return;
        if (event.key === "Escape" && dragging) {
          setDragging(null);
          setDropTarget(null);
          setDragPoint(null);
          return;
        }
        if (
          (event.target as HTMLElement).closest(
            "[data-grid-editor],a,input,textarea,select,button,[contenteditable=true],[data-grid-resize]",
          )
        )
          return;
        if (!active) return;
        if (event.key === "ContextMenu" || (event.key === "F10" && event.shiftKey)) {
          const cell = (event.target as HTMLElement).closest<HTMLElement>("[role=gridcell][data-grid-row-id][data-grid-column-id]");
          if (cell) { event.preventDefault(); openCellMenu(active, cell); }
          return;
        }
        if (
          [
            "ArrowUp",
            "ArrowDown",
            "ArrowLeft",
            "ArrowRight",
            "Home",
            "End",
          ].includes(event.key)
        ) {
          event.preventDefault();
          moveFromKey(
            active,
            event.key,
            event.shiftKey,
            event.ctrlKey || event.metaKey,
          );
          return;
        }
        if ((event.key === "Enter" || event.key === "F2") && !editing) {
          event.preventDefault();
          startEdit(active);
        }
      }}
    >
      <div role="row" className="ui-data-grid__row ui-data-grid__header-row">
        {formulaEnabled ? (
          <div
            role="columnheader"
            aria-label="Row number"
            className="ui-data-grid__row-number-cell ui-data-grid__row-number-cell--header"
          />
        ) : null}
        {columns.map(header)}
      </div>
      {rows.map((row, rIndex) => (
        <div
          key={row.id}
          role="row"
          aria-rowindex={rIndex + 2}
          data-grid-row-id={row.id}
          data-frozen-row={frozenRowId === row.id || undefined}
          data-drop-edge={
            dragging?.axis === "row" && dropTarget === row.id
              ? rowIds.indexOf(dragging.id) < rIndex
                ? "bottom"
                : "top"
              : undefined
          }
          style={
            frozenRowId === row.id
              ? { position: "sticky", top: headingHeight, zIndex: 5 }
              : undefined
          }
          className={joinClass(
            "ui-data-grid__row",
            dragging?.axis === "row" &&
              dragging.id === row.id &&
              "ui-data-grid__row--dragging",
          )}
          data-dragging={dragging?.axis === "row" && dragging.id === row.id ? "true" : undefined}
          onDragEnd={() => {
            setDragging(null);
            setDropTarget(null);
            setDragPoint(null);
          }}
          onDragStart={(event) => {
            if (
              !onRowsReorder ||
              !(event.target as HTMLElement).closest("[draggable=true]")
            )
              return;
            setDragging({ axis: "row", id: row.id });
            event.dataTransfer.effectAllowed = "move";
            event.dataTransfer.setData("text/plain", row.id);
            setDragPoint({ x: event.clientX, y: event.clientY });
          }}
          onDragOver={(event) => {
            if (dragging?.axis === "row") {
              event.preventDefault();
              setDropTarget(row.id);
              setDragPoint({ x: event.clientX, y: event.clientY });
            }
          }}
          onDrop={(event) => {
            event.preventDefault();
            if (dragging?.axis === "row") reorder("row", dragging.id, row.id);
            setDropTarget(null);
            setDragPoint(null);
          }}
        >
          {formulaEnabled ? (
            <div role="rowheader" aria-label={`Row ${rIndex + 1}`} aria-colindex={1} className="ui-data-grid__row-number-cell">
              <span className="ui-data-grid__row-number">{renderRowHeader?.(row, rIndex) ?? rIndex + 1}</span>
              {onRowsReorder ? (
                <span className="ui-data-grid__row-grip ui-motion-reveal-inline">
                  <IconButton type="button" variant="ghost" size="icon-xs" aria-label={`Drag row ${rIndex + 1}`} draggable icon={<GripVertical />} />
                </span>
              ) : null}
            </div>
          ) : null}
          {columns.map((column, cIndex) => renderCell(row, column, cIndex))}
        </div>
      ))}
      {rows.length === 0 ? (
        <div role="row" className="ui-data-grid__row">
          <div
            role="gridcell"
            aria-colspan={Math.max(1, columns.length + (rowNumbers ? 1 : 0))}
            className="ui-data-grid__empty"
          >
            {emptyContent}
          </div>
        </div>
      ) : null}
      {canAddRow ? (
        <div
          role="row"
          aria-rowindex={rows.length + 2 + (rows.length === 0 ? 1 : 0)}
          className="ui-data-grid__row ui-data-grid__add-row"
          aria-label="Add row"
        >
          {rowNumbers && addRowContent != null ? (
            <div
              role="gridcell"
              aria-colindex={1}
              className="ui-data-grid__row-number-cell"
            >
              <Plus aria-hidden="true" />
            </div>
          ) : null}
          {addRowContent != null ? (
            columns.map((column, index) => (
              <div
                key={column.id}
                role="gridcell"
                aria-colindex={index + (rowNumbers ? 2 : 1)}
                className="ui-data-grid__cell"
              >
                {index === 0 ? addRowContent : null}
              </div>
            ))
          ) : (
            <div
              role="gridcell"
              aria-colindex={1}
              className="ui-data-grid__add-cell"
              aria-colspan={Math.max(1, columns.length + (rowNumbers ? 1 : 0))}
            >
              <Button
                type="button"
                data-slot="data-grid-add-row"
                className="ui-data-grid__add-trigger"
                style={{ width: viewportWidth }}
                variant="ghost"
                size="sm"
                onClick={() => {
                  const rowId = onAddRow?.();
                  if (rowId) pendingAddedRowId.current = rowId;
                }}
              >
                <span aria-hidden="true" className="ui-data-grid__row-number-cell"><Plus /></span>
                <span className="ui-data-grid__add-label">{addRowLabel}</span>
              </Button>
            </div>
          )}
        </div>
      ) : null}
      {footerCells ? (
        <div role="row" aria-label="Column summaries" aria-rowindex={rows.length + 2 + (rows.length === 0 ? 1 : 0) + (canAddRow ? 1 : 0)} className="ui-data-grid__row ui-data-grid__footer-row">
          {rowNumbers ? <div role="gridcell" aria-colindex={1} className="ui-data-grid__row-number-cell" /> : null}
          {columns.map((column, index) => {
            const frozen = isFrozen(column, index);
            return <div key={column.id} role="gridcell" aria-colindex={index + (rowNumbers ? 2 : 1)} className={joinClass("ui-data-grid__cell", "ui-data-grid__footer-cell", frozen && "ui-data-grid__cell--frozen")} data-frozen={frozen ? "true" : undefined} data-frozen-side={frozen ? (column.frozenSide ?? "start") : undefined} data-frozen-edge={getFrozenEdge(column, index)} style={frozen ? { [column.frozenSide === "end" ? "insetInlineEnd" : "insetInlineStart"]: frozenOffsets.get(column.id) ?? 0 } : undefined}>{footerCells[column.id]}</div>;
          })}
        </div>
      ) : null}
      <DropdownMenu.Root open={cellMenu !== null} onOpenChange={(open) => { if (!open) setCellMenu(null); }}>
        {cellMenu ? <DropdownMenu.Portal><DropdownMenu.Positioner anchor={cellMenu.cell}>
          <DropdownMenu.Popup aria-label="Cell actions" finalFocus={() => cellMenu.cell}>
            {menuRow && menuColumn && isCellEditable(menuRow, menuColumn) ?
              <DropdownMenu.Item onClick={() => { startEdit(cellMenu.position); setCellMenu(null); }}><Pencil aria-hidden="true" />Edit</DropdownMenu.Item> : null}
            <DropdownMenu.Item onClick={() => { void copyCellValue(valueFor(cellMenu.position.rowId, cellMenu.position.columnId)); setCellMenu(null); }}><Copy aria-hidden="true" />Copy</DropdownMenu.Item>
          </DropdownMenu.Popup>
        </DropdownMenu.Positioner></DropdownMenu.Portal> : null}
      </DropdownMenu.Root>
      <span className="ui-sr-only ui-data-grid__sr-only" role="status" aria-live="polite">{clipboardMessage}</span>
      {dragging && dragPoint ? (
        <div
          aria-hidden="true"
          className="ui-data-grid__drag-preview"
          style={{
            position: "fixed",
            left: dragPoint.x + 12,
            top: dragPoint.y + 12,
          }}
        >
          <GripVertical />
          {dragging.axis === "column"
            ? columns.find((column) => column.id === dragging.id)?.label
            : (columns[0]?.render?.(
                valueFor(dragging.id, columns[0].id),
                rows.find((row) => row.id === dragging.id)!,
                columns[0],
              ) ??
              String(valueFor(dragging.id, columns[0]?.id ?? "") ?? "Row"))}
        </div>
      ) : null}
    </div>
  );
}

function DataGridRoot<TFeatures extends TableFeatures, T extends object>(
  props: DataGridTableProps<TFeatures, T>,
): React.ReactNode;
function DataGridRoot<T extends object = Record<string, unknown>>(
  props: DataGridProps<T>,
): React.ReactNode;
function DataGridRoot<TFeatures extends TableFeatures, T extends object>(
  props: DataGridProps<T> | DataGridTableProps<TFeatures, T>,
) {
  const render = (view: DataGridProps<T>) => <DataGridView {...view} />;
  return "table" in props && props.table ? (
    <DataGridTable {...props} render={render} />
  ) : (
    <DataGridConvenience {...(props as DataGridProps<T>)} render={render} />
  );
}

export const DataGrid = Object.assign(DataGridRoot, {
  Root: DataGridRoot,
  FormulaBar: DataGridFormulaBar,
});
