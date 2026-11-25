import * as React from "react";
import { ResizeGrip } from "./resize-grip";
import type {
  DataGridColumn,
  DataGridColumnResizeChange,
} from "./data-grid.types";
import { clampColumnWidth } from "./data-grid.utils";
type ResizeState = {
  pointerId: number | null;
  startX: number;
  startWidth: number;
  width: number;
};

export function DataGridResizeHandle<T extends object>({
  column,
  width,
  minWidth,
  onResize,
}: {
  column: DataGridColumn<T>;
  width: number;
  minWidth: number;
  onResize: (change: DataGridColumnResizeChange) => void;
}) {
  const id = column.id;
  const handleRef = React.useRef<HTMLButtonElement | null>(null);
  const stateRef = React.useRef<ResizeState | null>(null);
  const [state, setState] = React.useState<ResizeState | null>(null);
  const maxWidth =
    column.maxWidth !== undefined && Number.isFinite(column.maxWidth)
      ? Math.max(minWidth, column.maxWidth)
      : undefined;
  const start = clampColumnWidth(width, minWidth, maxWidth);
  const finish = React.useCallback(
    (commit: boolean) => {
      const current = stateRef.current;
      if (!current) return;
      const resultWidth = commit ? current.width : current.startWidth;
      stateRef.current = null;
      if (
        current.pointerId !== null &&
        handleRef.current?.hasPointerCapture?.(current.pointerId)
      )
        handleRef.current.releasePointerCapture(current.pointerId);
      setState(null);
      onResize({
        columnId: id,
        width: resultWidth,
        previousWidth: commit ? current.startWidth : current.width,
        committed: commit,
      });
    },
    [id, onResize],
  );
  React.useEffect(() => {
    const current = stateRef.current;
    if (!current) return;
    const move = (event: PointerEvent) => {
      if (current.pointerId !== event.pointerId || !stateRef.current) return;
      const next = clampColumnWidth(
        current.startWidth +
          (event.clientX - current.startX) *
            (getComputedStyle(handleRef.current!).direction === "rtl" ? -1 : 1),
        minWidth,
        maxWidth,
      );
      current.width = next;
      setState({ ...current });
      onResize({
        columnId: id,
        width: next,
        previousWidth: current.startWidth,
        committed: false,
      });
    };
    const up = (event: PointerEvent) => {
      if (event.pointerId === current.pointerId) finish(true);
    };
    const cancel = (event: PointerEvent) => {
      if (event.pointerId === current.pointerId) finish(false);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
    };
  }, [finish, id, maxWidth, minWidth, onResize, state]);
  const currentWidth = state?.width ?? start;
  const measureGuide = () => {
    const handle = handleRef.current;
    const grid = handle?.closest(".ui-data-grid");
    if (handle && grid) handle.style.setProperty("--ui-resize-guide-size", `${Math.max(0, grid.getBoundingClientRect().bottom - handle.getBoundingClientRect().top - 1)}px`);
  };
  return (
    <button
      ref={handleRef}
      type="button"
      className="ui-data-grid__resize"
      data-grid-resize="true"
      data-resizing={state ? "true" : undefined}
      aria-label={`Resize ${column.ariaLabel ?? column.id} column`}
      aria-valuemin={minWidth}
      aria-valuemax={maxWidth}
      aria-valuenow={Math.round(currentWidth)}
      role="separator"
      aria-orientation="vertical"
      tabIndex={0}
      onBlur={() => finish(true)}
      onLostPointerCapture={() => finish(true)}
      onPointerDown={(event) => {
        event.preventDefault();
        measureGuide();
        event.currentTarget.focus();
        const next = {
          pointerId: event.pointerId,
          startX: event.clientX,
          startWidth: start,
          width: start,
        };
        stateRef.current = next;
        setState(next);
        handleRef.current?.setPointerCapture?.(event.pointerId);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          finish(false);
          return;
        }
        if (event.key === "Enter") {
          event.preventDefault();
          finish(true);
          return;
        }
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        measureGuide();
        event.preventDefault();
        const current = stateRef.current ?? {
          pointerId: null,
          startX: 0,
          startWidth: start,
          width: currentWidth,
        };
        const next = clampColumnWidth(
          current.width +
            (event.key === "ArrowLeft" ? -8 : 8) *
              (getComputedStyle(event.currentTarget).direction === "rtl"
                ? -1
                : 1),
          minWidth,
          maxWidth,
        );
        current.width = next;
        stateRef.current = current;
        setState({ ...current });
        onResize({
          columnId: id,
          width: next,
          previousWidth: current.startWidth,
          committed: false,
        });
      }}
    >
      <ResizeGrip state={state ? "active" : undefined} />
    </button>
  );
}
