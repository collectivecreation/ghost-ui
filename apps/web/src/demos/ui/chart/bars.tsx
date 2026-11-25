import { decorative } from "@tanstack/charts/mark/decorative";
import { tooltip } from "@tanstack/charts/tooltip";
import type { ComponentType } from "react";
import { barX, barY, defineChart, dot, group, link, text } from "@tanstack/charts";
import { waterfall } from "@tanstack/charts/transform/waterfall";
import { scaleBand } from "@tanstack/charts/scales/band";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { scalePoint } from "@tanstack/charts/scales/point";
import { Chart } from "@/components/ui/chart";
import { ChartFrame, chartTheme, colors, Legend, modelColor, modelColorScale } from "./shared";
import { models, dailySpend } from "./data";
import { subtleFill, subtleGradients } from "./paint";

const ranked = [...models].sort((a, b) => b.score - a.score);
const rankedDefinition = defineChart({
  gradients: subtleGradients("value-x"),
  marks: [
    subtleFill(barX(ranked, { y: "model", x: "score", fill: row => modelColor(row.model), inset: 2 }), "value-x"),
    decorative(text(ranked, { x: "score", y: "model", text: row => `${row.score.toFixed(1)}%`, fill: chartTheme.foreground, fontSize: 12, dx: 6, anchor: "start" })),
  ],
  scales: {
    x: { scale: scaleLinear().domain([0, 100]), grid: true, axis: { label: "Task success (%)" } },
    y: { scale: () => scaleBand<string>().domain(ranked.map(row => row.model)).padding(0.24) },
  },
}, { tooltip: { use: tooltip } });

const columnsDefinition = defineChart({
  gradients: subtleGradients("value-y", [colors[0]!]),
  marks: [subtleFill(barY(dailySpend, { x:"day", y:"spend", fill:colors[0], inset:5 }), "value-y")],
  scales: { x:{scale:scaleBand<string>().domain(dailySpend.map(row=>row.day)).padding(.2)}, y:{scale:scaleLinear().domain([0,140]),grid:true,axis:{label:"Inference spend (USD)"}} },
}, { tooltip: { use: tooltip } });

const grouped = ["GPT-5.4","GPT-5.4 mini","Claude Haiku 4.5"].flatMap((model,index)=>[
  {id:`${index}-coding`,model,task:"Coding",value:[88,85,79][index]!},
  {id:`${index}-reasoning`,model,task:"Reasoning",value:[82,78,73][index]!},
]);
const groupedDefinition=defineChart({
 gradients:subtleGradients("value-y",[colors[0]!,colors[1]!]),
 marks:[subtleFill(barY(grouped,{x:"model",y:"value",z:"task",color:"task",layout:group({padding:.12}),inset:1}),"value-y")],
 scales:{x:{scale:scaleBand<string>().domain(["GPT-5.4","GPT-5.4 mini","Claude Haiku 4.5"]).padding(.22)},y:{scale:scaleLinear().domain([0,100]),grid:true,axis:{label:"Success (%)"}}},
 color:{domain:["Coding","Reasoning"],range:[colors[0]!,colors[1]!]}
}, { tooltip: { use: tooltip } });
const signed=models.map((row,index)=>({id:row.id,model:row.model,value:[4.1,2.4,-1.8,3.2,-.9,1.1][index]!}));
const signedDefinition=defineChart({
 gradients:subtleGradients("value-x",[colors[1]!,colors[4]!]),
 marks:[subtleFill(barX(signed,{y:"model",x:"value",fill:row=>row.value>=0?colors[1]!:colors[4]!,inset:3}),"value-x")],
 scales:{x:{scale:scaleLinear().domain([-5,5]),grid:true,axis:{label:"Change in task success (pp)"}},y:{scale:scaleBand<string>().domain(models.map(row=>row.model)).padding(.25)}}
}, { tooltip: { use: tooltip } });

const lollipopRows = ranked.map(row => ({ id: row.id, model: row.model, score: row.score, label: `${row.score.toFixed(1)}%` }));
const lollipopDefinition = defineChart({color:modelColorScale,
  marks: [
    decorative(link(lollipopRows, { x1: () => 0, y1: "model", x2: "score", y2: "model", stroke: colors[5], strokeWidth: 1 })),
    dot(lollipopRows.filter(row => row.id !== "gpt-5.4-mini"), { x: "score", y: "model", color: "model", r: 5 }),
    dot(lollipopRows.filter(row => row.id === "gpt-5.4-mini"), { x: "score", y: "model", color: "model", r: 6 }),
    decorative(text(lollipopRows, { x: "score", y: "model", text: "label", fill: chartTheme.foreground, fontSize: 12, dx: 8, anchor: "start" })),
  ],
  scales: {
    x: { scale: scaleLinear().domain([0, 100]), grid: true, axis: { label: "Task success (%)" } },
    y: { scale: () => scalePoint<string>().domain(ranked.map(row => row.model)).padding(0.5) },
  },
}, { tooltip: { use: tooltip } });

