import { tooltip } from "@tanstack/charts/tooltip";
import type { ComponentType } from "react";
import { defineChart } from "@tanstack/charts";
import { angleGrid, pie, polar, radialArc, radialArea, radialBarRadius, radialGrid, radialLine, radialText } from "@tanstack/charts/polar";
import { scaleBand } from "@tanstack/charts/scales/band";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { scalePoint } from "@tanstack/charts/scales/point";
import { curveLinearClosed } from "d3-shape";
import { Chart } from "@/components/ui/chart";
import { ChartFrame, chartTheme, colors, Legend, modelColor } from "./shared";
import { subtleFill, subtleGradients, lightColors } from "./paint";

export const inferenceSpendRows = [
  { id: "gpt-5.4-mini", model: "GPT-5.4 mini", usd: 4120 },
  { id: "claude-sonnet-4-6", model: "Claude Sonnet 4.6", usd: 3260 },
  { id: "claude-haiku-4-5-20251001", model: "Claude Haiku 4.5", usd: 2540 },
  { id: "gpt-5.4", model: "GPT-5.4", usd: 1880 },
  { id: "gemini-3.5-flash", model: "Gemini 3.5 Flash", usd: 680 },
] as const;
const spendSlices = pie(inferenceSpendRows, { value: "usd", gapAngle: 0.025 });
export const donutDefinition = defineChart({
  marks: [polar({
    inset: 8, radiusRatio: 0.88,
    marks: [
      radialArc(spendSlices, { innerRadius: ({ radius }) => radius * 0.57, cornerRadius: 3, color: "model", key: "id" }),
      radialText(spendSlices, { angle: "angle", radius: 0.96, text: row => `${row.model} ${Math.round(row.fraction * 100)}%`, fill: chartTheme.foreground, fontSize: 11, anchor: "middle" }),
      radialText([{ total: 12480, label: "this month" }], { angle: 0, radius: 0, text: row => `$${row.total.toLocaleString()}`, fill: chartTheme.foreground, fontSize: 20, fontWeight: 400, dy: -3 }),
    ],
    scales: { angle: { scale: scaleLinear().domain([0, Math.PI * 2]) }, radius: { scale: scaleLinear().domain([0, 1]) } },
  })],
  scales: { x: null, y: null },
  color: { domain: inferenceSpendRows.map(row => row.model), range: inferenceSpendRows.map(row => modelColor(row.model)) },
}, { tooltip: { use: tooltip, content: points => { const row = points[0]?.datum; return row && "model" in row ? { title: row.model, rows: [{ label: "Monthly spend", value: `$${row.usd.toLocaleString("en-US")}` }, { label: "Share", value: `${Math.round(row.fraction * 100)}%` }] } : { rows: [] }; } } });

export const outcomeRows = [
  { id: "resolved", outcome: "Resolved", tasks: 790 },
  { id: "escalated", outcome: "Escalated", tasks: 290 },
  { id: "failed", outcome: "Failed", tasks: 120 },
] as const;
const outcomeSlices = pie(outcomeRows, { value: "tasks", gapAngle: 0.025 });
export const pieDefinition = defineChart({
  marks: [polar({
    inset: 12, radiusRatio: 0.86,
    marks: [
      radialArc(outcomeSlices, { color: "outcome", key: "id", stroke: "var(--background-primary)", strokeWidth: 1 }),
      radialText(outcomeSlices, { angle: "angle", radius: 0.68, text: row => `${row.outcome} ${Math.round(row.fraction * 100)}%`, fill: chartTheme.foreground, fontSize: 12, anchor: "middle" }),
    ],
    scales: { angle: { scale: scaleLinear().domain([0, Math.PI * 2]) }, radius: { scale: scaleLinear().domain([0, 1]) } },
  })],
  scales: { x: null, y: null },
  color: { domain: outcomeRows.map(row => row.outcome), range: [lightColors[1]!, lightColors[3]!, lightColors[4]!] },
}, { tooltip: { use: tooltip, content: points => { const row = points[0]?.datum; return row ? { title: row.outcome, rows: [{ label: "Tasks", value: row.tasks.toLocaleString("en-US") }, { label: "Share", value: `${Math.round(row.fraction * 100)}%` }] } : { rows: [] }; } } });

