import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createChartRuntime, defaultChartTheme, defineChart, dot } from '@tanstack/charts';
import { scaleBand } from '@tanstack/charts/scales/band';
import { scaleLinear } from '@tanstack/charts/scales/linear';
import { colorGradientLegend, colorLegend, interactiveColorLegend } from '@tanstack/charts/legend';
import { scaleLinear as d3Linear, scaleLog, scaleThreshold } from 'd3-scale';
import type { ChartBuildContext, ChartColorLegend, ChartDefinition, ChartScene, ChartValue, SceneNode } from '@tanstack/charts';

const root = resolve('.');
const temporary = await mkdtemp(join(tmpdir(), 'ghost-chart-responsive-'));
after(() => rm(temporary, { recursive: true, force: true }));
const chartSource = await readFile(resolve(root, 'src/components/ui/chart.tsx'), 'utf8');
const bundled = await build({
  stdin: { contents: `${chartSource}\nexport { regularChartText as testRegularChartText }; export { legendGap } from '../../../apps/web/src/demos/ui/chart/paint';`, resolveDir: resolve(root, 'src/components/ui'), loader: 'tsx' },
  bundle: true, write: false, format: 'esm', platform: 'node', loader: { '.css': 'empty' }, alias: { '@': resolve('src') },
});
const moduleFile = join(temporary, 'chart.mjs');
await writeFile(moduleFile, bundled.outputFiles[0].text);
type ChartFixture = {
  testRegularChartText: <TDatum,TX extends ChartValue,TY extends ChartValue>(definition: ChartDefinition<TDatum,TX,TY>) => ChartDefinition<TDatum,TX,TY>;
  legendGap: (legend: ChartColorLegend, gap?: number) => ChartColorLegend;
};
const { testRegularChartText, legendGap } = await import(pathToFileURL(moduleFile).href) as ChartFixture;

const rows = [
  { id: 'gpt', model: 'GPT-5.4 mini', score: 72 },
  { id: 'claude', model: 'Claude Sonnet 4.6', score: 88 },
  { id: 'gemini', model: 'Gemini 3.5 Flash', score: 64 },
  { id: 'llama', model: 'Llama 4 Maverick', score: 79 },
  { id: 'mistral', model: 'Mistral Medium 3.1', score: 68 },
  { id: 'deepseek', model: 'DeepSeek V3.1', score: 83 },
];
const names: string[] = rows.map(row => row.model);
const runtime = createChartRuntime<typeof rows[number], number, string>();
const leafNodes = (nodes: readonly SceneNode[]): SceneNode[] => nodes.flatMap(node => node.kind === 'group' ? leafNodes(node.children) : [node]);
const isLabel = (node: SceneNode): node is Extract<SceneNode,{kind:'label'}> => node.kind === 'label';
const isRect = (node: SceneNode): node is Extract<SceneNode,{kind:'rect'}> => node.kind === 'rect';
const definition = (legend: ChartColorLegend) => defineChart({
  marks: [dot(rows, { x: 'score', y: 'model', color: 'model', key: 'id', r: 4 })],
  scales: {
    x: { scale: scaleLinear().domain([0, 100]), grid: true, axis: { label: 'Task success (%)' } },
    y: { scale: () => scaleBand<string>().domain(names), axis: { ticks: { format: value => value } } },
  },
  color: { domain: names, range: ['#1473e6', '#d97757', '#3186ff', '#16a34a', '#a855f7', '#dc2626'], legend },
});
const continuousDefinition = (legend: ChartColorLegend) => defineChart({
  marks: [dot(rows, { x: 'score', y: 'model', color: 'score', key: 'id', r: 4 })],
  scales: {
    x: { scale: scaleLinear().domain([0, 100]), grid: true, axis: { label: 'Task success (%)' } },
    y: { scale: () => scaleBand<string>().domain(names), axis: { ticks: { format: value => value } } },
  },
  color: { scale: d3Linear<string>().domain([0, 100]).range(['#dbeafe', '#1d4ed8']), legend },
});
const widths = [280, 320, 720];
const render = (chart: ChartDefinition<typeof rows[number], number, string>, width: number) => runtime.render(testRegularChartText(chart), { width, height: 380 });
const legendLabels = (scene: ChartScene<typeof rows[number], number, string>) => leafNodes(scene.nodes).filter(isLabel).filter(node => node.key.startsWith('legend-label'));

