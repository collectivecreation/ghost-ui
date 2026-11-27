import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';
import { JSDOM } from 'jsdom';
import React, { act } from 'react';

type DrawerFixtures = {
  BackdropAppearanceDemo: React.ComponentType;
  StateDemo: React.ComponentType<{side: "bottom"}>;
  AlertDialog: typeof import('../packages/ghost-ui/dist/types/ui/alert-dialog.d.ts').AlertDialog;
  Drawer: typeof import('../packages/ghost-ui/dist/types/ui/drawer.d.ts').Drawer;
};
const rootDir = process.cwd();
const scratch = mkdtempSync(path.join(rootDir, 'tests', '.drawer-quality-'));
const bundle = path.join(scratch, 'fixture.cjs');
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost', pretendToBeVisual: true });
for (const key of ['window', 'self', 'document', 'navigator', 'HTMLElement', 'HTMLAnchorElement', 'HTMLInputElement', 'HTMLButtonElement', 'Element', 'Node', 'NodeFilter', 'Document', 'DocumentFragment', 'ShadowRoot', 'DOMRect', 'Event', 'MouseEvent', 'FocusEvent', 'KeyboardEvent', 'MutationObserver', 'AbortController', 'AbortSignal', 'getComputedStyle']) Object.defineProperty(globalThis, key, { value: dom.window[key as keyof Window], configurable: true, writable: true });
globalThis.requestAnimationFrame = dom.window.requestAnimationFrame.bind(dom.window);
globalThis.cancelAnimationFrame = dom.window.cancelAnimationFrame.bind(dom.window);
globalThis.ResizeObserver = window.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
Object.defineProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT', { value: true, configurable: true, writable: true });
window.matchMedia = (query: string) => {
  const events = new dom.window.EventTarget();
  return {
    matches: /max-width/.test(query), media: query, onchange: null,
    addListener() {}, removeListener() {},
    addEventListener: events.addEventListener.bind(events),
    removeEventListener: events.removeEventListener.bind(events),
    dispatchEvent: events.dispatchEvent.bind(events),
  };
};
after(() => {
  dom.window.close();
  rmSync(scratch, { recursive: true, force: true });
  assert.equal(existsSync(scratch), false, 'owned fixture scratch must be removed');
});
await build({ stdin: { contents: `export {BackdropAppearanceDemo} from './apps/web/src/demos/library/drawer'; export {StateDemo} from './apps/web/src/demos/library/drawer-variants'; export {AlertDialog} from './src/components/ui/alert-dialog'; export {Drawer} from './src/components/ui/drawer';`, resolveDir: rootDir, loader: 'tsx' }, outfile: bundle, bundle: true, platform: 'node', format: 'cjs', jsx: 'automatic', packages: 'external', loader: { '.css': 'empty' }, logLevel: 'silent' });
assert.ok(existsSync(bundle), 'fixture bundle must be written in owned scratch');
const require = createRequire(bundle);
const { AlertDialog, Drawer, BackdropAppearanceDemo, StateDemo } = require(bundle) as DrawerFixtures;
const { createRoot } = await import('react-dom/client');
const h = React.createElement;
async function mount(element: React.ReactNode) {
  const host = document.createElement('div'); document.body.append(host); const root = createRoot(host);
  await act(async () => root.render(element));
  return { host, async render(next: React.ReactNode) { await act(async () => root.render(next)); }, async close() { await act(async () => root.unmount()); host.remove(); } };
}
async function click(element: Element | null) { assert.ok(element instanceof HTMLElement); await act(async () => element.click()); }

test('a mobile alert inside a closed host Drawer keeps its explicit dimmed backdrop', async () => {
  const view = await mount(h(Drawer.Root, { open: false, modal: false }, h(AlertDialog.Root, { defaultOpen: true }, h(AlertDialog.Portal, null, h(AlertDialog.Backdrop), h(AlertDialog.Popup, null, h(AlertDialog.Header, null, h(AlertDialog.Title, null, 'Delete draft?')), h(AlertDialog.Footer, null, h(AlertDialog.Close, null, 'Cancel')))))));
  try {
    const backdrop = document.querySelector<HTMLDivElement>('.ui-drawer-backdrop');
    assert.ok(backdrop, 'closed host must not suppress child scrim');
    assert.equal(backdrop.hasAttribute('data-dimmed'), true);
    assert.equal(backdrop.hidden, false);
    const grip = document.querySelector('.ui-drawer-handle'); assert.ok(grip?.parentElement);
    assert.equal(grip.parentElement.classList.contains('ui-drawer-header'), true);
    assert.equal(grip.closest('[data-drawer-content]'), null, 'header grip must reach Base UI gesture owner');
    assert.equal(document.querySelectorAll('.ui-drawer-handle').length, 1);
  } finally { await view.close(); }
});

