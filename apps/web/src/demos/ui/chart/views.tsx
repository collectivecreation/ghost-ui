import { subtleFill, subtleGradients } from "./paint";
import { tooltip } from "@tanstack/charts/tooltip";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Chart } from "@/components/ui/chart";
import { ChartFrame } from "./shared";
import { facetChart, defineChart, dot, lineY, binX, rect } from "@tanstack/charts";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import type { ComponentType } from "react";
import { latencies, weekly } from "./data";
import { colors } from "./shared";

const facetRows = weekly.map(row => ({ ...row, task: ["Resolution", "Tool use", "Policy"][row.series]! }));
export const facetsDefinition = facetChart(facetRows, {
  by: "task", columns: 3, gap: 16, axes: "outer",
  label: task => String(task),
  chart(rows) {
    return {
      marks: [lineY(rows, { x: "week", y: "score", stroke: colors[0]!, strokeWidth: 1.8 }), dot(rows, { x: "week", y: "score", r: 2.5, fill: colors[0]! })],
      scales: {
        x: { scale: scaleLinear().domain([1, 12]) },
        y: { scale: scaleLinear().domain([40, 100]), grid: true },
      },
    };
  },
});
export function FacetsExample() {
  return <ChartFrame slug="facets"><Chart definition={facetsDefinition} ariaLabel="Weekly evaluation success by task across three facets, using a shared 40 to 100 percent scale" height={324} /></ChartFrame>;
}

export const linkedRows = latencies.filter((_, index) => index % 43 === 0).slice(0, 28);
const initiallySelected = new Set(linkedRows.slice(0, 9).map(row => row.id));
function linkedDefinitions(selectedIds: ReadonlySet<string>) {
  const selectedRows = linkedRows.filter(row => selectedIds.has(row.id));
  const coloredRows = linkedRows.map(row => ({ ...row, selected: selectedIds.has(row.id)?"selected":"other" }));
  const allBins = binX(linkedRows, { value: "latency", thresholds: [0, 0.4, 0.8, 1.2, 1.6, 2, 2.4], outputs: { count: { reduce: "count" } } });
  const selectedBins = binX(selectedRows, { value: "latency", thresholds: [0, 0.4, 0.8, 1.2, 1.6, 2, 2.4], outputs: { count: { reduce: "count" } } });
  return {
    scatter: defineChart({
      marks: [dot(coloredRows, { x: "latency", y: "tokens", key: "id", r: 5, color: "selected" })],
      scales: { x: { scale: scaleLinear().domain([0, 2.4]), axis: { label: "Response time (seconds)" } }, y: { scale: scaleLinear, grid: true, axis: { label: "Generated tokens" } } },
      color: { domain: ["other", "selected"], range: ["var(--muted-foreground)", colors[0]!] },
    }, { tooltip: { use: tooltip } }),
    histogram: defineChart({
      gradients: subtleGradients("value-y", [colors[0]!]),
      marks: [
        rect(allBins, { x1: "x1", x2: "x2", y1: () => 0, y2: "count", fill: "var(--muted-foreground)", fillOpacity: 0.22, inset: 2 }),
        subtleFill(rect(selectedBins, { x1: "x1", x2: "x2", y1: () => 0, y2: "count", fill: colors[0]!, inset: 2 }), "value-y"),
      ],
      scales: { x: { scale: scaleLinear().domain([0, 2.4]), axis: { label: "Response time (seconds)" } }, y: { scale: scaleLinear().domain([0, 10]), grid: true, axis: { label: "Selected requests" } } },
    }, { tooltip: { use: tooltip } }),
  };
}
export function LinkedViewsExample() {
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(initiallySelected);
  const definitions = useMemo(() => linkedDefinitions(selectedIds), [selectedIds]);
  const updateSelection = (point: { datum: (typeof linkedRows)[number] } | null) => {
    if (!point) return;
    setSelectedIds(previous => {
      const next = new Set(previous);
      if (next.has(point.datum.id)) next.delete(point.datum.id);
      else next.add(point.datum.id);
      return next;
    });
  };
  return <ChartFrame slug="linked-views" subtitle={`${selectedIds.size} of ${linkedRows.length} requests selected · support agent`}>
    <div className="chart-example-linked">
      <Chart definition={definitions.scatter} ariaLabel="Select requests by latency and generated tokens" height={324} onSelect={updateSelection} />
      <Chart definition={definitions.histogram} ariaLabel="Latency distribution for the selected requests" height={324} />
    </div>
    <div className="chart-example-controls"><Button variant="outline" size="sm" onClick={() => setSelectedIds(new Set())} disabled={selectedIds.size === 0}>Clear selection</Button></div>
  </ChartFrame>;
}

export const viewExamples: Record<string, ComponentType> = { facets: FacetsExample, "linked-views": LinkedViewsExample };