test('static and responsive definitions stay immutable while native axes measure regular text', () => {
  const original = definition(colorLegend({ placement: 'bottom' }));
  const scales = original.scales, color = original.color, marks = original.marks;
  const styled = testRegularChartText(original);
  assert.ok('scales' in styled);
  assert.notEqual(styled, original);
  assert.equal(original.scales, scales);
  assert.equal(original.color, color);
  assert.equal(original.marks, marks);
  const styledX=styled.scales.x,styledY=styled.scales.y;assert.ok(styledX&&styledX.axis&&typeof styledX.axis.label==='object');assert.ok(styledY&&styledY.axis);assert.ok(styledY.axis.tickLabels);
  assert.equal(styledX.axis.label.fontWeight, 400);
  assert.equal(styledY.axis.tickLabels.fontSize, 12);
  const scene = runtime.render(styled, { width: 320, height: 380 });
  const labels = leafNodes(scene.nodes).filter(node => node.kind === 'label');
  assert.ok(labels.filter(node => node.key.includes('axis-label')).every(node => node.fontWeight === 400));
  const title = labels.find(node => node.text === 'Task success (%)');
  assert.ok(title);assert.equal(title.fontSize, 12);
  assert.ok(labels.filter(node => node.key.startsWith('x-tick-label:')).every(node => node.fontSize === 12));
  const explicit = testRegularChartText(defineChart({
    ...original,
    scales: {
      x: { ...original.scales.x, axis: { label: { text: 'Explicit', fontSize: 14, fontWeight: 700 }, tickLabels: { fontSize: 9, fontWeight: 600 } } },
      y: { ...original.scales.y, axis: false },
    },
  }));
  assert.ok('scales' in explicit);const explicitX=explicit.scales.x,explicitY=explicit.scales.y;assert.ok(explicitX&&explicitX.axis&&typeof explicitX.axis.label==='object');assert.ok(explicitX.axis.tickLabels);assert.ok(explicitY);
  assert.equal(explicitX.axis.label.fontSize, 14);
  assert.equal(explicitX.axis.label.fontWeight, 400);
  assert.equal(explicitX.axis.tickLabels.fontSize, 9);
  assert.equal(explicitY.axis, false);

  const responsiveLegend = colorLegend({ placement: 'bottom' });
  const responsiveBase = definition(responsiveLegend);
  const responsive = defineChart({ chart: () => ({ marks: responsiveBase.marks, scales: responsiveBase.scales, color: responsiveBase.color }) });
  assert.ok('chart' in responsive);
  const responsiveBuilder = responsive.chart;
  const responsiveStyled = testRegularChartText(responsive);
  assert.ok('chart' in responsiveStyled);
  assert.notEqual(responsiveStyled.chart, responsiveBuilder);
  const authoredSpec = responsiveBuilder({ width: 280, height: 380, defaultTheme: defaultChartTheme });
  const resolvedSpec = responsiveStyled.chart({ width: 280, height: 380, defaultTheme: defaultChartTheme });
  assert.equal(authoredSpec.scales.x.axis.label, 'Task success (%)');
  assert.equal(authoredSpec.color.legend.placement, 'bottom');
  assert.equal(authoredSpec.scales, responsiveBase.scales);
  assert.equal(authoredSpec.color.legend, responsiveLegend);
  const resolvedX=resolvedSpec.scales.x;assert.ok(resolvedX&&resolvedX.axis&&typeof resolvedX.axis.label==='object');assert.equal(resolvedX.axis.label.fontWeight, 400);
  assert.equal(authoredSpec.marks, resolvedSpec.marks);
});

test('categorical plots keep at least half the narrow surface and full-width native legends', t => {
  const geometry = [];
  for (const width of widths) {
    const scene = render(definition(colorLegend({ placement: 'bottom' })), width);
    assert.ok(scene.chart.width >= width / 2, `${width}px surface keeps ${scene.chart.width}px plot`);
    geometry.push(`${width}:${scene.chart.width}`);
    assert.equal(scene.points.length, rows.length);
    assert.ok(scene.points.every(point => rows.includes(point.datum)));
    const labels = legendLabels(scene);
    assert.ok(labels.length >= rows.length);
    assert.ok(labels.every(label => label.x >= 12 && label.x <= width - 12), `${width}px legend labels stay inside safe surface bounds`);
  }
  t.diagnostic(`surface:plot ${geometry.join(', ')}`);
});

test('gradient and threshold legends use full-width bounds without losing axis-title clearance', () => {
  const gradient = colorGradientLegend({ placement: 'bottom', label: 'Task success (%)' });
  const threshold = colorLegend({ placement: 'bottom', label: 'Response time', format: value => `${value} s` });
  for (const width of widths) {
    for (const legend of [gradient, threshold]) {
      const scene = render(legend === gradient ? continuousDefinition(legend) : defineChart({
        marks: [dot(rows, { x: 'score', y: 'model', color: 'score', key: 'id', r: 4 })],
        scales: { x: { scale: scaleLinear().domain([0, 100]), grid: true, axis: { label: 'Task success (%)' } }, y: { scale: () => scaleBand<string>().domain(names), axis: { ticks: { format: value => value } } } },
        color: { scale: scaleThreshold<number,string>().domain([60, 80]).range(['#2563eb', '#d97757', '#16a34a']), legend },
      }), width);
      const labels = legendLabels(scene);
      assert.ok(labels.length);
      assert.ok(labels.every(label => label.x >= 12 && label.x <= width - 12));
      const legendPaint = leafNodes(scene.nodes).filter(isRect).filter(node => node.key.startsWith('legend-gradient:') || node.key.startsWith('legend-step:'));
      assert.ok(legendPaint.length);
      assert.ok(legendPaint.every(node => node.x >= 12 && node.x + node.width <= width - 12), `${legend === gradient ? 'gradient' : 'threshold'} ${width}px bounds: ${JSON.stringify(legendPaint.map(node => [node.x, node.width]))}`);
      const legendText = leafNodes(scene.nodes).filter(isLabel).filter(node => node.key.startsWith('legend-'));
      assert.ok(legendText.every(node => node.x >= 12 && node.x <= width - 12));
      const axis = leafNodes(scene.nodes).filter(isLabel).find(node => node.text === 'Task success (%)');
      assert.ok(axis);assert.equal(axis.fontWeight, 400);
      assert.ok(Math.min(...legendPaint.map(node => node.y)) > axis.y, 'legend paint follows the native bottom axis title');
      assert.ok(scene.margin.bottom > 0);
    }
  }
});

