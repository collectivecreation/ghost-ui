import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {mkdtempSync, rmSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {renderToStaticMarkup} from 'react-dom/server';
import {createElement} from 'react';

test('page and preview loading render the canonical Skeleton with accessible status', async () => {
  const directory = mkdtempSync(resolve('node_modules/.ghost-loading-'));
  try {
    await build({stdin:{contents:'export * from "./apps/web/src/website/LoadingState"; export * from "./apps/web/src/website/thumbnail-skeletons/definitions"; export * from "./apps/web/src/inventory";',resolveDir:process.cwd(),loader:'tsx'}, outfile:join(directory,'loading.mjs'), bundle:true, platform:'node', format:'esm', packages:'external', alias:{'@':resolve('src')}, loader:{'.css':'empty'}, jsx:'automatic', logLevel:'silent'});
    type LoadingFixture = { [name: string]: unknown; PageSkeleton: React.ComponentType; HomeSkeleton: React.ComponentType; PreviewSkeleton: React.ComponentType; ComponentLoadingSkeleton: React.ComponentType<{slug: string}>; PreviewComponentContext: React.Context<string>; thumbnailSkeletons: Record<string, {parts: ([number, number, number, number, number?] | {kind: string; x: number; y: number; w: number; h: number; rows?: number; columns?: number; count?: number})[]; width: number; height: number}>; COMPONENT_BY_SLUG: Record<string, unknown> };
    const components = await import(pathToFileURL(join(directory,'loading.mjs')).href) as LoadingFixture;
    for (const Component of [components.PageSkeleton,components.HomeSkeleton,components.PreviewSkeleton]) {
      const html = renderToStaticMarkup(createElement(Component));
      assert.match(html, /role="status"/);
      assert.match(html, /aria-label="Loading /);
      assert.match(html, /class="ui-skeleton"/);
      assert.match(html, /aria-hidden="true"/);
      assert.doesNotMatch(html, /ui-loader/);
    }
    assert.deepEqual(Object.keys(components.thumbnailSkeletons).sort(), Object.keys(components.COMPONENT_BY_SLUG).sort());
    for (const [slug, definition] of Object.entries(components.thumbnailSkeletons)) {
      assert.ok(definition.parts.length > 0, slug);
      for (const part of definition.parts) {
        const [x,y,w,h] = Array.isArray(part) ? part : [part.x, part.y, part.w, part.h];
        assert.ok([x,y,w,h].every(Number.isFinite) && x >= 0 && y >= 0 && w > 0 && h > 0 && x+w <= definition.width && y+h <= definition.height, slug);
      }
      const html = renderToStaticMarkup(createElement(components.PreviewComponentContext.Provider, {value:slug}, createElement(components.PreviewSkeleton)));
      assert.match(html, new RegExp('data-component="' + slug + '"'));
      const expected = definition.parts.reduce((total, part) => {
        if (Array.isArray(part)) return total + 1;
        if (part.kind === 'grid') return total + (part.rows ?? 0) * (part.columns ?? 0);
        if (part.kind === 'bars') return total + (part.count ?? 0);
        return total + 1;
      }, 0);
      const shapes = (html.match(/class="ui-skeleton(?:[" ])/g) ?? []).length;
      assert.equal(shapes, expected, slug);
      assert.doesNotMatch(html, /NaN|Infinity/);
    }
    const button = renderToStaticMarkup(createElement(components.PreviewComponentContext.Provider, {value:'button'}, createElement(components.PreviewSkeleton)));
    assert.match(button, /border-radius:var\(--radius\)/);
    assert.doesNotMatch(button, /border-radius:[0-9]+px/);
    assert.match(button, /width:156px/); // Center the actual four-row thumbnail, not its empty artboard margin.
    const card = renderToStaticMarkup(createElement(components.PreviewComponentContext.Provider, {value:'card'}, createElement(components.PreviewSkeleton)));
    assert.match(card, /data-frame="true"/); // Container parts must not obscure inner bars.
    const avatar = renderToStaticMarkup(createElement(components.PreviewComponentContext.Provider, {value:'avatar'}, createElement(components.PreviewSkeleton)));
    assert.match(avatar, /border-radius:var\(--radius-pill\)/);
    const table = renderToStaticMarkup(createElement(components.PreviewComponentContext.Provider, {value:'table'}, createElement(components.PreviewSkeleton)));
    assert.doesNotMatch(table, /border-radius:0/); // no right/bottom grid border
    const commandPending = renderToStaticMarkup(createElement(components.ComponentLoadingSkeleton, {slug:'command'}));
    assert.equal((commandPending.match(/website-thumbnail-skeleton/g) ?? []).length, 1);
    assert.match(commandPending, /data-component="command"/);
    assert.doesNotMatch(commandPending, /website-page-loading|website-component-loading-copy/);
    const home = renderToStaticMarkup(createElement(components.HomeSkeleton));
    assert.equal((home.match(/data-variant="rectangle"/g) ?? []).length, 6);
  } finally { rmSync(directory,{recursive:true,force:true}); }
});
