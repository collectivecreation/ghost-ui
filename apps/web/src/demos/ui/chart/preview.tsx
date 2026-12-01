import { barY, defineChart, stack, type ChartTooltipInput } from "@tanstack/charts";
import { scaleBand } from "@tanstack/charts/scales/band";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { tooltip } from "@tanstack/charts/tooltip";
import { portal } from "@tanstack/charts/tooltip/portal";
import { Chart } from "@/components/ui/chart";
import { ChartFrame, Legend, chartTheme } from "./shared";
import "./request-mix.css";

const providers = [
  { label: "Meta", model: "Muse Wonder", color: "#4D93F5" },
  { label: "Google", model: "Gemini 3.5 Flash", color: "#E8B522" },
  { label: "Anthropic", model: "Claude Sonnet 4.6", color: "#E8969D" },
  { label: "OpenAI", model: "GPT-5.4", color: "#858795" },
  { label: "Qwen", model: "Qwen 4", color: "#F78945" },
  { label: "Grok", model: "Grok 4.7", color: "#A17CE3" },
  { label: "Step", model: "Step 5", color: "#2CBDAD" },
  { label: "Tencent", model: "Hy4", color: "#88CDF4" },
  { label: "Nvidia", model: "Nemotron 3.5", color: "#9FC653" },
];

// Illustrative weekly request counts in provider order.
const weeks = [
  ["Aug 17", [88, 77, 55, 57, 30, 25, 13, 14, 10]],
  ["Aug 24", [91, 80, 50, 55, 33, 24, 12, 13, 13]],
  ["Aug 31", [101, 78, 52, 55, 28, 28, 15, 14, 11]],
  ["Sep 7",  [108, 65, 49, 57, 32, 30, 18, 17, 11]],
  ["Sep 14", [103, 74, 50, 56, 42, 29, 18, 18, 12]],
  ["Sep 21", [97, 76, 51, 60, 44, 33, 20, 22, 12]],
  ["Sep 28", [87, 91, 48, 59, 47, 34, 23, 21, 13]],
  ["Oct 5",  [85, 104, 46, 57, 45, 35, 21, 22, 15]],
  ["Oct 12", [100, 98, 53, 59, 42, 33, 25, 24, 16]],
  ["Oct 19", [114, 98, 60, 55, 46, 35, 27, 25, 17]],
  ["Oct 26", [119, 88, 60, 52, 56, 37, 31, 24, 18]],
  ["Nov 2",  [111, 83, 62, 54, 67, 43, 35, 28, 19]],
  ["Nov 9",  [104, 86, 69, 55, 71, 50, 42, 27, 20]],
  ["Nov 16", [103, 97, 66, 54, 66, 46, 47, 33, 22]],
  ["Nov 23", [101, 108, 63, 59, 68, 41, 50, 40, 25]],
  ["Nov 30", [108, 118, 66, 67, 61, 42, 54, 43, 28]],
] as const;

const rows = weeks.flatMap(([week, counts]) => {
  const total = counts.reduce<number>((sum, count) => sum + count, 0);
  return providers.map((provider, index) => ({
    ...provider, week, requests: counts[index]!, share: counts[index]! / total,
  }));
});
const providerNames = providers.map(provider => provider.label);
const weekNames = weeks.map(([week]) => week);
const percent = new Intl.NumberFormat("en", { style: "percent", maximumFractionDigits: 1 });
const marks = [barY(rows, {
  x: "week", y: "requests", z: "label", color: "label",
  fillOpacity: 1, layout: stack({ order: providerNames, offset: "normalize" }),
})];
const color = { domain: providerNames, range: providers.map(provider => provider.color) };

function requestMixSpec(compact: boolean) {
  return {
    marks, color, theme: chartTheme,
    scales: {
      x: {
        scale: scaleBand<string>().domain(weekNames).padding(0.12),
        axis: { ticks: { values: compact ? ["Aug 17", "Oct 12", "Nov 30"] : ["Aug 17", "Sep 14", "Oct 12", "Nov 9", "Nov 30"] } },
      },
      y: {
        scale: scaleLinear().domain([0, 1]),
        grid: true,
        axis: { ticks: { values: compact ? [0, 0.5, 1] : [0, 0.25, 0.5, 0.75, 1], format: (value: number) => percent.format(value) } },
      },
    },
  };
}

const requestMixTooltip = {
  use: tooltip,
  className: "chart-request-mix-tooltip",
  anchor: { x: "point", y: "plot-center" },
  sort: "color-domain",
  motion: false,
  content: (points, { primaryPoint }) => ({
    title: points[0]?.datum.week,
    rows: points.map(({ datum, key }) => ({
      label: datum.model,
      value: percent.format(datum.share),
      color: datum.color,
      active: key === primaryPoint?.key,
    })),
  }),
} satisfies ChartTooltipInput<(typeof rows)[number], string, number, "dom">;

export const requestMixDefinition = defineChart(requestMixSpec(false), {
  focus: "group-x",
  tooltip: { ...requestMixTooltip, sticky: true },
});

export function ChartPreview() {
  return (
    <ChartFrame slug="preview" note={null}>
      <Chart definition={requestMixDefinition} height={300} ariaLabel="Weekly share of requests by AI provider, August 17 to November 30" />
      <Legend items={providers} />
    </ChartFrame>
  );
}

export const thumbnailDefinition = defineChart(requestMixSpec(true), {
  focus: "group-x",
  tooltip: { ...requestMixTooltip, portal, sticky: false },
});

export function ChartThumbnail() {
  return (
    <ChartFrame slug="thumbnail" className="chart-example-small" note={null}>
      <Chart definition={thumbnailDefinition} height={164} ariaLabel="Weekly AI provider request share" tabIndex={-1} />
    </ChartFrame>
  );
}
