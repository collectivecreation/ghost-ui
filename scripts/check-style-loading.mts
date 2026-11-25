import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import ts from 'typescript';
import {extractImports} from './build-ghost-release.mts';

type ClosureOptions = {root?:string; overrides?:Record<string,string>; runtimeOnly?:boolean};
type ImportEdge = {file:string;specifier:string};
type StyleClosure = {styles:string[];missing:string[];files:string[];edges:ImportEdge[]};
type ManifestComponent = {name:string;source:string;headless?:boolean;styles?:({path:string}|string)[];sources?:string[]};
type ComponentManifest = {components:ManifestComponent[]};

export async function styleClosure(entry:string, {root=process.cwd(), overrides={}, runtimeOnly=true}:ClosureOptions={}):Promise<StyleClosure> {
  const visited=new Set<string>(), styles:string[]=[], missing:string[]=[], edges:ImportEdge[]=[];
  async function visit(file:string):Promise<void> {
    file=file.replaceAll('\\','/');
    if(visited.has(file))return;
    visited.add(file);
    let source;
    try {source=Object.hasOwn(overrides,file)?overrides[file]:await fs.readFile(path.join(root,file),'utf8');}
    catch {missing.push(file);return;}
    if(file.endsWith('.css'))styles.push(file);
    const imports=extractImports(source,{filename:file,ts,runtimeOnly});
    for(const specifier of imports) {
      edges.push({file,specifier});
      if(specifier.includes('?')||(!specifier.startsWith('.')&&!specifier.startsWith('@/')))continue;
      const base=specifier.startsWith('@/')?'src/'+specifier.slice(2):path.posix.normalize(path.posix.join(path.posix.dirname(file),specifier));
      const candidates=/\.(?:css|tsx?|jsx?|mjs|json)$/.test(base)?[base]:[base+'.tsx',base+'.ts',base+'.js',base+'/index.tsx',base+'/index.ts'];
      let found:string|undefined;
      for(const candidate of candidates) {if(Object.hasOwn(overrides,candidate)){found=candidate;break;}try{if((await fs.stat(path.join(root,candidate))).isFile()){found=candidate;break;}}catch{}}
      if(found)await visit(found);else missing.push(base);
    }
  }
  await visit(entry);return {styles,missing,files:[...visited],edges};
}

// This boundary includes declaration dependencies; esbuild metafiles omit types.
export function forbiddenLibraryDependency(value:string):boolean {
  return /(?:^|[/\\])(?:apps|demos?|examples?|docs?|stories|__fixtures__|__tests__|tests)(?:[/\\]|$)/i.test(value)
    || /^@web(?:\/|$)/.test(value)
    || /(?:^|[/\\])preview-\d+\.css(?:\?|$)/i.test(value);
}

export async function checkStyleLoading({root=process.cwd(),overrides={}}:ClosureOptions={}) {
  const manifest:ComponentManifest=JSON.parse(await fs.readFile(path.join(root,'src/components/ui/component-manifest.json'),'utf8'));
  const packagePath='packages/ghost-ui/package.json';
  const pkg=JSON.parse(Object.hasOwn(overrides,packagePath)?overrides[packagePath]:await fs.readFile(path.join(root,packagePath),'utf8'));
  const declaredPackages=new Set(Object.keys({...pkg.dependencies,...pkg.peerDependencies}));
  const errors:string[]=[], results:{name:string;styles:string[]}[]=[];
  for(const component of manifest.components) {
    const closure=await styleClosure(component.source,{root,overrides});
    const declarations=await styleClosure(component.source,{root,overrides,runtimeOnly:false});
    for(const file of declarations.files)if(forbiddenLibraryDependency(file))errors.push(component.name+': example/docs dependency '+file);
    for(const {file,specifier} of declarations.edges)if(forbiddenLibraryDependency(specifier))errors.push(component.name+': example/docs import '+file+' -> '+specifier);
    for(const {file,specifier} of declarations.edges) {
      if(specifier.startsWith('.')||specifier.startsWith('@/'))continue;
      const packageName=specifier.startsWith('@')?specifier.split('/').slice(0,2).join('/'):specifier.split('/')[0];
      if(!declaredPackages.has(packageName))errors.push(component.name+': undeclared package dependency '+file+' -> '+specifier);
    }
    const required=[...(component.headless === true ? [] : ['src/components/ui/foundation.css']),...(component.styles??[]).map(s=>typeof s==='string'?s:s.path),...(component.sources??[]).filter(s=>s.endsWith('.css'))];
    if(component.headless === true && closure.styles.length)errors.push(component.name+': headless component imports CSS');
    for(const style of required)if(!closure.styles.includes(style))errors.push(component.name+': missing automatic stylesheet '+style);
    for(const missing of new Set([...closure.missing,...declarations.missing]))errors.push(component.name+': unresolved local dependency '+missing);
    results.push({name:component.name,styles:closure.styles});
  }
  for(const entry of ['calendar-core','emoji-icon-picker','chat-adapter-ai-sdk','chat-adapter-tanstack']) {
    const closure=await styleClosure('packages/ghost-ui/src/'+entry+'.ts',{root,overrides});
    if(closure.styles.length)errors.push(entry+': pure package entry imports CSS');
    for(const missing of closure.missing)errors.push(entry+': unresolved local dependency '+missing);
  }
  return {components:results,errors:[...new Set(errors)]};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href) {
  const result=await checkStyleLoading();if(process.argv.includes('--json'))console.log(JSON.stringify(result,null,2));else {console.log('Stylesheet loading: '+result.components.length+' components, '+result.errors.length+' errors.');for(const error of result.errors)console.error(error);}if(result.errors.length)process.exitCode=1;
}
