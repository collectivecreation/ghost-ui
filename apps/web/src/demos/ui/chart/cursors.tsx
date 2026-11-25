import { legendGap, subtleFill, subtleGradients } from "./paint";
import { useCallback, useMemo, useState, type ComponentType } from 'react';
import { defineChart, lineY, barX, dot, group, type ChartRenderContext } from '@tanstack/charts';
import { scaleLinear } from '@tanstack/charts/scales/linear';
import { scaleBand } from '@tanstack/charts/scales/band';
import { scalePoint } from '@tanstack/charts/scales/point';
import { scaleUtc } from 'd3-scale';
import { curveLinearClosed } from 'd3-shape';
import { createChartCursor, cursorHost } from '@tanstack/charts/cursor';
import { continuousCursor, type ContinuousCursorPosition } from '@tanstack/charts/interaction/cursor';
import { controlledSignal } from '@tanstack/charts/interaction/signal';
import { keyedSelection, whenSelected } from '@tanstack/charts/selection';
import { polar, radialLine, radialGrid, angleGrid, focusGroupAngle } from '@tanstack/charts/polar';
import { colorLegend } from '@tanstack/charts/legend';
import { tooltip } from '@tanstack/charts/tooltip';
import { Chart } from '@/components/ui/chart';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { ChartFrame, chartTheme, colors, modelColor } from './shared';
import { datedWeekly } from './inspection';
import { models, type ModelDatum } from './data';
import { utcLabel } from './guides';
import { modelTooltipContent } from './inspection-format';
import { AxisBadge, nativeXTickCenter } from './axis-badge';

