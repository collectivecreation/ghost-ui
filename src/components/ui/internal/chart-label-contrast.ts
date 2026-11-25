import { useCallback, useEffect, useRef } from "react";
import type { ChartRenderContext } from "@tanstack/charts";

type RGBA = readonly [number, number, number, number];
type Context = Pick<ChartRenderContext, "svg" | "scene">;
const authoredFills = new WeakMap<SVGElement, { value: string; priority: string; applied: string }>();

export function over(foreground: RGBA, background: RGBA): RGBA {
  const alpha = foreground[3] + background[3] * (1 - foreground[3]);
  const channel = (index: 0 | 1 | 2) => (foreground[index] * foreground[3] + background[index] * background[3] * (1 - foreground[3])) / alpha;
  return alpha ? [channel(0), channel(1), channel(2), alpha] : [0, 0, 0, 0];
}

function luminance(color: RGBA) {
  return color.slice(0, 3).reduce((sum, channel, index) => {
    const value = channel / 255;
    return sum + (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4) * [0.2126, 0.7152, 0.0722][index]!;
  }, 0);
}

export function contrastRatio(first: RGBA, second: RGBA) {
  const a = luminance(first), b = luminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/** Plain text polarity from perceived lightness; this visual boundary is not a WCAG ratio claim. */
export function labelPaint(background: RGBA, authored: RGBA) {
  const y = luminance(background);
  const lightness = y > 216 / 24389 ? 116 * Math.cbrt(y) - 16 : (24389 / 27) * y;
  const lightText = lightness < 65;
  const authoredY = luminance(over(authored, background));
  const keepAuthored = lightText ? authoredY >= 0.9 : authoredY <= 0.02;
  return { fill: keepAuthored ? null : lightText ? "#fff" : "#000" };
}

/** Read browser-resolved CSS colors, including theme variables, color-mix and OKLCH. */
function colorReader(document: Document) {
  const canvas = document.createElement("canvas"); canvas.width = canvas.height = 1;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  const cache = new Map<string, RGBA>();
  return (paint: string): RGBA | null => {
    if (!context || !paint || paint === "none" || paint.startsWith("url(")) return null;
    if (cache.has(paint)) return cache.get(paint)!;
    context.clearRect(0, 0, 1, 1);
    context.fillStyle = "rgba(0,0,0,0)"; context.fillStyle = paint;
    context.fillRect(0, 0, 1, 1);
    const pixel = context.getImageData(0, 0, 1, 1).data;
    const result: RGBA = [pixel[0]!, pixel[1]!, pixel[2]!, pixel[3]! / 255];
    cache.set(paint, result);
    return result;
  };
}

const fraction = (value: string | null | undefined, fallback: number) => value == null || value.trim() === "" ? fallback : value.endsWith("%") ? Number.parseFloat(value) / 100 : Number.parseFloat(value);

/** Sample the native SVG gradient at the label, without changing its paint or scale. */
function filledColor(svg: SVGSVGElement, shape: SVGGeometryElement, point: DOMPoint, paint: string, read: ReturnType<typeof colorReader>): RGBA | null {
  if (!paint.startsWith("url(")) return read(paint);
  const id = paint.match(/#([^"')\s]+)["']?\)$/)?.[1];
  const gradient = Array.from(svg.querySelectorAll("linearGradient, radialGradient")).find(node => node.id === id);
  if (!gradient || gradient.hasAttribute("gradientTransform") || gradient.getAttribute("gradientUnits") === "userSpaceOnUse") return null;
  const bounds = shape.getBBox();
  if (!bounds.width || !bounds.height) return null;
  const x = (point.x - bounds.x) / bounds.width, y = (point.y - bounds.y) / bounds.height;
  const coordinate = (name: string, fallback: number) => fraction(gradient.getAttribute(name), fallback);
  let position: number;
  if (gradient.localName === "linearGradient") {
    const x1 = coordinate("x1", 0), y1 = coordinate("y1", 0);
    const dx = coordinate("x2", 1) - x1, dy = coordinate("y2", 0) - y1;
    position = (dx * dx + dy * dy) ? ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy) : 1;
  } else {
    const cx = coordinate("cx", 0.5), cy = coordinate("cy", 0.5), radius = coordinate("r", 0.5);
    const fx = coordinate("fx", cx), fy = coordinate("fy", cy);
    const dx = x - fx, dy = y - fy, a = dx * dx + dy * dy;
    const b = 2 * (dx * (fx - cx) + dy * (fy - cy)), c = (fx - cx) ** 2 + (fy - cy) ** 2 - radius ** 2;
    const distance = a ? (-b + Math.sqrt(Math.max(0, b * b - 4 * a * c))) / (2 * a) : Infinity;
    position = distance > 0 ? 1 / distance : 1;
  }
  position = Math.max(0, Math.min(1, position));
  const win = svg.ownerDocument.defaultView!;
  const stops = Array.from(gradient.querySelectorAll("stop")).flatMap(stop => {
    const style = win.getComputedStyle(stop), color = read(style.stopColor);
    const opacity = fraction(style.stopOpacity, 1);
    return color ? [{ offset: Math.max(0, Math.min(1, fraction(stop.getAttribute("offset"), 0))), color: [color[0], color[1], color[2], color[3] * opacity] as RGBA }] : [];
  });
  if (!stops.length) return null;
  const upper = stops.findIndex(stop => stop.offset >= position);
  if (upper === 0) return stops[0]!.color;
  if (upper < 0) return stops[stops.length - 1]!.color;
  const from = stops[upper - 1]!, to = stops[upper]!;
  const amount = (position - from.offset) / (to.offset - from.offset || 1), alpha = from.color[3] * (1 - amount) + to.color[3] * amount;
  const channel = (index: 0 | 1 | 2) => alpha ? (from.color[index] * from.color[3] * (1 - amount) + to.color[index] * to.color[3] * amount) / alpha : 0;
  return [channel(0), channel(1), channel(2), alpha];
}

export function clearLabelContrast(svg: SVGSVGElement) {
  for (const label of svg.querySelectorAll<SVGElement>('[data-chart-contrast="auto"]')) {
    const authored = authoredFills.get(label);
    // Keep a later caller/native edit; restore only the paint this helper applied.
    if (authored && label.style.fill === authored.applied) {
      if (authored.value) label.style.setProperty("fill", authored.value, authored.priority);
      else label.style.removeProperty("fill");
    }
    authoredFills.delete(label); delete label.dataset.chartContrast;
  }
}

/** Only data text inside rendered SVG fills changes; axes and outside labels keep their paint. */
export function updateLabelContrast({ svg, scene }: Context) {
  const win = svg.ownerDocument.defaultView;
  if (!win) return false;
  clearLabelContrast(svg);
  const elements = new Map(Array.from(svg.querySelectorAll<SVGGraphicsElement>("[data-ts-key]")).map(element => [element.getAttribute("data-ts-key"), element]));
  const shapes: SVGGeometryElement[] = [];
  const labels: { element: SVGGraphicsElement; x: number; y: number }[] = [];
  const visit = (nodes: typeof scene.nodes) => nodes.forEach(node => {
    if (node.kind === "group") { if (!node.focus) visit(node.children); return; }
    const element = elements.get(node.key);
    if (!element) return;
    if (node.kind === "rect" || node.kind === "area" || node.kind === "dot") shapes.push(element as SVGGeometryElement);
    if (node.kind === "label" && !element.closest(".ts-chart__axes, .ts-chart__grid, .ts-chart__legend")) labels.push({ element, x: node.x, y: node.y });
  });
  visit(scene.nodes);
  if (!labels.length || !shapes.length) return false;
  const read = colorReader(svg.ownerDocument);
  const styles = new Map<Element, CSSStyleDeclaration>();
  const style = (element: Element) => {
    if (!styles.has(element)) styles.set(element, win.getComputedStyle(element));
    return styles.get(element)!;
  };
  const opacity = (shape: Element) => {
    let value = 1;
    for (let node: Element | null = shape; node && node !== svg; node = node.parentElement) {
      const paint = style(node);
      if (paint.visibility === "hidden" || paint.display === "none") return 0;
      value *= fraction(paint.opacity, 1);
    }
    return value;
  };
  let backdrop: RGBA = [0, 0, 0, 0];
  for (let parent = svg.parentElement; parent && backdrop[3] < 1; parent = parent.parentElement) {
    const color = read(style(parent).backgroundColor);
    if (color) backdrop = over(backdrop, color);
  }
  backdrop = over(backdrop, [255, 255, 255, 1]);
  const background = svg.querySelector('[data-ts-key="background"]');
  const backgroundColor = background && read(style(background).fill);
  if (backgroundColor) backdrop = over(backgroundColor, backdrop);
  for (const { element, x, y } of labels) {
    const matrix = element.getCTM();
    if (!matrix) continue;
    const anchor = svg.createSVGPoint(); anchor.x = x; anchor.y = y;
    const screen = anchor.matrixTransform(matrix);
    let surface = backdrop, inside = false;
    for (const shape of shapes) {
      // Only geometry painted before this label forms its background.
      if (!(shape.compareDocumentPosition(element) & 4)) continue;
      const transform = shape.getCTM();
      if (!transform) continue;
      let point: DOMPoint;
      try { point = screen.matrixTransform(transform.inverse()); }
      catch { continue; }
      if (!shape.isPointInFill?.(point)) continue;
      const fill = filledColor(svg, shape, point, style(shape).fill, read);
      if (!fill) continue;
      const alpha = fill[3] * fraction(style(shape).fillOpacity, 1) * opacity(shape);
      if (alpha <= 0) continue;
      surface = over([fill[0], fill[1], fill[2], alpha], surface); inside = true;
    }
    const text = read(style(element).fill);
    if (!inside || !text) continue;
    const paint = labelPaint(surface, text);
    if (paint.fill) {
      const value = element.style.fill, priority = element.style.getPropertyPriority("fill");
      element.style.fill = paint.fill; element.dataset.chartContrast = "auto";
      authoredFills.set(element, { value, priority, applied: element.style.fill });
    }
  }
  return true;
}

export function useChartLabelContrast(enabled = true) {
  const current = useRef<Context | null>(null);
  const observer = useRef<MutationObserver | null>(null);
  useEffect(() => () => { observer.current?.disconnect(); if (current.current) clearLabelContrast(current.current.svg); current.current = null; }, []);
  const bind = useCallback((context: Context | null) => {
    observer.current?.disconnect();
    if (current.current && (current.current.svg !== context?.svg || !enabled)) clearLabelContrast(current.current.svg);
    current.current = context;
    if (!context || !enabled) return;
    const Observer = context.svg.ownerDocument.defaultView?.MutationObserver;
    const refresh = () => {
      const latest = current.current;
      if (!latest) return;
      // Native focus reconciliation may replace SVG attributes. Reapply after it,
      // while disconnected so our own paint writes cannot trigger another pass.
      observer.current?.disconnect();
      if (!updateLabelContrast(latest)) return;
      observer.current?.observe(latest.svg, { subtree: true, childList: true, attributes: true, attributeFilter: ["fill", "fill-opacity", "style", "opacity", "transform", "d", "x", "y", "cx", "cy", "r", "width", "height", "stop-color", "stop-opacity"] });
      for (let parent = latest.svg.parentElement; parent; parent = parent.parentElement) {
        observer.current?.observe(parent, { attributes: true, attributeFilter: ["class", "style", "data-theme", "data-ui-theme"] });
      }
    };
    observer.current = Observer ? new Observer(refresh) : null;
    refresh();
  }, [enabled]);
  // The native host does not redraw for callback-only changes. Apply this
  // appearance setting to the last surface even when its scene stays unchanged.
  useEffect(() => { bind(current.current); }, [bind]);
  return bind;
}
