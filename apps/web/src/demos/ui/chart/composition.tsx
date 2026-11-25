import { tooltip } from "@tanstack/charts/tooltip";
import { areaY, barX, barY, defineChart, rect, stack } from "@tanstack/charts";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { scalePoint } from "@tanstack/charts/scales/point";
import { scaleBand } from "@tanstack/charts/scales/band";
import { mosaicX } from "@tanstack/charts/transform/mosaic";
import { Chart } from "@/components/ui/chart";
import { ChartFrame, Legend, colors, modelColor } from "./shared";
import { subtleFill, subtleGradients, softlyRoundedCells } from "./paint";
import { dailySpend, weekly } from "./data";

const modelNames = ["GPT-5.4", "GPT-5.4 mini", "Claude Haiku 4.5"];
const spendRows = dailySpend.flatMap((day) => modelNames.map((model, modelIndex) => ({
  day: day.day, model, spend: modelIndex === 2 ? day.spend - Math.round(day.spend*.48) - Math.round(day.spend*.32) : Math.round(day.spend * [.48,.32][modelIndex]!),
})));
export const stackedBarsDefinition = defineChart({
  marks: [barY(spendRows, { x: "day", y: "spend", z: "model", color: "model", fillOpacity: 1, layout: stack({ order: modelNames }) })],
  scales: {
    x: { scale: scaleBand<string>().domain(dailySpend.map(row => row.day)).padding(0.25), axis: { label: "Day of week" } },
    y: { scale: scaleLinear, grid: true, axis: { label: "Daily spend (USD)" } },
  }, color: { domain: modelNames, range: modelNames.map(modelColor) },
}, { tooltip: { use: tooltip } });
export function StackedBarsExample() {
  return <ChartFrame slug="stacked-bars"><Chart definition={stackedBarsDefinition} ariaLabel="Total daily inference spend split into three model contributions" height={324} /><Legend items={modelNames.map(label => ({ label, color: modelColor(label) }))} /></ChartFrame>;
}

const areaRows = weekly.filter(row => modelNames.includes(row.model)).map(row => ({ ...row, requests: Math.round((row.score - 35) * (row.model === "GPT-5.4 mini" ? 10 : row.model === "Claude Sonnet 4.6" ? 7 : 5)) }));
const stackedAreaDefinition = defineChart({
  marks: [areaY(areaRows, { x: "week", y: "requests", z: "model", color: "model", fillOpacity: 0.88, layout: stack({ order: modelNames }) })],
  scales: {
    x: { scale: scalePoint<number>().domain(Array.from({ length: 12 }, (_, index) => index + 1)).padding(0.25), axis: { label: "Evaluation week" } },
    y: { scale: scaleLinear, grid: true, axis: { label: "Requests" } },
  }, color: { domain: modelNames, range: modelNames.map(modelColor) },
}, { tooltip: { use: tooltip } });
export function StackedAreaExample() {
  return <ChartFrame slug="stacked-area"><Chart definition={stackedAreaDefinition} ariaLabel="Weekly request volume by model with the total preserved at the top of the stack" height={324} /><Legend items={modelNames.map(label => ({ label, color: modelColor(label) }))} /></ChartFrame>;
}

const normalizedDefinition = defineChart({
  marks: [areaY(areaRows, { x: "week", y: "requests", z: "model", color: "model", fillOpacity: 0.88, layout: stack({ order: modelNames, offset: "normalize" }) })],
  scales: {
    x: { scale: scalePoint<number>().domain(Array.from({ length: 12 }, (_, index) => index + 1)).padding(0.25), axis: { label: "Evaluation week" } },
    y: { scale: scaleLinear().domain([0, 1]), grid: true, axis: { label: "Share of weekly requests", ticks: { format: (value: number) => `${Math.round(value * 100)}%` } } },
  }, color: { domain: modelNames, range: modelNames.map(modelColor) },
}, { tooltip: { use: tooltip } });
export function NormalizedExample() {
  return <ChartFrame slug="normalized"><Chart definition={normalizedDefinition} ariaLabel="Weekly traffic mix; each week is normalized to 100 percent while raw request values remain in the source rows" height={324} /><Legend items={modelNames.map(label => ({ label, color: modelColor(label) }))} /></ChartFrame>;
}

