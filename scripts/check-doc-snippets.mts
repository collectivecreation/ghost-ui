#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { compile } from '@mdx-js/mdx';
import { build, transformSync } from 'esbuild';
import postcss from 'postcss';
import { ensureRuntimeDependencies } from './chat-runtime-dependencies.mts';
import type { Node } from 'unist';
import type { Code } from 'mdast';
import type { MdxJsxFlowElement, MdxJsxTextElement } from 'mdast-util-mdx-jsx';

type Inventory = typeof import('../apps/web/src/inventory.ts');
type MdxJsx = MdxJsxFlowElement | MdxJsxTextElement;
function isRecord(value: unknown): value is Record<string, unknown> { return typeof value === 'object' && value !== null && !Array.isArray(value); }
function hasChildren(node: Node): node is Node & { children: Node[] } { return 'children' in node && Array.isArray(node.children); }
function isCode(node: Node): node is Code { return node.type === 'code' && 'value' in node && typeof node.value === 'string'; }
function isMdxJsx(node: Node): node is MdxJsx { return (node.type === 'mdxJsxFlowElement' || node.type === 'mdxJsxTextElement') && 'name' in node && 'attributes' in node && Array.isArray(node.attributes); }
type DocEntry = Inventory['DOCS'][number];
type DocGroup = Inventory['DOC_GROUPS'][number];
type Library = Inventory['LIBRARIES'][number];
function isDocEntry(value: unknown): value is DocEntry { return isRecord(value) && typeof value.slug === 'string'; }
function isDocGroup(value: unknown): value is DocGroup { return isRecord(value) && Array.isArray(value.entries) && value.entries.every(isDocEntry); }
function isLibrary(value: unknown): value is Library { return isRecord(value) && Array.isArray(value.guides) && value.guides.every(isDocEntry); }

