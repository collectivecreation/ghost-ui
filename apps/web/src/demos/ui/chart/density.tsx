import { tooltip } from "@tanstack/charts/tooltip";
import type { ComponentType } from "react";
import { cell, defineChart, dot, text, type ChartColorScale } from "@tanstack/charts";
import { decorative } from "@tanstack/charts/mark/decorative";
import { scaleBand } from "@tanstack/charts/scales/band";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { hexbin } from "@tanstack/charts/spatial/hexbin";
import { densityContour } from "@tanstack/charts/spatial/density";
import { Chart } from "@/components/ui/chart";
import { mapChartMark } from "../../../../../../src/components/ui/internal/chart-mark";
import { ChartFrame, Legend, colors } from "./shared";
import { models, latencies } from "./data";
import { softlyRoundedCells } from "./paint";

// Numeric intensity remains a common scale. CSS paint stays token-based.
const skyDensityPaint = (fraction: number) => `color-mix(in srgb, var(--color-sky-300) ${25 + 75 * Math.max(0, Math.min(1, fraction))}%, var(--background-primary))`;
const mixSky = (from: string, to: string, amount: number) => `color-mix(in srgb, ${from} ${(1 - amount) * 100}%, ${to} ${amount * 100}%)`;
export function heatmapPaint(score: number) {
  const value = Math.max(0, Math.min(100, Number.isFinite(score) ? score : 0));
  if (value <= 35) return mixSky("var(--color-sky-50)", "var(--color-sky-300)", value / 35);
  if (value <= 65) return mixSky("var(--color-sky-300)", "var(--color-sky-400)", (value - 35) / 30);
  return mixSky("var(--color-sky-400)", "var(--color-sky-800)", (value - 65) / 35);
}
const heatmapColor: ChartColorScale = {
  id: "heatmap-percent",
  resolve: () => ({
    type: "heatmap-percent",
    kind: "continuous",
    domain: [0, 100],
    range: [heatmapPaint(0), heatmapPaint(100)],
    map: value => typeof value === "number" && Number.isFinite(value) ? heatmapPaint(value) : "var(--muted)",
  }),
};
function heatmapLabels(rows: typeof benchmarkCells) {
  return mapChartMark(text(rows, { x: "task", y: "model", key: row => `${row.model}-${row.task}`, text: row => `${Math.round(row.score)}%`, fill: "var(--foreground)", fontSize: 12, fontWeight: 400 }), scene => {
    const ownerByKey = new Map((scene.points ?? []).map(point => [point.key, point]));
    const mapNode = (node: (typeof scene.nodes)[number]): (typeof scene.nodes)[number] => {
      if (node.kind === "group") return { ...node, children: node.children.map(mapNode) };
      if (node.kind !== "label") return node;
      const owner = ownerByKey.get(node.key);
      return { ...node, focusOpacity: ({ focus }) => focus?.primary.datum === owner?.datum ? 0 : 1 };
    };
    return { ...scene, nodes: scene.nodes.map(mapNode) };
  });
}
function skyDensity(maximum?:number):ChartColorScale {
 return {id:"sky-density",resolve(context){
  const upper=maximum??Math.max(1,...context.values.filter((value):value is number=>typeof value==="number"&&Number.isFinite(value)));
  const paint=(value:number)=>skyDensityPaint(value/upper);
  return {type:"sky-density",kind:"continuous",domain:[0,upper],range:[paint(0),paint(upper)],map:value=>typeof value==="number"&&Number.isFinite(value)?paint(value):"var(--muted)"};
 }};
}

const taskNames = ["Resolution", "Tool use", "Policy", "Follow-up", "Grounding"];
export const benchmarkCells = models.flatMap((model, modelIndex) => taskNames.map((task, taskIndex) => ({
  model: model.model,
  task,
  score: Math.max(40, Math.min(100, model.score + [0, -7, 3, -4, 2][(taskIndex + modelIndex) % 5]! - taskIndex * 1.7)),
})));
export const heatmapDefinition = defineChart({
  marks: [
    softlyRoundedCells(cell(benchmarkCells, { x: "task", y: "model", key: row => `${row.model}-${row.task}`, color: "score", inset: 1 })),
    decorative(heatmapLabels(benchmarkCells)),
  ],
  color: { resolver: heatmapColor },
  scales: {
    x: { scale: () => scaleBand<string>().domain(taskNames).padding(0.04), axis: { label: "Evaluation task" } },
    y: { scale: () => scaleBand<string>().domain(models.map(row => row.model)).padding(0.04) },
  },
}, { tooltip: { use: tooltip, content: points => {
  const row = points[0]?.datum;
  return row ? { title: `${row.model} · ${row.task}`, rows: [{ label: "Task success", value: `${row.score.toFixed(1)}%` }] } : { rows: [] };
} } });
export function HeatmapExample() {
  return <ChartFrame slug="heatmap"><Chart definition={heatmapDefinition} ariaLabel="Task success by model, all values use a shared 0 to 100 percent scale" height={324} /><Legend items={[{ label: "0%", color: heatmapPaint(0) }, { label: "100%", color: heatmapPaint(100) }]} /></ChartFrame>;
}

const weekdayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const dayMs = 86_400_000;
const firstDay = Date.UTC(2026, 6, 1);
const lastDay = Date.UTC(2026, 9, 14);
export const calendarDailyRows = Array.from({ length: Math.floor((lastDay - firstDay) / dayMs) + 1 }, (_, index) => {
  const date = new Date(firstDay + index * dayMs);
  const count = 28 + ((index * 37 + date.getUTCDay() * 19) % 173);
  return { id: date.toISOString().slice(0, 10), date, weekday: weekdayLabels[date.getUTCDay()]!, week: Math.floor((index + new Date(firstDay).getUTCDay()) / 7), requests: count };
});
const calendarDefinition = defineChart({
  color: {resolver:skyDensity(240)},
  marks: [softlyRoundedCells(cell(calendarDailyRows, {
    x: "week", y: "weekday", key: "id",
    color: "requests", inset: 1,
  }))],
  scales: {
    x: { scale: () => scaleBand<number>().domain(calendarDailyRows.map(row => row.week).filter((value, index, all) => all.indexOf(value) === index)).padding(0.08), axis: {ticks:{values:[0,4,9,13],line:false,format:(value:number)=>({0:"Jul",4:"Aug",9:"Sep",13:"Oct"}[value as 0|4|9|13]??"")}} },
    y: { scale: () => scaleBand<string>().domain(weekdayLabels).padding(0.08) },
  },
}, { tooltip: { use: tooltip } });
export function CalendarHeatmapExample() {
  return <ChartFrame slug="calendar-heatmap"><Chart definition={calendarDefinition} ariaLabel="Daily request activity from July 1 through October 14, 2026; rows are UTC weekdays" height={324} /></ChartFrame>;
}

const hexDefinition = defineChart({
  marks: [hexbin(latencies, { x: "latency", y: "tokens", binWidth: 22, color: "count", r: 10, stroke: "var(--background-primary)", strokeWidth: 1 })],
  scales: {
    x: { scale: scaleLinear().domain([0, 2.4]), axis: { label: "Response time (seconds)" } },
    y: { scale: scaleLinear, grid: true, axis: { label: "Generated tokens" } },
  }, color: {resolver:skyDensity()},
}, { tooltip: { use: tooltip } });
export function HexbinExample() {
  return <ChartFrame slug="hexbin"><Chart definition={hexDefinition} ariaLabel="Latency and generated tokens aggregated into responsive hexagonal bins; color shows request count" height={324} /></ChartFrame>;
}

export const contourDefinition = defineChart({
  marks: [
    densityContour(latencies, { x: "latency", y: "tokens", bandwidth: 18, cellSize: 4, thresholds: 7, fill: colors[0]!, fillOpacity: 0.16, stroke: colors[0]!, strokeOpacity: 0.78, strokeWidth: 1 }),
    dot(latencies, { x: "latency", y: "tokens", r: 2, fill: "var(--muted-foreground)", fillOpacity: 0.28 }),
  ],
  scales: {
    x: { scale: scaleLinear().domain([0, 2.4]), axis: { label: "Response time (seconds)" } },
    y: { scale: scaleLinear, grid: true, axis: { label: "Generated tokens" } },
  },
}, { tooltip: { use: tooltip, content: points => {
  const point = points[0];
  return { title: point?.datum.model ?? "Request sample", rows: point ? [
    { label: "Response time", value: `${point.datum.latency.toFixed(2)} s` },
    { label: "Generated tokens", value: `${point.datum.tokens}` },
  ] : [] };
} } });
export function ContourExample() {
  return <ChartFrame slug="contour"><Chart definition={contourDefinition} ariaLabel="Request concentration contours with an 18 pixel shared estimation bandwidth" height={324} /></ChartFrame>;
}

export const densityExamples: Record<string, ComponentType> = {
  heatmap: HeatmapExample, "calendar-heatmap": CalendarHeatmapExample,
  hexbin: HexbinExample, contour: ContourExample,
};
