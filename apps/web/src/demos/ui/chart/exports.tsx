import type { ComponentType } from "react";
import { SpendDataView } from "./data-views";

export function ExportChartExample() { return <SpendDataView slug="export-chart" initialView="chart" />; }
export const exportExamples: Record<string, ComponentType> = { "export-chart": ExportChartExample };