export const modelCapabilityRows = [
  { model: "GPT-5.4", dimension: "Coding", score: 82 }, { model: "GPT-5.4", dimension: "Reasoning", score: 76 }, { model: "GPT-5.4", dimension: "Tools", score: 88 }, { model: "GPT-5.4", dimension: "Vision", score: 69 }, { model: "GPT-5.4", dimension: "Research", score: 85 },
  { model: "GPT-5.4 mini", dimension: "Coding", score: 78 }, { model: "GPT-5.4 mini", dimension: "Reasoning", score: 72 }, { model: "GPT-5.4 mini", dimension: "Tools", score: 80 }, { model: "GPT-5.4 mini", dimension: "Vision", score: 61 }, { model: "GPT-5.4 mini", dimension: "Research", score: 74 },
] as const;
const dimensions = ["Coding", "Reasoning", "Tools", "Vision", "Research"] as const;
const atlasProProfile = modelCapabilityRows.filter(row => row.model === "GPT-5.4");
const atlasMiniProfile = modelCapabilityRows.filter(row => row.model === "GPT-5.4 mini");
export const radarDefinition = defineChart({
  gradients: subtleGradients("both-x"),
  marks: [subtleFill(polar({
    radiusRatio: 0.72,
    scales: {
      angle: { scale: scalePoint<string>().domain(dimensions), wrap: true },
      radius: { scale: scaleLinear().domain([0, 100]) },
    },
    guides: [radialGrid({ values: [0, 25, 50, 75, 100], shape: "polygon", stroke: "var(--border)" }), angleGrid({ labels: true, labelFontSize: 12 })],
    marks: [
      radialArea(atlasProProfile, { angle: "dimension", radius: "score", curve: curveLinearClosed, fill: modelColor("GPT-5.4"), fillOpacity: 0.2, stroke: modelColor("GPT-5.4"), strokeWidth: 1.5 }),
      radialLine(atlasProProfile, { angle: "dimension", radius: "score", curve: curveLinearClosed, stroke: modelColor("GPT-5.4"), strokeWidth: 2 }),
      radialArea(atlasMiniProfile, { angle: "dimension", radius: "score", curve: curveLinearClosed, fill: modelColor("GPT-5.4 mini"), fillOpacity: 0.2, stroke: modelColor("GPT-5.4 mini"), strokeWidth: 1.5 }),
      radialLine(atlasMiniProfile, { angle: "dimension", radius: "score", curve: curveLinearClosed, stroke: modelColor("GPT-5.4 mini"), strokeWidth: 2 }),
    ],
  }), "both-x")],
  scales: { x: null, y: null },
}, { tooltip: { use: tooltip, content: points => { const row = points[0]?.datum; return row ? { title: `${row.model} · ${row.dimension}`, rows: [{ label: "Score", value: `${row.score} / 100` }] } : { rows: [] }; } } });

export const independentBudgets = [
  { id: "gpt-5.4", model: "GPT-5.4", used: 18000, limit: 25000, percent: 72, track: 0 },
  { id: "gpt-5.4-mini", model: "GPT-5.4 mini", used: 9800, limit: 20000, percent: 49, track: 1 },
  { id: "claude-haiku-4-5-20251001", model: "Claude Haiku 4.5", used: 3500, limit: 10000, percent: 35, track: 2 },
] as const;
function budgetTrack(budget: (typeof independentBudgets)[number], track: number) {
  const slices = pie([
    { id: `${budget.id}-used`, model: budget.model, percent: budget.percent, status: "used" },
    { id: `${budget.id}-remaining`, model: budget.model, percent: 100 - budget.percent, status: "remaining" },
  ], { value: "percent", startAngle: -Math.PI * 0.75, endAngle: Math.PI * 0.75 });
  return radialArc(slices, {
    innerRadius: ({ radius }) => radius * (0.22 + track * 0.21),
    outerRadius: ({ radius }) => radius * (0.34 + track * 0.21),
    color: row=>row.status==="used"?budget.model:"remaining", key: "id", cornerRadius: 4,
  });
}
export const radialBarsDefinition = defineChart({
  marks: [polar({
    radiusRatio: 0.84,
    marks: independentBudgets.map((budget, index) => budgetTrack(budget, index)),
    scales: { angle: null, radius: null },
  })],
  scales: { x: null, y: null },
  color: { domain: [...independentBudgets.map(row=>row.model), "remaining"], range: [...independentBudgets.map(row=>modelColor(row.model)), "var(--muted)"] },
}, { tooltip: { use: tooltip } });

const gaugePercent = 72;
const gaugeParts = pie([
  { id: "used", value: gaugePercent },
  { id: "remaining", value: 100 - gaugePercent },
], { value: "value", startAngle: -Math.PI * 0.75, endAngle: Math.PI * 0.75 });
export const gaugeDefinition = defineChart({
  marks: [polar({
    radiusRatio: 0.84,
    scales: { angle: { scale: scaleLinear().domain([0, 1]) }, radius: { scale: scaleLinear().domain([0, 1]) } },
    marks: [
      radialArc(gaugeParts, { innerRadius: ({ radius }) => radius * 0.7, cornerRadius: 999, color: "id", key: "id" }),
      radialText([{ value: gaugePercent }], { angle: 0, radius: 0, text: row => `${row.value}%`, fill: chartTheme.foreground, fontSize: 24, fontWeight: 400, dy: -3 }),
    ],
  })],
  scales: { x: null, y: null },
  color: { domain: ["used", "remaining"], range: [colors[0]!, "var(--muted)"] },
}, { tooltip: { use: tooltip } });

