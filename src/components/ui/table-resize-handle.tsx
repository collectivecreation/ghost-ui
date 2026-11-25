import * as React from "react";
import { ResizeGrip } from "./resize-grip";

export interface TableResizeHandleProps extends Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  "children" | "onChange" | "value"
> {
  axis: "column" | "row";
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onValueChange: (value: number) => void;
}

type ResizeSession = {
  pointerId: number | null;
  startCoordinate: number;
  startValue: number;
  value: number;
};

function finite(value: number | undefined, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function bounded(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, finite(value, min)));
}

/** Controlled resize separator. Feed emitted values to the owning layout engine. */
export const TableResizeHandle = React.forwardRef<
  HTMLButtonElement,
  TableResizeHandleProps
>(function TableResizeHandle(
  {
    axis,
    value,
    min,
    max,
    step,
    onValueChange,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerCancel,
    onLostPointerCapture,
    onKeyDown,
    onBlur,
    "aria-label": ariaLabel,
    ...props
  },
  forwardedRef,
) {
  const defaults = axis === "column"
    ? { min: 40, max: 1200, step: 8 }
    : { min: 32, max: 240, step: 8 };
  const minValue = finite(min, defaults.min);
  const rawMax = finite(max, defaults.max);
  const maxValue = Math.max(minValue, rawMax);
  const stepValue = Math.max(1, finite(step, defaults.step));
  const current = bounded(value, minValue, maxValue);
  const internalRef = React.useRef<HTMLButtonElement | null>(null);
  const sessionRef = React.useRef<ResizeSession | null>(null);
  const [resizing, setResizing] = React.useState(false);
  const controlledRef = React.useRef({ current, onValueChange });
  controlledRef.current = { current, onValueChange };

  const setRef = React.useCallback((node: HTMLButtonElement | null) => {
    internalRef.current = node;
    if (typeof forwardedRef === "function") forwardedRef(node);
    else if (forwardedRef) forwardedRef.current = node;
  }, [forwardedRef]);

  const end = React.useCallback((commit: boolean) => {
    const session = sessionRef.current;
    if (!session) return;
    sessionRef.current = null;
    setResizing(false);
    const handle = internalRef.current;
    if (session.pointerId !== null && handle?.hasPointerCapture?.(session.pointerId)) {
      handle.releasePointerCapture(session.pointerId);
    }
    if (!commit) controlledRef.current.onValueChange(session.startValue);
  }, []);

  React.useEffect(() => () => end(false), [end]);

  const update = (nextValue: number) => {
    const normalized = bounded(nextValue, minValue, maxValue);
    const session = sessionRef.current;
    if (session) session.value = normalized;
    onValueChange(normalized);
  };

  const pointerCoordinate = (event: React.PointerEvent<HTMLButtonElement>) =>
    axis === "column" ? event.clientX : event.clientY;
  const measureGuide = () => {
    const handle = internalRef.current;
    const table = handle?.closest(".ui-table-wrap");
    if (axis === "column" && handle && table) {
      handle.style.setProperty("--ui-resize-guide-size", `${Math.max(0, table.getBoundingClientRect().bottom - handle.getBoundingClientRect().top - 1)}px`);
    }
  };

  return (
    <button
      {...props}
      ref={setRef}
      type={props.type ?? "button"}
      className={["ui-table__resize-handle", props.className].filter(Boolean).join(" ")}
      data-slot="table-resize-handle"
      data-axis={axis}
      data-resizing={resizing || undefined}
      role="separator"
      aria-orientation={axis === "column" ? "vertical" : "horizontal"}
      aria-label={ariaLabel ?? (axis === "column" ? "Resize column" : "Resize row")}
      aria-valuemin={minValue}
      aria-valuemax={maxValue}
      aria-valuenow={current}
      aria-valuetext={`${current} pixels`}
      onPointerDown={(event) => {
        onPointerDown?.(event);
        if (event.defaultPrevented || event.button !== 0) return;
        event.preventDefault();
        measureGuide();
        const session: ResizeSession = {
          pointerId: event.pointerId,
          startCoordinate: pointerCoordinate(event),
          startValue: current,
          value: current,
        };
        sessionRef.current = session;
        setResizing(true);
        event.currentTarget.focus();
        event.currentTarget.setPointerCapture?.(event.pointerId);
      }}
      onPointerMove={(event) => {
        onPointerMove?.(event);
        const session = sessionRef.current;
        if (!session || session.pointerId !== event.pointerId) return;
        let delta = pointerCoordinate(event) - session.startCoordinate;
        if (axis === "column" && getComputedStyle(event.currentTarget).direction === "rtl") delta *= -1;
        update(session.startValue + delta);
      }}
      onPointerUp={(event) => {
        onPointerUp?.(event);
        if (sessionRef.current?.pointerId === event.pointerId) end(true);
      }}
      onPointerCancel={(event) => {
        onPointerCancel?.(event);
        if (sessionRef.current?.pointerId === event.pointerId) end(false);
      }}
      onLostPointerCapture={(event) => {
        onLostPointerCapture?.(event);
        if (sessionRef.current?.pointerId === event.pointerId) end(false);
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.defaultPrevented) return;
        if (event.key === "Escape") {
          event.preventDefault();
          end(false);
          return;
        }
        if (event.key === "Enter") {
          event.preventDefault();
          end(true);
          return;
        }
        if (event.key === "Home" || event.key === "End") {
          event.preventDefault();
          measureGuide();
          if (!sessionRef.current) sessionRef.current = { pointerId: null, startCoordinate: 0, startValue: current, value: current };
          setResizing(true);
          update(event.key === "Home" ? minValue : maxValue);
          return;
        }
        const increaseKey = axis === "column" ? "ArrowRight" : "ArrowDown";
        const decreaseKey = axis === "column" ? "ArrowLeft" : "ArrowUp";
        if (event.key !== increaseKey && event.key !== decreaseKey) return;
        event.preventDefault();
        measureGuide();
        const direction = event.key === increaseKey ? 1 : -1;
        const rtl = axis === "column" && getComputedStyle(event.currentTarget).direction === "rtl";
        if (!sessionRef.current) sessionRef.current = { pointerId: null, startCoordinate: 0, startValue: current, value: current };
        setResizing(true);
        update(current + direction * (rtl ? -1 : 1) * stepValue);
      }}
      onBlur={(event) => {
        onBlur?.(event);
        if (sessionRef.current?.pointerId === null) end(true);
      }}
      ><ResizeGrip axis={axis === "row" ? "horizontal" : "vertical"} state={resizing ? "active" : undefined} /></button>
  );
});
