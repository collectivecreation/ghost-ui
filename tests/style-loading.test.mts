import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {styleClosure,checkStyleLoading} from '../scripts/check-style-loading.mts';
import ts from 'typescript';
import {extractImports} from '../scripts/build-ghost-release.mts';

test('runtime import analysis follows deferred edges while declaration analysis retains every type form',()=>{
 const source=`import type { A } from './types'; import { type B } from './named-types';
 export type { C } from './export-types'; export { type D } from './named-export-types';
 type E = import('./type-expression').E;
 import Legacy = require('./legacy'); import type LegacyType = require('./legacy-type');
 import './effect'; export { value, type V } from './mixed';
 const deferred = () => import('./lazy'); const required = require('./required');
 // import('./comment')
 const text = "import('./text')";`;
 assert.deepEqual(extractImports(source,{ts,runtimeOnly:true}),['./legacy','./effect','./mixed','./lazy','./required']);
 const all=extractImports(source,{ts});
 for(const spec of ['./types','./named-types','./export-types','./named-export-types','./type-expression','./legacy-type'])assert.ok(all.includes(spec),spec);
 assert.ok(!all.includes('./comment'));assert.ok(!all.includes('./text'));
 assert.throws(()=>extractImports(source,{runtimeOnly:true}),/requires TypeScript/);
 assert.deepEqual(extractImports(`const value = <string>input; const load = () => import('./deferred');`,{filename:'typed.ts',ts,runtimeOnly:true}),['./deferred']);
});

test('closure follows lazy/require cycles and ordered CSS imports without commented imports',async(t)=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'ghost-lazy-closure-'));t.after(()=>fs.rm(root,{recursive:true,force:true}));
 const files={'root.tsx':`import { type A } from './types'; export { type B } from './types'; const lazy=()=>import('./lazy'); require('./required');`,
 'lazy.ts':`import './root'; import './lazy.css';`, 'required.ts':`import './required.css';`,
 'lazy.css':`/* @import './missing.css'; */ @import url(./first.css) layer(base); @import URL('./second.css') screen;`,
 'first.css':'.first {}','second.css':'.second {}','required.css':'.required {}'};
 for(const [file,source] of Object.entries(files))await fs.writeFile(path.join(root,file),source);
 const result=await styleClosure('root.tsx',{root});
 assert.deepEqual(result.missing,[]);assert.deepEqual(result.styles,['lazy.css','first.css','second.css','required.css']);
 const all=await styleClosure('root.tsx',{root,runtimeOnly:false});assert.deepEqual(all.missing,['types']);
});

test('canonical boundaries reject deferred and declaration-only demo dependencies',async()=>{
 const p='src/components/ui/scroll-spy.ts',source=await fs.readFile(p,'utf8');
 const result=await checkStyleLoading({overrides:{[p]:source+`\nconst lazy = () => import('../../../apps/web/src/demos/fixture');\ntype Fixture = import('@web/demos/fixture').Fixture;`,
 'apps/web/src/demos/fixture.ts':'export const value = 1;'}});
 assert.ok(result.errors.some(e=>e.includes('scroll-spy: example/docs dependency apps/web/src/demos/fixture.ts')));
 assert.ok(result.errors.some(e=>e.includes('scroll-spy: example/docs import')&&e.includes('@web/demos/fixture')));
});

test('package dependencies include modules referenced only by emitted declarations',async()=>{
 const p='packages/ghost-ui/package.json',pkg=JSON.parse(await fs.readFile(p,'utf8'));delete pkg.dependencies['class-variance-authority'];
 const result=await checkStyleLoading({overrides:{[p]:JSON.stringify(pkg)}});
 assert.ok(result.errors.some(e=>e.includes('undeclared package dependency src/components/ui/button.tsx -> class-variance-authority')));
});

