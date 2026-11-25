import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {compile,createProcessor} from '@mdx-js/mdx';
import {build} from 'esbuild';
import type {Plugin} from 'esbuild';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import type {Node} from 'unist';
import type {MdxJsxFlowElement,MdxJsxTextElement} from 'mdast-util-mdx-jsx';
import {dependencyReviewErrors, dependencyReviewPlan, exampleImportProbe, probeExampleImports, unobservedExampleImports} from './audit-doc-example-imports.mts';

type Recipe = {filename:string;code:string};
type Page = {page:string;examples:Record<string,Recipe>;components:string[];actual:string;doc:string};
type ResultRow = {page:string;id:string;status?:'PASS'|'DIFF'|'GAP';error?:string;firstDifference?:number;actualPreview?:string;recipe?:string};
type ImportUse = ReturnType<typeof probeExampleImports>['imports'][number];
type Unobserved = ReturnType<typeof unobservedExampleImports>[number] & {page:string;example:string;owner:string};
type PageModule = {default:(props:{components:Record<string,()=>null>})=>React.ReactNode};
type RecipeModule = {default:()=>React.ReactNode};
type MdxJsx=MdxJsxFlowElement|MdxJsxTextElement;
const isRecord=(value:unknown):value is Record<string,unknown>=>typeof value==='object'&&value!==null&&!Array.isArray(value);
function hasChildren(node:Node):node is Node & {children:Node[]}{return 'children' in node&&Array.isArray(node.children);}
function isMdxJsx(node:Node):node is MdxJsx{return(node.type==='mdxJsxFlowElement'||node.type==='mdxJsxTextElement')&&'name'in node&&'attributes'in node&&Array.isArray(node.attributes);}
function isReactNode(value:unknown):value is React.ReactNode{return value==null||['string','number','boolean','bigint'].includes(typeof value)||React.isValidElement(value)||(Array.isArray(value)&&value.every(isReactNode));}
function isPageModule(value:unknown):value is PageModule{return isRecord(value)&&typeof value.default==='function';}
function isRecipeModule(value:unknown):value is RecipeModule{return isRecord(value)&&typeof value.default==='function';}

