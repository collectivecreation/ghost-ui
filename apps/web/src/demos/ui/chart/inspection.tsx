import { useMemo, useState, type ComponentType } from 'react';
import { defineChart, dot, lineY } from '@tanstack/charts';
import { scaleLinear } from '@tanstack/charts/scales/linear';
import { tooltip } from '@tanstack/charts/tooltip';
import { portal } from '@tanstack/charts/tooltip/portal';
import { Chart } from '@/components/ui/chart';
import { ChartFrame, chartTheme, colors } from './shared';
import { models, weekly } from './data';
import { ModelInspectionBody } from './inspection-content';
import { modelTooltipContent, type InspectionModel } from './inspection-format';

function ModelInspection({ slug, pinnedOnly = false, comparison = false, portaled = false, nullable = false, narrow = false }: {
  slug:string; pinnedOnly?:boolean; comparison?:boolean; portaled?:boolean; nullable?:boolean; narrow?:boolean;
}) {
  const [compared,setCompared]=useState<ReadonlySet<string>>(new Set());
  const rows=useMemo<readonly InspectionModel[]>(()=>models.map(row=>nullable&&row.id===models[2]!.id?{...row,latency:null,cachedRequests:0}:row),[nullable]);
  const definition=useMemo(()=>defineChart({
    marks:[dot(rows.filter(row=>row.id!==models[2]!.id),{x:'cost',y:'score',r:5,fill:colors[5]}),dot(rows.filter(row=>row.id===models[2]!.id),{x:'cost',y:'score',r:5,fill:colors[0]})],
    scales:{x:{scale:scaleLinear().domain([0,16]),axis:{label:'Cost per 1k requests (USD)',ticks:{values:[0,4,8,12,16],format:value=>`$${value}`}}},y:{scale:scaleLinear().domain([0,100]),grid:true,axis:{label:'Task success (%)'}}},
    theme:chartTheme,
  },{focus:'nearest',tooltip:{use:tooltip,sticky:true,visibility:pinnedOnly?'pinned':'focus',...(portaled?{portal,placement:'right' as const}:{}),content:modelTooltipContent}}),[rows,pinnedOnly,portaled]);
  const plot=<Chart definition={definition} height={324} ariaLabel="Task success and cost of six AI models"
    renderTooltipBody={context=><ModelInspectionBody context={context} compared={compared.has(context.primaryPoint?.datum.id??'')}
      {...(comparison?{onCompare:(id:string)=>setCompared(current=>new Set([...current,id]))}:{})}/>} />;
  return <ChartFrame slug={slug} className={`chart-example-architecture ${narrow?'chart-example-tooltip-narrow':''}`}>
    {slug==="tooltip-portal"?<div className="chart-example-portal-panel">{plot}</div>:plot}
    {compared.size>0&&<p role="status" className="chart-example-result">{compared.size} {compared.size===1?'model':'models'} in comparison</p>}
  </ChartFrame>;
}
const days=[2,4,6,8,11,14,17,20,23,26,28,30];
export const datedWeekly=weekly.map(row=>({...row,day:days[row.week-1]!,date:new Date(Date.UTC(2026,5,days[row.week-1]!))}));
export function TooltipGroupedExample(){
 const definition=useMemo(()=>defineChart({marks:[lineY(datedWeekly,{x:'day',y:'score',z:'model',stroke:row=>colors[row.series]!,points:true})],scales:{x:{scale:scaleLinear().domain([2,30]),axis:{ticks:{values:[2,8,20,30],format:value=>`Jun ${String(value).padStart(2,'0')}`}}},y:{scale:scaleLinear().domain([0,100]),grid:true,axis:{label:'Task success (%)'}}},theme:chartTheme},
 {focus:'group-x',tooltip:{use:tooltip,sticky:true,content:(points,context)=>({title:`Jun ${points[0]?.datum.day} · 2026`,rows:points.map(point=>({label:point.datum.model,value:`${point.datum.score}%`,color:colors[point.datum.series],active:context.primaryPoint?.key===point.key}))})}}),[]);
 return <ChartFrame slug="tooltip-grouped" className="chart-example-architecture"><Chart definition={definition} height={324} ariaLabel="Evaluation pass rate over June with grouped model inspection"/></ChartFrame>;
}
export function TooltipPointExample(){return <ModelInspection slug="tooltip-point"/>;}
export function TooltipRichExample(){return <ModelInspection slug="tooltip-rich" comparison/>;}
export function TooltipPortalExample(){return <ModelInspection slug="tooltip-portal" portaled/>;}
export function TooltipKeyboardExample(){return <ModelInspection slug="tooltip-keyboard" pinnedOnly comparison/>;}
export function TooltipDarkExample(){return <div data-ui-theme="dark" style={{width:'100%',minWidth:0}}><ModelInspection slug="tooltip-dark" portaled comparison/></div>;}
export function TooltipNarrowExample(){return <ModelInspection slug="tooltip-narrow" narrow portaled comparison/>;}
export function TooltipNullableExample(){return <ModelInspection slug="tooltip-nullable" nullable/>;}
export function TooltipDismissedExample(){return <ModelInspection slug="tooltip-dismissed" pinnedOnly comparison/>;}
export const inspectionExamples:Record<string,ComponentType>={
 'tooltip-point':TooltipPointExample,'tooltip-grouped':TooltipGroupedExample,'tooltip-rich':TooltipRichExample,'tooltip-portal':TooltipPortalExample,
 'tooltip-keyboard':TooltipKeyboardExample,'tooltip-dark':TooltipDarkExample,'tooltip-narrow':TooltipNarrowExample,'tooltip-nullable':TooltipNullableExample,'tooltip-dismissed':TooltipDismissedExample,
};
