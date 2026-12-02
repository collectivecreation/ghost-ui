import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';
import { JSDOM } from 'jsdom';
import React, { act } from 'react';

type DateFixtures = {
  DateInput: typeof import('../packages/ghost-ui/dist/types/ui/date-input.d.ts').DateInput;
  DatePicker: typeof import('../packages/ghost-ui/dist/types/ui/date-picker.d.ts').DatePicker;
  TimeInput: typeof import('../packages/ghost-ui/dist/types/ui/time-input.d.ts').TimeInput;
};
const rootDir = process.cwd();
const scratch = mkdtempSync(path.join(rootDir, 'tests', '.date-controls-mobile-'));
const bundle = path.join(scratch, 'fixture.cjs');
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost', pretendToBeVisual: true });
for (const key of ['window', 'self', 'document', 'navigator', 'HTMLElement', 'HTMLAnchorElement', 'HTMLInputElement', 'HTMLButtonElement', 'Element', 'Node', 'NodeFilter', 'Document', 'DocumentFragment', 'ShadowRoot', 'DOMRect', 'Event', 'MouseEvent', 'FocusEvent', 'KeyboardEvent', 'MutationObserver', 'AbortController', 'AbortSignal', 'getComputedStyle']) Object.defineProperty(globalThis, key, { value: dom.window[key as keyof Window], configurable: true, writable: true });
globalThis.requestAnimationFrame = dom.window.requestAnimationFrame.bind(dom.window);
globalThis.cancelAnimationFrame = dom.window.cancelAnimationFrame.bind(dom.window);
globalThis.ResizeObserver = window.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
Object.defineProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT', { value: true, configurable: true, writable: true });
let narrow = true;
window.matchMedia = (query: string) => ({ matches: narrow && /max-width/.test(query), media: query, onchange: null, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => false });
after(() => {
  dom.window.close();
  rmSync(scratch, { recursive: true, force: true });
  assert.equal(existsSync(scratch), false, 'owned fixture scratch must be removed');
});
await build({ stdin: { contents: `export {DateInput} from './src/components/ui/date-input'; export {DatePicker} from './src/components/ui/date-picker'; export {TimeInput} from './src/components/ui/time-input';`, resolveDir: rootDir, loader: 'tsx' }, outfile: bundle, bundle: true, platform: 'node', format: 'cjs', jsx: 'automatic', packages: 'external', loader: { '.css': 'empty' }, logLevel: 'silent' });
assert.ok(existsSync(bundle), 'fixture bundle must be written in owned scratch');
const require = createRequire(bundle);
const { DateInput, DatePicker, TimeInput } = require(bundle) as DateFixtures;
const { createRoot }: typeof import('react-dom/client') = await import('react-dom/client');
const h = React.createElement;
async function mount(element: React.ReactNode) {
  const host = document.createElement('div'); document.body.append(host); const root = createRoot(host);
  await act(async () => root.render(element));
  return { host, async close() { await act(async () => root.unmount()); host.remove(); } };
}
async function click(element: Element | null) { assert.ok(element instanceof HTMLElement); await act(async () => element.click()); }
const button = (popup: ParentNode, text: string) => [...popup.querySelectorAll<HTMLButtonElement>('button')].find(node => node.textContent === text) ?? null;

test('date and time inputs select the existing modal drawer only on narrow screens', async () => {
  const inputs = [h(DateInput, { defaultOpen: true, defaultValue: '2026-10-21' }), h(TimeInput, { defaultOpen: true, defaultValue: '09:30' })];
  for (const mobile of [true, false]) for (const input of inputs) {
    narrow = mobile;
    const view = await mount(input);
    try {
      const popup = document.querySelector('[role="dialog"]'); assert.ok(popup);
      assert.equal(popup.classList.contains('ui-drawer'), mobile);
      assert.equal(Boolean(popup.querySelector('.ui-drawer-handle')), mobile);
      assert.equal(Boolean(document.querySelector('.ui-backdrop[data-dimmed]')), mobile);
      assert.equal(Boolean(popup.querySelector('.ui-popover-arrow')), !mobile);
      if (input.type === DateInput) assert.equal(popup.querySelector('.ui-date-picker')?.getAttribute('data-embedded'), 'true');
    } finally { await view.close(); }
  }
});

