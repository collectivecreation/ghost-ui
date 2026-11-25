import type { ChartTooltipPlacement, ChartValue, DomChartDefinition, SceneNode } from "@tanstack/charts";
import { resolveChartTooltipPlacement, type TooltipBounds, type TooltipSize } from "@tanstack/charts/tooltip/model";
import { portal, type ChartTooltipPortalExtension } from "@tanstack/charts/tooltip/portal";

export type Obstacle = TooltipBounds & { weight: number };
type Position = { x: number; y: number };
const placements: readonly ChartTooltipPlacement[] = ["top", "bottom", "right", "left"];

/** A short arrow is truthful only when the anchor projects onto its straight edge. */
export function tooltipArrow(anchor: Position, bounds: TooltipBounds) {
  const width = bounds.right - bounds.left, height = bounds.bottom - bounds.top;
  const x = anchor.x - bounds.left, y = anchor.y - bounds.top;
  const insetX = Math.min(20, width / 2), insetY = Math.min(20, height / 2);
  const candidates = [
    { side: "left", distance: bounds.left - anchor.x, aligned: y >= insetY && y <= height - insetY },
    { side: "right", distance: anchor.x - bounds.right, aligned: y >= insetY && y <= height - insetY },
    { side: "top", distance: bounds.top - anchor.y, aligned: x >= insetX && x <= width - insetX },
    { side: "bottom", distance: anchor.y - bounds.bottom, aligned: x >= insetX && x <= width - insetX },
  ].filter(item => item.distance > 0 && item.aligned).sort((a, b) => a.distance - b.distance);
  return candidates.length ? { side: candidates[0]!.side, x, y } : undefined;
}

/** Conservative painted bounds, in scene coordinates. No DOM/renderer-specific queries. */
export function chartObstacles(nodes: readonly SceneNode[]): Obstacle[] {
  const result: Obstacle[] = [];
  const add = (left: number, top: number, right: number, bottom: number, weight: number, clip?: TooltipBounds) => {
    if (![left, top, right, bottom].every(Number.isFinite)) return;
    if (clip) { left = Math.max(left, clip.left); top = Math.max(top, clip.top); right = Math.min(right, clip.right); bottom = Math.min(bottom, clip.bottom); }
    if (right > left && bottom > top) result.push({ left, top, right, bottom, weight });
  };
  const visit = (nodes: readonly SceneNode[], x = 0, y = 0, clip?: TooltipBounds) => {
    for (const node of nodes) {
      if (node.key === "axes" || node.key === "grid" || node.style?.opacity === 0) continue;
      if (node.kind === "group") {
        if (node.focus) continue;
        const dx = x + (node.translateX ?? 0), dy = y + (node.translateY ?? 0);
        const own = node.clip ? { left: dx + node.clip.x, top: dy + node.clip.y, right: dx + node.clip.x + node.clip.width, bottom: dy + node.clip.y + node.clip.height } : clip;
        const bounds = own && clip ? { left: Math.max(own.left, clip.left), top: Math.max(own.top, clip.top), right: Math.min(own.right, clip.right), bottom: Math.min(own.bottom, clip.bottom) } : own;
        visit(node.children, dx, dy, bounds); continue;
      }
      const pad = Math.max(1, (node.style?.strokeWidth ?? 1) / 2);
      if (node.kind === "dot") {
        const r = Math.max(4, node.radius); add(x + node.x - r, y + node.y - r, x + node.x + r, y + node.y + r, 4, clip);
      } else if (node.kind === "rect") {
        add(x + node.x, y + node.y, x + node.x + node.width, y + node.y + node.height, 1, clip);
      } else if (node.kind === "label") {
        const h = node.fontSize ?? 12, w = node.text.length * h * 0.6;
        const left = x + node.x - (node.anchor === "end" ? w : node.anchor === "middle" ? w / 2 : 0);
        add(left, y + node.y - h, left + w, y + node.y + 3, 0.5, clip);
      } else if (node.kind === "area") {
        const points = node.polygons?.flat(2) ?? node.points;
        let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
        for (const point of points) {
          if (!point.every(Number.isFinite)) continue;
          left = Math.min(left, point[0]); top = Math.min(top, point[1]);
          right = Math.max(right, point[0]); bottom = Math.max(bottom, point[1]);
        }
        add(x + left, y + top, x + right, y + bottom, 0.5, clip);
      } else {
        const points = node.kind === "rule" ? [[node.x1, node.y1], [node.x2, node.y2]] : node.points;
        for (let i = 1; i < points.length; i++) {
          const a = points[i - 1]!, b = points[i]!;
          add(x + Math.min(a[0], b[0]) - pad, y + Math.min(a[1], b[1]) - pad, x + Math.max(a[0], b[0]) + pad, y + Math.max(a[1], b[1]) + pad, 0.3, clip);
        }
      }
    }
  };
  visit(nodes); return result;
}

function overlap(a: TooltipBounds, b: TooltipBounds) {
  return Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
}

