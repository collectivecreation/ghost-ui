import { legendGap, softlyRoundedCells, subtleFill, subtleGradients } from "./paint";
import { useMemo, useState, type ComponentType } from 'react';
import { defineChart, barX, cell, dot, lineY } from '@tanstack/charts';
import { scaleBand } from '@tanstack/charts/scales/band';
import { scaleLinear } from '@tanstack/charts/scales/linear';
import { scaleLinear as d3Linear, scaleThreshold, scaleUtc, scaleLog } from 'd3-scale';
import { colorLegend, colorLegendItems, colorGradientLegend } from '@tanstack/charts/legend';
import { tooltip } from '@tanstack/charts/tooltip';
import { Chart } from '@/components/ui/chart';
import { ToggleGroup } from '@/components/ui/toggle-group';
import { Toggle } from '@/components/ui/toggle';
import { ChartFrame, chartTheme, colors, modelColor, labColors } from './shared';
import { models, type ModelDatum } from './data';
import { modelTooltipContent } from './inspection-format';

const labs=['OpenAI','Anthropic','Google DeepMind'];

const label=(value:string)=>models.find(row=>row.model===value)?.shortLabel??value;
function labDefinition(rows:readonly ModelDatum[],metric:'latency'|'score',legend?:ReturnType<typeof colorLegend>) {
 return defineChart({gradients:subtleGradients("value-x"),marks:[subtleFill(barX(rows,{y:'model',x:metric,color:'lab',inset:3,maxThickness:24}),"value-x")],
 scales:{x:{scale:scaleLinear().domain([0,metric==='latency'?2:100]),grid:true,axis:{label:metric==='latency'?'Response time (seconds)':'Task success (%)',ticks:{format:value=>metric==='latency'?`${value}`:`${value}%`}}},y:{scale:()=>scaleBand<string>().domain(models.map(row=>row.model)).padding(.25),axis:{ticks:{format:label}}}},
 color:{domain:labs,range:labColors,...(legend?{legend:legendGap(legend)}:{})},theme:chartTheme,margin:{right:24,top:12}},
 {tooltip:{use:tooltip,content:modelTooltipContent}});
}
export function LegendCategoricalExample(){const definition=useMemo(()=>labDefinition(models,'latency',colorLegend({placement:'bottom',items:colorLegendItems<string>()})),[]);return <ChartFrame slug="legend-categorical" className="chart-example-architecture"><Chart definition={definition} height={368} ariaLabel="AI model latency colored by lab with native categorical legend"/></ChartFrame>;}
export function LegendInteractiveExample(){
 const [visible,setVisible]=useState<readonly string[]>(labs);
 const rows=useMemo(()=>models.filter(row=>visible.includes(row.lab)),[visible]);
 const definition=useMemo(()=>labDefinition(rows,'score'),[rows]);
 return <ChartFrame slug="legend-interactive" className="chart-example-architecture"><div className="chart-example-controls"><ToggleGroup multiple aria-label="Visible AI labs" value={visible} onValueChange={setVisible} content="icon-text" variant="ghost" size="sm">{labs.map((lab,index)=><Toggle key={lab} value={lab} icon={<span style={{display:'inline-block',width:12,height:3,background:labColors[index]}}/>}>{lab}</Toggle>)}</ToggleGroup></div><Chart definition={definition} height={368} ariaLabel="Evaluation pass rate filtered by AI lab"/>{rows.length===0&&<p className="chart-example-result" role="status">No models visible</p>}</ChartFrame>;
}
const tasks=['Support','Reasoning','Coding','Research','Writing'];
export const taskScores=models.flatMap((model,index)=>tasks.map((task,taskIndex)=>({...model,task,success:Math.max(60,Math.min(100,model.score+[0,-7,3,-4,2][(index+taskIndex)%5]!))})));
export function LegendContinuousExample(){
 const definition=useMemo(()=>defineChart(({width})=>({marks:[softlyRoundedCells(cell(taskScores,{x:'task',y:'model',color:'success',key:row=>`${row.id}-${row.task}`,inset:2}))],
 scales:{x:{scale:()=>scaleBand<string>().domain(tasks).padding(.04)},y:{scale:()=>scaleBand<string>().domain(models.map(row=>row.model)).padding(.1),axis:{ticks:{format:label}}}},
 color:{scale:d3Linear<string>().domain([60,80,100]).range(['var(--color-data-sky-soft)',colors[0]!,colors[2]!]).interpolate((a,b)=>t=>`color-mix(in srgb, ${a} ${(1-t)*100}%, ${b})`).clamp(true),legend:legendGap(colorGradientLegend({label:'Task success (%)',placement:'bottom',width:Math.max(80,width-24),format:value=>`${value}%`}))},theme:chartTheme}),
 {tooltip:{use:tooltip,content:points=>({title:points[0]?.datum.model,rows:points[0]?[{label:points[0].datum.task,value:`${points[0].datum.success.toFixed(1)}%`}]:[]})}}),[]);
 return <ChartFrame slug="legend-continuous" className="chart-example-architecture"><Chart definition={definition} height={368} ariaLabel="Task success by model with a native continuous color ramp"/></ChartFrame>;
}
export function LegendThresholdExample(){
 const definition=useMemo(()=>defineChart(({width})=>({gradients:subtleGradients('value-x'),marks:[subtleFill(barX(models,{y:'model',x:'latency',color:'latency',inset:3,maxThickness:24}),'value-x')],
 scales:{x:{scale:scaleLinear().domain([0,2]),grid:true,axis:{label:'Response time (seconds)'}},y:{scale:()=>scaleBand<string>().domain(models.map(row=>row.model)).padding(.25),axis:{ticks:{format:label}}}},
 color:{scale:scaleThreshold<number,string>().domain([.8,1.2]).range([colors[0]!,colors[1]!,colors[2]!]),legend:legendGap(colorLegend({placement:'bottom',label:'Response time',width:Math.max(80,width-24),format:value=>`${value.toFixed(1)} s`}))},theme:chartTheme}), {tooltip:{use:tooltip,content:modelTooltipContent}}),[]);
 return <ChartFrame slug="legend-threshold" className="chart-example-architecture"><Chart definition={definition} height={368} ariaLabel="Response times colored by exact native threshold bins"/></ChartFrame>;
}
export const volumeRadius=(volume:number)=>Math.sqrt(volume)*.24;
export function LegendSizeExample(){const definition=useMemo(()=>defineChart({marks:[dot(models,{x:'cost',y:'score',r:row=>volumeRadius(row.volume),color:'model'})],scales:{x:{scale:scaleLinear().domain([0,16]),axis:{label:'Cost per 1k requests (USD)',ticks:{format:value=>`$${value}`}}},y:{scale:scaleLinear().domain([0,100]),grid:true,axis:{label:'Task success (%)'}}},color:{domain:models.map(row=>row.model),range:models.map(row=>modelColor(row.model))},theme:chartTheme},{tooltip:{use:tooltip,content:modelTooltipContent}}),[]);
 return <ChartFrame slug="legend-size" className="chart-example-architecture"><Chart definition={definition} height={324} ariaLabel="Quality and cost with bubble area proportional to request volume"/><div className="chart-size-legend"><span>Requests</span>{[300,600,1200].map(volume=><svg key={volume} width="120" height="40" viewBox="0 0 120 40" aria-label={`${volume} requests`}><circle cx="16" cy="20" r={volumeRadius(volume)} fill="none" stroke="var(--muted-foreground)"/><text x="34" y="24" fill="var(--foreground)" fontSize="12">{volume.toLocaleString('en-US')}</text></svg>)}</div></ChartFrame>;
}
export const dailyEvaluations=[0,1,3,7,13,28].map((day,index)=>({id:`evaluation-${day}`,date:new Date(Date.UTC(2026,5,2+day)),count:[150,420,650,780,1150,1460][index]!}));
export const utcLabel=(date:Date)=>date.toLocaleDateString('en-US',{month:'short',day:'2-digit',timeZone:'UTC'});
export function ScaleTimeExample(){const definition=useMemo(()=>defineChart({marks:[lineY(dailyEvaluations,{x:'date',y:'count',stroke:colors[0],points:true})],scales:{x:{scale:scaleUtc().domain([dailyEvaluations[0]!.date,dailyEvaluations.at(-1)!.date]),axis:{label:'Observation date · UTC',ticks:{format:utcLabel}}},y:{scale:scaleLinear().domain([0,1500]),grid:true,axis:{label:'Evaluations completed'}}},theme:chartTheme},{tooltip:{use:tooltip}}),[]);return <ChartFrame slug="scale-time" className="chart-example-architecture"><Chart definition={definition} height={324} ariaLabel="Daily evaluations using elapsed UTC spacing"/></ChartFrame>;}
export function ScaleLogExample(){const rows=useMemo(()=>models.map((row,index)=>({...row,tailLatency:[.15,.5,1.8,7,30,70][index]!})),[]);const definition=useMemo(()=>defineChart({marks:[dot(rows,{x:'tailLatency',y:'model',r:5,color:'model'})],scales:{x:{scale:scaleLog().domain([.1,100]),grid:true,axis:{label:'Response time (seconds)',ticks:{values:[.1,1,10,100],format:value=>`${value}`}}},y:{scale:()=>scaleBand<string>().domain(models.map(row=>row.model)),axis:{ticks:{format:label}}}},color:{domain:models.map(row=>row.model),range:models.map(row=>modelColor(row.model))},theme:chartTheme}, {tooltip:{use:tooltip,content:points=>({title:points[0]?.datum.model,rows:points[0]?[{label:'Tail response time',value:`${points[0].datum.tailLatency} s`}]:[]})}}),[rows]);return <ChartFrame slug="scale-log" className="chart-example-architecture"><Chart definition={definition} height={324} ariaLabel="Illustrative tail response times on a positive logarithmic scale"/></ChartFrame>;}
export const guideExamples:Record<string,ComponentType>={'legend-categorical':LegendCategoricalExample,'legend-continuous':LegendContinuousExample,'legend-threshold':LegendThresholdExample,'legend-interactive':LegendInteractiveExample,'legend-size':LegendSizeExample,'scale-time':ScaleTimeExample,'scale-log':ScaleLogExample};