export const hourlyRequests = [
  11, 8, 6, 5, 4, 6, 12, 20, 34, 48, 57, 62,
  66, 63, 59, 54, 51, 58, 72, 81, 76, 58, 39, 23,
].map((requests, hour) => ({ hour, label: `${String(hour).padStart(2, "0")}:00`, requests, areaRadius: Math.sqrt(requests) }));
export const roseDefinition = defineChart({
  marks: [polar({
    radiusRatio: 0.84,
    scales: {
      angle: { scale: () => scaleBand<number>().domain(hourlyRequests.map(row => row.hour)).padding(0.04) },
      radius: { scale: scaleLinear().domain([0, Math.sqrt(81)]) },
    },
    guides: [radialGrid({ values: [3, 6, 9], stroke: "var(--border)" }), angleGrid({ values: [0, 6, 12, 18], labels: true, format: value => `${String(value).padStart(2, "0")}:00`, labelFontSize: 11 })],
    marks: [radialBarRadius(hourlyRequests, { angle: "hour", radius: "areaRadius", color: "hour", key: "hour", fillOpacity: 0.82 })],
  })],
  scales: { x: null, y: null },
  color: { domain: hourlyRequests.map(row => row.hour), range: hourlyRequests.map((_, index) => colors[index % colors.length]!) },
}, { tooltip: { use: tooltip, content: points => { const row = points[0]?.datum; return row ? { title: `${row.label} UTC`, rows: [{ label: "Requests", value: row.requests.toLocaleString("en-US") }] } : { rows: [] }; } } });

export const hourlyLatency = [
  { hour: 0, latency: 132 }, { hour: 3, latency: 104 }, { hour: 6, latency: 92 }, { hour: 9, latency: 118 },
  { hour: 12, latency: 146 }, { hour: 15, latency: 171 }, { hour: 18, latency: 158 }, { hour: 21, latency: 144 },
  { hour: 24, latency: 132 },
];
export const polarLineDefinition = defineChart({
  marks: [polar({
    radiusRatio: 0.82,
    scales: { angle: { scale: scaleLinear().domain([0, 24]), wrap: true }, radius: { scale: scaleLinear().domain([0, 300]) } },
    guides: [radialGrid({ values: [100, 200, 300], stroke: "var(--border)" }), angleGrid({ values: [0, 6, 12, 18], labels: true, format: value => `${String(value).padStart(2, "0")}:00`, labelFontSize: 11 })],
    marks: [radialLine(hourlyLatency, { angle: "hour", radius: "latency", stroke: colors[0]!, strokeWidth: 2.2, points: true })],
  })],
  scales: { x: null, y: null },
}, { tooltip: { use: tooltip } });

export function DonutExample() {
  return <ChartFrame slug="donut" note="Monthly inference spend totals $12,480."><Legend items={inferenceSpendRows.map(row => ({ label: `${row.model} · $${row.usd.toLocaleString()}`, color: modelColor(row.model) }))} /><Chart definition={donutDefinition} ariaLabel="Current month inference spend by model, totaling 12,480 dollars" height={324} /></ChartFrame>;
}
export function PieExample() {
  return <ChartFrame slug="pie" note="Outcomes for 1,200 evaluation tasks."><Legend items={outcomeRows.map((row, index) => ({ label: `${row.outcome} · ${row.tasks}`, color: [lightColors[1]!, lightColors[3]!, lightColors[4]!][index]! }))} /><Chart definition={pieDefinition} ariaLabel="Task outcomes for 1,200 evaluation tasks, split into resolved, escalated and failed" height={324} /></ChartFrame>;
}
export function RadarExample() {
  return <ChartFrame slug="radar"><Legend items={[{ label: "GPT-5.4", color: modelColor("GPT-5.4") }, { label: "GPT-5.4 mini", color: modelColor("GPT-5.4 mini") }]} /><Chart definition={radarDefinition} ariaLabel="GPT-5.4 and GPT-5.4 mini capability scores on five shared 0 to 100 axes" height={324} /></ChartFrame>;
}
export function RadialBarsExample() {
  return <ChartFrame slug="radial-bars" note="Each model uses its own daily USD limit"><Legend items={independentBudgets.map(row => ({ label: `${row.model} · ${row.percent}% of $${row.limit.toLocaleString()}`, color: modelColor(row.model) }))} /><Chart definition={radialBarsDefinition} ariaLabel="Three model daily budgets shown as separate used and remaining radial tracks" height={324} /></ChartFrame>;
}
export function GaugeExample() {
  return <ChartFrame slug="gauge" note="$18,000 used of a $25,000 workspace limit"><Chart definition={gaugeDefinition} ariaLabel="Monthly workspace budget use: 18,000 dollars of a 25,000 dollar limit, or 72 percent" height={324} /></ChartFrame>;
}
export function RoseExample() {
  return <ChartFrame slug="rose" note="Hourly request counts in UTC."><Chart definition={roseDefinition} ariaLabel="Support agent requests by hour in UTC, with sector area representing volume" height={324} /></ChartFrame>;
}
export function PolarLineExample() {
  return <ChartFrame slug="polar-line" note="Median response time by hour in UTC."><Chart definition={polarLineDefinition} ariaLabel="Median support agent response latency by time of day in UTC on a cyclic 24-hour scale" height={324} /></ChartFrame>;
}

export const polarExamples: Record<string, ComponentType> = {
  donut: DonutExample, pie: PieExample, radar: RadarExample, "radial-bars": RadialBarsExample, gauge: GaugeExample, rose: RoseExample, "polar-line": PolarLineExample,
};
