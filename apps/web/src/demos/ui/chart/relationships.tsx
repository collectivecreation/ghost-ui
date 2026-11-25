import { decorative } from "@tanstack/charts/mark/decorative";
import { modelTooltipContent } from "./inspection-format";
import { tooltip } from "@tanstack/charts/tooltip";
import type { ComponentType } from "react";
import { defineChart, dot, lineY, text } from "@tanstack/charts";
import { linearRegressionY } from "@tanstack/charts";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { Chart } from "@/components/ui/chart";
import { ChartFrame, chartTheme, colors, modelColor, modelColorScale } from "./shared";
import { frontier, models, sampledRequests, type ModelDatum } from "./data";
import { collisionAwareLabels } from "./point-labels";

function efficientRows(rows: readonly ModelDatum[]) {
  return rows.filter(row => !rows.some(other => other.cost <= row.cost && other.score >= row.score && (other.cost < row.cost || other.score > row.score)))
    .sort((a, b) => a.cost - b.cost);
}

export function buildScatterDefinition(rows: readonly ModelDatum[] = models) {
  const frontierRows = efficientRows(rows);
  return defineChart(({ width }) => { void width; return {color:modelColorScale,
    marks: [
      decorative(lineY(frontierRows, { x: "cost", y: "score", stroke: colors[5], strokeWidth: 1, strokeDasharray: "4 4" })),
      dot(rows.filter(row => row.id !== "gpt-5.4-mini"), { x: "cost", y: "score", color: "model", r: 5 }),
      dot(rows.filter(row => row.id === "gpt-5.4-mini"), { x: "cost", y: "score", color: "model", r: 6 }),
      decorative(collisionAwareLabels(text(rows, {
        x: "cost", y: "score", text: row => row.shortLabel, fill: chartTheme.foreground,
        fontSize: 12, dx: row => row.cost > 10 ? -8 : 8, dy: row => row.score > 89 ? 14 : -8,
        anchor: row => row.cost > 10 ? "end" : "start",
      }), rows, { x: row => row.cost, y: row => row.score, radius: row => row.id === "gpt-5.4-mini" ? 6 : 5, priority: row => row.id === "gpt-5.4-mini" ? 1 : 0 })),
    ],
    scales: {
      x: { scale: scaleLinear().domain([0, 16]), axis: { label: "Cost per 1k requests (USD)", ticks:{values:[0,4,8,12,16],line:false,format:(value:number)=>`$${value}`} } },
      y: { scale: scaleLinear().domain([0, 100]), grid: true, axis: { label: "Task success (%)" } },
    },
  }; }, { tooltip: { use: tooltip, content: modelTooltipContent } });
}

const scatterDefinition = buildScatterDefinition();

const bubbleRows = models.map(row => ({ ...row, radius: Math.sqrt(row.volume) * 0.24 }));
const bubbleDefinition = defineChart({color:modelColorScale,
  marks: [
    dot(bubbleRows.filter(row => row.id !== "gpt-5.4-mini"), { x: "cost", y: "score", r: "radius", color: "model", fillOpacity: 0.76 }),
    dot(bubbleRows.filter(row => row.id === "gpt-5.4-mini"), { x: "cost", y: "score", r: "radius", color: "model", fillOpacity: 0.76 }),
    decorative(collisionAwareLabels(text(bubbleRows, { x: "cost", y: "score", text: row => row.shortLabel, fill: chartTheme.foreground, fontSize: 12, dx: 8, dy: -8 }), bubbleRows, { x: row => row.cost, y: row => row.score, radius: row => row.radius, priority: row => row.id === "gpt-5.4-mini" ? 1 : 0 })),
  ],
  scales: {
    x: { scale: scaleLinear().domain([0, 16]), axis: { label: "Cost per 1k requests (USD)", ticks:{values:[0,4,8,12,16],line:false,format:(value:number)=>`$${value}`} } },
    y: { scale: scaleLinear().domain([0, 100]), grid: true, axis: { label: "Task success (%)" } },
  },
}, { tooltip: { use: tooltip, content: modelTooltipContent } });

