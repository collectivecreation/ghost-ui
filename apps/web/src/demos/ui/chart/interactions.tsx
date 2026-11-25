import { subtleFill, subtleGradients } from "./paint";
import { decorative } from "@tanstack/charts/mark/decorative";
import { useCallback, useEffect, useMemo, useState, type ComponentType, type CSSProperties } from "react";
import { defineChart, lineY, dot, barX, text, rect, ruleX, type ChartRenderContext } from "@tanstack/charts";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { scaleBand } from "@tanstack/charts/scales/band";
import { tooltip } from "@tanstack/charts/tooltip";
import { crosshair } from "@tanstack/charts/crosshair";
import { zoomX } from "@tanstack/charts/interaction/zoom";
import { Chart } from "@/components/ui/chart";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { ToggleGroup } from "@/components/ui/toggle-group";
import { Toggle } from "@/components/ui/toggle";
import { Select } from "@/components/ui/select";
import { Collapsible } from "@/components/ui/collapsible";
import { Table } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { ChartFrame, chartTheme, Legend, modelColor, modelColorScale } from "./shared";
import { models, weekly, primaryWeekly, type WeeklyDatum, type ModelDatum } from "./data";
import { buildScatterDefinition } from "./relationships";
import { AxisBadge, nativeXTickCenter } from "./axis-badge";

