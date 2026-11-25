import { tooltip } from "@tanstack/charts/tooltip";
import type { ComponentType } from "react";
import { curveStepAfter } from "d3-shape";
import { d3Curve } from "@tanstack/charts/d3/shape";
import { binX, boxX, defineChart, dot, lineY, normalize, rect, ruleX, violinX, ridgelineY } from "@tanstack/charts";
import { dodgeY } from "@tanstack/charts/dodge";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { scalePoint } from "@tanstack/charts/scales/point";
import { Chart } from "@/components/ui/chart";
import { ChartFrame, chartTheme, modelColor, modelColorScale } from "./shared";
import { groupedLatencies, latencies } from "./data";
import { subtleFill, subtleGradients } from "./paint";

const thresholds = Array.from({ length: 13 }, (_, index) => index * 0.2);
const histogramRows = binX(latencies, {
  value: "latency", thresholds,
  outputs: { count: { reduce: "count" } },
});

export const histogramDefinition = defineChart({
  gradients: subtleGradients("value-y", [modelColor("GPT-5.4 mini")]),
  marks: [subtleFill(rect(histogramRows, { x1: "x1", x2: "x2", y1: () => 0, y2: "count", fill: modelColor("GPT-5.4 mini"), inset: 1 }), "value-y")],
  scales: {
    x: { scale: scaleLinear().domain([0, 2.4]), axis: { label: "Response time (seconds)" } },
    y: { scale: scaleLinear().domain([0, 250]), grid: true, axis: { label: "Requests" } },
  },
}, { tooltip: { use: tooltip } });

export function HistogramExample() {
  return <ChartFrame slug="histogram"><Chart definition={histogramDefinition} ariaLabel="Response-time distribution, 1,200 requests in fixed 200 millisecond bins" height={324} /></ChartFrame>;
}

export const boxDefinition = defineChart({
  gradients: subtleGradients("both-x"),
  marks: ["GPT-5.4 mini", "Claude Sonnet 4.6", "Claude Haiku 4.5"].map(model => subtleFill(boxX(groupedLatencies.filter(row => row.model === model), { x: "latency", y: "model", key: "id", fill: modelColor(model), stroke: chartTheme.foreground }), "both-x")),
  scales: {
    x: { scale: scaleLinear, grid: true, axis: { label: "Response time (seconds)" } },
    y: { scale: scalePoint<string>().domain(["GPT-5.4 mini", "Claude Sonnet 4.6", "Claude Haiku 4.5"]).padding(0.5) },
  },
}, { tooltip: { use: tooltip } });
export function BoxplotExample() {
  return <ChartFrame slug="boxplot"><Chart definition={boxDefinition} ariaLabel="Latency by model, showing median, quartiles, Tukey whiskers, and outliers" height={324} /></ChartFrame>;
}

// Gaussian KDE policy is caller-owned: a common 200 ms bandwidth and grid.
const bandwidth=.2;
const profiles=["GPT-5.4 mini","Claude Sonnet 4.6","Claude Haiku 4.5"].flatMap(model=>{
 const observations=groupedLatencies.filter(row=>row.model===model);
 const estimates=Array.from({length:65},(_,i)=>{
   const x=i*.05;
   const density=observations.reduce((sum,row)=>sum+Math.exp(-.5*Math.pow((x-row.latency)/bandwidth,2)),0)/(observations.length*bandwidth*Math.sqrt(2*Math.PI));
   return {model,x,density};
 });
 const peak=Math.max(...estimates.map(row=>row.density));
 return estimates.map(row=>({...row,width:row.density/peak}));
});
const violinDefinition = defineChart({
  marks: [violinX(profiles, { y: "model", x: "x", width: "width", span: 0.74, color: "model" })],
  scales: {
    x: { scale: scaleLinear().domain([0, 3.2]), grid: true, axis: { label: "Response time (seconds)" } },
    y: { scale: scalePoint<string>().domain(["GPT-5.4 mini", "Claude Sonnet 4.6", "Claude Haiku 4.5"]).padding(0.5) },
  }, color: { domain: ["GPT-5.4 mini", "Claude Sonnet 4.6", "Claude Haiku 4.5"], range: ["GPT-5.4 mini", "Claude Sonnet 4.6", "Claude Haiku 4.5"].map(modelColor) },
}, { tooltip: { use: tooltip } });
export function ViolinExample() {
  return <ChartFrame slug="violin"><Chart definition={violinDefinition} ariaLabel="Response-time Gaussian density profiles by model with a shared 200 millisecond bandwidth" height={324} /></ChartFrame>;
}

