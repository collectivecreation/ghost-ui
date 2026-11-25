import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Badge } from "@/components/ui/badge";
import { PopoverArrowShape } from "@/components/ui/internal/popover-arrow";

const edgeInset = 0;

export function nativeXTickCenter(svg: SVGSVGElement) {
  const labels = Array.from(svg.querySelectorAll<SVGTextElement>('text[data-ts-key^="x-tick-label:"]'));
  const centers = labels.flatMap(label => {
    try { const bounds = label.getBBox(); return Number.isFinite(bounds.y) && bounds.height > 0 ? [bounds.y + bounds.height / 2] : []; }
    catch { return []; }
  });
  return centers.length ? centers.reduce((sum, value) => sum + value, 0) / centers.length : null;
}

export function clampAxisBadgeBodyX(sourceX: number, chartWidth: number, bodyWidth: number, inset = edgeInset) {
  const safeInset = Math.max(0, Math.min(inset, chartWidth / 2));
  const width = Math.max(0, Number.isFinite(bodyWidth) ? bodyWidth : 0);
  const available = Math.max(0, chartWidth - safeInset * 2);
  const fittedWidth = Math.min(width, available);
  return Math.max(safeInset, Math.min(chartWidth - safeInset - fittedWidth, sourceX - fittedWidth / 2));
}

/** A measured caller overlay; sourceX stays native while only the body shifts at the edges. */
export function AxisBadge({ label, sourceX, chartWidth, centerY }: {
  label: string | null;
  sourceX: number;
  chartWidth: number;
  centerY: number;
}) {
  const body = useRef<HTMLSpanElement>(null);
  const [bodySize, setBodySize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const element = body.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const bounds = element.getBoundingClientRect();
      const next = { width: bounds.width, height: bounds.height };
      setBodySize(current => current.width === next.width && current.height === next.height ? current : next);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [Boolean(label), chartWidth > 0]);

  if (label === null || !Number.isFinite(sourceX) || !Number.isFinite(centerY) || chartWidth <= 0) return null;
  const maxWidth = Math.max(0, chartWidth - Math.min(edgeInset, chartWidth / 2) * 2);
  const left = clampAxisBadgeBodyX(sourceX, chartWidth, bodySize.width);
  const tipWidth = Math.max(0, Math.min(20, sourceX * 2, (chartWidth - sourceX) * 2));
  const tipX = Math.max(0, Math.min(chartWidth - tipWidth, sourceX - tipWidth / 2));
  const bodyTop = centerY - bodySize.height / 2;
  return <span aria-hidden="true" style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
    <span ref={body} style={{ position: "absolute", display: "flex", left, top: centerY, maxWidth, transform: "translateY(-50%)", visibility: bodySize.width ? "visible" : "hidden" }}>
      <Badge size="sm" variant="outline" style={{ maxWidth: "100%", whiteSpace: "normal", overflowWrap: "anywhere", boxSizing: "border-box", background: "var(--popover)" }}>{label}</Badge>
    </span>
    <span className="ui-chart-tooltip-arrow chart-axis-badge-arrow" style={{ position: "absolute", display: bodySize.width ? "flex" : "none", left: tipX, top: bodyTop - 9, width: tipWidth, height: 10, color: "var(--popover)", "--chart-badge-arrow-scale": tipWidth / 20 } as CSSProperties}>
      <PopoverArrowShape />
    </span>
  </span>;
}
