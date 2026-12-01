import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { mkdtemp, writeFile, rm, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { ChartDefinition, ChartGradient, ChartMark, ChartPoint, ChartScene, ChartSpec, ChartTooltipPlacement, ChartValue, DomChartDefinition, SceneNode } from '@tanstack/charts';
import type { models as sourceModels, latencies as sourceLatencies, primaryWeekly as sourcePrimaryWeekly } from '../apps/web/src/demos/ui/chart/data.js';

const temporary = await mkdtemp(join(tmpdir(), 'ghost-chart-presentation-'));
after(() => rm(temporary, {recursive:true, force:true}));
const result = await build({stdin:{contents:`
export * from './src/components/ui/internal/chart-emphasis';
export * from './src/components/ui/internal/chart-tooltip';
export {defineChart,createChartScene,createChartRuntime,dot,lineY,barX,barY,boxX,cell,focusedSceneNodes} from '@tanstack/charts';
export {subtleFill,subtleGradients,softlyRoundedCells} from './apps/web/src/demos/ui/chart/paint';
export {colors,modelColor,modelColors,labColors} from './apps/web/src/demos/ui/chart/shared';
export {routingDefinition,treemapDefinition} from './apps/web/src/demos/ui/chart/network';
export {choroplethDefinition,bubbleMapDefinition,flowMapDefinition} from './apps/web/src/demos/ui/chart/maps';
export {buildScatterDefinition} from './apps/web/src/demos/ui/chart/relationships';
export {models} from './apps/web/src/demos/ui/chart/data';
export {latencies} from './apps/web/src/demos/ui/chart/data';
export {contourDefinition,heatmapDefinition,benchmarkCells} from './apps/web/src/demos/ui/chart/density';
export {boxDefinition} from './apps/web/src/demos/ui/chart/distributions';
export {rangeDefinition,rangeOverviewDefinition} from './apps/web/src/demos/ui/chart/interactions';
export {stackedBarsDefinition,funnelDefinition} from './apps/web/src/demos/ui/chart/composition';
export {requestMixDefinition,thumbnailDefinition} from './apps/web/src/demos/ui/chart/preview';
export {resolveChartPointerFocus} from './node_modules/@tanstack/charts/dist/interaction.js';
export {orderChartTooltipPoints,resolveChartTooltipAnchor} from '@tanstack/charts/tooltip/model';
export {waterfallDefinition,netWorthWaterfallRows} from './apps/web/src/demos/ui/chart/bars';
export {primaryWeekly} from './apps/web/src/demos/ui/chart/data';
export {scaleLinear} from '@tanstack/charts/scales/linear';
export {scalePoint} from '@tanstack/charts/scales/point';
export {scaleBand} from '@tanstack/charts/scales/band';
export {resolveMarkStateScene} from './node_modules/@tanstack/charts/dist/mark-state.js';
`,resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,format:'esm',platform:'node',loader:{'.css':'empty'},alias:{'@':resolve('src')}});
const moduleFile=join(temporary,'presentation.mjs');
await writeFile(moduleFile,result.outputFiles[0].text);
type Model = typeof sourceModels[number];
type Latency = typeof sourceLatencies[number];
type Weekly = typeof sourcePrimaryWeekly[number];
type BenchmarkCell = { model: string; task: string; score: number };
type RoutingDatum = { sourceKey: string; targetKey: string; value: number } | { data: { label: string }; value: number };
type TreemapDatum = { data: { name: string }; sourceIndexes: readonly number[]; value: number };
type MapDatum = { properties: { name: string; requests?: number | null; requestsBand?: string; latency?: number; latitude?: number; longitude?: number } };
type WaterfallDatum = { start: number; end: number };
type RequestMixDefinition = DomChartDefinition<{ week: string }, string, number>;
type Bounds = {left:number;top:number;right:number;bottom:number};
type Obstacle = Bounds & {weight:number};
type ChartFixture = {
 emphasizeChart: typeof import('../packages/ghost-ui/dist/types/ui/internal/chart-emphasis.d.ts').emphasizeChart;
 avoidChartData: typeof import('../packages/ghost-ui/dist/types/ui/internal/chart-tooltip.d.ts').avoidChartData;
 chooseTooltipPlacement: typeof import('../packages/ghost-ui/dist/types/ui/internal/chart-tooltip.d.ts').chooseTooltipPlacement;
 tooltipArrow: typeof import('../packages/ghost-ui/dist/types/ui/internal/chart-tooltip.d.ts').tooltipArrow;
 chartObstacles: typeof import('../packages/ghost-ui/dist/types/ui/internal/chart-tooltip.d.ts').chartObstacles;
 defineChart: typeof import('@tanstack/charts').defineChart;
 createChartScene: typeof import('@tanstack/charts').createChartScene;
 createChartRuntime: typeof import('@tanstack/charts').createChartRuntime;
 dot: typeof import('@tanstack/charts').dot; lineY: typeof import('@tanstack/charts').lineY;
 barX: typeof import('@tanstack/charts').barX; barY: typeof import('@tanstack/charts').barY;
 boxX: typeof import('@tanstack/charts').boxX; cell: typeof import('@tanstack/charts').cell;
 focusedSceneNodes: typeof import('@tanstack/charts').focusedSceneNodes;
 resolveMarkStateScene: typeof import('../node_modules/@tanstack/charts/dist/mark-state.js').resolveMarkStateScene;
 scaleLinear: typeof import('@tanstack/charts/scales/linear').scaleLinear;
 scalePoint: typeof import('@tanstack/charts/scales/point').scalePoint;
 scaleBand: typeof import('@tanstack/charts/scales/band').scaleBand;
 subtleFill: <TMark extends ChartSpec['marks'][number]>(mark: TMark, paint: 'value-x' | 'value-y' | 'both-x' | 'source-x') => TMark;
 subtleGradients: (paint: 'value-x' | 'value-y' | 'both-x' | 'source-x', palette?: readonly string[]) => ChartGradient[];
 softlyRoundedCells: <TMark extends ChartSpec['marks'][number]>(mark: TMark) => TMark;
 colors: readonly string[]; modelColor: (model: string) => string;
 modelColors: readonly string[]; labColors: readonly string[];
 routingDefinition: ChartDefinition<RoutingDatum>; treemapDefinition: ChartDefinition<TreemapDatum>;
 choroplethDefinition: ChartDefinition<MapDatum>; bubbleMapDefinition: ChartDefinition<MapDatum>; flowMapDefinition: ChartDefinition<MapDatum>;
 buildScatterDefinition: (rows: readonly Model[]) => ChartDefinition<Model>;
 models: typeof sourceModels; latencies: typeof sourceLatencies;
 contourDefinition: ChartDefinition<Latency>; heatmapDefinition: ChartDefinition<BenchmarkCell>;
 benchmarkCells: readonly BenchmarkCell[]; boxDefinition: ChartDefinition<unknown>;
 rangeDefinition: (range: {start:number;end:number}, zoom?: boolean) => ChartDefinition<Weekly>;
 rangeOverviewDefinition: (range: {start:number;end:number}) => ChartDefinition<Weekly>;
 primaryWeekly: typeof sourcePrimaryWeekly; stackedBarsDefinition: ChartDefinition<unknown>; funnelDefinition: ChartDefinition<unknown>;
 requestMixDefinition: RequestMixDefinition;
 thumbnailDefinition: RequestMixDefinition;
 resolveChartPointerFocus: typeof import('../node_modules/@tanstack/charts/dist/interaction.js').resolveChartPointerFocus;
 orderChartTooltipPoints: typeof import('@tanstack/charts/tooltip/model').orderChartTooltipPoints;
 resolveChartTooltipAnchor: typeof import('@tanstack/charts/tooltip/model').resolveChartTooltipAnchor;
 waterfallDefinition: ChartDefinition<WaterfallDatum>; netWorthWaterfallRows: readonly WaterfallDatum[];
};
const {emphasizeChart,avoidChartData,chooseTooltipPlacement,tooltipArrow,chartObstacles,defineChart,createChartScene,createChartRuntime,dot,lineY,barX,barY,boxX,cell,focusedSceneNodes,resolveMarkStateScene,scaleLinear,scalePoint,scaleBand,subtleFill,subtleGradients,softlyRoundedCells,colors,modelColor,modelColors,labColors,routingDefinition,treemapDefinition,choroplethDefinition,bubbleMapDefinition,flowMapDefinition,buildScatterDefinition,models,latencies,contourDefinition,heatmapDefinition,benchmarkCells,boxDefinition,rangeDefinition,rangeOverviewDefinition,primaryWeekly,stackedBarsDefinition,funnelDefinition,requestMixDefinition,thumbnailDefinition,resolveChartPointerFocus,orderChartTooltipPoints,resolveChartTooltipAnchor,waterfallDefinition,netWorthWaterfallRows} = await import(pathToFileURL(moduleFile).href) as ChartFixture;
const rows=[{id:'a',x:1,y:3},{id:'b',x:2,y:5},{id:'c',x:3,y:2}];
const definition=()=>defineChart({marks:[dot(rows,{x:'x',y:'y',key:'id',fill:'#0369a1',r:5})],scales:{x:{scale:scaleLinear},y:{scale:scaleLinear}}});
const scene=<TDatum,TX extends ChartValue,TY extends ChartValue>(definition: ChartDefinition<TDatum,TX,TY>) => createChartRuntime<TDatum,TX,TY>().render(definition,{width:400,height:300});
type LeafNode = Exclude<SceneNode, {kind:'group'}>;
const leaves=(nodes: readonly SceneNode[]): LeafNode[] => nodes.flatMap(node=>node.kind==='group'?leaves(node.children):[node]);
const dataLeaves=(nodes: readonly SceneNode[]): LeafNode[] => nodes.flatMap(node=>node.kind==='group'?(node.focus?[]:dataLeaves(node.children)):[node]);
const focus=<TDatum,TX extends ChartValue,TY extends ChartValue>(s: ChartScene<TDatum,TX,TY>,group: readonly ChartPoint<TDatum,TX,TY>[] = [s.points[0]!]) => ({primary:group[0]!,group,source:'pointer' as const,pinned:false});
const isDot=(node: SceneNode): node is Extract<SceneNode,{kind:'dot'}> => node.kind==='dot';
const isLabel=(node: SceneNode): node is Extract<SceneNode,{kind:'label'}> => node.kind==='label';
const isRect=(node: SceneNode): node is Extract<SceneNode,{kind:'rect'}> => node.kind==='rect';
const isRule=(node: SceneNode): node is Extract<SceneNode,{kind:'rule'}> => node.kind==='rule';
const tooltipContent=<TDatum,TX extends ChartValue,TY extends ChartValue>(definition:ChartDefinition<TDatum,TX,TY>)=>{
 const tooltip=definition.tooltip;assert.ok(tooltip&&'content' in tooltip&&tooltip.content);return tooltip.content;
};
const tooltipContext={pinned:false,xLabel:'',yLabel:'',formatX:String,formatY:String};

test('emphasis preserves datum identity, points, layout and the single native focus ring',()=>{
 const d=definition(),before=scene(d),after=scene(emphasizeChart(d));
 assert.deepEqual(after.points,before.points);
 after.points.forEach((point,index)=>assert.equal(point.datum,before.points[index].datum));
 const paint=(s: ChartScene<typeof rows[number]>)=>leaves(s.nodes).filter(isDot).map(({key,x,y,radius,style})=>({key,x,y,radius,style}));
 assert.deepEqual(paint(after),paint(before));
 assert.equal(leaves(focusedSceneNodes(after,focus(after),'over')).filter(n=>n.kind==='dot').length,1);
});
test('native unmatched states mute only context and restore original paint without application state',()=>{
 const palette=['#0369a1','#059669','#e11d48'];
 const d=defineChart({...definition(),marks:rows.map((row,i)=>dot([row],{x:'x',y:'y',key:'id',fill:palette[i],r:5}))});
 const s=scene(emphasizeChart(d)),active=resolveMarkStateScene(s,focus(s)).scene;
 const dots=dataLeaves(active.nodes).filter(isDot);
 const [primary,second,third]=dots;assert.ok(primary?.style&&second?.style&&third?.style);
 assert.deepEqual(dots.map(n=>{assert.ok(n.style);return n.style.fill;}),palette);
 assert.equal(primary.style.opacity,undefined);assert.equal(second.style.opacity,0.35);assert.equal(third.style.opacity,0.35);
 assert.deepEqual(resolveMarkStateScene(s,null).scene,s);
});
test('native grouped focus retains every member and yields to authored mark states',()=>{
 const s=scene(emphasizeChart(definition()));
 const dots=dataLeaves(resolveMarkStateScene(s,focus(s,s.points.slice(0,2))).scene.nodes).filter(isDot);
 const [first,second,third]=dots;assert.ok(first?.style&&second?.style&&third?.style);
 assert.ok(dots.every(n=>n.style?.fill==='#0369a1'));assert.equal(first.style.opacity,undefined);assert.equal(second.style.opacity,undefined);assert.equal(third.style.opacity,0.35);
 const authored=defineChart({marks:[dot(rows,{x:'x',y:'y',fill:'blue',states:[{when:{focus:'unmatched'},style:{fill:'orange'}}]})],scales:{x:{scale:scaleLinear},y:{scale:scaleLinear}}});
 const a=scene(emphasizeChart(authored));const custom=leaves(resolveMarkStateScene(a,focus(a)).scene.nodes).filter(isDot);
 assert.ok(custom[1]?.style);assert.equal(custom[1].style.fill,'orange');assert.equal(custom[1].style.opacity,undefined);
});
test('responsive definitions and unfilled lines retain native semantics',()=>{
 const responsive=defineChart({chart:()=>({marks:[lineY(rows,{x:'x',y:'y',stroke:'blue'})],scales:{x:{scale:scaleLinear},y:{scale:scaleLinear}}})});
 const s=scene(emphasizeChart(responsive));assert.equal(s.points.length,3);
 const lines=leaves(resolveMarkStateScene(s,focus(s)).scene.nodes).filter(n=>n.kind==='polyline');
 assert.ok(lines.every(n=>!n.style?.fill||n.style.fill==='none'));
});
test('tooltip policy preserves formatting and explicit placement/custom portal escapes',()=>{
 const format=()=>({rows:[]}),token={id:'tooltip',create(){},__chartExtensionType:'tooltip' as const,__chartTooltipHost:'dom' as const};
 const d={...definition(),tooltip:{use:token,content:format}};
 const enhanced=avoidChartData(d);assert.ok(enhanced.tooltip&&'content' in enhanced.tooltip);assert.equal(enhanced.tooltip.content,format);assert.equal(enhanced.tooltip.use,token);assert.ok(enhanced.tooltip.portal&&'id' in enhanced.tooltip.portal);assert.equal(enhanced.tooltip.portal.id,'ghost-data-portal');
 for(const tooltip of [undefined,false,{use:token,placement:'right'},{use:token,portal:{id:'custom',create(){}}}] as const){const value={...definition(),tooltip};assert.equal(avoidChartData(value),value);}
});
const boundary={left:0,top:0,right:1000,bottom:700};
test('placement selects nearby clear space with an arrow aligned to the actual point',()=>{
 const choice=chooseTooltipPlacement({x:300,y:300},{width:200,height:120},boundary,[{left:310,top:240,right:510,bottom:360,weight:1}]);assert.ok(choice);
 assert.equal(choice.covered,0);assert.equal(choice.offset,10);assert.equal(choice.placement,'left');
 assert.ok(tooltipArrow({x:300,y:300},{left:choice.left,top:choice.top,right:choice.left+200,bottom:choice.top+120}));
 assert.ok(choice.left>=8&&choice.top>=8&&choice.left+200<=992&&choice.top+120<=692);
});
test('arrow points to the source projection and never clamps to a misleading corner',()=>{
 const bounds={left:100,top:100,right:300,bottom:220};
 for(const [anchor,side]of [[{x:200,y:70},'top'],[{x:200,y:250},'bottom'],[{x:70,y:160},'left'],[{x:330,y:160},'right']] as const){const arrow=tooltipArrow(anchor,bounds);assert.ok(arrow);assert.equal(arrow.side,side);assert.equal(bounds.left+arrow.x,anchor.x);assert.equal(bounds.top+arrow.y,anchor.y);}
 assert.equal(tooltipArrow({x:350,y:270},bounds),undefined);
});
test('narrow model scatter shifts its tooltip along the edge and keeps adjacent points visible',()=>{
 const s=createChartRuntime<Model>().render(buildScatterDefinition(models),{width:254,height:324});
 const point=s.points.find(p=>p.datum.id==='claude-sonnet-4-6');assert.ok(point);
 const anchor={x:68+point.x,y:182.9375+point.y},size={width:150.234375,height:150.796875};
 const obstacles=chartObstacles(s.nodes).map(o=>({...o,left:68+o.left,right:68+o.right,top:182.9375+o.top,bottom:182.9375+o.bottom}));
 const placement=chooseTooltipPlacement(anchor,size,{left:0,top:0,right:390,bottom:844},obstacles,10,'top');
 assert.ok(placement);assert.ok(placement.covered<200,'Dense labels can touch the body edge; their weighted coverage must stay below the reported centered overlap');
 const bounds={left:placement.left,top:placement.top,right:placement.left+size.width,bottom:placement.top+size.height};
 const arrow=tooltipArrow(anchor,bounds);assert.ok(arrow);assert.equal(bounds.left+arrow.x,anchor.x);assert.equal(bounds.top+arrow.y,anchor.y);
 for(const p of s.points)assert.ok(!(bounds.left<=68+p.x&&bounds.right>=68+p.x&&bounds.top<=182.9375+p.y&&bounds.bottom>=182.9375+p.y));
 for(const label of obstacles.filter(o=>o.weight===0.5))assert.ok(!(bounds.left<=label.left&&bounds.right>=label.right&&bounds.top<=label.top&&bounds.bottom>=label.bottom),'No data label is fully hidden');
});
test('narrow bounds, ties and invalid/empty geometry have deterministic fallbacks',()=>{
 const b={left:0,top:0,right:390,bottom:844},o=[{left:0,top:0,right:390,bottom:844,weight:1}];
 const args=[{x:12,y:400},{width:348,height:160},b,o] as const;const a=chooseTooltipPlacement(...args),again=chooseTooltipPlacement(...args);assert.ok(a);
 assert.deepEqual(a,again);assert.ok(a.left>=8&&a.left+348<=382);assert.ok(Number.isFinite(a.score));
 for(const [anchor,size,obstacles]of [[{x:NaN,y:1},{width:50,height:20},o],[{x:1,y:1},{width:0,height:20},o],[{x:1,y:1},{width:50,height:20},[]]] as const)assert.equal(chooseTooltipPlacement(anchor,size,b,obstacles),undefined);
});
test('obstacle bounds follow native transforms/clips and ignore axes and grid',()=>{
 const nodes=[{kind:'group',key:'axes',children:[{kind:'rect',key:'axis',x:0,y:0,width:1000,height:700}]},{kind:'group',key:'mark',translateX:100,translateY:200,clip:{x:0,y:0,width:20,height:20},children:[{kind:'dot',key:'point',x:10,y:10,radius:5,style:{fill:'blue'}}]}] as const satisfies readonly SceneNode[];
 assert.deepEqual(chartObstacles(nodes),[{left:105,top:205,right:115,bottom:215,weight:4}]);
});
test('large area input avoids argument-count limits and ignores invalid vertices',()=>{
 const points: (readonly [number,number])[]=Array.from({length:150000},(_,i)=>[i%500,Math.floor(i/500)]);points.push([NaN,Infinity]);
 const obstacles=chartObstacles([{kind:'area',key:'area',points,style:{fill:'blue'}}]);
 assert.equal(obstacles.length,1);assert.equal(obstacles[0].right,499);assert.ok(chooseTooltipPlacement({x:250,y:150},{width:120,height:80},boundary,obstacles));
});

const nativeScales={x:{scale:scaleLinear},y:{scale:scaleLinear}};
test('directional columns preserve native values and put caps on positive/negative value ends',()=>{
 const data=[{x:1,y:5},{x:2,y:-3},{x:3,y:0}],mark=barY(data,{x:'x',y:'y',fill:colors[0]});
 const before=scene(defineChart({marks:[mark],scales:nativeScales}));
 const after=scene(defineChart({marks:[subtleFill(mark,'value-y')],scales:nativeScales,gradients:subtleGradients('value-y',[colors[0]])}));
 assert.deepEqual(after.points,before.points);
 const geometry=(s:ChartScene)=>leaves(s.nodes).filter(isRect).map(({x,y,width,height})=>({x,y,width,height}));assert.deepEqual(geometry(after),geometry(before));
 const caps=leaves(after.nodes).filter(isRule).filter(n=>n.key.includes(':edge-'));assert.equal(caps.length,2);assert.ok(caps[0]&&caps[1]);
 const rects=leaves(after.nodes).filter(isRect);assert.ok(rects[0]&&rects[1]);assert.equal(caps[0].y1,rects[0].y);assert.equal(caps[1].y1,rects[1].y+rects[1].height);
 assert.ok(rects[0].style?.fill?.includes('subtle-top-0'));assert.ok(rects[1].style?.fill?.includes('subtle-bottom-0'));
});
test('horizontal caps follow both signs and never add a tooltip/focus target',()=>{
 const data=[{x:5,y:1},{x:-3,y:2}],mark=barX(data,{x:'x',y:'y',fill:colors[0]});
 const d=defineChart({marks:[subtleFill(mark,'value-x')],scales:nativeScales,gradients:subtleGradients('value-x',[colors[0]])});const s=scene(emphasizeChart(d));
 assert.equal(s.points.length,2);const rects=leaves(s.nodes).filter(isRect),caps=leaves(s.nodes).filter(isRule).filter(n=>n.key.includes(':edge-'));assert.ok(rects[0]&&rects[1]&&caps[0]&&caps[1]);
 assert.equal(caps[0].x1,rects[0].x+rects[0].width);assert.equal(caps[1].x1,rects[1].x);
 assert.equal(leaves(focusedSceneNodes(s,focus(s),'over')).filter(n=>n.kind==='dot').length,1);
 const dimmed=leaves(resolveMarkStateScene(s,focus(s)).scene.nodes).filter(isRule).filter(n=>n.key.includes(':edge-'));assert.ok(dimmed[1]?.style&&caps[1].style);assert.equal(dimmed[1].style.stroke,caps[1].style.stroke);assert.equal(dimmed[1].style.opacity,0.35);
});
test('box plots retain medians/whiskers while both quartile boundaries get caps',()=>{
 const data=[1,2,3,4,5,6,7,8,20].map((latency,id)=>({id,model:'A',latency}));const mark=boxX(data,{x:'latency',y:'model',fill:colors[0]});
 const d=defineChart({marks:[mark],scales:{x:{scale:scaleLinear},y:{scale:scalePoint}}});const before=scene(d),after=scene({...d,marks:[subtleFill(mark,'both-x')],gradients:subtleGradients('both-x',[colors[0]])});
 assert.deepEqual(after.points,before.points);const rects=leaves(after.nodes).filter(n=>n.kind==='rect');assert.equal(leaves(after.nodes).filter(n=>n.key.includes(':edge-')).length,rects.length*2);
 const rules=(s:ChartScene)=>leaves(s.nodes).filter(isRule).filter(n=>!n.key.includes(':edge-'));assert.deepEqual(rules(after),rules(before));
});
test('real Sankey composition retains four node/four link targets and source gradients',()=>{
 const s=scene(routingDefinition);assert.equal(s.points.length,8);
 const nodes=leaves(s.nodes);assert.equal(nodes.filter(isRect).filter(n=>n.style?.fill?.includes('url(#subtle-left-')).length,4);
 assert.equal(nodes.filter(n=>n.kind==='polyline'&&n.style?.stroke?.includes('url(#subtle-left-')).length,4);
 assert.equal(nodes.filter(n=>n.key.includes(':edge-left')).length,0,'Sankey node edges must not duplicate the flow source caps');
 const caps=nodes.filter(isRule).filter(n=>n.key.includes(':source-cap'));assert.equal(caps.length,4);assert.ok(caps.every(n=>n.x1===n.x2&&n.style?.strokeWidth===1.25));
 for(const point of s.points){const content=tooltipContent(routingDefinition)([point],tooltipContext);assert.ok(content.title&&!content.title.includes('undefined'));}
});
test('Contour exposes actual request samples without changing its density contours',()=>{
 assert.ok('marks' in contourDefinition);const before=scene({...contourDefinition,marks:contourDefinition.marks.slice(0,1)}),after=scene(contourDefinition);
 const areas=(s:ChartScene)=>leaves(s.nodes).filter(n=>n.kind==='area');assert.ok(areas(after).length);assert.deepEqual(areas(after),areas(before));
 assert.equal(after.points.length,latencies.length);const originals=new Set(latencies);assert.ok(after.points.every(p=>originals.has(p.datum)));
 for(const point of [after.points[0],after.points[Math.floor(after.points.length/2)],after.points.at(-1)]){assert.ok(point);const content=tooltipContent(contourDefinition)([point],tooltipContext);assert.ok(content.title&&!content.title.includes('undefined'));assert.ok(content.rows.length>=2&&content.rows.every((r:{value:unknown})=>String(r.value).length&&!String(r.value).includes('undefined')));}
});
test('Heatmap preserves real targets, distinguishes heat, and hides only the focused value label',()=>{
 const s=scene(heatmapDefinition);
 assert.equal(s.points.length,benchmarkCells.length);
 const labels=(state:ChartScene<BenchmarkCell>)=>dataLeaves(state.nodes).filter(isLabel).filter(node=>node.text.endsWith('%'));
 assert.equal(labels(s).length,benchmarkCells.length);
 assert.ok(new Set(dataLeaves(s.nodes).filter(isRect).map(node=>node.style?.fill).filter((fill):fill is string=>fill!==undefined)).size>5);
 for(const point of [s.points[0],s.points[12],s.points.at(-1)]){assert.ok(point);
  const active=resolveMarkStateScene(s,focus(s,[point])).scene;
  assert.equal(labels(active).filter(node=>node.style?.opacity===0).length,1);
  assert.equal(labels(active).filter(node=>node.style?.opacity!==0).length,benchmarkCells.length-1);
 }
 assert.deepEqual(resolveMarkStateScene(s,null).scene,s);
 const originals=new Set(benchmarkCells);
 for(const point of s.points){
  assert.ok(originals.has(point.datum));
  const content=tooltipContent(heatmapDefinition)([point],tooltipContext);
  assert.equal(content.title,`${point.datum.model} · ${point.datum.task}`);
  assert.equal(content.rows[0].value,`${point.datum.score.toFixed(1)}%`);
 }
});
test('categorical bars stay within both axes and Waterfall includes its true peak',()=>{
 const waterfallRows=new Set<unknown>(netWorthWaterfallRows);
 for(const width of [672,360,254])for(const definition of [stackedBarsDefinition,funnelDefinition,waterfallDefinition]){
  const s=createChartRuntime().render(definition,{width,height:324});
  const rectangles=dataLeaves(s.nodes).filter(node=>node.kind==='rect');assert.ok(rectangles.length);
  for(const rectangle of rectangles){
   assert.ok(rectangle.x>=s.chart.x-1e-7);
   assert.ok(rectangle.x+rectangle.width<=s.chart.x+s.chart.width+1e-7);
   assert.ok(rectangle.y>=s.chart.y-1e-7);
   assert.ok(rectangle.y+rectangle.height<=s.chart.y+s.chart.height+1e-7);
  }
  if(definition===stackedBarsDefinition){assert.equal(s.points.length,21);assert.equal(s.scales.y.map(0),s.chart.y+s.chart.height);}
  if(definition===funnelDefinition)assert.equal(s.points.length,4);
  if(definition===waterfallDefinition){
   assert.equal(s.points.length,netWorthWaterfallRows.length);
   assert.ok(s.points.every(point=>waterfallRows.has(point.datum)));
   assert.ok(s.scales.y.domain.every((value):value is number=>typeof value==='number'));assert.ok(Math.max(...s.scales.y.domain)>=Math.max(...netWorthWaterfallRows.flatMap(row=>[row.start,row.end])));
   assert.equal(s.scales.y.map(0),s.chart.y+s.chart.height);
  }
 }
});
test('range boundaries use the selected weeks and decorative context adds no false targets',()=>{
 const range={start:5,end:10},s=scene(rangeDefinition(range));
 const nodes=leaves(s.nodes),boundaries=nodes.filter(node=>node.kind==='rule'&&node.style?.strokeDasharray==='4 4');
 assert.equal(boundaries.length,2);
 const selected=primaryWeekly.filter(row=>row.week>=5&&row.week<=10);
 assert.equal(s.points.length,selected.length);
 assert.ok(s.points.every(point=>selected.includes(point.datum)));
 const [left,right]=boundaries.filter(isRule).map(node=>node.x1).sort((a,b)=>a-b);assert.ok(s.points[0]&&s.points.at(-1));
 assert.equal(left,s.points[0].x);assert.equal(right,s.points.at(-1)!.x);
 const outside=nodes.filter(node=>node.kind==='rect'&&node.style?.fillOpacity===.12);
 assert.equal(outside.length,2);
 const reset=scene(rangeDefinition({start:1,end:12}));
 assert.equal(reset.points.length,primaryWeekly.length);
 assert.equal(leaves(reset.nodes).filter(node=>node.kind==='rect'&&node.style?.fillOpacity===.12).length,0);
 const zoom=scene(rangeDefinition(range,true));
 assert.equal(zoom.points.length,selected.length);
 assert.equal(leaves(zoom.nodes).filter(node=>node.kind==='rule'&&node.style?.strokeDasharray==='4 4').length,2);
});
test('unfocused native focus candidates are not treated as painted obstacles',()=>{
 const nodes=[{kind:'group',key:'default-focus',focus:{points:[],match:'primary',placement:'over'},children:[{kind:'dot',key:'hidden-ring',x:10,y:10,radius:20}]}] as const satisfies readonly SceneNode[];assert.deepEqual(chartObstacles(nodes),[]);
});
test('stack mark data/layout keep their original semantics; violin preserves layout with the authorized brand palette',async()=>{
 const { default: baseline } = await import('./fixtures/chart-presentation-oct20.json', { with: { type: 'json' } });
 const currentStack = await readFile('apps/web/src/demos/ui/chart/composition.tsx', 'utf8');
 for (const name of ['stackedBarsDefinition', 'stackedAreaDefinition', 'normalizedDefinition', 'streamDefinition'] as const) {
  const start = currentStack.indexOf(`const ${name} =`);
  const end = currentStack.indexOf('  scales:', start);
  assert.ok(start >= 0 && end > start, name);
  assert.equal(currentStack.slice(start, end).replace(/, fillOpacity: (?:0\.88|1)/g, ''), baseline.definitions[name]);
 }
 const current = await readFile('apps/web/src/demos/ui/chart/distributions.tsx', 'utf8');
 const currentViolin = current.match(/const violinDefinition[\s\S]*?export function ViolinExample/)?.[0];
 assert.ok(currentViolin);
 assert.equal(currentViolin.replace('["GPT-5.4 mini", "Claude Sonnet 4.6", "Claude Haiku 4.5"].map(modelColor)', 'colors.slice(0, 3)'), baseline.violin);
});
test('rounded grids preserve native values and hit geometry with bounded corner radii',()=>{
 const data=[{x:'a',y:'b',v:2},{x:'c',y:'b',v:5}],mark=cell(data,{x:'x',y:'y',inset:1,fill:colors[0]});
 const definition=(marks:readonly ChartMark[])=>defineChart({marks,scales:{x:{scale:scaleBand<string>},y:{scale:scaleBand<string>}}});const before=scene(definition([mark])),after=scene(definition([softlyRoundedCells(mark)]));assert.deepEqual(after.points,before.points);
 const geometry=(s:ChartScene)=>leaves(s.nodes).filter(isRect).map(({x,y,width,height})=>({x,y,width,height}));assert.deepEqual(geometry(after),geometry(before));const rounded=leaves(after.nodes).filter(isRect);assert.ok(rounded.every(n=>n.radius!==undefined&&n.radius>0&&n.radius<=Math.min(3,n.width/2,n.height/2)));
});
test('geographic points display actual country, place and route names without missing fields',()=>{
 for(const definition of [choroplethDefinition,bubbleMapDefinition,flowMapDefinition]){const s=scene(definition);for(const point of s.points){const content=tooltipContent(definition)([point],tooltipContext);assert.ok(content.title&&!content.title.includes('undefined'));assert.ok(content.rows.every((row:{value:unknown})=>!String(row.value).includes('undefined')));}}
});

test('large native scatter resolves point-local focus without rebuilding the whole dataset per dot',()=>{
 const data=Array.from({length:2000},(_,i)=>({id:String(i),x:i,y:i%23}));
 const s=scene(emphasizeChart(defineChart({marks:[dot(data,{x:'x',y:'y',key:'id',fill:'#0369a1'})],scales:nativeScales})));
 let candidates=0;const visit=(nodes:readonly SceneNode[])=>{for(const node of nodes)if(node.kind==='group'){candidates+=node.states?.points.length??0;visit(node.children);}};visit(s.nodes);
 assert.equal(candidates,data.length,'Each native dot keeps only its original focus candidate');
 const active=dataLeaves(resolveMarkStateScene(s,focus(s,[s.points[1000]])).scene.nodes).filter(isDot);
 assert.ok(active.every(n=>n.style?.fill==='#0369a1'));assert.equal(active.filter(n=>n.style?.opacity===undefined).length,1);assert.equal(active.filter(n=>n.style?.opacity===0.35).length,1999);
 const cleared=dataLeaves(resolveMarkStateScene(s,null).scene.nodes).filter(isDot);assert.equal(cleared.filter(n=>n.style?.fill==='#0369a1').length,2000);assert.ok(cleared.every(n=>n.style?.opacity===undefined));
});


test('weekly request stacks use all nine providers and fill the percent axis', () => {
 const chart = scene(requestMixDefinition);
 const bars = leaves(chart.nodes).filter(isRect);
 const columns = new Set(bars.map(bar => bar.x));
 assert.equal(columns.size, 16);
 for (const x of columns) {
  const segments = bars.filter(bar => bar.x === x);
  assert.equal(segments.length, 9);
  assert.ok(Math.abs(segments.reduce((height, segment) => height + segment.height, 0) - chart.chart.height) < 0.01);
  assert.equal(new Set(segments.map(segment => segment.style?.fill)).size, 9);
 }
});

test('request mix inspection keeps the card anchor and model order stable', () => {
 const googleTint = '#E8B522';
 const metaTint = '#4D93F5';
 for (const definition of [requestMixDefinition, thumbnailDefinition]) {
  const chart = scene(definition);
  const tooltip = definition.tooltip;
  assert.ok(tooltip && 'use' in tooltip);
  assert.equal(tooltip.motion, false);
  const segments = leaves(chart.nodes).filter(isRect);
  const google = segments.find(node => node.style?.fill === googleTint);
  assert.ok(google);
  const meta = segments.find(node => node.x === google.x && node.style?.fill === metaTint);
  assert.ok(meta);
  const inspect = (segment: typeof google) => {
   const group = resolveChartPointerFocus(chart, definition.focus, segment.x + segment.width / 2, segment.y + segment.height / 2, Infinity);
   assert.ok(group?.length);
   assert.equal(group.length, 9);
   assert.ok(group.every(point => point.datum.week === 'Aug 17'));
   const primary = group[0]!;
   const ordered = orderChartTooltipPoints(group, chart, tooltip.sort);
   return {
    anchor: resolveChartTooltipAnchor(primary, ordered, chart, null, tooltip),
    content: tooltipContent(definition)(ordered, { ...tooltipContext, primaryPoint: primary }),
   };
  };
  const first = inspect(google);
  const second = inspect(meta);
  assert.equal(first.content.title, 'Aug 17');
  assert.deepEqual(first.anchor, second.anchor);
  assert.equal(first.anchor.y, chart.chart.y + chart.chart.height / 2);
  assert.deepEqual(first.content.rows.map(row => row.label), second.content.rows.map(row => row.label));
  assert.deepEqual(first.content.rows.filter(row => row.active), [{ label: 'Gemini 3.5 Flash', value: '20.9%', color: googleTint, active: true }]);
  assert.deepEqual(second.content.rows.filter(row => row.active), [{ label: 'Muse Wonder', value: '23.8%', color: metaTint, active: true }]);
 }
 const thumbnailTooltip = thumbnailDefinition.tooltip;
 assert.ok(thumbnailTooltip && 'portal' in thumbnailTooltip && thumbnailTooltip.portal && 'id' in thumbnailTooltip.portal);
 assert.deepEqual([thumbnailTooltip.portal.id, thumbnailTooltip.sticky], ['portal', false]);
});

test('model marks resolve the same product accents independently of row order',()=>{
 assert.equal(modelColor('Claude Sonnet 4.6'), 'var(--chart-claude, #D97757)');
 assert.equal(modelColor('Gemini 3.5 Flash'), 'var(--chart-gemini, #FBBC05)');
 assert.equal(modelColor('GPT-5.4'), 'var(--chart-openai, var(--foreground))');
 assert.equal(new Set(modelColors).size,6,'Related variants remain visually distinct');
 const rows=[...models].reverse(),s=scene(buildScatterDefinition(rows));
 const dots=dataLeaves(s.nodes).filter(isDot);
 assert.deepEqual(dots.map(node=>node.style?.fill),[...rows.filter(row=>row.id!=='gpt-5.4-mini'),...rows.filter(row=>row.id==='gpt-5.4-mini')].map(row=>modelColor(row.model)));
});
test('responsive scatter labels prioritize the emphasized model without removing inspectable data',()=>{
 const definition=buildScatterDefinition(models),runtime=createChartRuntime<Model>();
 const labels=(s:ChartScene<Model>)=>leaves(s.nodes).filter(isLabel).filter(node=>models.some(row=>row.shortLabel===node.text));
 for(const width of [270,320,390,720]){
  const s=runtime.render(definition,{width,height:324});
  assert.equal(s.points.length,models.length);
  assert.deepEqual(new Set(s.points.map(point=>point.datum)),new Set(models));
  const visible=labels(s);
  assert.ok(visible.length>0&&visible.length<=models.length);
  assert.equal(new Set(visible.map(label=>label.text)).size,visible.length);
  assert.ok(visible.some(label=>label.text==='GPT-5.4 mini'));
  for(const point of s.points){
   const content=tooltipContent(definition)([point],tooltipContext);
   assert.equal(content.title,point.datum.model);
  }
 }
});
test('brand gradients keep unique IDs and native model geometry',()=>{
 const gradients=subtleGradients('value-x',modelColors);
 assert.equal(new Set(gradients.map(item=>item.id)).size,12);
 assert.ok(gradients.every(item=>!item.id.endsWith('--1')));
 const mark=barX(models,{x:'score',y:'model',fill:row=>modelColor(row.model)});
 const base=defineChart({marks:[mark],scales:{x:{scale:scaleLinear},y:{scale:scaleBand}}});
 const painted=scene(defineChart({...base,gradients,marks:[subtleFill(mark,'value-x')]}));
 assert.deepEqual(painted.points,scene(base).points);
 assert.ok(dataLeaves(painted.nodes).filter(isRect).every(node=>node.style?.fill&&gradients.some(item=>node.style?.fill===`url(#${item.id})`)));
});
test('range main and overview share horizontal bounds at endpoints and after zoom',()=>{
 for(const width of [320,400,640])for(const range of [{start:1,end:12},{start:5,end:10},{start:1,end:2},{start:11,end:12}])for(const zoom of [false,true]){
  const main=createChartRuntime().render(rangeDefinition(range,zoom),{width,height:324});
  const overview=createChartRuntime().render(rangeOverviewDefinition(range),{width,height:92});
  assert.equal(main.chart.x,overview.chart.x);
  assert.equal(main.chart.width,overview.chart.width);
  assert.ok(main.chart.width>0);
  assert.equal(overview.points.length,12,'Overview retains the full period');
 }
});
test('treemap keeps hierarchy paths as data and displays leaf names in the tooltip',()=>{
 const s=scene(treemapDefinition);assert.equal(s.points.length,6);
 for(const point of s.points){
  assert.match(point.datum.data.name,/^Workspace\./);
  const content=tooltipContent(treemapDefinition)([point],tooltipContext);
  const workspace=content.rows.find(row=>row.label==='Workspace');assert.ok(workspace);assert.equal(workspace.value,point.datum.data.name.split('.').at(-1));
  assert.equal(content.title,point.datum.data.name.split('.').at(-1));
 }
});


test('actual model box plots define every gradient referenced by their painted boxes',()=>{
 const s=scene(boxDefinition),rects=dataLeaves(s.nodes).filter(isRect).filter(node=>node.style?.fill?.startsWith('url('));
 assert.ok(rects.length>=3);assert.equal(new Set(rects.map(node=>node.style?.fill)).size,3);assert.ok('gradients' in boxDefinition);const gradients=boxDefinition.gradients;assert.ok(gradients);
 for(const rect of rects)assert.ok(rect.style?.fill&&gradients.some(item=>rect.style?.fill===`url(#${item.id})`));
});