const paired=models.map((row,index)=>({id:row.id,model:row.model,before:row.score-[7,10,8,6,7,9][index]!,after:row.score}));
const dumbbellDefinition = defineChart({color:modelColorScale,
  marks: [
    link(paired, { x1: "before", y1: "model", x2: "after", y2: "model", stroke: colors[5], strokeWidth: 2 }),
    dot(paired, { x: "before", y: "model", color: "model", fillOpacity: .35, r: 4 }),
    dot(paired, { x: "after", y: "model", color: "model", r: 4 }),
  ],
  scales: {
    x: { scale: scaleLinear().domain([0, 100]), grid: true, axis: { label: "Task success (%)" } },
    y: { scale: () => scalePoint<string>().domain(paired.map(row => row.model)).padding(0.5) },
  },
}, { tooltip: { use: tooltip } });

const financialSteps = [
  { id: "opening", order: 0, step: "Opening balance", amount: 10000 },
  { id: "income", order: 1, step: "Income", amount: 5000 },
  { id: "bills", order: 2, step: "Bills", amount: -1800 },
  { id: "tax", order: 3, step: "Tax", amount: -1000 },
  { id: "market", order: 4, step: "Market change", amount: 500 },
];
export const netWorthWaterfallRows = waterfall(financialSteps, { value: "amount", orderBy: "order", total: true });
export const waterfallDefinition = defineChart({
  gradients: subtleGradients("value-y", [colors[1]!, colors[4]!, colors[5]!]),
  marks: [subtleFill(barY(netWorthWaterfallRows, {
    x: row => row.kind === "total" ? "Closing balance" : row.step,
    y1: "start", y2: "end",
    fill: row => row.kind === "total" ? colors[5] : row.kind === "increase" ? colors[1] : colors[4],
    inset: 5,
  }), "value-y")],
  scales: {
    x: { scale: () => scaleBand<string>().domain(["Opening balance", "Income", "Bills", "Tax", "Market change", "Closing balance"]).padding(0.2) },
    y: { scale: scaleLinear().domain([0, Math.max(...netWorthWaterfallRows.flatMap(row => [row.start, row.end]))]).nice(), grid: true, axis: { label: "Net worth (USD)" } },
  },
}, { tooltip: { use: tooltip } });

export function RankedBarsExample() {
  return <ChartFrame slug="ranked-bars"><Chart definition={rankedDefinition} ariaLabel="Task success ranked by support agent model, highlighting GPT-5.4 mini" height={324} /></ChartFrame>;
}
export function ColumnsExample() {
  return <ChartFrame slug="columns"><Chart definition={columnsDefinition} ariaLabel="Task success by support workflow category" height={324} /></ChartFrame>;
}
export function GroupedBarsExample() {
  return <ChartFrame slug="grouped-bars"><Legend items={[{label:"Coding",color:colors[0]!},{label:"Reasoning",color:colors[1]!}]} /><Chart definition={groupedDefinition} ariaLabel="Task success by task category for GPT-5.4 mini and Claude Sonnet 4.6" height={324} /></ChartFrame>;
}
export function DivergingExample() {
  return <ChartFrame slug="diverging"><Chart definition={signedDefinition} ariaLabel="Positive and negative changes from the prior model release" height={324} /></ChartFrame>;
}
export function LollipopExample() {
  return <ChartFrame slug="lollipop"><Chart definition={lollipopDefinition} ariaLabel="Task success by model as a lollipop comparison" height={324} /></ChartFrame>;
}
export function DumbbellExample() {
  return <ChartFrame slug="dumbbell">
    <div className="chart-example-legend"><span><i style={{ background: "var(--foreground)", opacity: .35 }} />Before update</span><span><i style={{ background: "var(--foreground)" }} />After update</span></div>
    <Chart definition={dumbbellDefinition} ariaLabel="Matched task success before and after the prompt update" height={324} />
  </ChartFrame>;
}
export function WaterfallExample() {
  return <ChartFrame slug="waterfall"><Chart definition={waterfallDefinition} ariaLabel="Illustrative net worth waterfall from ten thousand to twelve thousand seven hundred dollars" height={324} /></ChartFrame>;
}

export const barExamples: Record<string, ComponentType> = {
  "ranked-bars": RankedBarsExample,
  columns: ColumnsExample,
  "grouped-bars": GroupedBarsExample,
  diverging: DivergingExample,
  lollipop: LollipopExample,
  dumbbell: DumbbellExample,
  waterfall: WaterfallExample,
};

export { ranked as rankedModelRows, paired as taskComparisonRows };
