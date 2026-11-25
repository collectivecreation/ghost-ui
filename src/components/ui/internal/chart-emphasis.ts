import type { ChartPoint, ChartSpec, ChartValue, DomChartDefinition, MarkScene, SceneNode } from "@tanstack/charts";
import { mapChartMark } from "./chart-mark";

type Mark = ChartSpec["marks"][number];

/** Add native paint states; keep hit geometry, datum identity and caller states intact. */
function emphasizeMark(mark: Mark): Mark {
  return mapChartMark(mark, (scene, authoredStates) => {
    if (authoredStates) return scene;
    const points = ownedPoints(scene);
    return points.length ? { ...scene, nodes: emphasizeNodes(scene.nodes, points) } : scene;
  });
}

function ownedPoints(scene: MarkScene): ChartPoint[] {
  const points = new Map((scene.points ?? []).map(point => [point.key, point]));
  const visit = (nodes: readonly SceneNode[]) => {
    for (const node of nodes) {
      const owners = nodePoints(node) ?? [];
      for (const point of owners) points.set(point.key, point);
      if (node.kind === "group") visit(node.children);
    }
  };
  visit(scene.nodes); return [...points.values()];
}

function nodePoints(node: SceneNode): readonly ChartPoint[] | undefined {
  return "interaction" in node && node.interaction
    ? node.interaction.point ? [node.interaction.point] : node.interaction.points
    : node.pointOwner ? [node.pointOwner] : node.pointOwners;
}

function emphasizeNodes(nodes: readonly SceneNode[], points: readonly ChartPoint[]): SceneNode[] {
  return nodes.map(node => {
    if (node.kind === "group") {
      // Explicit states and focus-only layers belong to the authored mark.
      if (node.states || node.focus) return node;
      return { ...node, children: emphasizeNodes(node.children, points) };
    }
    if (node.kind === "label") return node;
    return {
      kind: "group",
      key: `${node.key}:ghost-emphasis`,
      renderer: node.renderer,
      children: [node],
      states: {
        data: [],
        // Native state resolution indexes this list per state owner. Keep a dot's
        // lookup local; line/area marks still retain all their original owners.
        points: nodePoints(node) ?? points,
        definitions: [{
          when: { focus: "unmatched" },
          style: {
            opacity: (node.style?.opacity ?? 1) * 0.35,
          },
        }],
      },
    };
  });
}

export function emphasizeChart<TDatum, TX extends ChartValue, TY extends ChartValue>(
  definition: DomChartDefinition<TDatum, TX, TY>,
): DomChartDefinition<TDatum, TX, TY> {
  const spec = (value: ChartSpec): ChartSpec => ({ ...value, marks: value.marks.map(emphasizeMark) });
  return "chart" in definition
    ? { ...definition, chart: context => spec(definition.chart(context)) }
    : { ...definition, ...spec(definition) };
}
