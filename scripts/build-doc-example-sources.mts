#!/usr/bin/env node
// Build portable JSX recipes from the exact rendered MDX compositions.
// Runtime/UI owners stay external; only caller-owned demo helpers/data are bundled.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import path from 'node:path';
import ts from 'typescript';
import { compile } from '@mdx-js/mdx';
import { build } from 'esbuild';
import type { Plugin } from 'esbuild';
import { zipSync, strToU8 } from 'fflate';
import type { Zippable } from 'fflate';
import type { Node } from 'unist';
import type { MdxJsxFlowElement, MdxJsxTextElement } from 'mdast-util-mdx-jsx';
import { loadChartExampleCatalogue } from './chart-example-catalogue.mts';
import { docExampleLegalComments, formatDocExampleCode, removeDocExampleLegalComments } from './format-doc-example-code.mts';
import { focusDocExampleCode, focusDocExampleCss } from './focus-doc-example-code.mts';
import { checkTypedRecipeSources, collectTypedRecipeSources, typedRecipeConfig } from './doc-example-typed-sources.mts';

type ExampleRecord = { sourcePath: string; assetsHref: string; code: string; css: string; filename: string; cssFilename?: string; assets?: string[] };
type RegistryFile = { path: string };
type RegistryItem = { name: string; files?: RegistryFile[] };
type Registry = { items: RegistryItem[] };
type Lockfile = { packages: Record<string, { version?: string }> };
type ManifestComponent = { docs?: { page?: string; specimen: string; previews?: { id: string; specimen: string; mode: string }[]; examples?: unknown; variants?: unknown } };
type Manifest = { components: ManifestComponent[] };
type ImportEntry = { statement: ts.ImportDeclaration; text: string; locals: string[]; module: string };
type MdxJsx = MdxJsxFlowElement | MdxJsxTextElement;
function hasChildren(node: Node): node is Node & { children: Node[] } { return 'children' in node && Array.isArray(node.children); }
function isMdxJsx(node: Node): node is MdxJsx { return (node.type === 'mdxJsxFlowElement' || node.type === 'mdxJsxTextElement') && 'name' in node && 'attributes' in node && Array.isArray(node.attributes); }
function isMdxAttribute(attribute: MdxJsx['attributes'][number]): attribute is import('mdast-util-mdx-jsx').MdxJsxAttribute { return attribute.type === 'mdxJsxAttribute'; }
function sourceRange(node: Node): {start:number;end:number;line:number} | undefined {
  const position=node.position,start=position?.start.offset,end=position?.end.offset,line=position?.start.line;
  return start!==undefined&&end!==undefined&&line!==undefined?{start,end,line}:undefined;
}

const root = process.cwd(),
  write = process.argv.includes('--write'),
  check = process.argv.includes('--check');
const onlyArgument = process.argv.find(arg => arg.startsWith('--only='))?.slice(7);
if (onlyArgument && process.env.GHOST_DOC_EXAMPLES_ONLY && onlyArgument !== process.env.GHOST_DOC_EXAMPLES_ONLY)
  throw Error('--only must match the guarded GHOST_DOC_EXAMPLES_ONLY selection');
const selected = (process.env.GHOST_DOC_EXAMPLES_ONLY ?? onlyArgument)?.split(',');
if (selected && selected.some(name => !/^[a-z][a-z0-9-]*$/.test(name) || (name !== 'blocks' && !fs.existsSync(`apps/web/content/components/${name}.mdx`))))
  throw Error('Unknown component or Blocks page in --only');
const work = fs.mkdtempSync(path.join(root, '.ghost-snippets-preview-'));
const destination = write
  ? path.join(root, 'apps/web/src/demos/ui-code/generated')
  : path.join(work, 'generated');
fs.mkdirSync(destination, { recursive: true });
const reports: { page?: string; index?: number; heading?: string; status: 'portable' | 'open'; filename?: string; bytes?: number; styles?: boolean; assets?: string[]; error?: string }[] = [],
  wrappers: string[] = [],
  pending: { assetArchives: {path:string;zip:Uint8Array}[]; relative:string; original:string; next:string; filename:string; serialized:string; archiveName:string; zip:Uint8Array }[] = [];
