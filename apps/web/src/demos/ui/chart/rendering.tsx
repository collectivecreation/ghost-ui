import { subtleFill, subtleGradients } from "./paint";
import { decorative } from "@tanstack/charts/mark/decorative";
import { useMemo, useState, type ComponentType } from 'react';
import { defineChart, dot, barX, text } from '@tanstack/charts';
import { scaleLinear } from '@tanstack/charts/scales/linear';
import { scaleBand } from '@tanstack/charts/scales/band';
import { canvasChartRenderer } from '@tanstack/charts/canvas';
import { motion } from '@tanstack/charts/motion';
import { tooltip } from '@tanstack/charts/tooltip';
import { Chart } from '@/components/ui/chart';
import { Button } from '@/components/ui/button';
import { ChartFrame, chartTheme, modelColor, modelColorScale } from './shared';
import { models } from './data';
import { modelTooltipContent } from './inspection-format';

/** Fixed-seed caller fixture. It is imported only with optional rendering examples. */
export function requestObservations(){let state=42;const random=()=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296;};return Array.from({length:2000},(_,index)=>{const tokens=Math.round(100+1900*random());const latency=Math.max(.05,Math.min(2,.12+tokens/1800+.6*(random()+random()+random()-1.5)));return{id:`request-${index+1}`,tokens,latency,model:models[2]!.model,lab:models[2]!.lab};});}
export function RendererHybridExample(){const rows=useMemo(requestObservations,[]);const definition=useMemo(()=>defineChart({color:modelColorScale,marks:[dot(rows,{x:'tokens',y:'latency',r:1.7,color:'model',renderer:canvasChartRenderer,key:'id'})],scales:{x:{scale:scaleLinear().domain([0,2000]),grid:true,axis:{label:'Output tokens'}},y:{scale:scaleLinear().domain([0,2]),grid:true,axis:{label:'Response time (s)'}}},theme:chartTheme}, {tooltip:{use:tooltip,content:points=>({title:points[0]?.datum.model,rows:points[0]?[{label:'Request',value:points[0].datum.id},{label:'Output tokens',value:points[0].datum.tokens.toLocaleString('en-US')},{label:'Response time',value:`${points[0].datum.latency.toFixed(2)} s`}]:[]})}}),[rows]);return <ChartFrame slug="renderer-hybrid" className="chart-example-architecture"><Chart definition={definition} height={324} ariaLabel="Two thousand deterministic GPT-5.4 mini requests rendered in a Canvas layer with SVG guides"/></ChartFrame>;}
function RankingMotion({slug}:{slug:string}){
 const [updated,setUpdated]=useState(false);
 const renderer=useMemo(()=>motion({transition:{type:'spring',stiffness:170,damping:18},respectReducedMotion:true}),[]);
 const rows=useMemo(()=>models.map((row,index)=>({...row,score:updated?[91.2,89.7,93.4,85.5,82,79.6][index]!:row.score})).sort((a,b)=>b.score-a.score),[updated]);
 const definition=useMemo(()=>defineChart({gradients:subtleGradients("value-x"),marks:[subtleFill(barX(rows,{y:'model',x:'score',key:'id',color:'model',maxThickness:24}),"value-x"),decorative(text(rows,{y:'model',x:()=>100,text:row=>`${row.score.toFixed(1)}%`,key:'id',dx:32,anchor:'end',fill:chartTheme.foreground,fontSize:12}))],scales:{x:{scale:scaleLinear().domain([0,100]),axis:{label:'Task success (%)',ticks:false,line:false}},y:{scale:()=>scaleBand<string>().domain(rows.map(row=>row.model)).padding(.25),axis:{ticks:{line:false,format:value=>models.find(row=>row.model===value)?.shortLabel??value},line:false}}},color:{domain:models.map(row=>row.model),range:models.map(row=>modelColor(row.model))},theme:chartTheme,margin:{right:40,top:12,bottom:48}}, {tooltip:{use:tooltip,content:modelTooltipContent}}),[rows]);
 return <ChartFrame slug={slug} className="chart-example-architecture"><Chart definition={definition} renderer={renderer} height={324} ariaLabel="AI model ranking with native keyed motion and reduced-motion support"/><div className="chart-example-controls"><Button variant="outline" onClick={()=>setUpdated(value=>!value)}>Run evaluation</Button>{updated&&<p className="chart-example-result" role="status">Evaluation complete · 1,200 prompts</p>}</div></ChartFrame>;
}
export function MotionUpdateExample(){return <RankingMotion slug="motion-update"/>;}
export function MotionReducedExample(){return <RankingMotion slug="motion-reduced"/>;}
export const renderingExamples:Record<string,ComponentType>={'renderer-hybrid':RendererHybridExample,'motion-update':MotionUpdateExample,'motion-reduced':MotionReducedExample};
