import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createChartRuntime, defineChart, dot, text } from '@tanstack/charts';
import { decorative } from '@tanstack/charts/mark/decorative';
import { renderChartSvg } from '@tanstack/charts/svg';
import { colorGradientLegend, colorLegend } from '@tanstack/charts/legend';
import { scaleLinear } from '@tanstack/charts/scales/linear';
import { scaleLinear as d3Linear, scaleThreshold } from 'd3-scale';
import { measureSceneLabelBounds } from '../node_modules/@tanstack/charts/dist/guide-layout.js';
import type { ChartDefinition, ChartLayoutOptions, ChartMark, ChartScene, ChartValue, DomChartDefinition, MarkRenderContext, MarkScene, SceneNode } from '@tanstack/charts';
import type { models as sourceModels } from '../apps/web/src/demos/ui/chart/data.js';

const root = resolve('.');
const temporary = await mkdtemp(join(tmpdir(), 'ghost-chart-stress-'));
after(() => rm(temporary, { recursive: true, force: true }));
const chartSource = await readFile(resolve(root, 'src/components/ui/chart.tsx'), 'utf8');
const bundle = await build({
  stdin: { contents: `${chartSource}\nexport { regularChartText as testRegularChartText }; export { collisionAwareLabels } from '../../../apps/web/src/demos/ui/chart/point-labels'; export { buildScatterDefinition } from '../../../apps/web/src/demos/ui/chart/relationships'; export { treemapDefinition, workspaceSpendRows } from '../../../apps/web/src/demos/ui/chart/network'; export { models } from '../../../apps/web/src/demos/ui/chart/data'; export { mapChartMark } from './internal/chart-mark'; export { chartObstacles, chooseTooltipPlacement } from './internal/chart-tooltip';`, resolveDir: resolve(root, 'src/components/ui'), loader: 'tsx' },
  bundle: true, write: false, format: 'esm', platform: 'node', loader: { '.css': 'empty' }, alias: { '@': resolve(root, 'src') },
});
const moduleFile = join(temporary, 'chart-stress.mjs');
await writeFile(moduleFile, bundle.outputFiles[0].text);
type Model = typeof sourceModels[number];
type SpendRow = { name: string; usd: number };
type TreemapDatum = { data: SpendRow; sourceIndexes: readonly number[]; value: number };
type ChartFixture = {
 testRegularChartText: <TDatum,TX extends ChartValue,TY extends ChartValue>(definition: ChartDefinition<TDatum,TX,TY>) => ChartDefinition<TDatum,TX,TY>;
 collisionAwareLabels: <T>(mark: ChartMark<T>, rows: readonly T[], options: {x:(row:T)=>number;y:(row:T)=>number;radius?:number|((row:T)=>number);points?:readonly T[];priority?:(row:T)=>number;clearance?:number}) => ChartMark<T>;
 buildScatterDefinition: (rows?: readonly Model[]) => ChartDefinition<Model>;
 treemapDefinition: ChartDefinition<TreemapDatum>;
 workspaceSpendRows: readonly SpendRow[]; models: typeof sourceModels;
 mapChartMark: typeof import('../packages/ghost-ui/dist/types/ui/internal/chart-mark.d.ts').mapChartMark;
 chartObstacles: typeof import('../packages/ghost-ui/dist/types/ui/internal/chart-tooltip.d.ts').chartObstacles;
 chooseTooltipPlacement: typeof import('../packages/ghost-ui/dist/types/ui/internal/chart-tooltip.d.ts').chooseTooltipPlacement;
};
const { testRegularChartText, collisionAwareLabels, buildScatterDefinition, treemapDefinition, workspaceSpendRows, models, mapChartMark, chartObstacles, chooseTooltipPlacement } = await import(pathToFileURL(moduleFile).href) as ChartFixture;
const leaves = (nodes: readonly SceneNode[]): SceneNode[] => nodes.flatMap(node => node.kind === 'group' ? leaves(node.children) : [node]);
const isLabel = (node: SceneNode): node is Extract<SceneNode,{kind:'label'}> => node.kind === 'label';
const isRect = (node: SceneNode): node is Extract<SceneNode,{kind:'rect'}> => node.kind === 'rect';