test('styled React owners load their styles and the baseline; headless observation stays CSS-free',async()=>{
 const config=JSON.parse(await fs.readFile('tsconfig.json','utf8'));
 assert.equal(config.compilerOptions.verbatimModuleSyntax,false,'update runtime import analysis before preserving inline type imports');
 const result=await checkStyleLoading();const manifest=JSON.parse(await fs.readFile('src/components/ui/component-manifest.json','utf8'));
 assert.deepEqual(result.components.map((c: {name:string})=>c.name).sort(),manifest.components.map((c: {name:string})=>c.name).sort());assert.deepEqual(result.errors,[]);
 assert.deepEqual(result.components.find((component: {name:string;styles:string[]})=>component.name==='scroll-spy')!.styles,[]);
});
test('a headless component cannot acquire stylesheet side effects',async()=>{
 const p='src/components/ui/scroll-spy.ts',source=await fs.readFile(p,'utf8');
 const result=await checkStyleLoading({overrides:{[p]:'import "./foundation.css";\n'+source}});
 assert.ok(result.errors.includes('scroll-spy: headless component imports CSS'));
});
test('removing Button own stylesheet edge is rejected',async()=>{
 const p='src/components/ui/button.tsx',source=await fs.readFile(p,'utf8');
 assert.match(source,/import ["']\.\/button\.css["']/);
 const result=await checkStyleLoading({overrides:{[p]:source.replace(/import ["']\.\/button\.css["'];?\s*/, '')}});
 assert.ok(result.errors.some(e=>e==='button: missing automatic stylesheet src/components/ui/button.css'));
});
test('removing shared baseline import is rejected for bare Checkbox',async()=>{
 const result=await checkStyleLoading({overrides:{'src/components/ui/checkbox.tsx':'export { Checkbox } from "@base-ui/react/checkbox";'}});
 assert.ok(result.errors.some(e=>e==='checkbox: missing automatic stylesheet src/components/ui/foundation.css'));
});
test('an alternative automatic baseline edge still satisfies Checkbox styling',async()=>{
 const p='src/components/ui/base-styled.tsx',source=await fs.readFile(p,'utf8');
 assert.match(source,/import ["']\.\/foundation\.css["']/);
 const result=await checkStyleLoading({overrides:{[p]:source.replace(/import ["']\.\/foundation\.css["'];?\s*/, '')}});
 assert.ok(!result.errors.includes('checkbox: missing automatic stylesheet src/components/ui/foundation.css'),'the validation Tooltip keeps its real transitive stylesheet edge');
});
test('closure follows dotted modules and CSS imports but excludes type-only and raw imports',async(t)=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'ghost-style-closure-'));t.after(()=>fs.rm(root,{recursive:true,force:true}));
 await fs.writeFile(path.join(root,'root.tsx'),'import "./owner.utils"; import type { X } from "./type-only"; import raw from "./raw.css?raw";');
 await fs.writeFile(path.join(root,'owner.utils.ts'),'import "./owner.css";');
 await fs.writeFile(path.join(root,'owner.css'),'@import "./shared.css"; .owner {display:block}');
 await fs.writeFile(path.join(root,'shared.css'),'.shared {display:block}');
 let result=await styleClosure('root.tsx',{root});assert.deepEqual(result.missing,[]);assert.deepEqual(result.styles,['owner.css','shared.css']);
 await fs.unlink(path.join(root,'shared.css'));result=await styleClosure('root.tsx',{root});assert.deepEqual(result.missing,['shared.css']);
});

test('every manifest component has an explicit installable package entry and declarations',async()=>{
 const manifest=JSON.parse(await fs.readFile('src/components/ui/component-manifest.json','utf8'));
 const pkg=JSON.parse(await fs.readFile('packages/ghost-ui/package.json','utf8'));
 for(const component of manifest.components){
  const entry=pkg.exports['./components/'+component.name];assert.ok(entry,component.name+' public subpath');
  await fs.access(path.join('packages/ghost-ui',entry.import));await fs.access(path.join('packages/ghost-ui',entry.types));
 }
});