const connectedRows = [
  {id:"r1",release:"R1",cost:7.2,score:75}, {id:"r2",release:"R2",cost:6.6,score:79},
  {id:"r3",release:"R3",cost:5.1,score:82}, {id:"r4",release:"R4",cost:4.4,score:84},
  {id:"r5",release:"R5",cost:3.6,score:85.8}, {id:"r6",release:"R6",cost:3.2,score:87.1},
];
const connectedDefinition = defineChart({
  marks: [
    decorative(lineY(connectedRows, { x: "cost", y: "score", stroke: colors[5], strokeWidth: 1.5, points: true })),
    dot(connectedRows.filter(row => row.id !== "r6"), { x: "cost", y: "score", fill: modelColor("GPT-5.4 mini"), r: 4 }),
    dot(connectedRows.filter(row => row.id === "r6"), { x: "cost", y: "score", fill: modelColor("GPT-5.4 mini"), r: 5 }),
    decorative(collisionAwareLabels(text(connectedRows, { x: "cost", y: "score", text: "release", fill: chartTheme.foreground, fontSize: 12, dx: 7, dy: -8 }), connectedRows, { x: row => row.cost, y: row => row.score, radius: row => row.id === "r6" ? 5 : 4 })),
  ],
  scales: {
    x: { scale: scaleLinear().domain([0, 16]), axis: { label: "Cost per 1k requests (USD)", ticks:{values:[0,4,8,12,16],line:false,format:(value:number)=>`$${value}`} } },
    y: { scale: scaleLinear().domain([0, 100]), grid: true, axis: { label: "Task success (%)" } },
  },
}, { tooltip: { use: tooltip } });

const regressionDefinition = defineChart({color:modelColorScale,
  marks: [
    linearRegressionY(sampledRequests, { x: "latency", y: "tokens", ci: 0, samples: 30, stroke: modelColor("GPT-5.4 mini"), strokeWidth: 2 }),
    dot(sampledRequests, { x: "latency", y: "tokens", color: "model", fillOpacity: 0.58, r: 3 }),
  ],
  scales: {
    x: { scale: scaleLinear().domain([0, 2.5]), grid: true, axis: { label: "Response latency (seconds)" } },
    y: { scale: scaleLinear().domain([0, 2200]), grid: true, axis: { label: "Output tokens per request" } },
  },
}, { tooltip: { use: tooltip } });

export function ScatterExample() {
  return <ChartFrame slug="scatter" subtitle="Support agent · 1,200 evaluation prompts per model">
    <Chart definition={scatterDefinition} ariaLabel="Task success versus cost per one thousand requests for six support agent models; GPT-5.4 mini emphasized and efficient frontier shown" height={324} />
  </ChartFrame>;
}
export function BubbleExample() {
  return <ChartFrame slug="bubble">
    <Chart definition={bubbleDefinition} ariaLabel="Task success versus cost by model, with bubble area proportional to evaluated request volume" height={324} />
  </ChartFrame>;
}
export function ConnectedScatterExample() {
  return <ChartFrame slug="connected-scatter"><Chart definition={connectedDefinition} ariaLabel="Support agent quality and cost connected in chronological release order R1 to R6" height={324} /></ChartFrame>;
}
export function RegressionExample() {
  return <ChartFrame slug="regression"><Chart definition={regressionDefinition} ariaLabel="Output tokens compared with response latency for thirty sampled requests, with native least squares fit" height={324} /></ChartFrame>;
}

export const relationshipExamples: Record<string, ComponentType> = {
  scatter: ScatterExample,
  bubble: BubbleExample,
  "connected-scatter": ConnectedScatterExample,
  regression: RegressionExample,
};

export { frontier, bubbleRows, connectedRows };
