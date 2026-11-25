import { Fragment } from 'react';
import type { ChartValue } from '@tanstack/charts';
import type { ChartTooltipBodyRenderContext } from '@tanstack/react-charts/tooltip';
import { Button } from '@/components/ui/button';

import { modelMetrics, type InspectionModel } from "./inspection-format";

export function ModelInspectionBody<TX extends ChartValue, TY extends ChartValue>({ context, onCompare, compared = false }: {
  context: ChartTooltipBodyRenderContext<InspectionModel, TX, TY>;
  onCompare?: (id: string) => void;
  compared?: boolean;
}) {
  const row = context.primaryPoint?.datum;
  if (!row) return context.defaultBody;
  const metrics = modelMetrics(row);
  return <div className="chart-inspection-content">
    <h4 data-chart-tooltip-label>{row.model}</h4><p data-chart-tooltip-value>{row.lab}</p>
    <dl>{metrics.map(([label, value]) => <Fragment key={label}><dt data-chart-tooltip-label>{label}</dt><dd data-chart-tooltip-value>{value}</dd></Fragment>)}</dl>
    {context.pinned && <div className="chart-inspection-actions">
      {onCompare && <Button size="sm" variant="solid" disabled={compared} onClick={() => onCompare(row.id)}>{compared ? 'Added' : 'Add to comparison'}</Button>}
      <Button size="sm" variant="ghost" onClick={context.dismiss}>Close</Button>
    </div>}
  </div>;
}
