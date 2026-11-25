import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import postcss from 'postcss';

const textareaText = readFileSync('src/components/ui/textarea.css', 'utf8');
const resizeGripText = readFileSync('src/components/ui/resize-grip.css', 'utf8');
const groupText = readFileSync('src/components/ui/input-group.css', 'utf8');
const foundationText = readFileSync('src/components/ui/foundation.css', 'utf8');
const textareaSource = readFileSync('src/components/ui/textarea.tsx', 'utf8');
const groupSource = readFileSync('src/components/ui/input-group.tsx', 'utf8');
const controlSource = readFileSync('src/components/ui/internal/textarea-control.tsx', 'utf8');
const textareaCss = postcss.parse(textareaText);
const resizeGripCss = postcss.parse(resizeGripText);
const groupCss = postcss.parse(groupText);

function rule(root: postcss.Root, selector: string): Record<string, string> {
  let found: Record<string, string> | undefined;
  root.walkRules(candidate => {
    if (candidate.selectors.includes(selector)) found = Object.fromEntries(candidate.nodes.filter((node): node is postcss.Declaration => node.type === 'decl').map(({prop,value}) => [prop,value]));
  });
  assert.ok(found, `missing CSS rule ${selector}`);
  return found;
}

test('One native-sized dashed frame matches rest, hover and active stroke geometry', () => {
  const frame = rule(textareaCss, '.ui-resize-grip-frame > rect');
  const cut = rule(textareaCss, '.ui-textarea-shell[data-resize-grip="dashed"]::before');
  assert.equal(frame.fill, 'none');
  assert.equal(frame.stroke, 'currentColor');
  assert.equal(frame['stroke-width'], '1px');
  assert.equal(frame['stroke-dasharray'], '3 3');
  assert.equal(frame.rx, 'max(0px, calc(var(--ui-resize-cue-radius, var(--ui-resize-native-radius-x, var(--radius-lg, 12px))) - 0.5px))');
  assert.equal(frame.ry, 'max(0px, calc(var(--ui-resize-cue-radius, var(--ui-resize-native-radius-y, var(--radius-lg, 12px))) - 0.5px))');
  assert.equal(cut['border-right'], '1px solid var(--ui-resize-surface)');
  assert.equal(cut['border-bottom'], '1px solid var(--ui-resize-surface)');
  assert.equal(cut['box-sizing'], 'border-box');
  assert.match(controlSource, /<svg aria-hidden="true" className="ui-resize-grip-frame"/);
  assert.match(controlSource, /<rect x="0.5" y="0.5" width="calc\(100% - 1px\)"/);
  assert.match(textareaSource, /<ResizeGripFrame \/>/);
  assert.match(groupSource, /<ResizeGripFrame \/>/);
  assert.match(textareaText, /\.ui-textarea-shell:has\(> \.ui-textarea\[data-resizing="true"\]\) > \.ui-resize-grip-frame > rect,[^{]+\{ clip-path: none; \}/);
  assert.match(textareaText, /\.ui-text-input-group-shell\[data-variant="ghost"\]\[data-resizing="true"\] > \.ui-resize-grip-frame > rect \{ clip-path: inset\(calc\(100% - 1px\) 0 0 0\); \}/);
  assert.doesNotMatch(textareaText, /border-(?:right|bottom): 2px dashed/);
  assert.doesNotMatch(textareaText, /outline: 1px dashed/);
});

test('Inset stays visible and derives a concentric bend from the measured gap', () => {
  const inset = rule(textareaCss, '.ui-resize-grip-frame > .ui-resize-grip-inset');
  const arms = rule(textareaCss, '.ui-resize-grip-inset > .ui-resize-grip-inset-arm-vertical');
  assert.equal(inset['stroke-width'], '4px');
  assert.equal(inset['stroke-linecap'], 'round');
  assert.equal(inset['stroke-linejoin'], 'round');
  assert.equal(arms['stroke-dasharray'], 'var(--ui-inset-grip-arm-length, 3px) 1000px');
  assert.match(resizeGripText, /\.ui-text-input-group-shell/);
  const timingTokens = rule(resizeGripCss, ':where(.ui-resizable-handle, .ui-textarea, .ui-textarea-shell, .ui-text-input-group-shell, .ui-text-input-group, .ui-table__resize-handle, .ui-data-grid__resize)');
  assert.equal(timingTokens['--ui-resize-duration'], '180ms');
  assert.equal(timingTokens['--ui-resize-easing'], 'ease-out');
  assert.match(controlSource, /radiusX - borderRight - strokeHalf - gap/);
  assert.match(controlSource, /radiusY - borderBottom - strokeHalf - gap/);
  assert.match(controlSource, /Math\.min\(4, Math\.max\(0,/);
  assert.match(textareaText, /data-resizing="true"\]\s*> \.ui-resize-grip-frame > \.ui-resize-grip-inset \{ --ui-inset-grip-arm-length: 5px; stroke: color-mix/);
  assert.doesNotMatch(textareaText, /data-resize-grip="inset"[^\n]*data-resizing="true"[^\n]*display: none/);
  assert.doesNotMatch(textareaText, /\.ui-resize-grip-inset[^}]*transform:/);
  let reducedMotion: postcss.AtRule | undefined;
  textareaCss.walkAtRules('media', node => { if (node.params === '(prefers-reduced-motion: reduce)') reducedMotion = node; });
  assert.ok(reducedMotion);
  assert.match(reducedMotion.toString(), /\.ui-resize-grip-inset > \.ui-resize-grip-inset-arm-vertical/);
  assert.match(reducedMotion.toString(), /\.ui-resize-grip-inset > \.ui-resize-grip-inset-arm-horizontal/);
  assert.match(reducedMotion.toString(), /transition: none/);
});

test('No-grip hides its resting marks but keeps an active native frame and Composer flow', () => {
  assert.equal(rule(textareaCss, '.ui-resize-grip-frame > rect').display, 'none');
  assert.match(textareaText, /data-resize-grip="none"\]:has\(> \.ui-textarea\[data-resizing="true"\]\) > \.ui-resize-grip-frame > rect/);
  assert.match(textareaText, /\.ui-text-input-group-shell\[data-resize-grip="none"\]\[data-resize="none"\] \{ display: contents; \}/);
  const composer = readFileSync('src/components/ui/composer.tsx', 'utf8');
  assert.match(composer, /InputGroup\.Root layout="multiline" resizeGrip="none" style=\{\{ resize: "none" \}\} className="ui-composer-field"/);
});

test('Ghost and Subtle keep distinct boundaries with validation taking priority', () => {
  const ghost = rule(textareaCss, '.ui-textarea[data-variant="ghost"]');
  const subtle = textareaText.match(/\.ui-textarea\[data-variant="subtle"\]\s*\{[^}]*background: var\(--ui-input-subtle-fill\);/)?.[0];
  assert.equal(ghost.background, 'transparent');
  assert.equal(ghost['border-width'], '0');
  assert.equal(ghost.padding, '0');
  assert.doesNotMatch(textareaText, /data-variant="ghost"[^\n]*--ui-resize-cue-radius/);
  assert.match(controlSource, /const ghost = host\.dataset\.variant === "ghost"/);
  assert.match(controlSource, /ghost \? "" : `M/);
  assert.match(controlSource, /fieldRect\.width - insetX - 16/);
  assert.doesNotMatch(textareaText, /data-variant="ghost"\]\[data-resize-grip="none"\] > \.ui-resize-grip-frame \{ display: none; \}/);
  assert.match(textareaText, /data-resize-grip="dashed"\]:has\(> \.ui-textarea:hover, > \.ui-textarea:focus\)/);
  const ghostHeldInset = rule(textareaCss, '.ui-textarea-shell[data-variant="ghost"][data-resize-grip="inset"]:has(> .ui-textarea[data-resizing="true"]) > .ui-resize-grip-frame > .ui-resize-grip-inset');
  assert.equal(ghostHeldInset.display, 'block');
  assert.equal(ghostHeldInset['--ui-inset-grip-arm-length'], '14px');
  assert.match(textareaText, /data-resize-grip="inset"\]:has\(\.ui-textarea:hover, \.ui-textarea\[data-resizing="true"\]\)/);
  assert.match(textareaText, /data-resize-grip="dashed"\] > \.ui-resize-grip-frame > rect,[^{}]+\{ stroke-dashoffset: calc\(2px - var\(--ui-resize-frame-width, 0px\) - var\(--ui-resize-frame-height, 0px\)\); \}/);
  const ghostDashShell = rule(textareaCss, '.ui-textarea-shell[data-variant="ghost"][data-resize-grip="dashed"]');
  assert.equal(ghostDashShell['--ui-resize-length'], '21px');
  assert.match(controlSource, /const gap = ghost \? 4 : Math\.min\(4,/);
  assert.match(textareaText, /data-variant="ghost"\]\[data-resize-grip="inset"\] > \.ui-resize-grip-frame > \.ui-resize-grip-inset \{ --ui-inset-grip-arm-length: 10px; \}/);
  assert.match(textareaText, /data-variant="ghost"\]\[data-resize-grip="inset"\].*--ui-inset-grip-arm-length: 14px/);
  assert.match(textareaText, /data-variant="ghost"\]\[data-resize-grip="dashed"\]\[data-resizing="true"\] > \.ui-resize-grip-frame > rect \{ display: block; clip-path: inset\(calc\(100% - 1px\) 0 0 0\); \}/);
  assert.ok(subtle, 'Subtle retains its quiet fill at rest');
  assert.match(textareaText, /\.ui-textarea\[data-variant="subtle"\]\[aria-invalid="true"\]:is\(:focus, :focus-visible\)[^{]+\{ border-color: var\(--destructive/);
});

test('Group root owns grip geometry and keeps its size radius across pointer types', () => {
  const xs = rule(groupCss, '.ui-text-input-group[data-control-size="xs"]');
  let coarse: postcss.AtRule | undefined;
  groupCss.walkAtRules('media', node => { if (node.params === '(pointer: coarse)' && node.toString().includes('--radius-control-touch')) coarse = node; });
  assert.equal(xs['--ui-input-group-radius'], 'var(--radius-control-xs)');
  assert.equal(coarse, undefined, 'pointer type must not replace the requested radius');
  assert.equal(rule(textareaCss, '.ui-resize-grip-frame > rect').rx, 'max(0px, calc(var(--ui-resize-cue-radius, var(--ui-resize-native-radius-x, var(--radius-lg, 12px))) - 0.5px))');
  assert.match(textareaText, /\.ui-text-input-group-shell\[data-resize-grip="inset"\]\[data-resizing="true"\]/);
  assert.doesNotMatch(textareaText, /\.ui-text-input-group\[data-layout\]\[data-resize-grip="(?:dashed|inset)"\].*overflow: visible/);
  assert.match(foundationText, /\.ui-text-input-group\[data-layout="multiline"\][^{]*\{[^}]*overflow: hidden/);
  assert.match(groupText, /\.ui-text-input-group\[data-layout="floating"\][^{]*\{[^}]*overflow: hidden/);
});

test('Textarea keeps a stable measured paint host without duplicating class sizing', () => {
  const textarea = readFileSync('src/components/ui/textarea.tsx', 'utf8');
  const group = readFileSync('src/components/ui/input-group.tsx', 'utf8');
  assert.match(textarea, /new ResizeObserver\(syncPaintOffsets\)/);
  assert.match(textarea, /syncResizeGripFrame\(shell, control\)/);
  assert.match(textarea, /syncResizeGripFrame\(shell, control\)/);
  assert.match(textarea, /const effectiveGrip = resizeGrip \?\? \(variant === "ghost" \? "none" : "dashed"\)/);
  assert.match(textarea, /className="ui-textarea-shell"[^>]+data-resize-grip=\{effectiveGrip\}/);
  assert.doesNotMatch(textarea, /className=\{\["ui-textarea-shell", className\]/);
  assert.match(group, /className="ui-text-input-group-shell"/);
  assert.match(group, /nonResizableNoGrip = resizeGrip === "none" && props\.style\?\.resize === "none"/);
  assert.match(group, /syncResizeGripFrame\(host, group\)/);
  assert.match(group, /data-resize-grip=\{layout !== "single" \? resizeGrip : undefined\}/);
  assert.match(group, /resizeGrip === "none"/);
  assert.match(textareaText, /\.ui-text-input-group-shell\[data-resize-grip="none"\]\[data-resize="none"\] \{ display: contents; \}/);
});

test('Textarea documentation keeps preview first and labels each grip recipe accurately', () => {
  const docs = readFileSync('apps/web/content/components/textarea.mdx', 'utf8');
  const recipes = JSON.parse(readFileSync('apps/web/src/demos/ui-code/generated/textarea.json', 'utf8'));
  const headings = ['## Preview [#preview]', '## Design guidance [#accessibility]', '## Installation [#installation]', '## Basic usage [#usage]', '## Structures [#structure]', '## Examples [#examples]', '### Appearance [#appearance]', '### Resize grip [#resize-grip]', '### Sizing [#sizing]', '### Input states [#states]', '## API reference [#api]'].map(heading => docs.indexOf(heading));
  assert.ok(headings.every((index, position) => index >= 0 && (!position || index > headings[position - 1])));
  assert.match(docs.slice(0, headings[1]), /DOC_EXAMPLES\["preview-1"\][^\n]*<TextareaDemo \/>/);
  const inset = docs.match(/DOC_EXAMPLES\["(preview-\d+)"\][^\n]*<InsetTextareaDemo \/>/)?.[1];
  const noGrip = docs.match(/DOC_EXAMPLES\["(preview-\d+)"\][^\n]*<NoGripTextareaDemo \/>/)?.[1];
  assert.ok(inset && noGrip);
  assert.match(recipes[inset!].code, /resizeGrip="inset"/);
  assert.match(recipes[noGrip!].code, /resizeGrip="none"/);
});

test('Registry delivers the private native control through the Textarea dependency', () => {
  const registry: { items: { name: string; files: { path: string }[]; registryDependencies: string[] }[] } = JSON.parse(readFileSync('registry.json', 'utf8'));
  const textarea = registry.items.find(item => item.name === 'textarea');
  const inputGroup = registry.items.find(item => item.name === 'input-group');
  assert.ok(textarea && inputGroup);
  assert.ok(textarea.files.some(file => file.path === 'src/components/ui/internal/textarea-control.tsx'));
  assert.ok(inputGroup.registryDependencies.includes('textarea'));
});