export const ecdfRows = [...latencies].sort((a, b) => a.latency - b.latency).map((row, index) => ({
  ...row, cumulativeShare: (index + 1) / latencies.length,
}));
const ecdfDefinition = defineChart({
  marks: [lineY(ecdfRows, { x: "latency", y: "cumulativeShare", curve: d3Curve(curveStepAfter), stroke: modelColor("GPT-5.4 mini"), strokeWidth: 2 }), ruleX([2], { stroke: chartTheme.muted, strokeDasharray: "4 4" })],
  scales: {
    x: { scale: scaleLinear().domain([0, 2.4]), axis: { label: "Response time (seconds)" } },
    y: { scale: scaleLinear().domain([0, 1]), grid: true, axis: { label: "Requests at or below latency", ticks: { format: (value: number) => `${Math.round(value * 100)}%` } } },
  },
}, { tooltip: { use: tooltip } });
export function EcdfExample() {
  return <ChartFrame slug="ecdf"><Chart definition={ecdfDefinition} ariaLabel="Empirical cumulative distribution of 1,200 requests; dashed target at 2 seconds" height={324} /></ChartFrame>;
}

const beeswarmRows = latencies.filter((_, index) => index % 12 === 0).map((row) => ({ ...row, cohort: "All requests" }));
const beeswarmDefinition = defineChart({color:modelColorScale,
  marks: [dot(beeswarmRows, { x: "latency", key: "id", r: 3.5, color: "model", layout: dodgeY({ anchor: "middle", padding: 1 }) })],
  scales: {
    x: { scale: scaleLinear().domain([0, 2.4]), axis: { label: "Response time (seconds)" } },
    y: null,
  },
}, { tooltip: { use: tooltip } });
export function BeeswarmExample() {
  return <ChartFrame slug="beeswarm" subtitle="Every 12th request · each point retains its measured latency"><Chart definition={beeswarmDefinition} ariaLabel="Individual sampled response times placed with the native dodge layout" height={324} /></ChartFrame>;
}

const ridgeSamples = groupedLatencies.map(row => ({ ...row }));
const ridgeBins = normalize(binX(ridgeSamples, { value: "latency", by: "model", thresholds: Array.from({length:17},(_,index)=>index*.2), outputs: { count: { reduce: "count" } } }), {
  value: "count", by: "model", basis: "max", as: "height",
});
const ridgelineDefinition = defineChart({
  marks: [ridgelineY(ridgeBins, { x: "x", y: "model", height: "height", overlap: 0.68, color: "model" })],
  scales: {
    x: { scale: scaleLinear().domain([0, 3.2]), axis: { label: "Response time (seconds)" } },
    y: { scale: scalePoint<string>().domain(["GPT-5.4 mini", "Claude Sonnet 4.6", "Claude Haiku 4.5"]).padding(0.55) },
  }, color: { domain: ["GPT-5.4 mini", "Claude Sonnet 4.6", "Claude Haiku 4.5"], range: ["GPT-5.4 mini", "Claude Sonnet 4.6", "Claude Haiku 4.5"].map(modelColor) },
}, { tooltip: { use: tooltip } });
export function RidgelineExample() {
  return <ChartFrame slug="ridgeline"><Chart definition={ridgelineDefinition} ariaLabel="Model response-time profiles using shared fixed bins and shared latency axis" height={324} /></ChartFrame>;
}

export const distributionExamples: Record<string, ComponentType> = {
  histogram: HistogramExample, boxplot: BoxplotExample, violin: ViolinExample,
  ecdf: EcdfExample, beeswarm: BeeswarmExample, ridgeline: RidgelineExample,
};
