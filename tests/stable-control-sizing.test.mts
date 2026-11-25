import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import postcss, { type Declaration } from 'postcss';

const files = ['design-system/tokens.css', ...readdirSync('src/components/ui').filter(file => file.endsWith('.css')).map(file => `src/components/ui/${file}`)];
const geometry = /^(?:(?:min-|max-)?(?:width|height|inline-size|block-size)|padding(?:-.+)?|margin(?:-.+)?|gap|(?:row|column)-gap|border-radius|flex-basis|--.*(?:height|width|size|padding|gap|radius|inset))$/;
// Popup fit and panel layout remain responsive; individual controls do not.
const layouts = new Set([
  '.ui-date-input-popup, .ui-date-input-popup[data-mode="range"]',
  '.ui-date-picker[data-presets="true"],.ui-date-picker[data-presets="true"][data-month-count="2"]',
  '.ui-date-picker-calendar',
  '.ui-date-picker[data-presets="true"] .ui-date-picker-content',
  '.ui-date-picker,.ui-date-picker[data-month-count="2"]',
  '.ui-date-picker-inline',
  '.ui-date-picker > .ui-date-picker-inline',
]);

// The Date controls touch plan and Kanban mobile checkpoint own these dimensions.
const touchGeometry = new Set([
  'date-input.css|pointer:coarse|.ui-date-input-actions .ui-button|min-height|44px',
  'date-picker.css|max-width:600px,pointer:coarse|.ui-date-picker,.ui-date-picker[data-month-count="2"],.ui-date-picker[data-presets="true"],.ui-date-picker[data-presets="true"][data-month-count="1"],.ui-date-picker[data-presets="true"][data-month-count="2"]|width|326px',
  'date-picker.css|pointer:coarse|.ui-date-picker-cell,.ui-date-picker-day|height|44px',
  'date-picker.css|pointer:coarse|.ui-date-picker-calendar-header .ui-button|min-height|44px',
  'date-picker.css|pointer:coarse|.ui-date-picker-nav .ui-button|width|44px',
  'date-picker.css|pointer:coarse|.ui-date-picker-nav .ui-button|min-width|44px',
  'kanban.css|pointer:coarse|.ui-kanban__handle|min-width|44px',
  'kanban.css|pointer:coarse|.ui-kanban__handle|min-height|44px',
]);

function selectorOf(decl: Declaration): string {
  const parent = decl.parent;
  if (!parent) return '<missing-parent>';
  return parent.type === 'rule' ? parent.selector : `<${parent.type}>`;
}

function geometryViolations(source: string, file: string, observed = new Set<string>()): string[] {
  const violations: string[] = [];
  postcss.parse(source).walkAtRules('media', media => {
    if (!/pointer\s*:\s*coarse/.test(media.params)) return;
    media.walkDecls(decl => {
      if (!geometry.test(decl.prop)) return;
      const selector = selectorOf(decl);
      if (layouts.has(selector)) return;
      if (file === 'design-system/tokens.css' && selector === ':where(*)::-webkit-scrollbar' && decl.value === 'auto') return;
      const query = media.params.replace(/[()\s]/g, '');
      const owner = file.startsWith('src/components/ui/') ? file.slice('src/components/ui/'.length) : file;
      const key = [owner, query, selector, decl.prop, decl.value].join('|');
      if (touchGeometry.has(key) && !decl.important && !observed.has(key)) {
        observed.add(key);
        return;
      }
      violations.push(`${file}: ${selector}: ${decl.prop}: ${decl.value}`);
    });
  });
  return violations;
}

test('component geometry stays stable outside the defined touch dimensions', () => {
  const observed = new Set<string>();
  assert.deepEqual(files.flatMap(file => geometryViolations(readFileSync(file, 'utf8'), file, observed)), []);
  assert.deepEqual(observed, touchGeometry, 'the documented touch dimensions are present');
});

