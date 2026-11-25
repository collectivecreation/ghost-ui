import { useState, type ComponentType } from "react";
import { barX, defineChart, text } from "@tanstack/charts";
import { decorative } from "@tanstack/charts/mark/decorative";
import { scaleBand } from "@tanstack/charts/scales/band";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { tooltip } from "@tanstack/charts/tooltip";
import { Chart } from "@/components/ui/chart";
import { Switch } from "@/components/ui/switch";
import { ChartFrame } from "./shared";
import { models } from "./data";
import { buildScatterDefinition } from "./relationships";

const height = 324;
const modelDefinition = buildScatterDefinition(models);

export function NativeFocusExample() {
  return <ChartFrame slug="native-focus"><Chart definition={modelDefinition} height={height} focusEmphasis={false} ariaLabel="Model comparison retaining all authored colors during focus" /></ChartFrame>;
}

export function NativePlacementExample() {
  return <ChartFrame slug="native-placement"><Chart definition={modelDefinition} height={height} tooltipAvoidance="none" ariaLabel="Model comparison with native tooltip placement" /></ChartFrame>;
}

const labelColors = ["sky-strong", "emerald", "rose-soft", "amber", "indigo-strong", "slate-soft"].map(color => `var(--color-data-${color})`);
const labelRows = models.map((model, index) => ({ ...model, color: labelColors[index]! }));
export const labelContrastDefinition = defineChart({
  marks: [
    barX(labelRows, { x: "score", y: "shortLabel", key: "id", fill: row => row.color, maxThickness: 32 }),
    decorative(text(labelRows, { x: row => row.score / 2, y: "shortLabel", key: "id", text: row => `${row.score}%`, fill: "var(--foreground)", fontSize: 12 })),
  ],
  scales: { x: { scale: scaleLinear().domain([0, 100]), axis: { label: "Task success (%)" } }, y: { scale: () => scaleBand<string>().domain(labelRows.map(row => row.shortLabel)).padding(0.2) } },
}, { tooltip: { use: tooltip, content: points => {
  const row = points[0]?.datum;
  return row ? { title: row.model, rows: [{ label: "Task success", value: `${row.score}%` }] } : { rows: [] };
} } });

export function LabelContrastExample() {
  const [automatic, setAutomatic] = useState(true);
  return <ChartFrame slug="label-contrast">
    <Chart definition={labelContrastDefinition} labelContrast={automatic} height={height} ariaLabel="Model task success with readable labels across six color families" />
    <label className="chart-example-controls">
      <Switch.Root checked={automatic} onCheckedChange={setAutomatic} aria-label="Automatic text color"><Switch.Thumb /></Switch.Root>
      Automatic text color
    </label>
  </ChartFrame>;
}

export const presentationExamples: Record<string, ComponentType> = {
  "native-focus": NativeFocusExample,
  "native-placement": NativePlacementExample,
  "label-contrast": LabelContrastExample,
};
