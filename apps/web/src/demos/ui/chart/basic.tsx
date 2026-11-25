import { tooltip } from "@tanstack/charts/tooltip";
import { defineChart, lineY } from "@tanstack/charts";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { Chart } from "@/components/ui/chart";

const rows = [
  { week: 1, success: 61 }, { week: 2, success: 65 },
  { week: 3, success: 64 }, { week: 4, success: 71 },
];
const definition = defineChart({
  marks: [lineY(rows, { x: "week", y: "success", points: true })],
  scales: {
    x: { scale: scaleLinear().domain([1,4]), axis: { label: "Week", ticks: {values:[1,2,3,4],line:false} } },
    y: { scale: scaleLinear().domain([0,100]), grid: true, axis: { label: "Task success (%)" } },
  },
  theme: { grid: "var(--border)", muted: "var(--muted-foreground)" },
}, { tooltip: { use: tooltip } });
export default function BasicChartExample() {
  return <Chart definition={definition} ariaLabel="Support agent weekly task success" />;
}
