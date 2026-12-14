import test from 'node:test';
import assert from 'node:assert/strict';
import Module from 'node:module';
import {resolve} from 'node:path';
import React from 'react';
import {buildSync} from 'esbuild';

const output = buildSync({entryPoints:['apps/web/src/docs/markdown.tsx'], bundle:true, write:false, platform:'node', format:'cjs', external:['react','react-dom'], jsx:'automatic'});
interface CompilableModule extends Module { paths: string[]; _compile(code: string, filename: string): void }
const loaded = new Module(resolve('docs-markdown-table-test.cjs')) as CompilableModule;
loaded.filename = resolve('docs-markdown-table-test.cjs');
loaded.paths = (Module as typeof Module & { _nodeModulePaths(path: string): string[] })._nodeModulePaths(process.cwd());
loaded._compile(output.outputFiles[0].text, loaded.filename);
const {getPublicMarkdown} = loaded.exports;
const el = React.createElement;

test('public Markdown keeps table sections, column boundaries, links and escaped pipes', async () => {
  const table = el('table', null,
    '\n', el('thead', null, el('tr', null, el('th', null, 'Skill'), el('th', null, 'Use it for'))),
    '\n', el('tbody', null,
      el('tr', null, el('td', null, el('a', {href:'/docs/skill'}, 'Component design')), el('td', null, 'Build | review\ncomponents')),
      el('tr', null, el('td', null, 'Technical writing'), el('td', null, 'Document the actual API'))));
  const value = await getPublicMarkdown({data:{title:'Skills', getText:async()=>'', _exports:{default:()=>table}}});
  assert.equal(value, '# Skills\n\n| Skill | Use it for |\n| --- | --- |\n| [Component design](/docs/skill) | Build \\| review components |\n| Technical writing | Document the actual API |\n');
});

test('public Markdown includes install commands without invoking the browser component', async () => {
  function BundledRegistryInstall(): never { throw Error('browser component must not execute'); }
  BundledRegistryInstall.displayName = 'RegistryInstall';
  const value = await getPublicMarkdown({data:{title:'Typeset', getText:async()=>'', _exports:{default:()=>el(BundledRegistryInstall,{item:'ghost-typeset'})}}});
  assert.ok(value.indexOf('**AI Prompt**') < value.indexOf('**npm**'));
  assert.match(value, /https:\/\/ghost-ui\.com\/docs\/typeset/);
  assert.match(value, /npx shadcn@latest add https:\/\/ghost-ui\.com\/r\/ghost-typeset\.json/);
});

test('public Markdown preserves the preview source language and stylesheet', async () => {
  function Preview(): never { throw Error('preview must not execute'); }
  const value = await getPublicMarkdown({data:{getText:async()=>'', _exports:{default:()=>el(Preview,{language:'jsx',code:'export default () => <p>Saved</p>;',cssCode:'.saved { color: green; }'})}}});
  assert.match(value, /```jsx\nexport default/);
  assert.match(value, /```css\n\.saved/);
});

test('async MDX projection loads only the selected compiled exports', async () => {
  let loaded = 0;
  const value = await getPublicMarkdown({data:{title:'Selected', getText:async()=>{throw Error('eager fallback');},load:async()=>{loaded++;return {_exports:{default:()=>el('p',null,'Selected content')}};}}});
  assert.equal(loaded,1);
  assert.match(value,/# Selected\n\nSelected content/);
});

test('alias callout preserves its custom title and prose in public Markdown', async () => {
  const value = await getPublicMarkdown({data:{title:'Preview card',getText:async()=>'',_exports:{default:({components}: {components: Record<string, React.ElementType>})=>el(components.CharacterLegend,{character:'hex',title:'Also known as'},el('p',null,'Hover card, Hovercard.'),el('p',null,'Optional detail.'))}}});
  assert.match(value,/\*\*Also known as\*\*/);
  assert.match(value,/Hover card, Hovercard/);
  assert.match(value,/Optional detail/);
  assert.ok(!value.includes('More detail'));
});


test('the changelog index links affected pages to their last section', async () => {
  function Changelog(): never { throw Error('browser component must not execute'); }
  const value = await getPublicMarkdown({data:{title:'Changelog',getText:async()=>'',_exports:{default:()=>el(Changelog)}}});
  assert.match(value, /## 2026-12-14/);
  assert.match(value, /\[Calendar\]\(\/components\/calendar#changelog\)/);
});