const root = process.cwd();
const temporary = fs.mkdtempSync(path.join(root, '.ghost-snippets-docs-'));
const extracted: string[] = [];
const skipped: string[] = [];
const checked = { css: 0, json: 0, jsx: 0 };
function validateCode(code: string, language: string, target: string): void {
  if (language === 'css') { postcss.parse(code, {from:target}); checked.css++; }
  else if (language === 'json') { JSON.parse(code); checked.json++; }
  else if (language === 'jsx') { transformSync(code, {loader:'jsx', jsx:'automatic'}); checked.jsx++; }
  else if (/^(?:tsx?|js)$/.test(language)) { fs.writeFileSync(target, code + '\n'); extracted.push(target); }
}
function* descendants(nodes: Node[]): Generator<Node> {
  for (const node of nodes) {
    yield node;
    if (hasChildren(node)) yield* descendants(node.children);
  }
}
try {
  fs.writeFileSync(path.join(temporary, 'styles.d.ts'), "declare module '*.css';\n");
  const inventory = await build({entryPoints:['apps/web/src/inventory.ts'],bundle:true,write:false,format:'esm',platform:'node'});
  const built: unknown = await import('data:text/javascript;base64,' + Buffer.from(inventory.outputFiles[0].text).toString('base64'));
  if (!isRecord(built) || !Array.isArray(built.LIBRARIES) || !built.LIBRARIES.every(isLibrary) || !Array.isArray(built.DOCS) || !built.DOCS.every(isDocEntry) || !Array.isArray(built.DOC_GROUPS) || !built.DOC_GROUPS.every(isDocGroup)) throw Error('Invalid documentation inventory bundle');
  const LIBRARIES: Library[] = built.LIBRARIES;
  const DOCS: DocEntry[] = built.DOCS;
  const DOC_GROUPS: DocGroup[] = built.DOC_GROUPS;
  const libraryPages = LIBRARIES.flatMap(library => library.guides.map(guide => `${guide.slug}.mdx`));
  const generalGuides = new Set(DOC_GROUPS.flatMap(group => group.entries.map(entry => `${entry.slug}.mdx`)));
  const pages = [
    ...(process.argv.includes('--libraries') || process.argv.includes('--guides') ? [] : fs.readdirSync('apps/web/content/components').filter(file => file.endsWith('.mdx')).map(file => ({kind:'components',file}))),
    ...(process.argv.includes('--libraries') ? libraryPages : process.argv.includes('--guides') ? DOC_GROUPS.flatMap(group => group.entries.map(entry => `${entry.slug}.mdx`)) : DOCS.map(entry => `${entry.slug}.mdx`)).map(file => ({kind:'docs',file})),
  ].sort((a,b)=>`${a.kind}/${a.file}`.localeCompare(`${b.kind}/${b.file}`));
  for (const {kind,file} of pages) {
    const general = kind === 'docs' && generalGuides.has(file);
    const source = fs.readFileSync(`apps/web/content/${kind}/${file}`, 'utf8');
    const resolved = new Map();
    for (const match of source.matchAll(/import (\w+) from ["'](@web\/[^"']+\?raw)["']/g)) {
      const target = path.join(root, 'apps/web/src', match[2].slice(5, -4));
      resolved.set(match[1], fs.readFileSync(target, 'utf8'));
    }
    for (const match of source.matchAll(/import (\w+) from ["'](@web\/[^"']+\.json)["']/g)) {
      resolved.set(match[1], JSON.parse(fs.readFileSync(path.join(root, 'apps/web/src', match[2].slice(5)), 'utf8')));
    }
    const resolveCode = (expression: string): unknown => {
      if (resolved.has(expression.trim())) return resolved.get(expression.trim());
      const parsed = ts.createSourceFile('code.ts', `const snippet = ${expression}`, ts.ScriptTarget.Latest, true);
      const read = (node: ts.Node | undefined): unknown => {
        if (!node) return undefined;
        if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
        if (ts.isIdentifier(node)) return resolved.get(node.text);
        if (ts.isElementAccessExpression(node)) {
          const value = read(node.expression), key = read(node.argumentExpression);
          return value == null ? undefined : Reflect.get(Object(value), typeof key === 'symbol' ? key : String(key));
        }
        if (ts.isPropertyAccessExpression(node)) { const value = read(node.expression); return value == null ? undefined : Reflect.get(Object(value), node.name.text); }
        return undefined;
      };
      const first = parsed.statements[0];
      return read(first && ts.isVariableStatement(first) ? first.declarationList.declarations[0]?.initializer : undefined);
    };
    // Resolve authored code-string generators; product modules are never executed.
    if (source.includes('INPUT_SNIPPETS["leading-icon"]')) {
      const result = await build({entryPoints:['apps/web/src/demos/ui-code/input.ts'],bundle:true,write:false,format:'esm',platform:'node',plugins:[{name:'raw-source',setup(builder){
        builder.onResolve({filter:/\?raw$/}, args => ({path:path.resolve(args.resolveDir,args.path.slice(0,-4)),namespace:'raw-source'}));
        builder.onLoad({filter:/.*/,namespace:'raw-source'}, args=>({contents:fs.readFileSync(args.path,'utf8'),loader:'text'}));
      }}]});
      const module = await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));
      resolved.set('INPUT_SNIPPETS["leading-icon"]',module.INPUT_SNIPPETS['leading-icon']);
    }
    let basic = kind === 'docs';
    let count = 0;
    await compile(source, { remarkPlugins: [() => tree => {
      for (const node of general ? descendants(tree.children) : tree.children) {
        if (kind === 'components' && node.type === 'heading' && 'depth' in node && node.depth === 2 && hasChildren(node)) basic = node.children.some(child => 'value' in child && typeof child.value === 'string' && child.value.startsWith('Basic usage'));
        if (basic && isCode(node) && /^(?:tsx?|jsx?|css|json)$/.test(node.lang ?? '')) {
          const target = path.join(temporary, `${kind === 'docs' ? 'library-' : ''}${file.slice(0,-4)}-${++count}.tsx`);
          validateCode(node.value, node.lang ?? '', target); continue;
        }
        if (!basic || !isMdxJsx(node) || !(node.name === 'CodeBlock' || general && node.name === 'Preview')) continue;
        const value = node.attributes?.find((attribute): attribute is import('mdast-util-mdx-jsx').MdxJsxAttribute => attribute.type === 'mdxJsxAttribute' && attribute.name === 'code')?.value;
        let code: unknown = typeof value === 'string' ? value : undefined;
        if (typeof value === 'object' && value !== null && value.type === 'mdxJsxAttributeValueExpression') {
          code = resolveCode(value.value);
        }
        if (typeof code !== 'string') { skipped.push(`${file}: dynamic code expression`); continue; }
        const target = path.join(temporary, `${kind === 'docs' ? 'library-' : ''}${file.slice(0,-4)}-${++count}.tsx`);
        const language = node.attributes?.find((attribute): attribute is import('mdast-util-mdx-jsx').MdxJsxAttribute => attribute.type === 'mdxJsxAttribute' && attribute.name === 'language')?.value ?? 'tsx';
        if (typeof language !== 'string') { skipped.push(`${file}: dynamic code language`); continue; }
        validateCode(code, language, target);
        const css = node.attributes?.find((attribute): attribute is import('mdast-util-mdx-jsx').MdxJsxAttribute => attribute.type === 'mdxJsxAttribute' && attribute.name === 'cssCode')?.value;
        if (css) {
          const cssCode = typeof css === 'string' ? css : typeof css === 'object' && css !== null ? resolveCode(css.value) : undefined;
          if (typeof cssCode !== 'string') skipped.push(`${file}: dynamic CSS expression`);
          else validateCode(cssCode, 'css', target + '.css');
        }
      }
    }] });
  }
  const config = ts.readConfigFile('apps/web/tsconfig.json', ts.sys.readFile);
  if (config.error) throw Error(ts.flattenDiagnosticMessageText(config.error.messageText, '\n'));
  const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, path.resolve('apps/web'));
  const packageJson: unknown = JSON.parse(fs.readFileSync('packages/ghost-ui/package.json', 'utf8'));
  if (!isRecord(packageJson) || typeof packageJson.name !== 'string' || !isRecord(packageJson.exports)) throw Error('Invalid ghost-ui package exports');
  const publicPaths = Object.fromEntries(Object.entries(packageJson.exports).filter(([,value]) => isRecord(value) && value.types).map(([entry]) => {
    const name = entry === '.' ? 'index' : entry.slice(2);
    const source = name.startsWith('components/') ? `../../src/components/ui/${name.slice(11)}` : `../../packages/ghost-ui/src/${name}`;
    return [entry === '.' ? packageJson.name : `${packageJson.name}/${name}`, [source]];
  }));
  const options = {...parsed.options, paths:{...parsed.options.paths, ...publicPaths}, noEmit:true, incremental:false, composite:false, skipLibCheck:true, noUnusedLocals:false, noUnusedParameters:false};
  const dependencyRoot = ensureRuntimeDependencies();
  const host = ts.createCompilerHost(options);
  host.resolveModuleNames = (names, containingFile) => names.map(name => ts.resolveModuleName(name, containingFile, options, ts.sys).resolvedModule ?? ts.resolveModuleName(name, path.join(dependencyRoot, 'entry.ts'), options, ts.sys).resolvedModule);
  const program = ts.createProgram([...extracted,path.join(temporary,'styles.d.ts')], options, host);
  const errors = ts.getPreEmitDiagnostics(program);
  for (const diagnostic of errors) {
    const location=diagnostic.file ? `${path.basename(diagnostic.file.fileName)}:${diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start ?? 0).line+1}` : 'config';
    console.error(`${location} ${ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n')}`);
  }
  console.log(`${pages.length} pages: ${extracted.length} JS/TS snippets typechecked; ${checked.jsx} JSX syntax, ${checked.css} CSS and ${checked.json} JSON samples checked; ${errors.length} type errors; ${skipped.length} unresolved sources.`);
  if (skipped.length) console.log(skipped.join('\n'));
  process.exitCode = errors.length || skipped.length ? 1 : 0;
} finally { fs.rmSync(temporary,{recursive:true,force:true}); }
