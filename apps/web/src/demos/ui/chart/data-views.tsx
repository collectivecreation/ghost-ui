import { useState, type ComponentType } from "react";
import { defineChart, lineY } from "@tanstack/charts";
import { scalePoint } from "@tanstack/charts/scales/point";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { tooltip } from "@tanstack/charts/tooltip";
import { Chart, ChartToolbar } from "@/components/ui/chart";
import { Tabs } from "@/components/ui/tabs";
import { Table } from "@/components/ui/table";
import { ChartFrame, colors, chartTheme } from "./shared";
import { models, dailySpend } from "./data";
import { buildScatterDefinition } from "./relationships";
import { copyChartData, useChartGraphic } from "./graphic";

const height = 324;
const modelDefinition = buildScatterDefinition(models);
const modelCsv = [["Model", "Task success (%)", "Cost per 1k (USD)"], ...models.map(row => [row.model, row.score, row.cost])];
const spendCsv = [["Day", "Spend (USD)"], ...dailySpend.map(row => [row.day, row.spend])];
const spendDefinition = defineChart({
  marks: [lineY(dailySpend, { x: "day", y: "spend", stroke: colors[0], points: true })],
  scales: {
    x: { scale: () => scalePoint<string>().domain(dailySpend.map(row => row.day)).padding(0.2) },
    y: { scale: scaleLinear().domain([0, 140]), grid: true, axis: { label: "Inference spend (USD)" } },
  },
  theme: chartTheme,
}, { tooltip: { use: tooltip } });

export function ModelDataView({ slug = "chart-table" }: { slug?: string }) {
  const graphic = useChartGraphic("model-comparison");
  return <Tabs.Root variant="segmented" size="sm" width="full" defaultValue="chart" className="chart-data-view">
    <ChartFrame slug={slug} toolbar={<ChartToolbar onDownload={graphic.download} onCopy={() => copyChartData(modelCsv)} downloadDisabled={!graphic.ready} />}>
      <Tabs.Panel value="chart"><div style={{ minHeight: height }}><Chart definition={modelDefinition} height={height} onRender={graphic.onRender} ariaLabel="Task success and cost of six support agent models" /></div></Tabs.Panel>
      <Tabs.Panel value="table"><div style={{ minHeight: height }}>
        <Table.Root density="dense" layout="wrap" variant="ghost" className="chart-example-table" tableProps={{ "aria-label": "Model comparison values" }}>
          <Table.Header><Table.Row><Table.Head>Model</Table.Head><Table.Head alignment="numeric">Task success</Table.Head><Table.Head alignment="numeric">Cost / 1k</Table.Head></Table.Row></Table.Header>
          <Table.Body>{models.map(row => <Table.Row key={row.id}><Table.Cell>{row.model}</Table.Cell><Table.Cell alignment="numeric">{row.score.toFixed(1)}%</Table.Cell><Table.Cell alignment="numeric">${row.cost.toFixed(2)}</Table.Cell></Table.Row>)}</Table.Body>
        </Table.Root>
      </div></Tabs.Panel>
    </ChartFrame>
  </Tabs.Root>;
}

export function ChartTableExample() { return <ModelDataView />; }

export function SpendDataView({ slug = "chart-table-controlled", initialView = "table" }: { slug?: string; initialView?: "chart" | "table" }) {
  const [view, setView] = useState<"chart" | "table">(initialView);
  const graphic = useChartGraphic("daily-inference-spend");
  return <Tabs.Root variant="segmented" size="sm" width="full" value={view} onValueChange={value => { if (value === "chart" || value === "table") setView(value); }} className="chart-data-view">
    <ChartFrame slug={slug} toolbar={<ChartToolbar onDownload={graphic.download} onCopy={() => copyChartData(spendCsv)} downloadDisabled={!graphic.ready} />}>
      <Tabs.Panel value="chart"><div style={{ minHeight: height }}><Chart definition={spendDefinition} height={height} onRender={graphic.onRender} ariaLabel="Daily inference spend for the current week" /></div></Tabs.Panel>
      <Tabs.Panel value="table"><div style={{ minHeight: height }}>
        <Table.Root density="dense" layout="wrap" variant="ghost" className="chart-example-table" tableProps={{ "aria-label": "Daily inference spend values" }}>
          <Table.Header><Table.Row><Table.Head>Day</Table.Head><Table.Head alignment="numeric">Spend (USD)</Table.Head></Table.Row></Table.Header>
          <Table.Body>{dailySpend.map(row => <Table.Row key={row.day}><Table.Cell>{row.day}</Table.Cell><Table.Cell alignment="numeric">${row.spend.toFixed(2)}</Table.Cell></Table.Row>)}</Table.Body>
        </Table.Root>
      </div></Tabs.Panel>
    </ChartFrame>
  </Tabs.Root>;
}

export const dataViewExamples: Record<string, ComponentType> = {
  "chart-table": ChartTableExample,
  "chart-table-controlled": ControlledDataViewExample,
};

export function ControlledDataViewExample() { return <SpendDataView />; }
