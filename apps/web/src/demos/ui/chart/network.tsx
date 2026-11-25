import { decorative } from "@tanstack/charts/mark/decorative";
import { tooltip } from "@tanstack/charts/tooltip";
import { useMemo, useState, type ComponentType } from "react";
import { defineChart, dot, link, rect, text } from "@tanstack/charts";
import { forceLayout } from "@tanstack/charts/network/force";
import { sankeyDiagram } from "@tanstack/charts/network/sankey";
import { treeLayout } from "@tanstack/charts/hierarchy/tree";
import { treemap } from "@tanstack/charts/hierarchy/treemap";
import { sunburst } from "@tanstack/charts/hierarchy/sunburst";
import { d3Curve } from "@tanstack/charts/d3/shape";
import { curveBumpX } from "d3-shape";
import { polar } from "@tanstack/charts/polar";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { Chart } from "@/components/ui/chart";
import { ChartFrame, chartTheme, colors, Legend } from "./shared";
import { subtleFill, subtleGradients, lightColors } from "./paint";
import { collisionAwareLabels } from "./point-labels";

export const routingNodes = [
  { id: "requests", label: "Requests" },
  { id: "fast", label: "Fast" },
  { id: "reasoning", label: "Reasoning" },
  { id: "responses", label: "Responses" },
] as const;
export const routingLinks = [
  { id: "requests-fast", source: "requests", target: "fast", value: 800 },
  { id: "requests-reasoning", source: "requests", target: "reasoning", value: 400 },
  { id: "fast-responses", source: "fast", target: "responses", value: 800 },
  { id: "reasoning-responses", source: "reasoning", target: "responses", value: 400 },
] as const;

function sankeyDefinition() {
  const layout = {
      nodes: routingNodes,
      links: routingLinks,
      nodeKey: "id",
      source: "source",
      target: "target",
      value: "value",
      linkKey: "id",
      align: "left",
      nodeWidth: 12,
      nodePadding: 48,
      inset: { left: 30, right: 30, top: 40, bottom: 66 },
  } as const;
  return defineChart({
    gradients: subtleGradients("source-x", [colors[0]!, colors[2]!]),
    marks: [subtleFill(sankeyDiagram({
      ...layout,
      marks: ({ nodes: layoutNodes, links: layoutLinks }) => [
        link(layoutLinks, { x1: "x1", y1: "y1", x2: "x2", y2: "y2", key: "key", stroke: flow => flow.sourceKey === "reasoning" || flow.targetKey === "reasoning" ? colors[2]! : colors[0]!, strokeOpacity: 0.22, curve:d3Curve(curveBumpX),lineCap:"butt",strokeWidth: flow => Math.max(1, flow.width) }),
        rect(layoutNodes, { x1: "x0", x2: "x1", y1: "y0", y2: "y1", key: "key", color: "key", fillOpacity: 0.24, inset: 0 }),
      ] as const,
    }), "source-x"), decorative(sankeyDiagram({
      ...layout,
      marks: ({ nodes: layoutNodes }) => [
        text(layoutNodes.filter(node => node.key !== "responses"), { x: "x0", y: "y0", text: node => node.data.label, key: "key", anchor: "start", fill: chartTheme.foreground, fontSize: 12, dy: -12 }),
        text(layoutNodes.filter(node => node.key === "responses"), { x: "x1", y: "y0", text: node => node.data.label, key: "key", anchor: "end", fill: chartTheme.foreground, fontSize: 12, dy: -12 }),
      ] as const,
    }))],
    scales: { x: null, y: null },
    color: { domain: routingNodes.map(node => node.id), range: [colors[0]!, colors[0]!, colors[2]!, colors[0]!] },
    guides: false,
    margin: 0,
  }, { tooltip: { use: tooltip, content: points => {
    const datum = points[0]?.datum;
    if (!datum) return { rows: [] };
    const name = (key: string | number) => routingNodes.find(node => node.id === key)?.label ?? String(key);
    return { title: "sourceKey" in datum ? `${name(datum.sourceKey)} → ${name(datum.targetKey)}` : datum.data.label, rows: [{ label: "Requests", value: datum.value.toLocaleString("en-US") }] };
  } } });
}
export const routingDefinition = sankeyDefinition();