const requireReviews = process.argv.includes('--require-reviewed-dependencies');
const audit = requireReviews || process.argv.includes('--audit-dependencies');
const auditReport = process.argv.find(arg => arg.startsWith('--audit-report='))?.slice('--audit-report='.length);
const specimens = new Map<string,string>();
if (audit) for (const { docs } of JSON.parse(fs.readFileSync('src/components/ui/component-manifest.json', 'utf8')).components) {
  if (docs?.page) for (const { id, specimen } of docs.previews ?? []) specimens.set(`${docs.page}:${id}`, specimen);
}
const probeKey = Symbol.for(exampleImportProbe);
const dependencies = new Map<string,ImportUse[]>();
const recipeDigests = new Map<string,string>();
const unobserved:Unobserved[]=[];
let seen:Set<number>|undefined;
if (audit) Reflect.set(globalThis,probeKey,(id:number)=>{seen?.add(id);});
const root=process.cwd();
const scratch=fs.mkdtempSync(path.join(root,'.ghost-source-equivalence-'));
const entries:string[]=[],pages:Page[]=[];
const resolveFile=(base:string):string|undefined=>[base,...['.tsx','.ts','.jsx','.js','.json'].map(ext=>base+ext)].find(file=>fs.existsSync(file)&&fs.statSync(file).isFile());
const absolute=(value:string,dir:string):string=>value.startsWith('@web/')?path.join(root,'apps/web/src',value.slice(5)):value.startsWith('@/')?path.join(root,'src',value.slice(2)):path.resolve(dir,value);
const NativeDate=globalThis.Date, nativeRandom=Math.random;
const fixed=Date.parse('2026-11-18T10:00:00Z');
class DeterministicDate extends NativeDate {
 constructor(...args:unknown[]){
  super(fixed);
  if(args.length)return Reflect.construct(NativeDate,args,new.target);
 }
 static now(){return fixed;}
}
Reflect.set(globalThis,'Date',DeterministicDate);
let seed=1;Math.random=()=>((seed=(seed*16807)%2147483647)-1)/2147483646;
try{
 fs.writeFileSync(path.join(scratch,'package.json'),' {"type":"module"}');
 for(const file of fs.readdirSync('apps/web/src/demos/ui-code/generated').filter(file=>file.endsWith('.json')).sort()){
  const page=file.slice(0,-5),examples:Record<string,Recipe>=JSON.parse(fs.readFileSync('apps/web/src/demos/ui-code/generated/'+file,'utf8'));
  const doc=path.join(root,`apps/web/content/${page==='blocks'?'docs':'components'}/${page}.mdx`),source=fs.readFileSync(doc,'utf8');
  const componentNames=new Set<string>();
  const walk=(node:Node):void=>{if(isMdxJsx(node)&&node.name)componentNames.add(node.name.split('.')[0]??node.name);if(hasChildren(node))for(const child of node.children)walk(child);};walk(createProcessor().parse(source));
  const mdx=String(await compile(source,{jsx:true}));
  const actual=path.join(scratch,page+'-actual.jsx');fs.writeFileSync(actual,mdx);entries.push(actual);
  pages.push({page,examples,components:[...componentNames],actual,doc});
  for(const [id,e]of Object.entries(examples)){
   const entry=path.join(scratch,page+'-'+id+'.jsx');
   const recipe:{code:string;imports?:ImportUse[]} = audit ? probeExampleImports(e.code) : {code:e.code};
   if(audit){
    if(!recipe.imports)throw Error('Audit probe omitted import records');
    dependencies.set(e.filename,recipe.imports);
    recipeDigests.set(e.filename,createHash('sha256').update(e.code).digest('hex'));
   }
   fs.writeFileSync(entry,recipe.code);entries.push(entry);
  }
 }
const plugin:Plugin={name:'source-equivalence',setup(builder){
  builder.onResolve({filter:/\?raw$/},args=>({path:absolute(args.path.slice(0,-4),path.dirname(pages.find(page=>page.actual===args.importer)?.doc??args.importer)),namespace:'raw'}));
  builder.onLoad({filter:/.*/,namespace:'raw'},args=>({contents:fs.readFileSync(args.path,'utf8'),loader:'text'}));
  builder.onResolve({filter:/\.css$/},()=>({path:'ignored-style',namespace:'style'}));
  builder.onLoad({filter:/.*/,namespace:'style'},()=>({contents:'',loader:'js'}));
  builder.onResolve({filter:/^@(?:web)?\//},args=>({path:resolveFile(absolute(args.path,args.resolveDir))}));
  builder.onResolve({filter:/^\.\.?\//},args=>{
   if(!args.importer.endsWith('-actual.jsx'))return;
   const page=pages.find(page=>page.actual===args.importer);
   return page?{path:resolveFile(path.resolve(path.dirname(page.doc),args.path))}:undefined;
  });
 }};
 if(!pages.length||entries.length<=pages.length)throw Error('No authored examples found; an empty check cannot establish fidelity');
 const out=path.join(scratch,'out');
 await build({entryPoints:entries,outdir:out,bundle:true,splitting:true,format:'esm',platform:'node',jsx:'automatic',packages:'external',plugins:[plugin],define:{'import.meta.env':'{"SSR":true}'},logLevel:'silent'});
 const normalize=(html:string):string=>html.replace(/_R_[\w-]*_/g,'GENERATED_ID').replace(/«R[^»]*»/g,'GENERATED_ID').replace(/:R[^:]*:/g,'GENERATED_ID');
 const rows:ResultRow[]=[];
 for(const page of pages){
  let actual:unknown, collected=new Map<string,React.ReactNode>(),loadError:string|undefined;
  try{
   const loaded:unknown=await import(pathToFileURL(path.join(out,page.page+'-actual.js')).href);
   if(!isPageModule(loaded))throw Error('Actual MDX module has no default renderer');
   actual=loaded;
   const dummy=()=>null,components=Object.fromEntries(page.components.map(name=>[name,dummy]));
   const collect=(node:React.ReactNode):void=>{
    if(!React.isValidElement(node)){if(Array.isArray(node))node.forEach(collect);return;}
    const props:unknown=node.props;
    if(!isRecord(props)||!isReactNode(props.children))return;
    const e=Object.values(page.examples).find(e=>e.filename===props.filename);
    if(e&&typeof props.code==='string')collected.set(e.filename,props.children);
    React.Children.forEach(props.children,collect);
   };
   if(!isPageModule(actual))throw Error('Actual MDX renderer is unavailable');
   collect(actual.default({components}));
  }catch(error){loadError=error instanceof Error?error.message:String(error);}
  for(const [id,e]of Object.entries(page.examples)){
   const row:ResultRow={page:page.page,id};rows.push(row);
   if(loadError||!collected.has(e.filename)){Object.assign(row,{status:'GAP',error:loadError??'Actual MDX composition not collected'});continue;}
   try{
    seed=1;const expected=normalize(renderToStaticMarkup(React.createElement(React.Fragment,null,collected.get(e.filename))));
    if(audit) seen=new Set();
    const loadedRecipe:unknown=await import(pathToFileURL(path.join(out,page.page+'-'+id+'.js')).href);
    if(!isRecipeModule(loadedRecipe))throw Error('Generated recipe module has no default component');
    const recipe=loadedRecipe;
    seed=1;const produced=normalize(renderToStaticMarkup(React.createElement(recipe.default)));
    if(audit) for(const item of unobservedExampleImports(dependencies.get(e.filename)??[],seen??new Set<number>()))
     unobserved.push({...item,page:page.page,example:e.filename,owner:specimens.get(`${path.relative(root,page.doc)}:${id}`)??path.relative(root,page.doc)});
    if(expected===produced)row.status='PASS';
    else{row.status='DIFF';let index=0;while(index<Math.min(expected.length,produced.length)&&expected[index]===produced[index])index++;row.firstDifference=index;row.actualPreview=expected.slice(Math.max(0,index-60),index+180);row.recipe=produced.slice(Math.max(0,index-60),index+180);}
   }catch(error){Object.assign(row,{status:'GAP',error:error instanceof Error?error.message:String(error)});}
  }
 }
 const result={scope:'Actual current MDX Preview children vs generated recipe initial SSR; fixed clock/seeded random and generated IDs normalized. No CSS-paint or interaction claim.',examples:rows.length,pass:rows.filter(r=>r.status==='PASS').length,differences:rows.filter(r=>r.status==='DIFF').length,gaps:rows.filter(r=>r.status==='GAP').length,rows};
 console.log(JSON.stringify({...result,rows:rows.filter(r=>r.status!=='PASS').slice(0,15)}));
 let reviewErrors=[];
 if(audit){
  const groups=new Map<string,{owner:string;module:string;name:string;helpers:string[];examples:{page:string;filename:string;lines:number[]}[]}>();
  for(const {module,name,uses,page,example,owner} of unobserved){
   const helpers=[...new Set(uses.map(use=>use.helper))].sort();
   const key=JSON.stringify([owner,module,name,helpers]);
   const group=groups.get(key)??{owner,module,name,helpers,examples:[]};
   group.examples.push({page,filename:example,lines:uses.map(use=>use.line)});groups.set(key,group);
  }
  const candidates=[...groups.values()].sort((a,b)=>b.examples.length-a.examples.length);
  const reviewPlan=dependencyReviewPlan(candidates,recipeDigests);
  const scope='JSX-only imports with no element constructed during module initialization or initial SSR. Interaction and async states may reach these review candidates.';
  const recipesWithCandidates=new Set(unobserved.map(item=>item.example)).size;
  console.log(JSON.stringify({scope,recipesWithCandidates,groups:candidates.length,top:candidates.slice(0,8).map(({examples,...group})=>({...group,recipes:examples.length}))}));
  if(auditReport)fs.writeFileSync(auditReport,JSON.stringify({scope,recipesWithCandidates,groups:candidates,reviewPlan},null,2)+'\n');
  if(requireReviews){
   const reviews=JSON.parse(fs.readFileSync('scripts/doc-example-dependency-reviews.json','utf8'));
   reviewErrors=dependencyReviewErrors(reviewPlan,reviews);
   if(reviewErrors.length) console.error(JSON.stringify({reviewErrors,command:'npm run docs:examples:audit -- --audit-report=/tmp/ghost-example-audit.json'},null,2));
  }
 }
 process.exitCode=result.differences||result.gaps||reviewErrors.length?1:0;
}finally{if(audit)Reflect.deleteProperty(globalThis,probeKey);Reflect.set(globalThis,'Date',NativeDate);Math.random=nativeRandom;fs.rmSync(scratch,{recursive:true,force:true});}
