import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {mkdtempSync, rmSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {renderToStaticMarkup} from 'react-dom/server';
import {createElement, type ComponentType, type Context} from 'react';

test('semantic thumbnail parts render canonical grid, square, bars, tip and line owners', async () => {
  const directory = mkdtempSync(resolve('node_modules/.ghost-skeleton-foundations-'));
  try {
    await build({stdin:{contents:'export * from "./apps/web/src/website/LoadingState"; export * from "./apps/web/src/website/thumbnail-skeletons/definitions";',resolveDir:process.cwd(),loader:'tsx'}, outfile:join(directory,'foundations.mjs'), bundle:true, platform:'node', format:'esm', packages:'external', alias:{'@':resolve('src')}, loader:{'.css':'empty'}, jsx:'automatic', logLevel:'silent'});
    type Fixture = { PreviewSkeleton: ComponentType; PreviewComponentContext: Context<string | null> };
    const fixture = await import(pathToFileURL(join(directory,'foundations.mjs')).href) as Fixture;
    const render = (slug: string) => renderToStaticMarkup(createElement(fixture.PreviewComponentContext.Provider, {value:slug}, createElement(fixture.PreviewSkeleton)));

    const table = render('table');
    assert.match(table, /class="ui-skeleton__grid/);
    assert.match(table, /data-frame="true"/);
    assert.match(table, /data-header="true"/);
    assert.equal((table.match(/ui-skeleton__cell/g) ?? []).length, 18); // 3 columns x 6 rows including header
    assert.ok(table.indexOf('ui-skeleton__grid') < table.indexOf('class="ui-skeleton"'), 'no loose header bar above the grid');

    const choice = render('choice-matrix');
    assert.equal((choice.match(/ui-skeleton__cell/g) ?? []).length, 16); // header plus three option rows
    const badge = render('badge');
    assert.match(badge, /data-shape="badge"/);
    assert.match(badge, /border-radius:var\(--radius-pill\)/);
    assert.match(badge, /data-variant="rectangle"/);
    assert.equal((render('number-field').match(/aspect-ratio:1/g) ?? []).length, 2);
    assert.equal((render('otp-field').match(/aspect-ratio:1/g) ?? []).length, 6);

    const voice = render('voice-indicator');
    assert.match(voice, /class="ui-skeleton__bars/);
    assert.match(voice, /data-shape="circle"/);
    assert.equal((voice.match(/class="ui-skeleton ui-skeleton__bar"/g) ?? []).length, 17);

    const tooltip = render('tooltip');
    assert.match(tooltip, /data-shape="tooltip"/);
    assert.match(tooltip, /data-placement="bottom"/);
    assert.match(render('node-path'), /data-arrow="end"/);

    for (const slug of ['table', 'data-grid', 'number-field', 'otp-field', 'voice-indicator', 'tooltip', 'node-path']) {
      const html = render(slug);
      assert.equal(html, render(slug), `${slug} is deterministic`);
      assert.doesNotMatch(html, /NaN|Infinity/);
    }
  } finally { rmSync(directory,{recursive:true,force:true}); }
});