const taskTreeRows = [
  { id: "agent", parentId: null, name: "Agent" },
  { id: "search", parentId: "agent", name: "Search" },
  { id: "code", parentId: "agent", name: "Code" },
  { id: "reply", parentId: "agent", name: "Reply" },
  { id: "docs", parentId: "search", name: "Docs" },
  { id: "web", parentId: "search", name: "Web" },
  { id: "tests", parentId: "code", name: "Tests" },
  { id: "answer", parentId: "reply", name: "Answer" },
  { id: "fetch", parentId: "web", name: "Fetch" },
] as const;
export const taskTreeLayout = treeLayout(taskTreeRows, { id: "id", parentId: "parentId", orientation: "left", nodeSize: [1, 2] });
export const taskTreeDefinition = defineChart({
  marks: [
    decorative(link(taskTreeLayout.links, { x1: "x1", y1: "y1", x2: "x2", y2: "y2", key: "id", stroke: "var(--border)", strokeWidth: 1.5 })),
    dot(taskTreeLayout.nodes, { x: "x", y: "y", key: "id", fill: colors[0]!, r: 4 }),
    decorative(collisionAwareLabels(text(taskTreeLayout.nodes, { x: "x", y: "y", text: node=>node.data?.name ?? node.name, key: "id", fill: chartTheme.foreground, fontSize: 12, dy: -9 }), taskTreeLayout.nodes, { x: node => node.x, y: node => node.y, radius: 4 })),
  ],
  scales: { x: { scale: scaleLinear().domain([0,Math.max(...taskTreeLayout.nodes.map(node=>node.x))]) }, y: { scale: scaleLinear().domain([Math.min(...taskTreeLayout.nodes.map(node=>node.y))-0.5,Math.max(...taskTreeLayout.nodes.map(node=>node.y))+0.5]) }, },
  guides: false,
  margin: { top: 18, right: 28, bottom: 18, left: 28 },
}, { tooltip: { use: tooltip, content: points => { const node = points[0]?.datum; return node && "name" in node ? { title: node.data?.name ?? node.name, rows: [{ label: "Parent", value: node.data?.parentId ?? "Workflow root" }] } : { rows: [] }; } } });

export const toolNodes = [
  { id: "agent", label: "Agent", group: "orchestration" },
  { id: "search", label: "Search", group: "tools" },
  { id: "code", label: "Code", group: "tools" },
  { id: "browser", label: "Browser", group: "tools" },
  { id: "plan", label: "Plan", group: "orchestration" },
  { id: "tests", label: "Tests", group: "tools" },
  { id: "files", label: "Files", group: "tools" },
  { id: "reply", label: "Reply", group: "output" },
] as const;
export const toolLinks = [
  { source: "agent", target: "plan" }, { source: "plan", target: "search" },
  { source: "plan", target: "code" }, { source: "search", target: "browser" },
  { source: "browser", target: "files" }, { source: "code", target: "tests" },
  { source: "tests", target: "files" }, { source: "files", target: "reply" },
  { source: "search", target: "reply" }, { source: "agent", target: "reply" },
] as const;
export function createNetworkDefinition() {
const toolGraph = forceLayout(toolNodes, toolLinks, {
  nodeKey: "id", source: "source", target: "target", iterations: 240,
  forces: [
    { type: "link", distance: 58, strength: 0.8 },
    { type: "manyBody", strength: -180 },
    { type: "center" },
    { type: "collide", radius: 30, strength: 0.9 },
  ],
});
return defineChart({
  marks: [
    link(toolGraph.links, { x1: "x1", y1: "y1", x2: "x2", y2: "y2", key: ({ sourceKey, targetKey }) => `${sourceKey}-${targetKey}`, stroke: "var(--border)", strokeWidth: 1.5 }),
    dot(toolGraph.nodes, { x: "x", y: "y", key: "id", color: "group", r: 7 }),
    decorative(collisionAwareLabels(text(toolGraph.nodes, { x: "x", y: "y", text: "label", key: "id", fill: chartTheme.foreground, fontSize: 12, dy: -13 }), toolGraph.nodes, { x: node => node.x, y: node => node.y, radius: 7 })),
  ],
  scales: { x: { scale: scaleLinear().domain(toolGraph.xDomain) }, y: { scale: scaleLinear().domain(toolGraph.yDomain) } },
  color: { domain: ["orchestration", "tools", "output"], range: [colors[0]!, colors[2]!, colors[1]!] },
  guides: false,
  margin: { top: 28, right: 28, bottom: 28, left: 28 },
}, { tooltip: { use: tooltip, content: points => {
  const datum = points[0]?.datum;
  if (!datum) return { rows: [] };
  if ("label" in datum) return { title: datum.label, rows: [{ label: "Group", value: datum.group }] };
  const name = (key: string | number) => toolNodes.find(node => node.id === key)?.label ?? String(key);
  return { title: `${name(datum.sourceKey)} → ${name(datum.targetKey)}`, rows: [] };
} } });

}