test('interactive controls follow the same full-surface geometry and retain legendGap offsets', () => {
  for (const width of widths) {
    const visible = { value: names, onChange() {} };
    const legend = legendGap(interactiveColorLegend({ placement: 'bottom', hover: 'series', visible }));
    const scene = render(definition(legend), width);
    const control = scene.controls?.find(item => item.key === 'interactive-color-legend');
    assert.ok(control);
    assert.ok('columns' in control&&typeof control.columns==='number');
    assert.ok('bounds' in control&&typeof control.bounds==='object'&&control.bounds!==null);
    const bounds=control.bounds;
    assert.ok('x' in bounds&&typeof bounds.x==='number'&&'y' in bounds&&typeof bounds.y==='number'&&'width' in bounds&&typeof bounds.width==='number'&&'height' in bounds&&typeof bounds.height==='number');
    assert.equal(control.columns, Math.min(names.length, Math.floor((width - 24 + 8) / (110 + 8)) || 1));
    assert.equal(bounds.x, 12);
    assert.equal(bounds.width, width - 24);
    assert.equal(bounds.y + bounds.height, 380);
    assert.ok(bounds.y >= scene.chart.y + scene.chart.height + 14, 'native axis clearance and legendGap remain reserved above the control');
  }
});

test('logarithmic categorical labels measure to a useful plot at narrow widths', t => {
  const chart = defineChart({
    marks: [dot(rows, { x: 'score', y: 'model', key: 'id', r: 4 })],
    scales: {
      x: { scale: scaleLog().domain([1, 100]), grid: true, axis: { label: 'Response time (seconds)' } },
      y: { scale: () => scaleBand<string>().domain(names), axis: { ticks: { format: value => value } } },
    },
  });
  const geometry = [];
  for (const width of [280, 320]) {
    const scene = render(chart, width);
    assert.ok(scene.chart.width >= width / 2, `${width}px logarithmic plot retains at least half its surface`);
    geometry.push(`${width}:${scene.chart.width}`);
    assert.equal(scene.points.length, rows.length);
    assert.ok(scene.points.every(point => rows.includes(point.datum)));
  }
  t.diagnostic(`log surface:plot ${geometry.join(', ')}`);
});

test('chart table recipe wraps model names and headings while preserving whole numeric values', async () => {
  const css = await readFile(resolve('apps/web/src/demos/ui/chart/examples.css'), 'utf8');
  const chartCss = await readFile(resolve('src/components/ui/chart.css'), 'utf8');
  const dataViews = await readFile(resolve('apps/web/src/demos/ui/chart/data-views.tsx'), 'utf8');
  const interactions = await readFile(resolve('apps/web/src/demos/ui/chart/interactions.tsx'), 'utf8');
  assert.match(css, /\.chart-example-header h3[^}]*font-weight: 400/);
  assert.match(css, /\.chart-example-facets h4[^}]*font-weight: 400/);
  assert.match(css, /\.chart-example-table :is\(\.ui-table__head, \.ui-table__cell\):first-child \{[^}]*white-space: normal[^}]*overflow-wrap: normal/);
  assert.match(css, /\.chart-example-table :is\(\.ui-table__head, \.ui-table__cell\):first-child \{[^}]*width: auto/);
  assert.match(css, /\.chart-example-table :is\(\.ui-table__head, \.ui-table__cell\)\[data-align="numeric"\] \{ width: 1%/);
  assert.match(css, /\.chart-example-table \.ui-table__body \.ui-table__cell\[data-align="numeric"\] \{[^}]*white-space: nowrap[^}]*tabular-nums/);
  assert.match(chartCss, /svg:focus-visible \.ts-chart__axes \[data-ts-key\$="-axis"\].*stroke: var\(--foreground\)/);
  assert.doesNotMatch(chartCss, /svg:focus-visible[^}]*stroke-width/);
  assert.doesNotMatch(chartCss, /\.ui-chart-host \.ts-chart__axes text \{ font-size:/);
  assert.match(chartCss, /svg text \{ font-weight: 400 !important/);
  assert.match(chartCss, /@media \(hover: hover\) and \(pointer: fine\).*button:hover/);
  assert.equal((dataViews.match(/className="chart-example-table"/g) ?? []).length, 2);
  assert.match(interactions, /className="chart-example-table"/);
});