test('a closed Date Input mounts its mobile calendar only after activation', async () => {
  narrow = true;
  const view = await mount(h(DateInput, { defaultValue: '2026-10-21' }));
  try {
    assert.equal(document.querySelector('.ui-date-input-popup'), null);
    await click(view.host.querySelector('[aria-label="Open calendar"]'));
    await click(document.querySelector('.ui-date-input-popup [data-date="2026-10-22"]'));
    assert.equal(view.host.querySelector('.ui-date-input')?.hasAttribute('data-open'), false);
  } finally { await view.close(); }
});

test('mobile range selection keeps one draft owner: Cancel discards and Apply commits once', async () => {
  narrow = true; const changes: unknown[] = [];
  const view = await mount(h(DateInput, { mode: 'range', numberOfMonths: 1, defaultValue: { start: '2026-10-15', end: '2026-10-21' }, onValueChange: (value: unknown) => changes.push(value) }));
  try {
    await click(view.host.querySelector('[aria-label="Open calendar"]'));
    let popup = document.querySelector('.ui-drawer'); assert.ok(popup);
    assert.ok(popup.querySelector('.ui-date-picker-panels[data-base-ui-swipe-ignore]'));
    assert.ok(button(popup, 'Cancel'));
    assert.equal(button(popup, 'Apply')?.disabled, false);
    await click(popup.querySelector('[data-date="2026-10-12"]'));
    assert.equal(button(popup, 'Apply')?.disabled, true);
    await click(popup.querySelector('[data-date="2026-10-14"]'));
    assert.deepEqual(changes, []);
    await click(button(popup, 'Cancel'));
    assert.deepEqual(changes, []);
    assert.match(view.host.querySelector<HTMLInputElement>('[data-date-input="start"]')!.value, /15/);
    await click(view.host.querySelector('[aria-label="Open calendar"]'));
    popup = document.querySelector('.ui-drawer'); assert.ok(popup);
    await click(popup.querySelector('[data-date="2026-10-12"]'));
    await click(popup.querySelector('[data-date="2026-10-14"]'));
    await click(button(popup, 'Apply'));
    assert.deepEqual(changes, [{ start: '2026-10-12', end: '2026-10-14' }]);
  } finally { await view.close(); }
});

test('touch pointer movement does not preview a range; taps still complete it', async () => {
  narrow = true; const changes: unknown[] = [];
  const view = await mount(h(DatePicker, { mode: 'range', defaultValue: { start: '2026-10-15', end: null }, onValueChange: (value: unknown) => changes.push(value) }));
  try {
    const day = view.host.querySelector('[data-date="2026-10-21"]'); assert.ok(day);
    await act(async () => day.dispatchEvent(Object.assign(new MouseEvent('pointerover', { bubbles: true }), { pointerType: 'touch' })));
    assert.equal(day.parentElement?.hasAttribute('data-preview-end'), false);
    await click(day); await click(button(view.host, 'Apply'));
    assert.deepEqual(changes, [{ start: '2026-10-15', end: '2026-10-21' }]);
  } finally { await view.close(); }
});

test('mobile time wheels opt out of dismissal and Done closes the sheet', async () => {
  narrow = true; const changes: unknown[] = [];
  const view = await mount(h(TimeInput, { defaultOpen: true, defaultValue: '09:30', onValueChange: (value: unknown) => changes.push(value) }));
  try {
    const popup = document.querySelector('.ui-drawer'); assert.ok(popup);
    assert.equal(popup.querySelectorAll('.ui-time-picker-list[data-base-ui-swipe-ignore]').length, 2);
    await click(popup.querySelector('.ui-time-picker-option[data-value="10"]'));
    assert.equal(changes.at(-1), '10:30');
    assert.ok(document.querySelector('.ui-drawer[data-open]'));
    await click(button(popup, 'Done'));
    assert.equal(view.host.firstElementChild?.hasAttribute('data-open'), false);
  } finally { await view.close(); }
});