const streamDefinition = defineChart({
  marks: [areaY(areaRows, { x: "week", y: "requests", z: "model", color: "model", fillOpacity: 0.88, layout: stack({ order: "inside-out", offset: "wiggle" }) })],
  scales: {
    x: { scale: scalePoint<number>().domain(Array.from({ length: 12 }, (_, index) => index + 1)).padding(0.25), axis: { label: "Evaluation week" } },
    y: { scale: scaleLinear, grid: true, axis: { label: "Displaced request volume" } },
  }, color: { domain: modelNames, range: modelNames.map(modelColor) },
}, { tooltip: { use: tooltip } });
export function StreamgraphExample() {
  return <ChartFrame slug="streamgraph" subtitle="Relative profile across weeks · wiggle-displaced baseline"><Chart definition={streamDefinition} ariaLabel="Relative topic demand by week with a centered wiggle-displaced baseline" height={324} /><Legend items={modelNames.map(label => ({ label, color: modelColor(label) }))} /></ChartFrame>;
}

export const funnelRows = [
  { stage: "Tasks started", count: 1200 },
  { stage: "Agent responded", count: 1020 },
  { stage: "Tool completed", count: 816 },
  { stage: "Resolved", count: 612 },
].map(row => ({ ...row, left: (1200 - row.count) / 2, right: (1200 + row.count) / 2 }));
export const funnelDefinition = defineChart({
  gradients: subtleGradients("both-x", [colors[0]!]),
  marks: [subtleFill(barX(funnelRows, { x1:"left",x2:"right", y: "stage", fill: colors[0]! }), "both-x")],
  scales: {
    x: { scale: scaleLinear().domain([0, 1200]), axis: { label: "Tasks remaining" } },
    y: { scale: scaleBand<string>().domain(funnelRows.map(row => row.stage)).padding(0.25) },
  },
}, { tooltip: { use: tooltip } });
export function FunnelExample() {
  return <ChartFrame slug="funnel"><Chart definition={funnelDefinition} ariaLabel="Agent task completion funnel; starts with 1,200 tasks and conserves the cohort through each stage" height={324} /></ChartFrame>;
}

export const mosaicSourceRows = [
  { task: "Resolution", outcome: "Resolved", volume: 240 }, { task: "Resolution", outcome: "Escalated", volume: 60 },
  { task: "Tool use", outcome: "Resolved", volume: 180 }, { task: "Tool use", outcome: "Escalated", volume: 100 },
  { task: "Policy", outcome: "Resolved", volume: 132 }, { task: "Policy", outcome: "Escalated", volume: 108 },
  { task: "Follow-up", outcome: "Resolved", volume: 168 }, { task: "Follow-up", outcome: "Escalated", volume: 112 },
];
const mosaicRows = mosaicX(mosaicSourceRows, { x: "task", y: "outcome", value: "volume", xOrder: ["Resolution", "Tool use", "Policy", "Follow-up"], yOrder: ["Resolved", "Escalated"] });
const mosaicDefinition = defineChart({
  marks: [softlyRoundedCells(rect(mosaicRows, { x1: "x1", x2: "x2", y1: "y1", y2: "y2", color: "outcome", inset: 1 }))],
  scales: {
    x: { scale: scaleLinear().domain([0, 1]), axis: { label: "Share of all tasks (column width)" } },
    y: { scale: scaleLinear().domain([0, 1]) },
  }, color: { domain: ["Resolved", "Escalated"], range: [colors[0]!, colors[4]!] },
}, { tooltip: { use: tooltip } });
export function MosaicExample() {
  return <ChartFrame slug="mosaic"><Chart definition={mosaicDefinition} ariaLabel="Outcome share by task type; column width shows task volume and cell height shows outcome share" height={324} /><Legend items={[{ label: "Resolved", color: colors[0]! }, { label: "Escalated", color: colors[4]! }]} /></ChartFrame>;
}

export const compositionExamples: Record<string, import("react").ComponentType> = {
  "stacked-bars": StackedBarsExample, "stacked-area": StackedAreaExample,
  normalized: NormalizedExample, streamgraph: StreamgraphExample, funnel: FunnelExample, mosaic: MosaicExample,
};
