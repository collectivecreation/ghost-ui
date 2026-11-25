import { tooltip } from "@tanstack/charts/tooltip";
import { decorative } from "@tanstack/charts/mark/decorative";
import type { ComponentType } from "react";
import { areaY, defineChart, lineY, ruleX, ruleY, text } from "@tanstack/charts";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { scalePoint } from "@tanstack/charts/scales/point";
import { Chart } from "@/components/ui/chart";
import { ChartFrame, chartTheme, colors, Legend, modelColor } from "./shared";
import { dailySpend, primaryWeekly, retirement, weekly } from "./data";
import { subtleFill, subtleGradients } from "./paint";

const lineDefinition = defineChart({
  marks: [lineY(primaryWeekly, { x: "week", y: "score", points: true, stroke: row => modelColor(row.model), strokeWidth: 2 })],
  scales: {
    x: { scale: () => scalePoint<number>().padding(0.2), axis: { label: "Evaluation week" } },
    y: { scale: scaleLinear().domain([0, 100]), grid: true, axis: { label: "Pass rate (%)" } },
  },
}, { tooltip: { use: tooltip } });

const multiLineDefinition = defineChart({
  marks: [
    lineY(weekly.filter(row => row.series === 0), { x: "week", y: "score", points: true, stroke: row => modelColor(row.model), strokeWidth: 2 }),
    lineY(weekly.filter(row => row.series === 1), { x: "week", y: "score", points: true, stroke: row => modelColor(row.model), strokeWidth: 2 }),
    lineY(weekly.filter(row => row.series === 2), { x: "week", y: "score", points: true, stroke: row => modelColor(row.model), strokeWidth: 2 }),
  ],
  scales: {
    x: { scale: () => scalePoint<number>().padding(0.2), axis: { label: "Evaluation week" } },
    y: { scale: scaleLinear().domain([0, 100]), grid: true, axis: { label: "Pass rate (%)" } },
  },
}, { tooltip: { use: tooltip } });

const debt = (() => {
  const rows: { id:string; month: number; balance: number }[] = [];
  let balance = 18000;
  rows.push({ id:"opening", month: 0, balance });
  for (let month = 1; month <= 24; month += 1) {
    rows.push({ id:`month-${month}-before`, month, balance });
    balance = Math.max(0, balance * 1.015 - 850);
    rows.push({ id:`month-${month}-after`, month, balance });
  }
  return rows;
})();
const stepDefinition = defineChart({
  marks: [lineY(debt, { x: "month", y: "balance", stroke: colors[0], strokeWidth: 2, points: false })],
  scales: {
    x: { scale: scaleLinear().domain([0, 24]), grid: false, axis: { label: "Month" } },
    y: { scale: scaleLinear().domain([0, 20000]), nice: true, grid: true, axis: { label: "Remaining balance (USD)" } },
  },
}, { tooltip: { use: tooltip } });

const spendDefinition = defineChart({
  gradients: subtleGradients("value-y", [colors[0]!]),
  marks: [
    decorative(subtleFill(areaY(dailySpend, { x: "day", y: "spend", fill: colors[0]!, fillOpacity: 0.22 }), "value-y")),
    lineY(dailySpend, { x: "day", y: "spend", stroke: colors[0], strokeWidth: 1.5 }),
  ],
  scales: {
    x: { scale: () => scalePoint<string>().padding(0.2), axis: { label: "Day" } },
    y: { scale: scaleLinear().domain([0, 140]), grid: true, axis: { label: "Inference spend (USD)" } },
  },
}, { tooltip: { use: tooltip } });

const rangeDefinition = defineChart({
  marks: [
    areaY(retirement, { x: "age", y1: "low", y2: "high", fill: colors[0], fillOpacity: 0.16 }),
    lineY(retirement, { x: "age", y: "balance", stroke: colors[0], strokeWidth: 2, points: false }),
  ],
  scales: {
    x: { scale: scaleLinear().domain([35, 65]), axis: { label: "Age" } },
    y: { scale: scaleLinear().domain([0,1500000]), grid: true, axis: { label: "Retirement balance (USD)",ticks:{values:[0,500000,1000000,1500000],format:(value:number)=>value===0?"$0":`$${value/1000000}M`} } },
  },
}, { tooltip: { use: tooltip } });

const annotationRows = [{ week: 8, target: 90, label: "90% target" }, { week: 8, target: 84, label: "Prompt update" }];
const annotationDefinition = defineChart({
  marks: [
    lineY(primaryWeekly, { x: "week", y: "score", points: true, stroke: row => modelColor(row.model), strokeWidth: 2 }),
    ruleX(annotationRows.slice(0,1),{x:"week",stroke:colors[5],strokeDasharray:"4 4"}),
    ruleY(annotationRows.slice(0, 1), { y: "target", stroke: colors[3], strokeWidth: 1, strokeDasharray: "4 4" }),
    text(annotationRows, { x: "week", y: "target", text: "label", fill: chartTheme.foreground, fontSize: 12, dx: 8, dy: -8 }),
  ],
  scales: {
    x: { scale: () => scalePoint<number>().padding(0.2), axis: { label: "Evaluation week" } },
    y: { scale: scaleLinear().domain([0, 100]), grid: true, axis: { label: "Pass rate (%)" } },
  },
}, { tooltip: { use: tooltip } });

export function LineExample() {
  return <ChartFrame slug="line"><Chart definition={lineDefinition} ariaLabel="Weekly support agent evaluation pass rate" height={324} /></ChartFrame>;
}

export function MultiLineExample() {
  return <ChartFrame slug="multi-line">
    <Legend items={[{ label: "GPT-5.4", color: modelColor("GPT-5.4") }, { label: "GPT-5.4 mini", color: modelColor("GPT-5.4 mini") }, { label: "Claude Haiku 4.5", color: modelColor("Claude Haiku 4.5") }]} />
    <Chart definition={multiLineDefinition} ariaLabel="Weekly pass rate by support agent model" height={324} />
  </ChartFrame>;
}

export function StepExample() {
  return <ChartFrame slug="step"><Chart definition={stepDefinition} ariaLabel="Debt balance after fixed monthly payments" height={324} /></ChartFrame>;
}

export function AreaExample() {
  return <ChartFrame slug="area"><Chart definition={spendDefinition} ariaLabel="Daily inference spend this week" height={324} /></ChartFrame>;
}

export function RangeAreaExample() {
  return <ChartFrame slug="range-area" note="Illustrative scenarios start at $100,000 and add $800 monthly. Returns compound monthly.">
    <Chart definition={rangeDefinition} ariaLabel="Retirement balance scenario range from age 35 to 65" height={324} />
  </ChartFrame>;
}

export function AnnotationExample() {
  return <ChartFrame slug="annotation"><Chart definition={annotationDefinition} ariaLabel="Weekly pass rate with a 90 percent target and prompt update annotation" height={324} /></ChartFrame>;
}

export const lineExamples: Record<string, ComponentType> = {
  line: LineExample,
  "multi-line": MultiLineExample,
  step: StepExample,
  area: AreaExample,
  "range-area": RangeAreaExample,
  annotation: AnnotationExample,
};

export { debt as debtRepaymentRows, annotationDefinition };