const weekValues = Array.from({length:12},(_,i)=>i+1);
export function weeklyDefinition(rows: readonly WeeklyDatum[] = primaryWeekly, domain: [number,number] = [1,12], showXLabel = true, hideFocusedTickLabel = false) {
  return defineChart({
    marks: [lineY(rows,{x:"week",y:"score",z:"model",stroke:row=>modelColor(row.model),points:true,strokeWidth:2}), crosshair({x:{label:showXLabel,stroke:"var(--border)"},y:false})],
    scales: {x:{scale:scaleLinear().domain(domain),axis:{label:"Week",ticks:{line:false,format:(value: number)=>`W${value}`},tickLabels:hideFocusedTickLabel?{opacity:({value,focus})=>focus&&value===focus.primary.xValue?0:undefined}:undefined}},y:{scale: scaleLinear().domain([0,100]),grid:true,axis:{label:"Success (%)"}}},
    theme:chartTheme,
  },{focus:"group-x",tooltip:{use:tooltip,content:(points,context)=>({title:`Week ${points[0]?.datum.week ?? ""}`,rows:points.map(point=>({label:point.datum.model,value:`${point.datum.score}%`,color:modelColor(point.datum.model),active:context.primaryPoint?.key===point.key}))})}});
}
const allWeekly = weeklyDefinition(weekly);
const sharedTooltipWeekly = weeklyDefinition(weekly,[1,12],false,true);
export function SharedTooltipExample() {
  const [focused,setFocused]=useState<{week:number;x:number}|null>(null);
  const [chartGeometry,setChartGeometry]=useState<{width:number;centerY:number;projectX:(week:number)=>number}|null>(null);
  const onRender=useCallback(({scene,svg}:{scene:Pick<ChartRenderContext["scene"],"width"|"scales">;svg:SVGSVGElement})=>{
    const centerY=nativeXTickCenter(svg);
    if(centerY===null)return;
    const next={width:scene.width,centerY,projectX:(week:number)=>scene.scales.x!.map(week)};
    setChartGeometry(current=>current?.width===next.width&&current.centerY===next.centerY?current:next);
  },[]);
  return <ChartFrame slug="shared-tooltip"><div style={{position:"relative",width:"100%",minWidth:0}}><Chart definition={sharedTooltipWeekly} height={324} ariaLabel="Weekly pass rate by model" onRender={onRender} onFocusChange={point=>setFocused(point?{week:point.datum.week,x:point.x}:null)} />
    <AxisBadge label={focused?`W${focused.week}`:null} sourceX={focused?chartGeometry?.projectX(focused.week)??focused.x:0} chartWidth={chartGeometry?.width??0} centerY={chartGeometry?.centerY??0}/></div>
    <Legend items={["GPT-5.4","GPT-5.4 mini","Claude Haiku 4.5"].map(label=>({label,color:modelColor(label)}))} /></ChartFrame>;
}
export function KeyboardFocusExample() {
  const [focused,setFocused]=useState<readonly WeeklyDatum[]>([]);
  return <ChartFrame slug="keyboard-focus"><Chart definition={allWeekly} height={324} ariaLabel="Weekly pass rate by model" onFocusGroupChange={points=>setFocused(points.map(point=>point.datum))} />
    <p className="chart-example-result" role="status">{focused.length ? `Week ${focused[0]!.week} · ${focused.map(row=>`${row.model} ${row.score}%`).join(" · ")}` : "12 weekly evaluation runs"}</p></ChartFrame>;
}
export function PointSelectionExample() {
  const [selected,setSelected]=useState<ModelDatum|null>(models[2]!);
  const definition=useMemo(()=>{
    const base=buildScatterDefinition(models);
    return defineChart(context=>{const chart=base.chart(context);return {...chart,marks:[...chart.marks,dot(selected?[selected]:[],{x:"cost",y:"score",r:10,fill:"none",stroke:"var(--foreground)",strokeWidth:2})]};}, { tooltip: { use: tooltip } });
  },[selected]);
  return <ChartFrame slug="point-selection"><Chart definition={definition} height={324} ariaLabel="Select a model by quality and cost" onSelect={point=>setSelected(point?.datum??null)} />
    <p className="chart-example-result" role="status">{selected ? `${selected.model} · Task success ${selected.score.toFixed(1)}% · Cost / 1k $${selected.cost.toFixed(2)}` : "No model selected"}</p></ChartFrame>;
}
function WeekSelect({label,value,onChange}:{label:string;value:number;onChange:(value:number)=>void}) {
  const options=weekValues.map(week=>({value:week,label:`Week ${week}`}));
  return <label className="chart-week-select">{label}<Select.Root items={options} value={value} onValueChange={next=>{if(next!==null)onChange(next)}}><Select.Trigger aria-label={label}><Select.Value /></Select.Trigger>
    <Select.Portal><Select.Positioner><Select.Popup><Select.List>{options.map(option=><Select.Item key={option.value} value={option.value}><Select.ItemText>{option.label}</Select.ItemText><Select.ItemIndicator /></Select.Item>)}</Select.List></Select.Popup></Select.Positioner></Select.Portal>
  </Select.Root></label>;
}
const rangeMargin = { left: 56, right: 16 };
export function rangeDefinition(range:{start:number;end:number},zoom=false,onChange:(range:{start:number;end:number})=>void=()=>{}) {
    const rows=primaryWeekly.filter(row=>row.week>=range.start&&row.week<=range.end);
    const boundaries=decorative(ruleX([range.start,range.end],{stroke:"var(--muted-foreground)",strokeDasharray:"4 4",strokeWidth:1}));
    const base=zoom ? weeklyDefinition(rows,[range.start,range.end]) : defineChart({
      marks:[
        decorative(rect([
          ...(range.start>1?[{x1:1,x2:range.start,y1:0,y2:100,id:"before"}]:[]),
          ...(range.end<12?[{x1:range.end,x2:12,y1:0,y2:100,id:"after"}]:[]),
        ],{x1:"x1",x2:"x2",y1:"y1",y2:"y2",fill:"var(--muted-foreground)",fillOpacity:.12,inset:0})),
        decorative(lineY(primaryWeekly,{x:"week",y:"score",z:"model",stroke:"var(--muted-foreground)",strokeOpacity:.5,strokeWidth:2})),
        lineY(rows,{x:"week",y:"score",z:"model",stroke:row=>modelColor(row.model),points:true,strokeWidth:2}),
        boundaries,
      ],
      scales:{x:{scale:scaleLinear().domain([1,12]),axis:{label:"Week",ticks:{line:false,format:(value:number)=>`W${value}`}}},y:{scale:scaleLinear().domain([0,100]),grid:true,axis:{label:"Success (%)"}}},theme:chartTheme,
    },{focus:"group-x",tooltip:{use:tooltip,content:(points,context)=>({title:`Week ${points[0]?.datum.week??""}`,rows:points.map(point=>({label:point.datum.model,value:`${point.datum.score}%`,color:modelColor(point.datum.model),active:context.primaryPoint?.key===point.key}))})}});
    if(zoom)return defineChart({...base,margin:rangeMargin,marks:[...base.marks,boundaries]},{controls:[zoomX({id:"weekly-zoom",window:{value:range,onChange},extent:[1,12],scaleExtent:[1,11],ariaLabel:"Evaluation week range",format:value=>`Week ${Math.round(value)}`})]});
    return {...base,margin:rangeMargin};
}
export function rangeOverviewDefinition(range:{start:number;end:number}) {
  const base=weeklyDefinition(primaryWeekly);
  return defineChart({...base,margin:rangeMargin,marks:[...base.marks,decorative(ruleX([range.start,range.end],{stroke:"var(--muted-foreground)",strokeDasharray:"4 4",strokeWidth:1}))]});
}
function RangeExample({zoom=false}:{zoom?:boolean}) {
  const [range,setRange]=useState({start:5,end:10});
  const [plotBounds,setPlotBounds]=useState<{x:number;width:number}|null>(null);
  const onRender=useCallback(({scene}:{scene:Pick<ChartRenderContext["scene"],"chart">})=>{
    const next={x:scene.chart.x,width:scene.chart.width};
    setPlotBounds(current=>current?.x===next.x&&current.width===next.width?current:next);
  },[]);
  const overview=useMemo(()=>rangeOverviewDefinition(range),[range]);
  const rangeSlider=[range.start,range.end];
  const marks=useMemo(()=>Array.from({length:12},(_,index)=>index+1),[]);
  const updateRange=(values:readonly number[])=>{
    const first=Math.round(values[0]??1),second=Math.round(values[1]??12);
    const start=Math.max(1,Math.min(11,Math.min(first,second)));
    const end=Math.max(start+1,Math.min(12,Math.max(first,second)));
    setRange(current=>current.start===start&&current.end===end?current:{start,end});
  };
  const definition=useMemo(()=>rangeDefinition(range,zoom,setRange),[range,zoom]);
  return <ChartFrame slug={zoom?"zoomed-range":"range-brush"}>
    <div className="chart-example-controls chart-range-controls"><WeekSelect label="From" value={Math.round(range.start)} onChange={start=>setRange({start:Math.min(start,11),end:Math.max(Math.min(start,11)+1,range.end)})} /><WeekSelect label="To" value={Math.round(range.end)} onChange={end=>setRange({start:Math.min(Math.max(end,2)-1,range.start),end:Math.max(end,2)})} />
      <Button variant="ghost" onClick={()=>setRange({start:1,end:12})}>Reset range</Button></div>
    <Chart definition={definition} height={324} ariaLabel={`Evaluation pass rate, weeks ${range.start} to ${range.end}`} onRender={onRender} />
    <Chart definition={overview} height={92} ariaLabel={zoom?"Full evaluation range overview with selected boundaries":"Evaluation range overview"} />
    <Slider.Root valuePlacement="below" value={rangeSlider} onValueChange={updateRange} min={1} max={12} step={1} minStepsBetweenValues={1} thumbCollisionBehavior="none" style={plotBounds?{width:plotBounds.width,marginLeft:plotBounds.x,maxWidth:"none"}:{width:"100%"}}>
      <Slider.Label>Evaluation week range</Slider.Label>
      <Slider.Control><Slider.Track><Slider.Indicator/><Slider.Media><Slider.Ruler>{marks.map(mark=><Slider.Mark key={mark} data-emphasis={mark%3===0?"true":undefined}/>)}</Slider.Ruler></Slider.Media>
        <Slider.Thumb index={0} aria-label="From week" getAriaValueText={(_,value)=>`Week ${Math.round(value)}`}/>
        <Slider.Thumb index={1} aria-label="To week" getAriaValueText={(_,value)=>`Week ${Math.round(value)}`}/>
      </Slider.Track></Slider.Control>
      <Slider.Ruler><Slider.RulerValue>Week 1</Slider.RulerValue><Slider.Value>{(_,values)=>`Weeks ${Math.round(values[0]??1)}–${Math.round(values[1]??12)}`}</Slider.Value><Slider.RulerValue>Week 12</Slider.RulerValue></Slider.Ruler>
    </Slider.Root>
  </ChartFrame>;
}
export function RangeBrushExample(){return <RangeExample />}
export function ZoomedRangeExample(){return <RangeExample zoom />}
export function StreamingUpdateExample() {
  const [count,setCount]=useState(846);
  useEffect(()=>{const timer=window.setInterval(()=>setCount(value=>Math.min(1200,value+24)),2000);return()=>window.clearInterval(timer)},[]);
  const definition=useMemo(()=>weeklyDefinition(primaryWeekly.map(row=>row.week===12?{...row,score:Math.round((.87+.04*(count-846)/354)*100)}:row)),[count]);
  return <ChartFrame slug="streaming-update" subtitle={`${count<1200?"Evaluation in progress":"Evaluation complete"} · ${count.toLocaleString()} of 1,200 prompts scored`} note="Illustrative benchmark data.">
    <Chart definition={definition} height={324} ariaLabel="Live evaluation pass rate" />
  </ChartFrame>;
}
export function SeriesVisibilityExample() {
  const items=["gpt-5.4","gpt-5.4-mini","claude-haiku"];
  const [visible,setVisible]=useState<readonly string[]>(["gpt-5.4","claude-haiku"]);
  const definition=useMemo(()=>weeklyDefinition(weekly.filter(row=>visible.includes(items[row.series]!))),[visible]);
  const labels=["GPT-5.4","GPT-5.4 mini","Claude Haiku 4.5"];
  return <ChartFrame slug="series-visibility"><div className="chart-example-controls"><ToggleGroup multiple aria-label="Visible models" value={visible} onValueChange={setVisible} content="icon-text" variant="ghost" size="sm">{items.map((item,index)=><Toggle key={item} value={item} icon={<span style={{display:"inline-block",width:12,height:3,background:modelColor(labels[index]!)}}/>}>{labels[index]}</Toggle>)}</ToggleGroup></div>
    {visible.length>0?<Chart definition={definition} height={324} ariaLabel="Weekly pass rate for visible models" />:<div className="chart-example-empty" role="status"><EmptyState title="No models selected" headingLevel={3} size="sm" /></div>}
  </ChartFrame>;
}
const themeWrapperStyle = { width: "100%", minWidth: 0 } as CSSProperties;
export function DarkThemeExample(){return <div data-ui-theme="dark" style={themeWrapperStyle}><ChartFrame slug="dark-theme"><Chart definition={buildScatterDefinition(models)} height={324} ariaLabel="Quality versus cost in dark theme" /></ChartFrame></div>}
export function MonochromeThemeExample(){return <div style={{...themeWrapperStyle,"--chart-openai":"var(--foreground)","--chart-claude":"var(--foreground)","--chart-gemini":"var(--foreground)","--chart-1":"var(--foreground)","--chart-6":"var(--muted-foreground)"} as CSSProperties}><ChartFrame slug="monochrome-theme"><Chart definition={buildScatterDefinition(models)} height={324} ariaLabel="Quality versus cost with monochrome paint and model labels" /></ChartFrame></div>}
export function CustomThemeExample(){return <div style={{...themeWrapperStyle,"--chart-openai":"var(--color-data-emerald-strong)","--chart-claude":"var(--color-data-rose-strong)","--chart-gemini":"var(--color-data-indigo-strong)","--chart-1":"var(--color-data-emerald-strong)","--chart-6":"var(--color-data-slate-strong)"} as CSSProperties}><ChartFrame slug="custom-theme"><Chart definition={buildScatterDefinition(models)} height={324} ariaLabel="Quality versus cost with a caller palette" /></ChartFrame></div>}
export function LoadingExample(){return <ChartFrame slug="loading"><div role="status" aria-label="Loading evaluation chart" aria-busy="true" style={{width:"100%",height:324,display:"grid",gridTemplateColumns:"32px minmax(0,1fr)",gap:12}}>
  <div style={{display:"flex",flexDirection:"column",justifyContent:"space-between",paddingBottom:24}}>{[0,1,2].map(index=><Skeleton key={index} variant="text" />)}</div>
  <div style={{display:"flex",flexDirection:"column",gap:12,minWidth:0}}><Skeleton variant="rectangle" style={{width:"100%",height:288}} /><div style={{display:"flex",justifyContent:"space-between"}}>{[0,1,2].map(index=><Skeleton key={index} variant="text" style={{width:48}} />)}</div></div>
</div></ChartFrame>}
export function EmptyExample(){
  const [period,setPeriod]=useState("day");
  return <ChartFrame slug="empty"><div className="chart-example-controls"><Select.Root value={period} onValueChange={value=>setPeriod(value??"day")} items={[{value:"day",label:"Last 24 hours"},{value:"week",label:"Last 7 days"}]}><Select.Trigger compact aria-label="Evaluation period"><Select.Value /></Select.Trigger><Select.Portal><Select.Positioner><Select.Popup><Select.List><Select.Item value="day"><Select.ItemText>Last 24 hours</Select.ItemText><Select.ItemIndicator /></Select.Item><Select.Item value="week"><Select.ItemText>Last 7 days</Select.ItemText><Select.ItemIndicator /></Select.Item></Select.List></Select.Popup></Select.Positioner></Select.Portal></Select.Root></div>
    {period==="day"?<div className="chart-example-empty" role="status"><EmptyState title="No evaluations in this period" description="Try the last seven days to see completed evaluation runs." headingLevel={3} size="sm" /></div>:<Chart definition={weeklyDefinition(primaryWeekly.slice(-7))} height={324} ariaLabel="Evaluation results for the last seven runs" />}</ChartFrame>;
}
export function InvalidExample(){return <ChartFrame slug="invalid"><div className="chart-example-empty" role="alert" style={{height:324,minHeight:324,boxSizing:"border-box"}}>Results could not be plotted: one score is not a finite number.</div></ChartFrame>}
const missingRows=primaryWeekly.map(row=>({...row,score:row.week===6||row.week===7?null:row.score}));
const missingDefinition=defineChart({marks:[lineY(missingRows,{x:"week",y:"score",stroke:row=>modelColor(row.model),points:true})],scales:{x:{scale: scaleLinear().domain([1,12]),axis:{label:"Week",ticks:{line:false,format:(value: number)=>`W${value}`}}},y:{scale: scaleLinear().domain([0,100]),grid:true,axis:{label:"Success (%)"}}},theme:chartTheme}, { tooltip: { use: tooltip } });
export function MissingExample(){return <ChartFrame slug="missing" note="Illustrative data. Weeks 6–7 were not evaluated."><Chart definition={missingDefinition} height={324} ariaLabel="Pass rate with no observations for weeks six and seven" /></ChartFrame>}
const singleDefinition=defineChart({color:modelColorScale,marks:[dot([primaryWeekly[0]!],{x:"week",y:"score",color:"model",r:5})],scales:{x:{scale: scaleLinear().domain([0,2]),axis:{label:"Week",ticks:{line:false,format:(value: number)=>`W${value}`}}},y:{scale: scaleLinear().domain([0,100]),grid:true,axis:{label:"Success (%)"}}},theme:chartTheme}, { tooltip: { use: tooltip } });
export function SinglePointExample(){return <ChartFrame slug="single-point"><Chart definition={singleDefinition} height={324} ariaLabel="One completed evaluation run with 61 percent success" /></ChartFrame>}
const narrowDefinition=defineChart({gradients:subtleGradients("value-x"),marks:[subtleFill(barX(models,{x:"score",y:"model",fill:row=>modelColor(row.model),maxThickness:12,inset:12}),"value-x"),decorative(text(models,{x:()=>0,y:"model",text:"model",dy:-17,anchor:"start",fill:"var(--foreground)",fontSize:12})),decorative(text(models,{x:"score",y:"model",text:row=>`${row.score.toFixed(1)}%`,dx:6,anchor:"start",fill:"var(--foreground)",fontSize:12}))],scales:{x:{scale: scaleLinear().domain([0,100]),grid:true,axis:{label:"Task success (%)"}},y:{scale:scaleBand<string>().domain(models.map(row=>row.model)),axis: false}},margin:{right:48,left:12,top:20,bottom:46},theme:chartTheme}, { tooltip: { use: tooltip } });
export function NarrowExample(){return <ChartFrame slug="narrow"><Chart definition={narrowDefinition} height={400} ariaLabel="Task success for all six models" /></ChartFrame>}
export function DataTableExample(){return <ChartFrame slug="data-table"><Chart definition={buildScatterDefinition(models)} height={324} ariaLabel="Model quality versus cost with exact values below" />
  <Collapsible.Root variant="plain" defaultOpen><Collapsible.Trigger className="chart-data-disclosure" indicator={<Collapsible.Indicator className="chart-data-indicator" />} render={<Button variant="ghost" size="sm" />}>View data</Collapsible.Trigger><Collapsible.Panel><Table.Root density="dense" layout="wrap" variant="ghost" className="chart-example-table" tableProps={{"aria-label":"Model benchmark values"}}><Table.Header><Table.Row><Table.Head>Model</Table.Head><Table.Head alignment="numeric">Task success</Table.Head><Table.Head alignment="numeric">Cost / 1k</Table.Head></Table.Row></Table.Header><Table.Body>{models.map(row=><Table.Row key={row.id}><Table.Cell>{row.model}</Table.Cell><Table.Cell alignment="numeric">{row.score.toFixed(1)}%</Table.Cell><Table.Cell alignment="numeric">${row.cost.toFixed(2)}</Table.Cell></Table.Row>)}</Table.Body></Table.Root></Collapsible.Panel></Collapsible.Root>
</ChartFrame>}
export const interactionExamples: Record<string,ComponentType>={"shared-tooltip":SharedTooltipExample,"keyboard-focus":KeyboardFocusExample,"point-selection":PointSelectionExample,"range-brush":RangeBrushExample,"zoomed-range":ZoomedRangeExample,"streaming-update":StreamingUpdateExample,"series-visibility":SeriesVisibilityExample,"dark-theme":DarkThemeExample,"monochrome-theme":MonochromeThemeExample,"custom-theme":CustomThemeExample,loading:LoadingExample,empty:EmptyExample,invalid:InvalidExample,missing:MissingExample,"single-point":SinglePointExample,narrow:NarrowExample,"data-table":DataTableExample};