test('crowded point labels stay in the plot, avoid labels and points, preserve hit identity, and omit only labels that cannot fit', () => {
  const rows = Array.from({ length: 42 }, (_, index) => ({ id: `p${index}`, label: `Model ${index}`, x: (index % 7) * 0.35 + Math.floor(index / 7) * 0.04, y: 78 + (index % 6) * 0.2 }));
  const runtime = createChartRuntime<typeof rows[number], number, number>();
  const chart = defineChart(({ width }) => ({
    marks: [dot(rows, { x: 'x', y: 'y', key: 'id', r: 4 }), decorative(collisionAwareLabels(text(rows, { x: 'x', y: 'y', key: 'id', text: 'label', fontSize: 12 }), rows, { x: row => row.x, y: row => row.y, radius: 4 }))],
    scales: { x: { scale: scaleLinear().domain([0, 3]), axis: false }, y: { scale: scaleLinear().domain([77, 80]), axis: false } },
    guides: false,
  }));
  const noLabels = defineChart({ marks: [dot(rows, { x: 'x', y: 'y', key: 'id', r: 4 })], scales: { x: { scale: scaleLinear().domain([0, 3]), axis: false }, y: { scale: scaleLinear().domain([77, 80]), axis: false } }, guides: false });
  const counts = [];
  for (const width of [280, 320, 720, 320, 280, 720]) {
    const scene = runtime.render(chart, { width, height: 180 }, {
      measureText: (text, options) => {
        const width = text.length * options.fontSize * .58;
        return { x: options.anchor === 'start' ? 0 : options.anchor === 'end' ? -width : -width / 2, y: -5, width, height: 8 };
      },
    });
    assert.deepEqual(scene.margin, runtime.render(noLabels, { width, height: 180 }).margin, 'unplaced source label positions do not grow plot margins');
    const labels = leaves(scene.nodes).filter(isLabel).filter(node => node.text.startsWith('Model '));
    counts.push(labels.length);
    assert.equal(scene.points.length, rows.length);
    assert.ok(scene.points.every(point => rows[point.datumIndex] === point.datum));
    // Live SVG getBBox for this font was 15.75px for a 12px label, larger than Canvas ink.
    const boxes = labels.map(label => { const box = measureSceneLabelBounds(label); return { label, ...box, y: box.y - 2, height: Math.max(box.height, 16) }; });
    assert.ok(boxes.every(box => box.x >= scene.chart.x && box.y >= scene.chart.y && box.x + box.width <= scene.chart.x + scene.chart.width && box.y + box.height <= scene.chart.y + scene.chart.height));
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i], b = boxes[j];
      assert.ok(a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y, `${width}px label overlap: ${a.label.text}, ${b.label.text}`);
    }
    for (const { label, ...box } of boxes) {
      const row = rows.find(item => item.label === label.text);
      const point = scene.points.find(item => item.datum === row);
      assert.ok(point);
      const dx = Math.max(box.x - point.x, 0, point.x - (box.x + box.width));
      const dy = Math.max(box.y - point.y, 0, point.y - (box.y + box.height));
      assert.ok(Math.hypot(dx, dy) >= 7, `${width}px label covers its native point: ${label.text}`);
    }
  }
  assert.ok(counts[0] < rows.length, 'crowding deliberately omits labels while all 42 native points remain inspectable');
  assert.ok(counts[2] > counts[0], 'available desktop width fits more labels');
});

test('percentage comparison uses 0–100 and scatter stays responsive', () => {
  const definition = testRegularChartText(buildScatterDefinition(models));
  assert.ok('chart' in definition);
  const runtime = createChartRuntime<Model>();
  assert.equal(typeof definition.chart, 'function');
  for (const width of [280, 320, 720]) {
    const scene: ChartScene<Model> = runtime.render(definition, { width, height: 324 });
    assert.deepEqual(scene.scales.y.domain, [0, 100]);
    assert.ok(scene.points.every(point => models.includes(point.datum)));
  }
});

