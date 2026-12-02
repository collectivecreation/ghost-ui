import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {mkdtempSync, rmSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {renderToStaticMarkup} from 'react-dom/server';
import {createElement, type ComponentType, type Context} from 'react';
import type {ThumbnailDefinition} from '../apps/web/src/website/thumbnail-skeletons/definitions.ts';

test('semantic thumbnail parts render canonical grid, square, bars, tip and line owners', async () => {
  const directory = mkdtempSync(resolve('node_modules/.ghost-skeleton-foundations-'));
  try {
    await build({stdin:{contents:'export * from "./apps/web/src/website/LoadingState"; export * from "./apps/web/src/website/thumbnail-skeletons/definitions";',resolveDir:process.cwd(),loader:'tsx'}, outfile:join(directory,'foundations.mjs'), bundle:true, platform:'node', format:'esm', packages:'external', alias:{'@':resolve('src')}, loader:{'.css':'empty'}, jsx:'automatic', logLevel:'silent'});
    type Fixture = { PreviewSkeleton: ComponentType; PreviewComponentContext: Context<string | null>; thumbnailSkeletons: Record<string, ThumbnailDefinition> };
    const fixture = await import(pathToFileURL(join(directory,'foundations.mjs')).href) as Fixture;
    const render = (slug: string) => renderToStaticMarkup(createElement(fixture.PreviewComponentContext.Provider, {value:slug}, createElement(fixture.PreviewSkeleton)));

    const table = render('table');
    assert.match(table, /class="ui-skeleton__grid/);
    assert.doesNotMatch(table, /data-frame="true"/); // ghost rows need no outer grid border
    assert.match(table, /data-header="true"/);
    assert.equal((table.match(/ui-skeleton__cell/g) ?? []).length, 18); // 3 columns x 6 rows including header
    assert.ok(table.indexOf('ui-skeleton__grid') < table.indexOf('class="ui-skeleton"'), 'no loose header bar above the grid');
    assert.doesNotMatch(render('data-grid'), /data-frame="true"/);

    const choice = render('choice-matrix');
    assert.equal((choice.match(/border-radius:var\(--radius-pill\)/g) ?? []).length, 4); // radios in two rows
    assert.equal((choice.match(/border-radius:0/g) ?? []).length, 2); // row separators
    const badge = render('badge');
    assert.equal((badge.match(/border-radius:var\(--radius-pill\)/g) ?? []).length, 3); // three plain pills, no arrow tip
    assert.doesNotMatch(badge, /data-shape|data-arrow/);
    assert.match(badge, /data-variant="rectangle"/);
    assert.equal((render('number-field').match(/aspect-ratio:1/g) ?? []).length, 2);
    assert.equal((render('otp-field').match(/aspect-ratio:1/g) ?? []).length, 6);
    assert.equal((render('otp-field').match(/border-radius:var\(--radius\)/g) ?? []).length, 6);
    assert.match(render('label'), /data-frame="true"[^>]*border-radius:var\(--radius\)/);
    assert.match(render('kbd'), /border-radius:var\(--radius-control-keycap\)/);

    const {thumbnailSkeletons} = fixture;
    const squares = (slug: string) => thumbnailSkeletons[slug].parts.filter(part => 'kind' in part && part.kind === 'square');
    assert.deepEqual(squares('message').map(part => part.w), [16, 16, 16, 16, 16]);
    assert.deepEqual(squares('message-actions').map(part => part.w), [16, 16, 16, 16, 16]);
    assert.equal(thumbnailSkeletons['message-actions'].parts.length, 6);
    const dateCells = squares('date-picker').filter(part => part.y >= 52);
    assert.equal(dateCells.length, 42);
    assert.ok(dateCells.every(part => part.w === 18 && part.h === 18));
    assert.equal((render('node-port').match(/data-frame="true"/g) ?? []).length, 1);

    const voice = render('voice-indicator');
    assert.match(voice, /class="ui-skeleton__bars/);
    assert.match(voice, /data-shape="circle"/);
    assert.equal((voice.match(/class="ui-skeleton ui-skeleton__bar"/g) ?? []).length, 17);

    const tooltip = render('tooltip');
    assert.match(tooltip, /data-shape="tooltip"/);
    assert.match(tooltip, /data-placement="bottom"/);
    const path = render('node-path');
    assert.equal((path.match(/border-radius:var\(--radius\)/g) ?? []).length, 2);
    assert.doesNotMatch(path, /data-arrow/);

    for (const slug of ['table', 'data-grid', 'number-field', 'otp-field', 'voice-indicator', 'tooltip', 'node-path']) {
      const html = render(slug);
      assert.equal(html, render(slug), `${slug} is deterministic`);
      assert.doesNotMatch(html, /NaN|Infinity/);
    }
  } finally { rmSync(directory,{recursive:true,force:true}); }
});