/** Rank nearby, aligned native placements. The body moves; the arrow never lies. */
export function chooseTooltipPlacement(anchor: Position, size: TooltipSize, boundary: TooltipBounds, obstacles: readonly Obstacle[], offset = 10, previous?: ChartTooltipPlacement) {
  if (![anchor.x, anchor.y, size.width, size.height, boundary.left, boundary.top, boundary.right, boundary.bottom].every(Number.isFinite)
    || size.width <= 0 || size.height <= 0 || !obstacles.length) return undefined;
  const gap = Number.isFinite(offset) ? Math.max(0, offset) : 10;
  const candidates = placements.flatMap(placement => {
    const vertical = placement === "top" || placement === "bottom";
    const length = vertical ? size.width : size.height;
    const shift = Math.max(0, length / 2 - 20);
    // Leave room for labels placed around crowded points.
    return [gap, gap + 24].flatMap(candidateOffset => [0, -shift, shift].map(crossOffset => ({ placement, offset: candidateOffset, crossOffset, vertical })));
  });
  const focus = { left: anchor.x - 7, top: anchor.y - 7, right: anchor.x + 7, bottom: anchor.y + 7 };
  return candidates.map(candidate => {
    const position = resolveChartTooltipPlacement({ x: anchor.x + (candidate.vertical ? candidate.crossOffset : 0), y: anchor.y + (candidate.vertical ? 0 : candidate.crossOffset) }, size, boundary, candidate.placement, candidate.offset);
    const rect = { left: position.left, top: position.top, right: position.left + size.width, bottom: position.top + size.height };
    const covered = obstacles.reduce((sum, obstacle) => sum + overlap(rect, obstacle) * obstacle.weight, 0);
    const distance = Math.hypot(rect.left + size.width / 2 - anchor.x, rect.top + size.height / 2 - anchor.y);
    const score = (overlap(rect, focus) ? 1e8 : 0) + (tooltipArrow(anchor, rect) ? 0 : 1e7) + (covered > 0 ? 1e4 : 0) + covered + distance * 0.25 + (candidate.placement === previous ? -400 : 0);
    return { ...candidate, ...position, score, covered };
  }).sort((a, b) => a.score - b.score)[0];
}

const dataPortal: ChartTooltipPortalExtension = {
  ...portal,
  id: "ghost-data-portal",
  create(context, options) {
    const native = portal.create(context, options);
    const view = context.container.ownerDocument.defaultView;
    let previous: ChartTooltipPlacement | undefined;
    let positioned = false;
    let listening = false;
    const size = view?.ResizeObserver ? new view.ResizeObserver(context.schedulePosition) : undefined;
    size?.observe(context.element);
    size?.observe(context.container);
    const listen = (active: boolean) => {
      if (!view || listening === active) return;
      listening = active;
      if (active) {
        view.addEventListener("scroll", context.schedulePosition, { capture: true, passive: true });
        view.addEventListener("resize", context.schedulePosition, { passive: true });
        view.visualViewport?.addEventListener("resize", context.schedulePosition, { passive: true });
        view.visualViewport?.addEventListener("scroll", context.schedulePosition, { passive: true });
      } else {
        view.removeEventListener("scroll", context.schedulePosition, true);
        view.removeEventListener("resize", context.schedulePosition);
        view.visualViewport?.removeEventListener("resize", context.schedulePosition);
        view.visualViewport?.removeEventListener("scroll", context.schedulePosition);
      }
    };
    return {
      ...native,
      position(next) {
        listen(true);
        const { scene, surface } = next, plot = surface.element.getBoundingClientRect();
        const viewport = view?.visualViewport;
        if (!scene.width || !scene.height || !plot.width || !plot.height || !view) return native.position(next);
        const sx = plot.width / scene.width, sy = plot.height / scene.height;
        const obstacles = chartObstacles(scene.nodes).map(o => ({ ...o, left: plot.left + o.left * sx, right: plot.left + o.right * sx, top: plot.top + o.top * sy, bottom: plot.top + o.bottom * sy }));
        const boundary = { left: viewport?.offsetLeft ?? 0, top: viewport?.offsetTop ?? 0, right: (viewport?.offsetLeft ?? 0) + (viewport?.width || view.innerWidth), bottom: (viewport?.offsetTop ?? 0) + (viewport?.height || view.innerHeight) };
        const anchor = { x: plot.left + next.anchor.x * sx, y: plot.top + next.anchor.y * sy };
        if (anchor.x < boundary.left || anchor.x > boundary.right || anchor.y < boundary.top || anchor.y > boundary.bottom) return native.position(next);
        const choice = chooseTooltipPlacement(anchor, { width: context.element.offsetWidth, height: context.element.offsetHeight }, boundary, obstacles, next.offset, previous);
        if (choice) previous = choice.placement;
        // Shift only the body's cross-axis alignment. Native portal/viewport behavior
        // stays intact; the arrow still uses the unchanged actual primary point.
        const shown = native.position(choice ? { ...next, placement: choice.placement, offset: choice.offset,
          anchor: { x: next.anchor.x + (choice.vertical ? choice.crossOffset / sx : 0), y: next.anchor.y + (choice.vertical ? 0 : choice.crossOffset / sy) },
        } : next);
        if (choice && shown && !positioned) {
          // Commit the first measured body immediately; later points may glide.
          context.element.getBoundingClientRect();
          context.element.dataset.uiChartPositioned = "true";
          positioned = true;
        }
        return shown;
      },
      hide() { previous = undefined; positioned = false; delete context.element.dataset.uiChartPositioned; listen(false); native.hide(); },
      destroy() { delete context.element.dataset.uiChartPositioned; listen(false); size?.disconnect(); native.destroy(); },
    };
  },
};

export function avoidChartData<TDatum, TX extends ChartValue, TY extends ChartValue>(definition: DomChartDefinition<TDatum, TX, TY>): DomChartDefinition<TDatum, TX, TY> {
  const input = definition.tooltip;
  if (!input) return definition;
  const options = "use" in input ? input : { use: input };
  // Authored placement and third-party portal policies are deliberate escape routes.
  if (options.placement && options.placement !== "auto") return definition;
  if (options.portal && ("use" in options.portal ? options.portal.use : options.portal) !== portal) return definition;
  return { ...definition, tooltip: { ...options, portal: dataPortal } };
}
