import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import postcss from 'postcss';
import type { Rule } from 'postcss';
import {JSDOM} from 'jsdom';

const css = postcss.parse(readFileSync('src/components/ui/toggle.css', 'utf8'));
const document = new JSDOM().window.document;
// Check the shared state rules with explicit pointer/focus flags; no visual claim.
function paint({size = 'sm', pressed = false, expanded = false, hover = false, focus = false, disabled = false, fine = true, variant = 'ghost'}: {size?: string; pressed?: boolean; expanded?: boolean; hover?: boolean; focus?: boolean; disabled?: boolean; fine?: boolean; variant?: string} = {}): Record<string, string> {
  const button = document.createElement('button');
  button.className = `ui-button ui-toggle-state ui-button--${variant}`;
  for (const [key, value] of Object.entries({'data-size':size, 'data-variant':variant, 'data-pressed':pressed ? '' : null, 'aria-expanded':String(expanded), 'data-test-hover':hover ? '' : null, 'data-test-focus':focus ? '' : null, disabled:disabled ? '' : null})) if (value !== null) button.setAttribute(key, value);
  const result: Record<string, string> = {};
  css.walkRules(rule => {
    if (!rule.selector.includes('.ui-toggle-state')) return;
    if (rule.parent?.type === 'atrule' && !fine) return;
    const before = rule.selector.endsWith('::before');
    const selector = rule.selector.replaceAll('::before', '').replaceAll(':hover', '[data-test-hover]').replaceAll(':focus-visible', '[data-test-focus]').replaceAll(':active', '[data-test-active]');
    if (button.matches(selector)) rule.walkDecls(decl => {result[`${before ? 'inner-' : ''}${decl.prop}`] = decl.value;});
  });
  return result;
}

test('selected/open, focused and idle-hover surfaces use secondary', () => {
  for (const variant of ['ghost', 'outline']) for (const state of [{pressed:true}, {expanded:true}, {focus:true}, {hover:true}]) assert.equal(paint({...state, variant}).background, 'var(--secondary)');
  assert.equal(paint().background, undefined);
});

test('selected hover uses the theme-aware selected background directly for small sizes and inset for larger sizes', () => {
  for (const state of [{pressed:true}, {expanded:true}]) for (const size of ['xs','sm','base','lg']) {
    const result = paint({...state, size, hover:true});
    assert.equal(result.background, ['xs','sm'].includes(size) ? 'var(--control-selected-background, var(--accent))' : 'var(--secondary)');
    assert.equal(result['inner-background'], ['base','lg'].includes(size) ? 'var(--control-selected-background, var(--accent))' : undefined);
  }
});

test('disabled and touch controls do not receive hover paint', () => {
  assert.equal(paint({pressed:true,hover:true,disabled:true,size:'base'}).background, undefined);
  assert.equal(paint({hover:true,fine:false}).background, undefined);
  assert.equal(paint({pressed:true,hover:true,fine:false,size:'base'})['inner-background'], undefined);
});