test('Drawer supports a transparent backdrop without removing its modal surface or ref', async () => {
  const ref = React.createRef<HTMLDivElement>();
  const backdropProps = { ref, dimmed: false, 'data-custom': 'kept' };
  const view = await mount(h(Drawer.Root, { defaultOpen: true }, h(Drawer.Portal, null, h(Drawer.Backdrop, backdropProps), h(Drawer.Viewport, null, h(Drawer.Popup, { 'aria-label': 'Details' }, h(Drawer.Content, null, 'Selectable text'))))));
  try {
    assert.equal(ref.current, document.querySelector('.ui-drawer-backdrop'));
    assert.equal(ref.current?.getAttribute('data-custom'), 'kept');
    assert.equal(ref.current?.hasAttribute('data-dimmed'), false);
    assert.ok(document.querySelector('[role="dialog"]'));
    assert.equal(view.host.getAttribute('aria-hidden'), 'true', 'transparent paint keeps the modal background inaccessible');
    assert.ok(document.querySelector('.ui-drawer-content[data-drawer-content]'), 'unstructured Content keeps Base UI text-selection boundary');
  } finally { await view.close(); }
});

for (const [direction, region] of [['down', 'header'], ['up', 'footer']] as const) test(`Drawer ${direction} grip belongs to its ${region} and Core remains selectable`, async () => {
  const view = await mount(h(Drawer.Root, { defaultOpen: true, swipeDirection: direction }, h(Drawer.Portal, null, h(Drawer.Viewport, null, h(Drawer.Popup, null, h(Drawer.Content, null, h(Drawer.Header, { style: { background: 'navy' } }, h(Drawer.Title, null, 'Source')), h(Drawer.Core, null, h('p', null, 'Selectable body')), h(Drawer.Footer, { style: { background: 'teal' } }, h(Drawer.Close, null, 'Done'))))))));
  try {
    const grip = document.querySelector('.ui-drawer-handle'); assert.ok(grip?.parentElement);
    assert.ok(grip.parentElement.classList.contains(`ui-drawer-${region}`));
    assert.equal(grip.closest('[data-drawer-content]'), null);
    assert.ok(document.querySelector('.ui-drawer-core[data-drawer-content]'));
    assert.equal(document.querySelectorAll('.ui-drawer-handle').length, 1);
  } finally { await view.close(); }
});

test('the backdrop appearance example changes only dimming while remaining open', async () => {
  const view = await mount(h(BackdropAppearanceDemo));
  try {
    await click(view.host.querySelector('button'));
    const backdrop = document.querySelector('.ui-drawer-backdrop'); assert.ok(backdrop);
    assert.equal(backdrop.hasAttribute('data-dimmed'), true);
    const toggle = document.querySelector('[role="switch"]'); assert.ok(toggle);
    await click(toggle);
    assert.equal(backdrop.hasAttribute('data-dimmed'), false);
    assert.equal(toggle.getAttribute('aria-checked'), 'false');
    assert.ok(document.querySelector('[role="dialog"]'));
    await click([...document.querySelectorAll('.ui-drawer button')].find(node => node.textContent === 'Done') ?? null);
  } finally { await view.close(); }
});

test('the controlled source demo keeps the drawer open when Open document is pressed', async () => {
  const view = await mount(h(StateDemo, {side: 'bottom'}));
  try {
    await click(view.host.querySelector('button'));
    const popup = document.querySelector('[role="dialog"]');
    assert.ok(popup);
    await click([...popup.querySelectorAll('button')].find(button => button.textContent?.trim() === 'Open document') ?? null);
    assert.equal(document.querySelector('[role="dialog"]'), popup);
    assert.equal(view.host.querySelector('article'), null);
  } finally { await view.close(); }
});