const start=new Date(Date.UTC(2026,5,2)),end=new Date(Date.UTC(2026,5,30));
const utcDateTimeLabel=(date:Date)=>`${date.toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'short',timeZone:'UTC'})} UTC`;
const xTime=()=>({scale:scaleUtc().domain([start,end]),axis:{ticks:{values:[2,8,20,30].map(day=>new Date(Date.UTC(2026,5,day))),format:utcLabel}}});
const seriesMarks=()=>[lineY(datedWeekly,{x:'date',y:'score',z:'model',stroke:row=>modelColor(row.model),points:true})];
export function CursorSharedExample(){
 const controller=useMemo(()=>createChartCursor<Date,number>({anchor:'value',value:{x:new Date(Date.UTC(2026,5,20))},source:'programmatic',pinned:false}),[]);
 const spend=useMemo(()=>[2,3,5,9,15,20,30].map((day,index)=>({id:`spend-${day}`,date:new Date(Date.UTC(2026,5,day)),usd:[14.2,12.8,11.7,10.4,8.9,8.3,7][index]!})),[]);
 const success=useMemo(()=>defineChart({marks:seriesMarks(),scales:{x:xTime(),y:{scale:scaleLinear().domain([0,100]),grid:true,axis:{label:'Task success (%)'}}},theme:chartTheme},{focus:'group-x',cursor:{use:cursorHost,controller,mode:'focus',match:'x',pin:true},tooltip:{use:tooltip,content:(points,context)=>({title:`${utcLabel(points[0]!.datum.date)} · 2026`,rows:points.map(point=>({label:point.datum.model,value:`${point.datum.score}%`,color:modelColor(point.datum.model),active:context.primaryPoint?.key===point.key}))})}}),[controller]);
 const cost=useMemo(()=>defineChart({marks:[lineY(spend,{x:'date',y:'usd',stroke:colors[1],points:true})],scales:{x:xTime(),y:{scale:scaleLinear().domain([0,15]),grid:true,axis:{label:'Spend per 1k requests (USD)',ticks:{format:value=>`$${value}`}}}},theme:chartTheme},{cursor:{use:cursorHost,controller,mode:'focus',match:'x',pin:true},tooltip:{use:tooltip,content:points=>({title:`${utcLabel(points[0]!.datum.date)} · 2026`,rows:points.map(point=>({label:'Spend / 1k requests',value:`$${point.datum.usd.toFixed(2)}`}))})}}),[controller,spend]);
 return <ChartFrame slug="cursor-shared" className="chart-example-architecture"><div className="chart-example-dual"><Chart definition={success} height={220} ariaLabel="Model success with a shared semantic date cursor"/><Chart definition={cost} height={220} ariaLabel="Request spend on its own scale with the same shared date cursor"/></div></ChartFrame>;
}
export function CursorContinuousExample(){
 const [position,setPosition]=useState<ContinuousCursorPosition<Date,number>|null>({x:new Date(Date.UTC(2026,5,20,12)),y:50});
 const [plotBounds,setPlotBounds]=useState<{x:number;width:number}|null>(null);
 const [badgeGeometry,setBadgeGeometry]=useState<{x:number;width:number;centerY:number}|null>(null);
 const onRender=useCallback(({scene,svg}:{scene:Pick<ChartRenderContext['scene'],'chart'|'width'|'scales'>;svg:SVGSVGElement})=>{
  const next={x:scene.chart.x,width:scene.chart.width};
  setPlotBounds(current=>current?.x===next.x&&current.width===next.width?current:next);
  const x=position?scene.scales.x?.map(position.x):undefined;
  const centerY=nativeXTickCenter(svg);
  const badge=x!==undefined&&centerY!==null?{x,width:scene.width,centerY}:null;
  setBadgeGeometry(current=>badge&&current?.x===badge.x&&current.width===badge.width&&current.centerY===badge.centerY?current:badge);
 },[position]);
 const definition=useMemo(()=>{
  const x=xTime();
  return defineChart({marks:seriesMarks(),scales:{x:{...x,axis:{...x.axis,tickLabels:{fontSize:11}}},y:{scale:scaleLinear().domain([0,100]),grid:true,axis:{label:'Task success (%)'}}},theme:chartTheme},
  {controls:[continuousCursor({position:controlledSignal(position,setPosition),yRule:false,marker:false,yLabel:false,xLabel:false})]});
 },[position]);
 const chosen=position?.x;
 return <ChartFrame slug="cursor-continuous" className="chart-example-architecture"><div style={{position:'relative',width:'100%',minWidth:0}}><Chart definition={definition} height={324} ariaLabel="Continuous evaluation time cursor between measured observations" onRender={onRender}/>
  <AxisBadge label={chosen?utcDateTimeLabel(chosen):null} sourceX={badgeGeometry?.x??0} chartWidth={badgeGeometry?.width??0} centerY={badgeGeometry?.centerY??0}/></div>
  <Slider.Root min={+start} max={+end} step={3600000} value={chosen?+chosen:+start} onValueChange={value=>setPosition({x:new Date(Array.isArray(value)?value[0]!:value),y:50})} style={plotBounds?{width:plotBounds.width,marginLeft:plotBounds.x,maxWidth:'none'}:undefined}>
   <Slider.Label>Evaluation time</Slider.Label>
   <Slider.Control><Slider.Track><Slider.Indicator/><Slider.Thumb aria-label="Evaluation time" getAriaValueText={(_formatted,value)=>utcDateTimeLabel(new Date(value))}/></Slider.Track></Slider.Control>
  </Slider.Root>
 </ChartFrame>;
}
const skills=['Support','Reasoning','Coding','Research'];
const profileModels=[models[0]!,models[2]!,models[3]!];
export const taskProfiles=profileModels.flatMap((model,series)=>skills.map((task,index)=>({...model,id:`${model.id}-${task}`,task,series,success:[[84,91,86,85],[81,88,89,82],[77,83,80,79]][series]![index]!})));
export function FocusGroupYExample(){const definition=useMemo(()=>defineChart({gradients:subtleGradients("value-x"),marks:[subtleFill(barX(taskProfiles,{y:'task',x:'success',z:'model',color:'model',layout:group({padding:.1}),maxThickness:8}),"value-x")],scales:{x:{scale:scaleLinear().domain([0,100]),grid:true,axis:{label:'Task success (%)',ticks:{format:value=>`${value}%`}}},y:{scale:()=>scaleBand<string>().domain(skills).padding(.24)}},color:{domain:profileModels.map(row=>row.model),range:profileModels.map(row=>modelColor(row.model))},theme:chartTheme},
 {focus:'group-y',tooltip:{use:tooltip,content:(points,context)=>({title:`${points[0]?.datum.task} · Jun 20, 2026`,rows:points.map(point=>({label:point.datum.model,value:`${point.datum.success}%`,color:modelColor(point.datum.model),active:context.primaryPoint?.key===point.key}))})}}),[]);return <ChartFrame slug="focus-group-y" className="chart-example-architecture"><Chart definition={definition} height={324} ariaLabel="Task performance across three AI models with native horizontal group focus"/></ChartFrame>;}
