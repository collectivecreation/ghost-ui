import { tooltip } from "@tanstack/charts/tooltip";
import type { ComponentType } from "react";
import { defineChart, dot, link, rect, tickY } from "@tanstack/charts";
import { scaleBand } from "@tanstack/charts/scales/band";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { Chart } from "@/components/ui/chart";
import { ChartFrame, colors, modelColorScale } from "./shared";
import { models, wilson } from "./data";
import { subtleFill, subtleGradients } from "./paint";

const confidenceRows = models.map(row => ({
  id: row.id,
  model: row.model,
  estimate: row.score,
  ...wilson(row.score, row.sampleCount),
}));
const errorDefinition = defineChart({color:modelColorScale,
  marks: [
    link(confidenceRows, { x1: "model", y1: "low", x2: "model", y2: "high", stroke: colors[5], strokeWidth: 1.5 }),
    tickY(confidenceRows, { x: "model", y: "low", stroke: colors[5], strokeWidth: 1.5, length: 8 }),
    tickY(confidenceRows, { x: "model", y: "high", stroke: colors[5], strokeWidth: 1.5, length: 8 }),
    dot(confidenceRows, { x: "model", y: "estimate", color: "model", r: 4 }),
  ],
  scales: {
    x: { scale: () => scaleBand<string>().domain(confidenceRows.map(row => row.model)).padding(0.3) },
    y: { scale: scaleLinear().domain([75, 95]), grid: true, axis: { label: "Task success (%) · 95% Wilson interval · n=1,200" } },
  },
}, { tooltip: { use: tooltip } });

const utcDurations = [
  { id: "index", job: "Index refresh", start: Date.UTC(2026, 9, 14, 1), end: Date.UTC(2026, 9, 14, 1, 42) },
  { id: "embed", job: "Embedding batch", start: Date.UTC(2026, 9, 14, 2, 10), end: Date.UTC(2026, 9, 14, 3, 6) },
  { id: "evaluate", job: "Prompt evaluation", start: Date.UTC(2026, 9, 14, 4), end: Date.UTC(2026, 9, 14, 4, 34) },
  { id: "snapshot", job: "Usage snapshot", start: Date.UTC(2026, 9, 14, 5, 15), end: Date.UTC(2026, 9, 14, 5, 52) },
];
const intervalDefinition = defineChart({
  marks: [
    link(utcDurations, { x1: "start", y1: "job", x2: "end", y2: "job", stroke: colors[0], strokeWidth: 5, lineCap: "round" }),
    dot(utcDurations, { x: "start", y: "job", fill: colors[5], r: 3 }),
    dot(utcDurations, { x: "end", y: "job", fill: colors[0], r: 3 }),
  ],
  scales: {
    x: { scale: scaleLinear().domain([Date.UTC(2026, 9, 14, 0), Date.UTC(2026, 9, 14, 6)]), grid: true, axis: { label: "14 Oct 2026 · UTC", ticks: {line:false,format: (value:number)=>new Date(value).toISOString().slice(11,16)} } },
    y: { scale: () => scaleBand<string>().domain(utcDurations.map(row => row.job)).padding(0.34) },
  },
}, { tooltip: { use: tooltip } });

const candlesticks = [
  { id: "mon", session: "Mon", open: 102.4, high: 104.1, low: 101.8, close: 103.6 },
  { id: "tue", session: "Tue", open: 103.6, high: 105.2, low: 102.9, close: 104.4 },
  { id: "wed", session: "Wed", open: 104.4, high: 104.8, low: 101.7, close: 102.3 },
  { id: "thu", session: "Thu", open: 102.3, high: 103.9, low: 101.6, close: 103.5 },
  { id: "fri", session: "Fri", open: 103.5, high: 106.0, low: 103.1, close: 105.2 },
];
const candleDefinition = defineChart({
  gradients: subtleGradients("value-y", [colors[1]!, colors[4]!]),
  marks: [
    link(candlesticks, { x1: "session", y1: "low", x2: "session", y2: "high", stroke: colors[5], strokeWidth: 1.25 }),
    subtleFill(rect(candlesticks.filter(row => row.close >= row.open), { x: "session", y1: "open", y2: "close", fill: colors[1], inset: 8 }), "value-y"),
    subtleFill(rect(candlesticks.filter(row => row.close < row.open), { x: "session", y1: "open", y2: "close", fill: colors[4], inset: 8 }), "value-y"),
  ],
  scales: {
    x: { scale: () => scaleBand<string>().domain(candlesticks.map(row => row.session)).padding(0.22), axis: { label: "Fictional fund · session" } },
    y: { scale: scaleLinear().domain([100, 107]), grid: true, axis: { label: "Price (USD)" } },
  },
}, { tooltip: { use: tooltip } });

export function ErrorBarsExample() {
  return <ChartFrame slug="error-bars"><Chart definition={errorDefinition} ariaLabel="95 percent Wilson confidence intervals for six model success rates, twelve hundred prompts per model" height={324} /></ChartFrame>;
}
export function IntervalExample() {
  return <ChartFrame slug="interval"><Chart definition={intervalDefinition} ariaLabel="Scheduled job start and end times on 14 October 2026 UTC" height={324} /></ChartFrame>;
}
export function CandlestickExample() {
  return <ChartFrame slug="candlestick"><Chart definition={candleDefinition} ariaLabel="Fictional fund daily open, high, low, and close prices for five sessions" height={324} /></ChartFrame>;
}

export const intervalExamples: Record<string, ComponentType> = {
  "error-bars": ErrorBarsExample,
  interval: IntervalExample,
  candlestick: CandlestickExample,
};

export { confidenceRows, utcDurations, candlesticks };
