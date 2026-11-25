import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
import postcss from 'postcss';
import {styleClosure} from './check-style-loading.mts';

type InlineOptions = {root:string; aggregateRoots?:Set<string>; seen?:Set<string>};
type ProjectManifest = {components:{package?:{entry?:string}; styles?:string[]; source?:string}[]};

// Aggregate roots retain their declared order; only private imported recipes
// are expanded in place. Every relative import must resolve before emission.
export async function inlineComponentCss(file:string,{root,aggregateRoots=new Set<string>(),seen=new Set<string>()}:InlineOptions) {
 const absolute=path.resolve(root,file);
 if(seen.has(absolute))return '';
 seen.add(absolute);
 const ast=postcss.parse(await fs.readFile(absolute,'utf8'),{from:absolute});
 for(const node of [...ast.nodes]) {
  if(node.type!=='atrule'||node.name!=='import')continue;
  const match=node.params.match(/^(?:url\(\s*)?['"]([^'"]+)['"]\s*\)?\s*$/);
  if(!match){if(/['"]\.{1,2}\//.test(node.params))throw Error('Unsupported conditional local CSS import: '+node.params);continue;}
  const specifier=match[1],local=specifier.startsWith('.');
  if(!local&&(!specifier.endsWith('.css')||specifier.startsWith('@fontsource/')))continue;
  const target=local?path.resolve(path.dirname(absolute),specifier):createRequire(absolute).resolve(specifier);
  await fs.access(target); // Missing files fail even for declared/duplicate roots.
  // Package sheets with relative assets need an explicit asset projection first.
  if(!local&&/url\(\s*['"]?(?!data:|https?:|\/|#)[^'"\s)]/i.test(await fs.readFile(target,'utf8')))throw Error('Package CSS has unprojected relative assets: '+specifier);
  if(path.basename(target)==='tokens.css'||aggregateRoots.has(target)){node.remove();continue;}
  const content=await inlineComponentCss(target,{root,aggregateRoots,seen});
  if(content)node.replaceWith(...postcss.parse(content,{from:target}).nodes);else node.remove();
 }
 return ast.toString();
}

export async function projectComponentCss(manifest:ProjectManifest, {root}:{root:string}) {
 const published=manifest.components.filter(component=>['components','audio'].includes(component.package?.entry ?? ''));
 const paths=[...new Set<string>(published.flatMap(component=>component.styles??[]))];
 const aggregateRoots=new Set<string>(paths.map(file=>path.resolve(root,file))),seen=new Set<string>(),chunks:string[]=[];
 for(const file of paths)chunks.push(await inlineComponentCss(file,{root,aggregateRoots,seen}));
 const entry='ghost-package-style-roots.ts';
 const closure=await styleClosure(entry,{root,overrides:{[entry]:published.filter(component=>component.source).map(component=>`import ${JSON.stringify('./'+component.source)};`).join('\n')}});
 if(closure.missing.length)throw Error('Unresolved package style dependency: '+closure.missing.join(', '));
 const declared=new Set(manifest.components.flatMap(component=>component.styles??[]));
 for(const file of closure.styles)if(declared.has(file)&&!paths.includes(file)) {
  paths.push(file);
  chunks.push(await inlineComponentCss(file,{root,aggregateRoots,seen}));
 }
 return {paths,chunks,css:chunks.join('\n')};
}