test('narrow preview tooltip coverage separates native points from adaptive labels', t => {
  const runtime = createChartRuntime<Model>();
  const scene = runtime.render(buildScatterDefinition(models), { width: 254, height: 324 });
  const point = scene.points.find(item => item.datum.id === 'claude-sonnet-4-6');
  assert.ok(point);
  const anchor = { x: 68 + point.x, y: 182.9375 + point.y };
  const size = { width: 150.234375, height: 150.796875 };
  const obstacles = chartObstacles(scene.nodes).map(item => ({ ...item, left: 68 + item.left, right: 68 + item.right, top: 182.9375 + item.top, bottom: 182.9375 + item.bottom }));
  const placement = chooseTooltipPlacement(anchor, size, { left: 0, top: 0, right: 390, bottom: 844 }, obstacles, 10, 'top');
  assert.ok(placement);
  const rect = { left: placement.left, top: placement.top, right: placement.left + size.width, bottom: placement.top + size.height };
  const coverage = (weight: number) => obstacles.filter(item => item.weight === weight).reduce((sum, item) => sum + Math.max(0, Math.min(rect.right, item.right) - Math.max(rect.left, item.left)) * Math.max(0, Math.min(rect.bottom, item.bottom) - Math.max(rect.top, item.top)) * item.weight, 0);
  const points = coverage(4), labels = coverage(0.5), other = obstacles.filter(item => item.weight !== 4 && item.weight !== 0.5).reduce((sum, item) => sum + Math.max(0, Math.min(rect.right, item.right) - Math.max(rect.left, item.left)) * Math.max(0, Math.min(rect.bottom, item.bottom) - Math.max(rect.top, item.top)) * item.weight, 0);
  t.diagnostic(JSON.stringify({ placement: placement.placement, covered: placement.covered, pointCoverage: points, labelCoverage: labels, otherCoverage: other, visibleLabels: obstacles.filter(item => item.weight === 0.5).length }));
  assert.ok(Number.isFinite(points + labels + other));
});

test('treemap fractional sizes keep six finite cells, exact row identity, and the full spend total', () => {
  const runtime = createChartRuntime<TreemapDatum>();
  const values = [];
  for (const size of [[160.25, 324.75], [280.3, 160.7], [720.2, 324.3], [200.7, 520.2], [319.9, 241.6], [420.4, 180.8], [280.3, 160.7]]) {
    const scene = runtime.render(treemapDefinition, { width: size[0], height: size[1] });
    const cells = scene.points;
    assert.equal(cells.length, workspaceSpendRows.length);
    assert.deepEqual(cells.map(point => point.datum.data.name).sort(), workspaceSpendRows.map(row => row.name).sort());
    assert.ok(cells.every(point => point.datum.data.usd === workspaceSpendRows.find(row => row.name === point.datum.data.name)?.usd));
    assert.deepEqual(cells.map(point => point.datum.sourceIndexes[0]).sort((a, b) => a - b), workspaceSpendRows.map((_, index) => index));
  const rects = leaves(scene.nodes).filter(isRect).filter(node => node.key.includes('treemap'));
    assert.equal(rects.length, workspaceSpendRows.length);
    assert.ok(rects.every(rect => [rect.x, rect.y, rect.width, rect.height].every(Number.isFinite)));
    assert.equal(cells.reduce((sum, point) => sum + point.datum.value, 0), workspaceSpendRows.reduce((sum, row) => sum + row.usd, 0));
    values.push(`${size[0]}x${size[1]}`);
  }
  assert.equal(values.length, 7);
});

test('native quantitative legends paint to both 12px host insets with exact scale boundaries', () => {
  const runtime = createChartRuntime<Model>();
  for (const width of [280, 320, 720]) {
    const continuous = defineChart(({ width: surfaceWidth }) => ({ marks: [dot(models, { x: 'score', y: 'cost', r: 2, key: 'id', color: 'score' })], scales: { x: { scale: scaleLinear().domain([0, 100]) }, y: { scale: scaleLinear().domain([0, 16]) } }, color: { scale: d3Linear<string>().domain([60, 80, 100]).range(['#aaa', '#555', '#000']), legend: colorGradientLegend({ placement: 'bottom', label: 'Task success (%)', width: Math.max(80, surfaceWidth - 24) }) } }));
    const gradientScene = runtime.render(testRegularChartText(continuous), { width, height: 340 });
    const gradient = leaves(gradientScene.nodes).filter(isRect).filter(node => node.key.startsWith('legend-gradient:'));
    assert.ok(gradient.length);
    assert.ok(Math.min(...gradient.map(node => node.x)) <= 12.01);
    assert.ok(Math.max(...gradient.map(node => node.x + node.width)) >= width - 12.51);
  const stepped = defineChart(({ width: surfaceWidth }) => ({ marks: [dot(models, { x: 'latency', y: 'cost', r: 2, key: 'id', color: 'latency' })], scales: { x: { scale: scaleLinear().domain([0, 2]) }, y: { scale: scaleLinear().domain([0, 16]) } }, color: { scale: scaleThreshold<number,string>().domain([.8, 1.2]).range(['#aaa', '#555', '#000']), legend: colorLegend({ placement: 'bottom', label: 'Response time', width: Math.max(80, surfaceWidth - 24), format: value => `${value} s` }) } }));
    const steppedScene = runtime.render(testRegularChartText(stepped), { width, height: 340 });
    const cells = leaves(steppedScene.nodes).filter(isRect).filter(node => node.key.startsWith('legend-step:'));
    assert.equal(cells.length, 3);
    assert.ok(Math.min(...cells.map(node => node.x)) <= 12.01);
    assert.ok(Math.max(...cells.map(node => node.x + node.width)) >= width - 12.51);
    assert.deepEqual(steppedScene.colors.domain, [.8, 1.2]);
  }
});