test('guard rejects a new override, including size tokens and any-pointer queries', () => {
  for (const declaration of ['min-height:44px', '--new-control-size:44px', 'padding-inline:16px', 'border-radius:12px']) {
    assert.equal(geometryViolations(`@media (any-pointer: coarse) { .ui-future { ${declaration} } }`, 'future.css').length, 1);
  }
  const file = 'src/components/ui/kanban.css';
  for (const rule of [
    '@media (pointer: coarse) { .ui-kanban__handle { min-width: 45px } }',
    '@media (any-pointer: coarse) { .ui-kanban__handle { min-width: 44px } }',
    '@media (pointer: coarse) { .ui-kanban__handle { min-width: 44px !important } }',
    '@media (pointer: coarse) { .ui-kanban__handle { min-width: 44px; min-width: 44px } }',
  ]) assert.equal(geometryViolations(rule, file).length, 1);
});

test('documentation shell cannot restore automatic library control enlargement', () => {
  postcss.parse(readFileSync('apps/web/src/web.css', 'utf8')).walkAtRules('media', media => {
    if (!/pointer\s*:\s*coarse/.test(media.params)) return;
    media.walkDecls(decl => {
      if (geometry.test(decl.prop)) {
          const parent = decl.parent;
          if (!parent || parent.type !== 'rule') assert.fail(`expected rule parent: ${decl.toString()}`);
          assert.doesNotMatch(parent.selector, /\.ui-/, decl.toString());
      }
    });
  });
});

test('narrow layouts do not restore legacy tab, sidebar or date-control inflation', () => {
  const controls = /(?:\.ui-tab\b|\.ui-sidebar__(?:item|group-trigger)\b|\.ui-date-picker-(?:day|cell|preset-trigger|commit-actions)\b)/;
  for (const file of ['components', 'sidebar', 'date-picker']) {
    postcss.parse(readFileSync(`src/components/ui/${file}.css`, 'utf8')).walkAtRules('media', media => {
      if (!/max-width/.test(media.params)) return;
      media.walkDecls(decl => {
        if (geometry.test(decl.prop)) {
          const parent = decl.parent;
          if (!parent || parent.type !== 'rule') assert.fail(`expected rule parent: ${decl.toString()}`);
          assert.doesNotMatch(parent.selector, controls, decl.toString());
        }
      });
    });
  }
});

test('explicit large controls and native input font safeguards remain available', () => {
  const button = readFileSync('src/components/ui/button.css', 'utf8');
  const input = readFileSync('src/components/ui/input.css', 'utf8');
  const slider = readFileSync('src/components/ui/slider.css', 'utf8');
  const picker = readFileSync('src/components/ui/emoji-icon-picker.css', 'utf8');
  assert.match(button, /\.ui-button--touch\s*\{/);
  assert.match(input, /@media \(any-pointer: coarse\)[\s\S]*font-size: max\(16px, 1em\)/);
  assert.match(slider, /data-size="xl"/);
  assert.match(picker, /data-size="touch"/);
});

test('small Slider and Switch keep transparent hit areas without inflating their paint', () => {
  const slider = readFileSync('src/components/ui/slider.css', 'utf8');
  const foundation = readFileSync('src/components/ui/foundation.css', 'utf8');
  assert.match(slider, /\.ui-slider-control::before[^}]*inset-block: calc\(\(var\(--slider-size\) - 44px\) \/ 2\)/);
  assert.match(foundation, /\.ui-switch::before\s*\{[^}]*inset:\s*-13px -6px/s);
});

test('half Rating reserves 24px per radio on all pointer types', () => {
  const root = postcss.parse(readFileSync('src/components/ui/rating.css', 'utf8'));
  let size: string | undefined;
  root.walkRules('.ui-rating[data-precision="half"]', rule => {
    const parent = rule.parent;
    assert.ok(parent, 'rating rule is attached to the stylesheet');
    if (parent.type !== 'root') return;
    rule.walkDecls('--rating-option-size', decl => { size = decl.value; });
  });
  assert.equal(size, 'var(--space-12)');
});