const publicRoot = path.join(root, 'apps/web/public');
const typedDownloads = new Map<string, Uint8Array>();
const registry: Registry = JSON.parse(fs.readFileSync('registry.json', 'utf8'));
const manifestFile = 'src/components/ui/component-manifest.json';
const manifestSource = fs.readFileSync(manifestFile, 'utf8');
const manifest: Manifest = JSON.parse(manifestSource);
const lock: Lockfile = JSON.parse(fs.readFileSync('package-lock.json', 'utf8'));
const chartCatalogue = await loadChartExampleCatalogue(root);
function requirements(imports: ReadonlySet<string>) {
  const items = new Set<string>(),
    npm: Record<string,string> = {};
  const typecheckDependencies = Object.fromEntries(
    ['typescript', 'vite', '@types/react', '@types/react-dom'].map((name) => {
      const version = lock.packages['node_modules/' + name]?.version;
      if (!version) throw Error('TSX download toolchain package has no lock: ' + name);
      return [name, version];
    }),
  );
  for (const spec of imports) {
    if (spec.startsWith('@/')) {
      const base = 'src/' + spec.slice(2);
      const candidates = registry.items.filter(
        (item) =>
          item.name !== 'ghost-kit' &&
          item.files?.some(
            (file) => file.path === base + '.tsx' || file.path === base + '.ts' || file.path === base,
          ),
      );
      const preferred = candidates.find((item) => item.name === path.basename(spec)) ?? candidates[0];
      if (!preferred) throw Error('Example import has no installable owner: ' + spec);
      items.add(preferred.name);
    } else {
      const name = spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0];
      if (name === 'react' || name === 'react-dom') continue;
      const version = lock.packages['node_modules/' + name]?.version;
      const types = '@types/' + name.replace(/^@/, '').replace('/', '__');
      const typesVersion = lock.packages['node_modules/' + types]?.version;
      if (!version && !typesVersion) throw Error('Example package has no lock: ' + name);
      if (version) npm[name] = version;
      if (typesVersion) npm[types] = typesVersion;
    }
  }
  return {
    imports: [...imports].sort(),
    registryItems: [...items].sort(),
    npmDependencies: Object.fromEntries(Object.entries(npm).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))),
    typecheckDependencies,
  };
}
function exampleAssets(text: string): {assets:string[];missing:string[]} {
  const assets = new Set<string>(),
    missing = new Set<string>();
  const add = (file: string): void => {
    if (fs.statSync(file).isDirectory()) {
      for (const entry of fs.readdirSync(file)) if (!entry.endsWith('.zip')) add(path.join(file, entry));
    } else assets.add(path.relative(publicRoot, file).split(path.sep).join('/'));
  };
  for (const match of text.matchAll(
    /["'`(](\/(?:audio|images|examples|assets|attachments|avatars|brands|graph-examples)\/[^"'`\s)]*)/g,
  )) {
    const url = match[1].split(/[?#]/)[0] ?? '';
    if (url.includes('..')) throw Error('Unsafe example asset ' + url);
    const dynamic = url.includes('${'),
      prefix = dynamic ? url.slice(0, url.indexOf('${')) : url;
    const assetPath = dynamic ? (prefix.endsWith('/') ? prefix : path.posix.dirname(prefix)) : url;
    if (!/^\/(?:audio|images|examples|assets|attachments|avatars|brands|graph-examples)\//.test(assetPath))
      throw Error('Asset reference escapes sample directory ' + url);
    const file = path.join(publicRoot, assetPath);
    if (fs.existsSync(file)) add(file);
    else if (url !== '/audio/unavailable.mp3') missing.add(url);
  }
  for (const asset of [...assets]) {
    const readme = path.join(publicRoot, path.dirname(asset), 'README.txt');
    if (fs.existsSync(readme)) add(readme);
  }
  return { assets: [...assets].sort(), missing: [...missing] };
}
const resolveModule = (base: string): string | undefined =>
  [
    base,
    base + '.tsx',
    base + '.ts',
    base + '.jsx',
    base + '.js',
    path.join(base, 'index.tsx'),
    path.join(base, 'index.ts'),
  ].find((file) => fs.existsSync(file) && fs.statSync(file).isFile());
function bindings(statement: ts.ImportDeclaration): string[] {
  const clause = statement.importClause;
  if (!clause) return [];
  return [
    clause.name?.text,
    ...(clause.namedBindings
      ? ts.isNamespaceImport(clause.namedBindings)
        ? [clause.namedBindings.name.text]
        : clause.namedBindings.elements.map((item) => item.name.text)
      : []),
  ].filter((name): name is string => typeof name === 'string');
}
function selectedImport(item: ImportEntry, names: ReadonlySet<string>): string | null {
  const { statement } = item;
  const clause = statement.importClause;
  if (!clause) return null;
  const source = statement.getSourceFile();
  const selectedBindings: string[] = [];
  if (clause.name && names.has(clause.name.text)) selectedBindings.push(clause.name.getText(source));
  if (clause.namedBindings && ts.isNamespaceImport(clause.namedBindings)) {
    if (names.has(clause.namedBindings.name.text)) selectedBindings.push(clause.namedBindings.getText(source));
  } else if (clause.namedBindings) {
    const specifiers = clause.namedBindings.elements.filter((specifier) => names.has(specifier.name.text));
    if (specifiers.length) selectedBindings.push(`{ ${specifiers.map((specifier) => specifier.getText(source)).join(", ")} }`);
  }
  if (!selectedBindings.length) return null;
  return `import ${clause.isTypeOnly ? "type " : ""}${selectedBindings.join(", ")} from ${statement.moduleSpecifier.getText(source)}${statement.attributes ? ` ${statement.attributes.getText(source)}` : ""};`;
}
const importFixtures: [string, Set<string>, string][] = [
  ['import D, { A as Alias, B } from "m";', new Set(['D', 'Alias']), 'import D, { A as Alias } from "m";'],
  ['import * as Ns from "m";', new Set(['Ns']), 'import * as Ns from "m";'],
  ['import D from "m" with { type: "json" };', new Set(['D']), 'import D from "m" with { type: "json" };'],
];
for (const [source, names, expected] of importFixtures) {
  const file = ts.createSourceFile('selected-import.ts', source, ts.ScriptTarget.Latest, true);
  const first = file.statements[0];
  if (!first || !ts.isImportDeclaration(first)) throw Error('Expected import fixture');
  if (!ts.isStringLiteral(first.moduleSpecifier)) throw Error('Expected string module specifier');
  assert.equal(selectedImport({ statement: first, text: first.getText(file), locals: bindings(first), module: first.moduleSpecifier.text }, names), expected);
}
function identifiers(text: string, jsxTagsOnly = false): Set<string> {
  const names = new Set<string>();
  const tree = ts.createSourceFile('example.tsx', text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const visit = (node: ts.Node): void => {
    if (jsxTagsOnly) {
      if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) names.add(node.tagName.getText(tree).split('.')[0]);
    } else if (ts.isIdentifier(node)) names.add(node.text);
    ts.forEachChild(node, visit);
  };
  visit(tree);
  return names;
}
assert.deepEqual([...identifiers('<Demo rows={Rows} /><Patterns.State />', true)], ['Demo', 'Patterns']);
const plugin: Plugin = {
  name: 'portable-demo-source',
  setup(builder) {
    builder.onResolve({ filter: /^@\// }, (args) => {
      if (args.path.endsWith('.css?raw'))
        return { path: path.join(root, 'src', args.path.slice(2, -4)), namespace: 'raw-fixture' };
      if (['@/components/ui/avatar-starters', '@/components/ui/internal/astroid'].includes(args.path))
        return { path: resolveModule(path.join(root, 'src', args.path.slice(2))) };
      return { path: args.path, external: true };
    });
    builder.onResolve({ filter: /^@web\// }, (args) => {
      const file = resolveModule(path.join(root, 'apps/web/src', args.path.slice(5)));
      if (!file) throw Error('Unknown demo import ' + args.path);
      return { path: file };
    });
    builder.onResolve({ filter: /^\./ }, (args) => {
      const clean = args.path.replace(/\?raw$/, '');
      const absolute = path.resolve(args.resolveDir, clean);
      if (absolute.startsWith(path.join(root, 'src/components/ui') + path.sep))
        return {
          path:
            '@/components/ui/' +
            path.relative(path.join(root, 'src/components/ui'), absolute).replace(/\.(tsx?|jsx?)$/, ''),
          external: true,
        };
      if (absolute.startsWith(path.join(root, 'src/lib') + path.sep))
        return {
          path: '@/lib/' + path.relative(path.join(root, 'src/lib'), absolute).replace(/\.(tsx?|jsx?)$/, ''),
          external: true,
        };
      if (args.path.endsWith('?raw')) {
        const file = resolveModule(absolute);
        if (!file) throw Error('Unknown raw fixture ' + args.path);
        return { path: file, namespace: 'raw-fixture' };
      }
    });
    builder.onLoad({ filter: /.*/, namespace: 'raw-fixture' }, (args) => ({
      contents: fs.readFileSync(args.path, 'utf8'),
      loader: 'text',
    }));
  },
};
try {
  const documents = fs.readdirSync('apps/web/content/components')
    .filter(file => file.endsWith('.mdx') && (!selected || selected.includes(file.slice(0, -4)))).sort()
    .map(file => 'apps/web/content/components/' + file);
  if (!selected || selected.includes('blocks')) documents.push('apps/web/content/docs/blocks.mdx');
  if (check && !selected) {
    const expected = new Set(documents.map(file => path.basename(file, '.mdx') + '.zip'));
    for (const filename of fs.readdirSync(path.join(publicRoot, 'example-source'))) {
      if (filename.endsWith('.zip') && !expected.has(filename)) {
        reports.push({ status: 'open', error: 'Obsolete example download: ' + filename });
      }
    }
  }
  for (const relative of documents) {
    const file = path.basename(relative),
      document = fs.readFileSync(relative, 'utf8');
    const imports: ImportEntry[] = [],
      edits: {start:number;end:number;text:string}[] = [],
      examples: Record<string,ExampleRecord> = {},
      typedEntries: Parameters<typeof collectTypedRecipeSources>[1][number][] = [],
      previews: {id:string;specimen:string;mode:string}[] = [],
      thirdPartyNotices = new Set<string>();
    const component = manifest.components.find(item => item.docs?.page === relative);
    let index = 0,
      heading = 'Preview';
    const nodes: Node[] = [];
    await compile(document, {
      remarkPlugins: [
        () => (tree) => {
          const visit = (node: Node): void => {
            nodes.push(node);
            if (hasChildren(node)) for (const child of node.children) visit(child);
          };
          for (const child of tree.children) visit(child);
        },
      ],
    });
    for (const node of nodes) {
      if (node.type === 'mdxjsEsm' && 'value' in node && typeof node.value === 'string') {
        const source = ts.createSourceFile('imports.ts', node.value, ts.ScriptTarget.Latest, true);
        for (const statement of source.statements)
          if (ts.isImportDeclaration(statement) && ts.isStringLiteral(statement.moduleSpecifier))
            imports.push({ statement, text: statement.getText(source), locals: bindings(statement), module: statement.moduleSpecifier.text });
      }
      if (node.type === 'heading' && hasChildren(node))
        heading = node.children
          .map((c) => 'value' in c && typeof c.value === 'string' ? c.value : '')
          .join('')
          .replace(/\s*\[#[^\]]+\]/, '');
      if (!isMdxJsx(node) || node.name !== 'Preview') continue;
      index++;
      // Every displayed preview gets a portable recipe, including authored and nested examples.
      const children = node.children.flatMap(child=>{const range=sourceRange(child);return range?[document.slice(range.start,range.end)]:[];})
        .join('\n')
        .trim();
      if (!children) continue;
      const names = identifiers(children);
      const selected = imports.filter((item) => item.locals.some((local) => names.has(local)));
      const selectedSources = selected.map((item) => selectedImport(item, names)).filter(Boolean);
      if (component) {
        const rendered = identifiers(children, true);
        if (!component.docs) throw Error('Missing manifest documentation owner: ' + relative);
        const demo = selected.find(item => item.locals.some(local => rendered.has(local)) && /^@web\/demos\/(?!ui-code\/)/.test(item.module) && !item.module.includes('?'));
        const specimen = demo ? resolveModule(path.join(root, 'apps/web/src', demo.module.slice(5))) : path.join(root, component.docs.specimen);
        if (!specimen || !fs.existsSync(specimen)) throw Error('Missing Preview source owner: ' + relative + ':' + index);
        previews.push({ id: 'preview-' + index, specimen: path.relative(root, specimen).split(path.sep).join('/'), mode: 'source-map' });
      }
      const cssAttr = node.attributes.find((attribute): attribute is import('mdast-util-mdx-jsx').MdxJsxAttribute => attribute.type==='mdxJsxAttribute'&&attribute.name==='cssCode')?.value;
      const cssExpression = typeof cssAttr === 'object' && cssAttr !== null ? cssAttr.value : undefined;
      const cssNames = identifiers(cssExpression ?? '');
      const cssImports = imports.filter(
        (item) =>
          item.locals.some((local) => cssNames.has(local)) &&
          item.module.startsWith('@web/') &&
          item.module.endsWith('.css?raw'),
      );
      const wrapper = [
        ...new Set(selectedSources),
        ...cssImports.map(
          (item) =>
            'import ' + JSON.stringify(item.module.replace(/\?raw$/, '')) + ';',
        ),
        'export default function Example() { return <>',
        children,
        '</>; }',
      ].join('\n');
      const sourceFile = path.join(work, `${file.slice(0, -4)}-${index}.tsx`);
      fs.writeFileSync(sourceFile, wrapper);
      wrappers.push(sourceFile);
      const outputName = `${file.slice(0, -4)}-${
        heading
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '') || 'example'
      }-${index}`;
      try {
        const result = await build({
          stdin: { contents: wrapper, resolveDir: path.join(root, path.dirname(relative)), loader: 'tsx' },
          bundle: true,
          write: false,
          outfile: path.join(work, outputName + '.jsx'),
          format: 'esm',
          jsx: 'preserve',
          target: 'es2022',
          packages: 'external',
          plugins: [
            plugin,
            ...(file === 'chart.mdx'
              ? [
                  {
                    name: 'chart-example-metadata',
                    setup(builder: import('esbuild').PluginBuild) {
        const selected = chartCatalogue.metadata.filter((item) =>
                        names.has(chartCatalogue.entries.get(item.slug)?.component ?? ''),
                      );
                      if (selected.length)
                        builder.onLoad({ filter: /chart\/metadata\.json$/ }, () => ({
                          contents: JSON.stringify(selected),
                          loader: 'json',
                        }));
                    },
                  },
                ]
              : []),
          ],
          loader: {
            '.css': 'css',
            '.svg': 'dataurl',
            '.png': 'dataurl',
            '.jpg': 'dataurl',
            '.webp': 'dataurl',
          },
          legalComments: 'inline',
          logLevel: 'silent',
        });
        const bundled = result.outputFiles.find((output) => output.path.endsWith('.jsx'))?.text;
        if (bundled === undefined) throw Error('Bundler did not emit the recipe JSX');
        for (const license of docExampleLegalComments(bundled)) thirdPartyNotices.add(license);
        const focused = focusDocExampleCode(bundled);
        const pruned = await build({
          stdin: { contents: focused, resolveDir: root, loader: 'jsx' },
          bundle: true, write: false, format: 'esm', jsx: 'preserve',
          target: 'es2022', packages: 'external', plugins: [plugin], logLevel: 'silent',
        });
        const prunedOutput = pruned.outputFiles[0];
        if (!prunedOutput) throw Error('Bundler did not emit the pruned recipe');
        let code = removeDocExampleLegalComments(await formatDocExampleCode(focusDocExampleCode(prunedOutput.text)));
        const css = focusDocExampleCss(result.outputFiles.find((output) => output.path.endsWith('.css'))?.text, code);
        if (/(?:from\s*["'](?:\.|@web\/)|import\s*["'](?:\.\.\/|@web\/))/.test(code))
          throw Error('Private dependency survived portable bundle');
        const syntax = ts.transpileModule(code, {compilerOptions:{jsx:ts.JsxEmit.Preserve},reportDiagnostics:true}).diagnostics ?? [];
        if (syntax.length) throw Error(ts.flattenDiagnosticMessageText(syntax[0].messageText, '\n'));
        const position=sourceRange(node);
        if(!position)throw Error('Preview is missing parser source positions');
        const assets = exampleAssets(code + '\n' + (css ?? ''));
        if (assets.missing.length) throw Error('Missing sample assets: ' + assets.missing.join(', '));
        examples['preview-' + index] = {
          sourcePath: relative + '#L' + position.line,
          assetsHref: assets.assets.length ? '/example-source/assets/' + outputName + '.zip' : '',
          code,
          css,
          filename: outputName + '.jsx',
          ...(css ? { cssFilename: outputName + '.css' } : {}),
          ...(assets.assets.length ? { assets: assets.assets } : {}),
        };
        typedEntries.push({ filename: outputName + '.tsx', source: wrapper, relativeTo: path.join(root, relative) });
        const changes = new Map<string,string>([
          ['code', '{DOC_EXAMPLES["preview-' + index + '"].code}'],
          ['filename', JSON.stringify(outputName + '.jsx')],
          ['language', '"jsx"'],
          ['cssCode', '{DOC_EXAMPLES["preview-' + index + '"].css}'],
          ['cssFilename', JSON.stringify(outputName + '.css')],
          ['sourcePath', '{DOC_EXAMPLES["preview-' + index + '"].sourcePath}'],
          ['assetsHref', '{DOC_EXAMPLES["preview-' + index + '"].assetsHref}'],
        ]);
        const present = new Set<string>();
        for (const attr of node.attributes) {
          if (isMdxAttribute(attr) && changes.has(attr.name)) {
            const attributePosition=sourceRange(attr);
            if(!attributePosition)throw Error('Preview attribute is missing parser source positions');
            edits.push({
              start: attributePosition.start,
              end: attributePosition.end,
              text: attr.name + '=' + changes.get(attr.name),
            });
            present.add(attr.name);
          }
        }
        const missing = [...changes].filter(([name]) => !present.has(name));
        if (missing.length)
          edits.push({
            start: position.start + '<Preview'.length,
            end: position.start + '<Preview'.length,
            text: ' ' + missing.map(([name, value]) => name + '=' + value).join(' '),
          });
        reports.push({
          page: file.slice(0, -4),
          index,
          heading,
          status: 'portable',
          filename: outputName + '.jsx',
          bytes: code.length,
          styles: !!css,
          assets: assets.assets,
        });
      } catch (error) {
        reports.push({ page: file.slice(0, -4), index, heading, status: 'open', error: error instanceof Error ? error.message : String(error) });
      }
    }
    if (Object.keys(examples).length) {
      if (component) {
        const docs=component.docs;
        if(!docs)throw Error('Missing manifest documentation owner: ' + relative);
        if (previews.length !== index) throw Error('Incomplete Preview inventory: ' + relative);
        docs.specimen = previews[0].specimen;
        docs.previews = previews;
        // The exact Preview inventory replaces the older parallel variant lists.
        delete docs.examples;
        delete docs.variants;
      }
      const serialized = JSON.stringify(examples, null, 2) + '\n';
      let typed: ReturnType<typeof collectTypedRecipeSources>;
      let needs: ReturnType<typeof requirements>;
      try {
        typed = collectTypedRecipeSources(root, typedEntries);
        needs = requirements(typed.imports);
      } catch (error) {
        reports.push({ page: file.slice(0, -4), status: 'open', error: error instanceof Error ? error.message : String(error) });
        continue;
      }
      const archive = Object.fromEntries(typed.files);
      for (const [name, content] of typed.files) typedDownloads.set(name, content);
      archive['tsconfig.json'] = strToU8(JSON.stringify(typedRecipeConfig(), null, 2) + '\n');
      for (const example of Object.values(examples)) {
        if (example.css && example.cssFilename) archive[example.cssFilename] = strToU8(example.css);
        for (const asset of example.assets ?? [])
          archive['public/' + asset] = new Uint8Array(fs.readFileSync(path.join(publicRoot, asset)));
      }
      archive['requirements.json'] = strToU8(JSON.stringify(needs, null, 2) + '\n');
      if (thirdPartyNotices.size)
        archive['THIRD_PARTY_LICENSES.md'] = strToU8('# Third-party notices\n\n' + [...thirdPartyNotices].sort().join('\n\n') + '\n');
      archive['README.md'] = strToU8(
        '# ' +
          file.slice(0, -4) +
          ' examples\n\nInstall these Ghost items using their documentation Installation controls: ' +
          needs.registryItems.join(', ') +
          '. Keep the installed Ghost theme and component CSS. Additional npm packages: ' +
          (Object.entries(needs.npmDependencies)
            .map(([name, version]) => name + '@' + version)
            .join(', ') || 'none beyond React') +
          '. Exact imports and type-check dependencies are listed in requirements.json.' +
          (thirdPartyNotices.size ? ' Third-party license text is in THIRD_PARTY_LICENSES.md.' : '') +
          '\n\nCopy the .tsx recipe and its example-files directory into your TypeScript app. Keep their relative paths. Render the recipe’s default export. Copy the public directory into your app’s public directory when supplied. The recipes use the @/components/ui and @/lib aliases from installation. Use Vite or equivalent support for CSS and imported assets. The included tsconfig.json shows the strict settings used to check the recipes. Business data and actions are local examples. Replace them with your application state. The unavailable audio URL is an intentional error fixture. Sample media credits are retained beside supplied assets where available.\n',
      );
      const zipEntries: Zippable = {};
      for(const [name,data] of Object.entries(archive).sort(([a],[b])=>a<b?-1:a>b?1:0))zipEntries[name]=[data,{mtime:new Date(2026,0,1)}];
      const zip = zipSync(zipEntries, { level: 6 });
      let next = document;
      for (const edit of edits.sort((a, b) => b.start - a.start))
        next = next.slice(0, edit.start) + edit.text + next.slice(edit.end);
      const marker = next.indexOf('## Preview');
      const appearanceMarker = next.indexOf('## Appearance');
      const importMarker = marker >= 0 ? marker : appearanceMarker;
      if (importMarker < 0) throw Error('Missing Preview or Appearance section');
      if (!next.includes('import DOC_EXAMPLES from '))
        next =
          next.slice(0, importMarker) +
          'import DOC_EXAMPLES from "@web/demos/ui-code/generated/' +
          file.replace('.mdx', '.json') +
          '";\n\n' +
          next.slice(importMarker);
      const assetArchives = Object.values(examples).filter((example): example is ExampleRecord & {assets:string[]} => !!example.assets?.length).map(example => {
        const files: Record<string,Uint8Array> = Object.fromEntries(example.assets.map(asset => ['public/' + asset, fs.readFileSync(path.join(publicRoot, asset))]));
        files['README.md'] = strToU8('# Example assets\n\nCopy the public directory into your application’s public directory. The example code and CSS are available beside the preview.\n');
        if (thirdPartyNotices.size) files['THIRD_PARTY_LICENSES.md'] = strToU8([...thirdPartyNotices].sort().join('\n\n') + '\n');
        return {
          path: path.join(publicRoot, example.assetsHref.slice(1)),
          zip: (()=>{const entries:Zippable={};for(const [name,data] of Object.entries(files).sort(([a],[b])=>a.localeCompare(b)))entries[name]=[data,{mtime:new Date(2026,0,1)}];return zipSync(entries,{level:6});})(),
        };
      });
      pending.push({
        assetArchives,
        relative,
        original: document,
        next,
        filename: file.replace('.mdx', '.json'),
        serialized,
        archiveName: file.replace('.mdx', '.zip'),
        zip,
      });
      if (check) {
        const actual = path.join(root, 'apps/web/src/demos/ui-code/generated', file.replace('.mdx', '.json')),
          actualZip = path.join(publicRoot, 'example-source', file.replace('.mdx', '.zip'));
        if (
          !fs.existsSync(actual) ||
          fs.readFileSync(actual, 'utf8') !== serialized ||
          next !== document ||
          !fs.existsSync(actualZip) ||
          !fs.readFileSync(actualZip).equals(Buffer.from(zip)) ||
          assetArchives.some(asset => !fs.existsSync(asset.path) || !fs.readFileSync(asset.path).equals(Buffer.from(asset.zip)))
        )
          reports.push({
            page: file.slice(0, -4),
            status: 'open',
            error: 'Stale generated example source/archive/binding',
          });
      }
    }
  }
  try {
    checkTypedRecipeSources(root, path.join(work, 'typed-downloads'), typedDownloads);
  } catch (error) {
    reports.push({ status: 'open', error: error instanceof Error ? error.message : String(error) });
  }
  fs.writeFileSync(
    path.join(work, 'styles.d.ts'),
    "declare module '*.css';\ndeclare module '*.tsx?raw' { const source: string; export default source; }\n",
  );
  const config = ts.readConfigFile('apps/web/tsconfig.json', ts.sys.readFile);
  const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, path.join(root, 'apps/web'));
  const program = ts.createProgram([...wrappers, path.join(work, 'styles.d.ts')], {
    ...parsed.options,
    noEmit: true,
    incremental: false,
    composite: false,
    noUnusedLocals: false,
    noUnusedParameters: false,
  });
  const diagnostics = ts.getPreEmitDiagnostics(program).filter((d): d is ts.Diagnostic & {file:ts.SourceFile} => !!d.file?.fileName.startsWith(work));
  const errors = diagnostics.map((d) => ({
    file: path.basename(d.file.fileName),
    line: d.file.getLineAndCharacterOfPosition(d.start ?? 0).line + 1,
    message: ts.flattenDiagnosticMessageText(d.messageText, '\n'),
  }));
  if (write && !reports.some((r) => r.status === 'open') && !errors.length) {
    assert.equal(fs.readFileSync(manifestFile, 'utf8'), manifestSource, 'Manifest changed during generation; preserve concurrent work and rerun');
    for (const item of pending) assert.equal(fs.readFileSync(item.relative, 'utf8'), item.original, item.relative + ' changed during generation; preserve concurrent work and rerun');
    fs.mkdirSync(path.join(publicRoot, 'example-source'), { recursive: true });
    for (const item of pending) {
      fs.writeFileSync(path.join(destination, item.filename), item.serialized);
      fs.writeFileSync(path.join(publicRoot, 'example-source', item.archiveName), item.zip);
      for (const asset of item.assetArchives) {
        fs.mkdirSync(path.dirname(asset.path), {recursive: true});
        fs.writeFileSync(asset.path, asset.zip);
      }
      fs.writeFileSync(item.relative, item.next);
    }
    fs.writeFileSync(manifestFile, JSON.stringify(manifest, null, 2) + '\n');
  }
  if (check && fs.readFileSync(manifestFile, 'utf8') !== JSON.stringify(manifest, null, 2) + '\n') reports.push({ status: 'open', error: 'Stale Preview manifest inventory; run docs:examples -- --write' });
  const report = {
    mode: write ? 'write' : check ? 'check' : 'dry-run',
    examples: reports.length,
    portable: reports.filter((r) => r.status === 'portable').length,
    open: reports.filter((r) => r.status === 'open'),
    wrapperErrors: errors,
    rows: reports,
  };
  console.log(
    JSON.stringify(
      {
        mode: report.mode,
        examples: report.examples,
        portable: report.portable,
        open: report.open.slice(0, 8),
        wrapperErrors: errors.slice(0, 12),
        wrapperErrorCount: errors.length,
      },
      null,
      2,
    ),
  );
  process.exitCode = report.open.length || errors.length ? 1 : 0;
} finally {
  fs.rmSync(work, { recursive: true, force: true });
}