export const workspaceSpendRows = [
  { name: "Workspace.Product", usd: 8420 },
  { name: "Workspace.Support", usd: 2130 },
  { name: "Workspace.Research", usd: 1540 },
  { name: "Workspace.Engineering", usd: 6210 },
  { name: "Workspace.Design", usd: 1840 },
  { name: "Workspace.Ops", usd: 920 },
] as const;
export const treemapDefinition = defineChart({
  marks: [treemap(workspaceSpendRows, {
    path: "name", delimiter: ".", value: "usd", ratio: 4 / 3, round: false,
    fill: node => {
      const name = node.data?.name.split(".").at(-1) ?? node.name;
      const index = ["Product", "Engineering"].includes(name) ? 0 : ["Support", "Design"].includes(name) ? 1 : 2;
      return `color-mix(in srgb, ${colors[index]} ${[16,24,32][index]}%, var(--background-primary))`;
    },
    label: node => `${node.data?.name.split(".").at(-1) ?? node.name} $${node.value.toLocaleString("en-US")}`,
    labelFill: chartTheme.foreground, labelFontSize: 12, labelFontWeight: 400, labelPadding: 2,
    radius:4, stroke: "var(--background-primary)", strokeWidth: 1, inset: 1,
  })],
  scales: { x: null, y: null },
  guides: false,
  margin: 0,
}, { tooltip: { use: tooltip, content: points => { const node = points[0]?.datum; return node ? { title: node.data?.name.split(".").at(-1) ?? node.name, rows: [{ label: "Workspace", value: node.data?.name.split(".").at(-1) ?? node.name }, { label: "Monthly spend", value: `$${node.value.toLocaleString("en-US")}` }] } : { rows: [] }; } } });

export const monthlyCostRows = [
  { id: "workspace", parentId: null, name: "Workspace", usd: 0 },
  { id: "product", parentId: "workspace", name: "Product", usd: 0 },
  { id: "support", parentId: "workspace", name: "Support", usd: 2520 },
  { id: "research", parentId: "workspace", name: "Research", usd: 1540 },
  { id: "gpt-5.4-mini", parentId: "product", name: "GPT-5.4 mini", usd: 4120 },
  { id: "gpt-5.4", parentId: "product", name: "GPT-5.4", usd: 2600 },
  { id: "claude-sonnet-4-6", parentId: "product", name: "Claude Sonnet 4.6", usd: 1700 },
] as const;
export const monthlyCostDefinition = defineChart({
  marks: [polar({
    radiusRatio: 0.8,
    marks: [
      sunburst(monthlyCostRows, {
        nodeId: "id", parentId: "parentId", value: "usd", color: "branchId", ringPadding: 2,
        innerRadius: ({ radius }) => radius * 0.15,
        stroke: "var(--background-primary)", strokeWidth: 1,
      }),
    ],
    scales: { angle: null, radius: null },
  })],
  scales: { x: null, y: null },
  color: { domain: ["product", "support", "research"], range: lightColors.slice(0, 3) },
}, { tooltip: { use: tooltip, content: points => { const node = points[0]?.datum; return node ? { title: node.data?.name ?? node.name, rows: [{ label: "Monthly spend", value: `$${node.value.toLocaleString("en-US")}` }] } : { rows: [] }; } } });

export function SankeyExample() {
  const [selected, setSelected] = useState<string|null>(null);
  return <ChartFrame slug="sankey" subtitle={selected ?? undefined}>
    <Chart definition={routingDefinition} ariaLabel="Support agent requests routed through fast and reasoning paths to responses" height={324} onSelect={point => {
      if(!point){setSelected(null);return;}
      const datum=point.datum;
      if("sourceKey" in datum) setSelected(`${datum.sourceKey} → ${datum.targetKey} · ${datum.value.toLocaleString()} requests`);
      else if("data" in datum) setSelected(`${datum.data.label} · ${datum.value.toLocaleString()} requests`);
    }} />
    <p className="chart-example-result">1,200 requests · 800 fast / 400 reasoning</p>
  </ChartFrame>;
}
export function TreeExample() {
  return <ChartFrame slug="tree"><Chart definition={taskTreeDefinition} ariaLabel="Parent and child tasks in the support agent workflow" height={324} /></ChartFrame>;
}
export function NetworkExample() {
  const networkDefinition=useMemo(createNetworkDefinition,[]);
  return <ChartFrame slug="network"><Legend items={[{ label: "Orchestration", color: colors[0]! }, { label: "Tools", color: colors[2]! }, { label: "Output", color: colors[1]! }]} /><Chart definition={networkDefinition} ariaLabel="Settled force layout of support agent tool handoffs" height={324} /></ChartFrame>;
}
export function TreemapExample() {
  return <ChartFrame slug="treemap" note="Monthly workspace spend in US dollars. Zero-value rows have no area."><Chart definition={treemapDefinition} ariaLabel="Workspace spend by product area, support, research, engineering, design and operations" height={324} /></ChartFrame>;
}
export function SunburstExample() {
  return <ChartFrame slug="sunburst" note="Monthly workspace and model costs total $12,480."><Legend items={[{ label: "Product", color: lightColors[0]! }, { label: "Support", color: lightColors[1]! }, { label: "Research", color: lightColors[2]! }]} /><Chart definition={monthlyCostDefinition} ariaLabel="Current month cost by workspace and product model, totaling 12,480 dollars" height={324} /></ChartFrame>;
}

export const networkExamples: Record<string, ComponentType> = {
  sankey: SankeyExample, tree: TreeExample, network: NetworkExample, treemap: TreemapExample, sunburst: SunburstExample,
};
