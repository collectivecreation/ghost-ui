import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

test('the homepage lists featured A to Z, then all other cards A to Z, once per slug', async () => {
  const directory = mkdtempSync(resolve('node_modules/.ghost-home-gallery-'));
  const output = join(directory, 'gallery.mjs');
  try {
    await build({
      entryPoints: ['apps/web/src/website/HomePage.tsx'],
      outfile: output,
      bundle: true,
      platform: 'node',
      format: 'esm',
      packages: 'external',
      alias: { '@': resolve('src') },
      loader: { '.css': 'empty' },
      jsx: 'automatic',
      plugins: [{
        name: 'gallery-fixture',
        setup(builder) {
          builder.onResolve({ filter: /^(\.\.\/inventory|\.\.\/demos\/registry|\.\/SiteLink)$/ }, ({ path, importer }) =>
            importer.endsWith('/website/HomePage.tsx') ? { path, namespace: 'gallery-fixture' } : undefined);
          builder.onLoad({ filter: /.*/, namespace: 'gallery-fixture' }, ({ path }) => {
            if (path === './SiteLink') return { contents: 'export const SiteLink = ({children}) => children;' };
            if (path === '../demos/registry') return { contents: 'export const demos = {};' };
            return { contents: `
              const chart = { slug: 'chart', label: 'Chart' };
              const calendar = { slug: 'calendar', label: 'Calendar' };
              const button = { slug: 'button', label: 'Button' };
              const tooltip = { slug: 'tooltip', label: 'Tooltip' };
              const avatar = { slug: 'avatar', label: 'Avatar' };
              export const COMPONENT_SECTIONS = [
                { id: 'actions', heading: 'Actions', entries: [tooltip, chart, button] },
                { id: 'data', heading: 'Data', entries: [avatar, calendar, chart] },
              ];
              export const COMPONENT_BY_SLUG = { tooltip, chart, button, avatar, calendar };
            ` };
          });
        },
      }],
    });
    const { WebsiteHome } = await import(pathToFileURL(output).href);
    const html = renderToStaticMarkup(createElement(WebsiteHome));
    const tiles = [...html.matchAll(/class="[^"]*\bwebsite-tile"[^>]*data-component="([^"]+)"/g)];
    assert.deepEqual(tiles.map((tile) => tile[1]), ['calendar', 'chart', 'avatar', 'button', 'tooltip']);
    assert.equal((html.match(/aria-label="Featured component"/g) ?? []).length, 2);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
