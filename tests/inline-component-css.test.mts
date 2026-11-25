import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {inlineComponentCss,projectComponentCss} from '../scripts/inline-component-css.mts';

test('private stylesheet dependencies ship once while aggregate roots retain their order',async(t)=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'ghost-css-bundle-'));t.after(()=>fs.rm(root,{recursive:true,force:true}));
 await fs.writeFile(path.join(root,'a.css'),'@import "./tokens.css";\n@import "./shared.css";\n@import "./b.css";\n.a {color:var(--foreground)}');
 await fs.writeFile(path.join(root,'b.css'),'@import "./shared.css";\n.b {display:block}');
 await fs.writeFile(path.join(root,'shared.css'),'.shared {display:grid}');
 await fs.writeFile(path.join(root,'tokens.css'),':root {--foreground:black}');
 const options={root,aggregateRoots:new Set([path.join(root,'a.css'),path.join(root,'b.css')]),seen:new Set<string>()};
 const a=await inlineComponentCss('a.css',options),b=await inlineComponentCss('b.css',options),css=a+b;
 assert.doesNotMatch(css,/@import|:root/);assert.equal((css.match(/\.shared/g)||[]).length,1);assert.ok(css.indexOf('.shared')<css.indexOf('.a'));assert.ok(css.indexOf('.a')<css.indexOf('.b'));
 const projected=await projectComponentCss({components:[{package:{entry:'components'},styles:['a.css']},{package:{entry:'audio'},styles:['b.css','a.css']},{package:{entry:'charts'},styles:['unrelated.css']}]},{root});
 assert.deepEqual(projected.paths,['a.css','b.css']);assert.equal(projected.css,a+'\n'+b);
 await fs.unlink(path.join(root,'shared.css'));await assert.rejects(inlineComponentCss('a.css',{...options,seen:new Set()}),/ENOENT/);
});


test('published components include registry-only dependency styles without moving existing CSS',async(t)=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'ghost-css-transitive-'));t.after(()=>fs.rm(root,{recursive:true,force:true}));
 for(const [file,source] of Object.entries({'parent.tsx':'import "./a.css"; import "./child";','child.tsx':'import "./child.css";','a.css':'@import "./shared.css";\n.a {display:block}','shared.css':'.shared {color:red}','child.css':'.child {display:flex}'}))await fs.writeFile(path.join(root,file),source);
 const manifest={components:[{source:'parent.tsx',package:{entry:'components'},styles:['a.css']},{source:'child.tsx',styles:['child.css']}]};
 const original=await inlineComponentCss('a.css',{root,aggregateRoots:new Set([path.join(root,'a.css')]),seen:new Set()});
 const result=await projectComponentCss(manifest,{root});
 assert.deepEqual(result.paths,['a.css','child.css']);assert.ok(result.css.startsWith(original+'\n'));assert.equal((result.css.match(/\.shared/g)||[]).length,1);assert.equal((result.css.match(/\.child/g)||[]).length,1);
 assert.doesNotMatch(original,/\.child/,'the previous declared-roots-only projection must fail the child-style expectation');
 await fs.writeFile(path.join(root,'a.css'),'@import "./child.css";\n.a {display:block}');
 const inlined=await inlineComponentCss('a.css',{root,aggregateRoots:new Set([path.join(root,'a.css')]),seen:new Set()});
 const alreadyIncluded=await projectComponentCss(manifest,{root});assert.ok(alreadyIncluded.css.startsWith(inlined));assert.equal((alreadyIncluded.css.match(/\.child/g)||[]).length,1);assert.ok(alreadyIncluded.css.indexOf('.child')<alreadyIncluded.css.indexOf('.a'));
 await fs.appendFile(path.join(root,'child.tsx'),' import "./missing.css";');await assert.rejects(projectComponentCss(manifest,{root}),/Unresolved package style dependency/);
});

test('engine package CSS is inlined for standalone loading; relative package assets fail closed',async(t)=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'ghost-engine-css-'));t.after(()=>fs.rm(root,{recursive:true,force:true}));
 const pkg=path.join(root,'node_modules','graph-engine');await fs.mkdir(pkg,{recursive:true});
 await fs.writeFile(path.join(pkg,'package.json'),JSON.stringify({name:'graph-engine',exports:{'./base.css':'./base.css'}}));
 await fs.writeFile(path.join(pkg,'base.css'),'.engine {position:absolute}');
 await fs.writeFile(path.join(root,'graph.css'),'@import "graph-engine/base.css";\n.graph {height:400px}');
 const css=await inlineComponentCss('graph.css',{root});assert.doesNotMatch(css,/@import/);assert.match(css,/\.engine/);assert.match(css,/\.graph/);
 await fs.writeFile(path.join(pkg,'base.css'),'.engine {background:url(./asset.png)}');await assert.rejects(inlineComponentCss('graph.css',{root}),/relative assets/);
});
