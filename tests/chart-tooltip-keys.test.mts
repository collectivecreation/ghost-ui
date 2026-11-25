import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve, join } from 'node:path';
import { JSDOM } from 'jsdom';
import React from 'react';

// Model the native host listener that unpins before a button's default activation.
test('tooltip controls keep Enter/Space and arrows while Escape reaches native dismissal', async (t) => {
  const temporary = await mkdtemp(resolve('node_modules/.chart-tooltip-keys-'));
  t.after(() => rm(temporary, { recursive: true, force: true }));
  const dom = new JSDOM('<!doctype html><html><body></body></html>');
  for (const key of ['window', 'document', 'HTMLElement', 'Element', 'Node', 'navigator']) Object.defineProperty(globalThis, key, { configurable: true, value: dom.window[key] });
  (globalThis as typeof globalThis & {IS_REACT_ACT_ENVIRONMENT: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
  const require = createRequire(import.meta.url);
  const { createRoot } = require('react-dom/client') as typeof import('react-dom/client');
  const source = await readFile(resolve('src/components/ui/chart.tsx'), 'utf8');
  const bundle = await build({ stdin: { contents: `${source}\nexport { TooltipSurface as TestSurface };`, resolveDir: resolve('src/components/ui'), loader: 'tsx' }, bundle: true, write: false, jsx: 'automatic', platform: 'node', format: 'cjs', external: ['react', 'react/*', 'react-dom', 'react-dom/*'], loader: { '.css': 'empty' }, alias: { '@': resolve('src') } });
  const file = join(temporary, 'surface.cjs'); await writeFile(file, bundle.outputFiles[0].text);
  const { TestSurface }: { TestSurface: React.ComponentType<{view: {current: null}; refresh: {current: null}; children: React.ReactNode}> } = require(file);
  const host = document.createElement('div'); document.body.append(host);
  const root = createRoot(host); const seen: string[] = []; let compared = 0;
  document.body.addEventListener('keydown', event => seen.push(event.key));
  try {
    await React.act(async () => root.render(React.createElement(TestSurface, { view: { current: null }, refresh: { current: null }, children: React.createElement('button', { onClick: () => compared++ }, 'Compare') })));
    const button = host.querySelector('button'); assert.ok(button); button.focus();
    for (const key of ['Enter', ' ', 'ArrowRight']) {
      const event = new dom.window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
      await React.act(async () => button.dispatchEvent(event));
      assert.equal(event.defaultPrevented, false, 'browser activation must remain available');
    }
    assert.deepEqual(seen, [], 'native chart must not consume a tooltip control key');
    await React.act(async () => button.click()); assert.equal(compared, 1);
    await React.act(async () => button.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
    assert.deepEqual(seen, ['Escape']);
    host.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    assert.deepEqual(seen, ['Escape', 'Enter'], 'ordinary chart keys remain native');
  } finally { await React.act(async () => root.unmount()); host.remove(); dom.window.close(); }
});