const radialSkills=['Reasoning','Coding','Writing','Retrieval','Instruction'];
export const radialProfiles=profileModels.flatMap((model,series)=>radialSkills.map((task,index)=>({...model,id:`${model.id}-${task}`,task,series,success:[[82,86,87,70,88],[76,89,88,78,82],[80,80,83,73,84]][series]![index]!})));
export function FocusRadialExample(){const definition=useMemo(()=>defineChart({marks:[polar({radiusRatio:.72,scales:{angle:{scale:scalePoint<string>().domain(radialSkills),wrap:true},radius:{scale:scaleLinear().domain([0,100])}},guides:[radialGrid({values:[25,50,75,100],shape:'polygon',stroke:'var(--border)'}),angleGrid({labels:true,labelFontSize:12})],marks:profileModels.map(model=>radialLine(radialProfiles.filter(row=>row.model===model.model),{angle:'task',radius:'success',z:'model',curve:curveLinearClosed,stroke:modelColor(model.model),strokeWidth:2,key:'id'}))})],scales:{x:null,y:null},color:{domain:profileModels.map(row=>row.model),range:profileModels.map(row=>modelColor(row.model)),legend:legendGap(colorLegend({placement:'bottom'}))},theme:chartTheme},
 {focus:focusGroupAngle,tooltip:{use:tooltip,content:(points,context)=>({title:`${points[0]?.datum.task} · Jun 20, 2026`,rows:points.map(point=>({label:point.datum.model,value:`${point.datum.success}%`,color:modelColor(point.datum.model),active:context.primaryPoint?.key===point.key}))})}}),[]);return <ChartFrame slug="focus-radial" className="chart-example-architecture"><Chart definition={definition} height={368} ariaLabel="Native angular group focus across AI model task profiles"/></ChartFrame>;}
export function SelectionKeyedExample(){
 const [selected,setSelected]=useState<string|null>(models[2]!.id);const [rerun,setRerun]=useState(false);
 const rows=useMemo(()=>models.map((row,index)=>({...row,score:rerun?[91.2,89.7,93.4,85.5,82,79.6][index]!:row.score})).sort((a,b)=>b.score-a.score),[rerun]);
 const selection=useMemo(()=>keyedSelection<ModelDatum,string,number,string>({selected:controlledSignal(selected,setSelected),key:datum=>datum.id}),[selected]);
 const definition=useMemo(()=>defineChart({gradients:subtleGradients("value-x"),marks:[subtleFill(barX(rows,{y:'model',x:'score',key:'id',color:'model',maxThickness:24}),"value-x"),whenSelected(dot(rows,{x:()=>0,y:'model',key:'id',r:5,fill:'var(--background-primary)',stroke:colors[0],strokeWidth:2}),selection)],scales:{x:{scale:scaleLinear().domain([0,100]),axis:{label:'Task success (%)'}},y:{scale:()=>scaleBand<string>().domain(rows.map(row=>row.model)).padding(.25),axis:{ticks:{format:value=>models.find(row=>row.model===value)?.shortLabel??value}}}},color:{domain:models.map(row=>row.model),range:models.map(row=>modelColor(row.model))},theme:chartTheme}, {selection,tooltip:{use:tooltip,content:modelTooltipContent}}),[rows,selection]);
 return <ChartFrame slug="selection-keyed" className="chart-example-architecture"><Chart definition={definition} height={324} ariaLabel="AI model shortlist with native keyed single selection"/><div className="chart-example-controls"><Button variant="outline" onClick={()=>setRerun(value=>!value)}>Run evaluation</Button><p role="status" className="chart-example-result">{selected?models.find(row=>row.id===selected)?.model:'No model selected'}</p></div></ChartFrame>;
}
export const cursorExamples:Record<string,ComponentType>={'cursor-shared':CursorSharedExample,'cursor-continuous':CursorContinuousExample,'focus-group-y':FocusGroupYExample,'focus-radial':FocusRadialExample,'selection-keyed':SelectionKeyedExample};
