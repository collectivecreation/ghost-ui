import type { ChartColorLegend, ChartGradient, ChartSpec, SceneNode } from "@tanstack/charts";
import { mapChartMark } from "../../../../../../src/components/ui/internal/chart-mark";
import { colors, modelColors } from "./shared";

/** Light category fills keep dark labels legible without changing their hue identity. */
export const lightColors = colors.map(color => `color-mix(in srgb, ${color} 28%, var(--background-primary))`);

/** Keep native legend paint and hit bounds together while reserving plot breathing room. */
export function legendGap(legend: ChartColorLegend, gap = 14): ChartColorLegend {
  return {
    ...legend,
    height: (itemCount, context) => legend.height(itemCount, context) + gap,
    render: context => {
      const bounds = { ...context.bounds, y: context.bounds.y + gap, height: Math.max(0, context.bounds.height - gap) };
      return legend.render({ ...context, bounds });
    },
    ...(legend.control ? { control: context => {
      const bounds = { ...context.bounds, y: context.bounds.y + gap, height: Math.max(0, context.bounds.height - gap) };
      const control = legend.control!({ ...context, bounds });
      return { ...control, bounds };
    } } : {}),
  };
}

type Edge = "top" | "bottom" | "left" | "right" | "both";
type Paint = "value-x" | "value-y" | "both-x" | "source-x";
const categoricalColors = [...colors, ...modelColors];
const gradientId = (edge: Edge, color: string) => `subtle-${edge}-${categoricalColors.indexOf(color)}`;

/** Native gradients stay local to each definition and inherit the chart's palette. */
export function subtleGradients(paint: Paint, palette: readonly string[] = categoricalColors): ChartGradient[] {
  const edges: Edge[] = paint === "value-y" ? ["top", "bottom"] : paint === "both-x" ? ["both"] : paint === "source-x" ? ["left"] : ["left", "right"];
  return palette.flatMap(color => edges.map(edge => ({
    id: gradientId(edge, color),
    x1: 0, y1: 0, x2: edge === "top" || edge === "bottom" ? 0 : 1, y2: edge === "top" || edge === "bottom" ? 1 : 0,
    stops: edge === "both"
      ? [{ offset: 0, color, opacity: 0.32 }, { offset: 0.5, color, opacity: 0.06 }, { offset: 1, color, opacity: 0.32 }]
      : [{ offset: 0, color, opacity: paint === "source-x" ? 0.16 : edge === "top" || edge === "left" ? 0.32 : 0.04 }, { offset: 1, color, opacity: paint === "source-x" ? 0.035 : edge === "top" || edge === "left" ? 0.04 : 0.32 }],
  })));
}

/** Paint the native rectangles/flows; no new scale, datum or interaction point. */
export function subtleFill<TMark extends ChartSpec["marks"][number]>(mark: TMark, paint: Paint): TMark {
  return mapChartMark(mark, scene => {
    const visit = (nodes: readonly SceneNode[]): SceneNode[] => nodes.flatMap(node => {
      if (node.kind === "group") return [{ ...node, children: visit(node.children) }];
      if (paint === "source-x" && node.kind === "polyline" && node.style?.stroke && categoricalColors.includes(node.style.stroke)) {
        const color = node.style.stroke;
        const source = node.points[0];
        const halfWidth = (node.style.strokeWidth ?? 1) / 2;
        return [
          { ...node, style: { ...node.style, stroke: `url(#${gradientId("left", color)})`, strokeOpacity: 1 } },
          ...(source ? [{ kind: "rule" as const, key: `${node.key}:source-cap`, pointOwner: node.interaction?.point ?? node.pointOwner, pointOwners: node.interaction?.points ?? node.pointOwners, x1: source[0], y1: source[1] - halfWidth, x2: source[0], y2: source[1] + halfWidth, style: { stroke: color, strokeWidth: 1.25 } }] : []),
        ];
      }
      if (node.kind === "area" && node.style?.fill && categoricalColors.includes(node.style.fill) && paint !== "source-x") {
        const color = node.style.fill;
        const edge: Edge = paint === "value-y" ? "top" : paint === "both-x" ? "both" : "left";
        return [{ ...node, style: { ...node.style, fill: `url(#${gradientId(edge, color)})`, fillOpacity: 1 } }];
      }
      if (node.kind !== "rect" || node.width <= 0 || node.height <= 0 || !node.style?.fill || !categoricalColors.includes(node.style.fill)) return [node];
      const color = node.style.fill;
      const owner = node.interaction?.point ?? node.pointOwner;
      const edge: Edge = paint === "source-x" ? "left" : paint === "both-x" ? "both"
        : paint === "value-y" ? (owner && owner.y > node.y + node.height / 2 ? "bottom" : "top")
        : owner && owner.x < node.x + node.width / 2 ? "left" : "right";
      const cap = (side: Edge): SceneNode => ({
        kind: "rule", key: `${node.key}:edge-${side}`, pointOwner: owner, pointOwners: node.interaction?.points ?? node.pointOwners,
        x1: side === "right" ? node.x + node.width : node.x,
        x2: side === "top" || side === "bottom" ? node.x + node.width : side === "right" ? node.x + node.width : node.x,
        y1: side === "bottom" ? node.y + node.height : node.y,
        y2: side === "left" || side === "right" ? node.y + node.height : side === "bottom" ? node.y + node.height : node.y,
        style: { stroke: color, strokeWidth: 1 },
      });
      const body = { ...node, style: { ...node.style, fill: `url(#${gradientId(edge, color)})`, fillOpacity: 1, stroke: "none" } };
      return paint === "source-x" ? [body] : [body, ...(edge === "both" ? [cap("left"), cap("right")] : [cap(edge)])];
    });
    return { ...scene, nodes: visit(scene.nodes) };
  });
}

/** Round only native cell rectangles; cap radius by the resolved cell size. */
export function softlyRoundedCells<TMark extends ChartSpec["marks"][number]>(mark: TMark): TMark {
  return mapChartMark(mark, scene => {
    const visit = (nodes: readonly SceneNode[]): SceneNode[] => nodes.map(node => {
      if (node.kind === "group") return { ...node, children: visit(node.children) };
      if (node.kind !== "rect" || node.width <= 0 || node.height <= 0) return node;
      const radius = Math.min(3, node.width * 0.12, node.height * 0.12);
      return { ...node, radius };
    });
    return { ...scene, nodes: visit(scene.nodes) };
  });
}
