import type { ChartMark, MarkRenderContext, MarkScene, SceneLabel, SceneNode } from "@tanstack/charts";
import { mapChartMark } from "../../../../../../src/components/ui/internal/chart-mark";

type PointLabelOptions<T> = {
  x: (datum: T) => number;
  y: (datum: T) => number;
  radius?: number | ((datum: T) => number);
  points?: readonly T[];
  priority?: (datum: T) => number;
  clearance?: number;
};

const offsets = [[8,-8],[8,8],[-8,-8],[-8,8],[0,-14],[0,14],[14,0],[-14,0],[18,-14],[18,14],[-18,-14],[-18,14]] as const;

function bounds(label: SceneLabel, context: MarkRenderContext) {
  const measure = context.layout.measureText;
  const typography = context.layout.typography;
  const options = { fontSize: label.fontSize ?? 12, fontWeight: label.fontWeight ?? 400, fontFamily: typography?.fontFamily ?? "sans-serif", fontStyle: typography?.fontStyle ?? "normal", fontStretch: typography?.fontStretch ?? "normal", letterSpacing: typography?.letterSpacing ?? 0, direction: typography?.direction ?? "ltr", locale: typography?.locale, fontScale: typography?.fontScale ?? 1, anchor: label.anchor ?? "middle", baseline: label.baseline ?? "middle" };
  const measured = measure?.(label.text, options);
  const width = measured?.width ?? label.text.length * options.fontSize * 0.58;
  const height = measured?.height ?? options.fontSize;
  const left = label.x + (measured?.x ?? (options.anchor === "start" ? 0 : options.anchor === "end" ? -width : -width / 2));
  const top = label.y + (measured?.y ?? -height / 2);
  // SVG font boxes can exceed both Canvas ink bounds and one em; reserve a text line.
  const em = options.fontSize * options.fontScale;
  const emTop = label.y - (options.baseline === "middle" ? em / 2 : options.baseline === "hanging" ? 0 : em * 0.8);
  return { left, top: Math.min(top, emTop - em * .25), right: left + width, bottom: Math.max(top + height, emTop + em * 1.25) };
}

const overlaps = (a: ReturnType<typeof bounds>, b: ReturnType<typeof bounds>) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

function sceneLabels(nodes: readonly SceneNode[]): SceneLabel[] {
  const labels: SceneLabel[] = [];
  for (const node of nodes) {
    if (node.kind === "group") labels.push(...sceneLabels(node.children));
    else if (node.kind === "label") labels.push(node);
  }
  return labels;
}

function place<T>(scene: MarkScene<T>, rows: readonly T[], options: PointLabelOptions<T>, context: MarkRenderContext): MarkScene<T> {
  const labels: SceneLabel[] = [];
  const source = sceneLabels(scene.nodes);
  const points = (options.points ?? rows).map(datum => ({ datum, x: context.scales.x!.map(options.x(datum)), y: context.scales.y!.map(options.y(datum)), r: typeof options.radius === "function" ? options.radius(datum) : options.radius ?? 5 }));
  const ranked = source.map((label, index) => ({ label, datum: scene.points?.[index]?.datum ?? rows[index], index })).sort((a, b) => (options.priority?.(b.datum as T) ?? 0) - (options.priority?.(a.datum as T) ?? 0) || a.index - b.index);
  const accepted: ReturnType<typeof bounds>[] = [];
  const clearance = options.clearance ?? 3;
  for (const { label, datum } of ranked) {
    const point = points.find(item => item.datum === datum);
    if (!point) continue;
    let chosen: SceneLabel | undefined;
    for (const [dx, dy] of offsets) {
      const candidate = { ...label, x: point.x + dx, y: point.y + dy, anchor: dx > 0 ? "start" as const : dx < 0 ? "end" as const : "middle" as const };
      const box = bounds(candidate, context);
      if (box.left < context.chart.x || box.top < context.chart.y || box.right > context.chart.x + context.chart.width || box.bottom > context.chart.y + context.chart.height) continue;
      if (accepted.some(other => overlaps({ left: box.left-clearance, top: box.top-clearance, right: box.right+clearance, bottom: box.bottom+clearance }, other))) continue;
      if (points.some(other => other !== point && Math.hypot(Math.max(box.left-other.x, 0, other.x-box.right), Math.max(box.top-other.y, 0, other.y-box.bottom)) < other.r + clearance)) continue;
      if (Math.hypot(Math.max(box.left-point.x, 0, point.x-box.right), Math.max(box.top-point.y, 0, point.y-box.bottom)) < point.r + clearance) continue;
      chosen = candidate;
      accepted.push(box);
      break;
    }
    if (chosen) labels.push(chosen);
  }
  const byKey = new Map(labels.map(label => [label.key, label]));
  const mapNodes = (nodes: readonly SceneNode[]): SceneNode[] => {
    const result: SceneNode[] = [];
    for (const node of nodes) {
      if (node.kind === "group") result.push({ ...node, children: mapNodes(node.children) });
      else if (node.kind !== "label") result.push(node);
      else {
        const replacement = byKey.get(node.key);
        if (replacement) result.push(replacement);
      }
    }
    return result;
  };
  return { ...scene, nodes: mapNodes(scene.nodes) };
}

export function collisionAwareLabels<T>(mark: ChartMark<T>, rows: readonly T[], options: PointLabelOptions<T>): ChartMark<T> {
  const mapped = mapChartMark(mark, (scene, _authored, context) => place(scene as MarkScene<T>, rows, options, context));
  return {
    ...mapped,
    initialize(context) {
      const initialized = mapped.initialize(context);
      return {
        ...initialized,
        layoutLabels: () => [],
        ...(initialized.resolveLayout ? { resolveLayout(layoutContext) {
          const resolved = initialized.resolveLayout!(layoutContext);
          return { ...resolved, layoutLabels: () => [] };
        } } : {}),
      };
    },
  } as ChartMark<T>;
}
