import type { ChartPoint, ChartTooltipContent, ChartValue } from '@tanstack/charts';
import type { ModelDatum } from './data';

export type InspectionModel = Omit<ModelDatum, 'latency'> & { latency: number | null; cachedRequests?: number | null };
export const finiteMetric = (value: number | null | undefined, format: (value: number) => string) =>
  typeof value === 'number' && Number.isFinite(value) ? format(value) : '—';
export function modelMetrics(row: InspectionModel): [string, string][] {
  return [
    ['Task success', finiteMetric(row.score, value => `${value.toFixed(1)}%`)],
    ['Cost / 1k', finiteMetric(row.cost, value => `$${value.toFixed(2)}`)],
    ['Response time', finiteMetric(row.latency, value => `${value.toFixed(1)} s`)],
    row.cachedRequests !== undefined
      ? ['Cached requests', finiteMetric(row.cachedRequests, value => value.toLocaleString('en-US'))]
      : ['Evaluations', row.sampleCount.toLocaleString('en-US')],
  ];
}
/** Caller-owned evaluation fields;the chart host has no model schema. */
export function modelTooltipContent<TX extends ChartValue, TY extends ChartValue>(
  points: readonly ChartPoint<InspectionModel, TX, TY>[],
): ChartTooltipContent {
  const row = points[0]?.datum;
  return row ? { title: row.model, rows: [{label:'Lab',value:row.lab},...modelMetrics(row).map(([label,value])=>({label,value}))] } : { rows: [] };
}
