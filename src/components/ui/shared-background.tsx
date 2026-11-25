"use client";

import "./foundation.css";
import * as React from "react";
import "./shared-background.css";

export interface SharedBackgroundProps extends React.HTMLAttributes<HTMLElement> {
  /** Semantic container for rows. Use li children under ul/ol. */
  as?: "div" | "ul" | "ol";
  orientation?: "vertical" | "horizontal";
  /** Surface follows hover/focus; line falls back to selection; line-combined retains selection alongside a hover/focus line. */
  presentation?: "surface" | "line" | "line-combined";
  /** Surface color owned by this primitive. */
  surface?: "card" | "secondary" | "secondary-hover";
  /** Horizontal bleed of the surface past each row, in px. */
  inset?: number;
  /** Resolve interactive rows among descendants instead of direct children. */
  targetSelector?: string;
}

type RowRect = { top: number; left: number; height: number; width: number; rtl: boolean; initial: boolean };
const ROW = "[data-ui-shared-background-row]";
const DISABLED = "[data-disabled], [disabled], [aria-disabled='true']";

/** Measured feedback layers retain row semantics and selection in their callers. */
export const SharedBackground = React.forwardRef<HTMLElement, SharedBackgroundProps>(function SharedBackground({
  as = "div", orientation = "vertical", presentation = "surface",
  surface = "card",
  inset = orientation === "horizontal" ? 0 : 12,
  targetSelector,
  className, children, style: callerStyle, onMouseOver, onMouseLeave, onFocus, onBlur, onScroll, ...rest
}, forwardedRef) {
  const containerRef = React.useRef<HTMLElement | null>(null);
  const activeRef = React.useRef<Element | null>(null);
  const hoveredRef = React.useRef<Element | null>(null);
  const focusedRef = React.useRef<Element | null>(null);
  const [pill, setPill] = React.useState<RowRect | null>(null);
  const [selectedLine, setSelectedLine] = React.useState<RowRect | null>(null);

  const eligible = React.useCallback((row: Element | null) => {
    const container = containerRef.current;
    return row && container && container.contains(row) &&
      (targetSelector ? row.matches(targetSelector) : row.parentElement === container) &&
      !row.matches(DISABLED) && (targetSelector || !row.querySelector(DISABLED)) ? row : null;
  }, [targetSelector]);
  const rowFrom = React.useCallback((target: EventTarget | null) =>
    target instanceof Element
      ? eligible(target.closest(targetSelector ?? ROW))
      : null, [eligible, targetSelector]);

  const measure = React.useCallback((row: Element | null, setRect: React.Dispatch<React.SetStateAction<RowRect | null>>) => {
    const container = containerRef.current;
    if (!container || !row) { setRect(null); return; }
    const parent = container.getBoundingClientRect();
    const rect = row.getBoundingClientRect();
    const next = {
      top: rect.top - parent.top + container.scrollTop,
      left: rect.left - parent.left + container.scrollLeft,
      height: rect.height, width: rect.width,
      rtl: getComputedStyle(container).direction === "rtl",
    };
    if (!Number.isFinite(next.top) || !Number.isFinite(next.left) || next.height <= 0 || next.width <= 0) { setRect(null); return; }
    setRect(previous => previous && Object.keys(next).every(key => previous[key as keyof typeof next] === next[key as keyof typeof next]) ? previous : { ...next, initial: previous === null });
  }, []);

  const refresh = React.useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    let row = eligible(activeRef.current);
    if (presentation === "line") {
      const selected = rowsIn(container, targetSelector).find(child => child.matches("[data-active]") || child.querySelector("[data-active]")) ?? null;
      row = eligible(focusedRef.current) ?? eligible(hoveredRef.current) ?? eligible(selected);
      activeRef.current = row;
      measure(row, setPill);
      setSelectedLine(null);
      return;
    }
    if (presentation === "line-combined") {
      const selected = rowsIn(container, targetSelector).find(child => child.matches("[data-active]") || child.querySelector("[data-active]")) ?? null;
      row = eligible(hoveredRef.current) ?? eligible(focusedRef.current);
      activeRef.current = row;
      measure(row, setPill);
      measure(eligible(selected), setSelectedLine);
      return;
    }
    row = eligible(hoveredRef.current) ?? eligible(focusedRef.current);
    activeRef.current = row;
    measure(row, setPill);
    setSelectedLine(null);
  }, [eligible, measure, presentation, targetSelector]);

  React.useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    refresh();
    let frame = 0;
    let rowsDirty = false;
    const schedule = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (rowsDirty) { rowsDirty = false; observeRows(); }
        refresh();
      });
    };
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule);
    const observeRows = () => {
      resize?.disconnect(); resize?.observe(container);
      for (const child of rowsIn(container, targetSelector)) resize?.observe(child);
    };
    observeRows();
    const mutations = new MutationObserver((records) => {
      if (records.every(record => record.target instanceof Element && record.target.matches(".ui-shared-background__pill, .ui-shared-background__line"))) return;
      rowsDirty ||= records.some(record => {
        if (record.type !== "childList") return record.target !== container;
        if (record.target === container) return true;
        return !!targetSelector && [...record.addedNodes, ...record.removedNodes].some(node =>
          node instanceof Element && (node.matches(targetSelector) || node.querySelector(targetSelector)),
        );
      });
      schedule();
    });
    mutations.observe(container, { childList: true, subtree: true, attributes: true });
    container.addEventListener("scroll", schedule, true);
    window.addEventListener("resize", schedule);
    document.fonts?.addEventListener("loadingdone", schedule);
    return () => {
      cancelAnimationFrame(frame);
      resize?.disconnect(); mutations.disconnect(); container.removeEventListener("scroll", schedule, true);
      window.removeEventListener("resize", schedule); document.fonts?.removeEventListener("loadingdone", schedule);
    };
  }, [refresh, targetSelector]);

  const rows = React.Children.toArray(children).filter(React.isValidElement).map((child, index) => {
    const element = child as React.ReactElement;
    return React.cloneElement(element, { key: element.key ?? `row-${index}`, ...({ "data-ui-shared-background-row": "" } as Record<string, string>) });
  });
  const style: React.CSSProperties = !pill ? { opacity: 0 } : presentation === "line" || presentation === "line-combined" ? {
    transform: orientation === "horizontal"
      ? `translate(${pill.left}px, ${pill.top + pill.height - 1}px)`
      : `translate(${pill.left + (pill.rtl ? 0 : pill.width - 1)}px, ${pill.top}px)`,
    width: orientation === "horizontal" ? pill.width : undefined,
    height: orientation === "vertical" ? pill.height : undefined,
    transition: pill.initial ? "none" : undefined,
  } : {
    transform: orientation === "horizontal" || targetSelector ? `translate(${pill.left}px, ${pill.top}px)` : `translateY(${pill.top}px)`,
    height: pill.height, width: orientation === "horizontal" || targetSelector ? pill.width + inset * 2 : undefined,
    top: orientation === "horizontal" ? 0 : undefined, left: -inset,
    right: orientation === "horizontal" ? undefined : -inset,
    transition: pill.initial ? "none" : undefined,
  };
  const selectedLineStyle: React.CSSProperties = !selectedLine ? { opacity: 0 } : {
    transform: orientation === "horizontal"
      ? `translate(${selectedLine.left}px, ${selectedLine.top + selectedLine.height - 1}px)`
      : `translate(${selectedLine.left + (selectedLine.rtl ? 0 : selectedLine.width - 1)}px, ${selectedLine.top}px)`,
    width: orientation === "horizontal" ? selectedLine.width : undefined,
    height: orientation === "vertical" ? selectedLine.height : undefined,
    transition: selectedLine.initial ? "none" : undefined,
  };

  return React.createElement(as, {
    ...rest,
    ref: (node: HTMLElement | null) => {
      containerRef.current = node;
      if (typeof forwardedRef === "function") forwardedRef(node); else if (forwardedRef) forwardedRef.current = node;
    },
    className: ["ui-shared-background", className].filter(Boolean).join(" "),
    style: {
      ...callerStyle,
      ...(pill ? { "--ui-shared-background-target-height": `${pill.height}px` } : {}),
    } as React.CSSProperties,
    "data-orientation": orientation, "data-presentation": presentation, "data-surface": surface,
    onMouseOver: (event: React.MouseEvent<HTMLElement>) => {
      if (event.target !== event.currentTarget) {
        hoveredRef.current = rowFrom(event.target); activeRef.current = hoveredRef.current;
      }
      refresh(); onMouseOver?.(event);
    },
    onMouseLeave: (event: React.MouseEvent<HTMLElement>) => {
      hoveredRef.current = null; activeRef.current = null; refresh(); onMouseLeave?.(event);
    },
    onFocus: (event: React.FocusEvent<HTMLElement>) => {
      focusedRef.current = rowFrom(event.target); activeRef.current = focusedRef.current;
      if (presentation !== "line") hoveredRef.current = null;
      refresh(); onFocus?.(event);
    },
    onBlur: (event: React.FocusEvent<HTMLElement>) => {
      if (!(event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget))) {
        focusedRef.current = null; activeRef.current = null; refresh();
      }
      onBlur?.(event);
    },
    onScroll,
  }, <><div aria-hidden="true" className="ui-shared-background__pill" data-visible={pill ? "" : undefined} style={style} />{presentation === "line-combined" && <div aria-hidden="true" className="ui-shared-background__line" data-visible={selectedLine ? "" : undefined} style={selectedLineStyle} />}{rows}</>);
});

function rowsIn(container: HTMLElement, selector?: string): Element[] {
  if (selector) return [...container.querySelectorAll(selector)];
  return [...container.children].filter((child) => child.matches(ROW));
}