test('identity mark mapping keeps native label-driven margins; focused DOM and disclosure recipes stay scoped', async () => {
  const runtime = createChartRuntime<{ id: string; x: number; y: number }, number, number>();
  const mark = text([{ id: 'edge', x: 0, y: 0, label: 'A label near the edge' }], { x: 'x', y: 'y', key: 'id', text: 'label', dx: -44, dy: -10, anchor: 'end' });
  const definition = defineChart({ marks: [mark], scales: { x: { scale: scaleLinear().domain([0, 1]) }, y: { scale: scaleLinear().domain([0, 1]) } } });
  const mapped = defineChart({ ...definition, marks: [mapChartMark(mark, scene => scene)] });
  const originalScene = runtime.render(definition, { width: 280, height: 200 });
  const mappedScene = runtime.render(mapped, { width: 280, height: 200 });
  assert.deepEqual(mappedScene.margin, originalScene.margin);
  assert.ok(mappedScene.margin.left >= originalScene.margin.left);
  assert.match(renderChartSvg(originalScene, { ariaLabel: 'Chart', tabIndex: 0 }), /<svg[^>]*tabindex="0"/);

  const [css, examples, interaction, host, relationships, preview, guides, inspection, cursors, maps] = await Promise.all([
    readFile(resolve(root, 'src/components/ui/chart.css'), 'utf8'),
    readFile(resolve(root, 'apps/web/src/demos/ui/chart/examples.css'), 'utf8'),
    readFile(resolve(root, 'apps/web/src/demos/ui/chart/interactions.tsx'), 'utf8'),
    readFile(resolve(root, 'src/components/ui/chart.tsx'), 'utf8'),
    readFile(resolve(root, 'apps/web/src/demos/ui/chart/relationships.tsx'), 'utf8'),
    readFile(resolve(root, 'apps/web/src/demos/ui/chart/preview.tsx'), 'utf8'),
    readFile(resolve(root, 'apps/web/src/demos/ui/chart/guides.tsx'), 'utf8'),
    readFile(resolve(root, 'apps/web/src/demos/ui/chart/inspection.tsx'), 'utf8'),
    readFile(resolve(root, 'apps/web/src/demos/ui/chart/cursors.tsx'), 'utf8'),
    readFile(resolve(root, 'apps/web/src/demos/ui/chart/maps.tsx'), 'utf8'),
  ]);
  assert.match(css, /\.ts-chart-surface > svg:focus-visible \{ outline: none !important/);
  assert.match(css, /svg:focus-visible \.ts-chart__axes \[data-ts-key\$="-axis"\].*stroke: var\(--foreground\) !important; stroke-opacity: 1 !important/);
  assert.doesNotMatch(css, /focus-visible[^}]*stroke-width/);
  assert.match(css, /\.ui-chart-host \.ts-chart__interactive-legend button:focus-visible \{ outline:/);
  assert.match(host, /className="ui-chart-tooltip-body"/);
  assert.doesNotMatch(examples, /chart-example-portal-panel[^}]*min-width:\s*672px/);
  assert.match(interaction, /Collapsible\.Indicator className="chart-data-indicator"/);
  assert.match(examples, /\.chart-example \.chart-data-disclosure > \.chart-data-indicator > svg[^}]*rotate\(90deg\)/);
  assert.match(examples, /\.chart-example \.chart-data-disclosure\[aria-expanded="true"\] > \.chart-data-indicator > svg[^}]*rotate\(270deg\)/);
  assert.equal((relationships.match(/domain\(\[0, 100\]\)/g) ?? []).length, 3);
  assert.match(preview, /domain\(\[0,100\]\)/);
  assert.match(guides, /y:\{scale:scaleLinear\(\)\.domain\(\[0,100\]\),grid:true,axis:\{label:'Task success/);
  assert.match(inspection, /domain\(\[0,100\]\)/);
  assert.match(cursors, /domain\(\[0,100\]\)/);
  assert.match(guides, /scaleLog\(\)\.domain\(\[\.1,100\]\)/);
  assert.doesNotMatch(maps, /world-atlas 2\.0\.2/);
});
