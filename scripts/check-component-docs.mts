#!/usr/bin/env node
import fs from 'node:fs/promises';
import {readFileSync,readdirSync} from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { compile, createProcessor } from '@mdx-js/mdx';
import GithubSlugger from 'github-slugger';
import { pathToFileURL } from 'node:url';
import type {Heading} from 'mdast';
import type {MdxJsxFlowElement, MdxJsxTextElement} from 'mdast-util-mdx-jsx';
import type {Node as UnistNode, Parent as UnistParent} from 'unist';
import { catalogOverviews } from '../apps/web/src/lib/catalog-paths.ts';

type Page = {kind: string; slug: string; headings: {label: string; id: string}[]; ids: string[]; errors: string[]; source: string};
type Inventory = {COMPONENT_BY_SLUG: object; LIBRARIES: {components: string[]}[]};

function isMdxJsxElement(node: UnistNode): node is MdxJsxFlowElement | MdxJsxTextElement {
  return (node.type === 'mdxJsxFlowElement' || node.type === 'mdxJsxTextElement') && 'name' in node && (typeof node.name === 'string' || node.name === null) && 'attributes' in node && Array.isArray(node.attributes) && 'children' in node && Array.isArray(node.children);
}

function isHeadingNode(node: UnistNode): node is Heading {
  return node.type === 'heading' && 'depth' in node && typeof node.depth === 'number' && 'children' in node && Array.isArray(node.children);
}

function isParent(node: UnistNode): node is UnistParent {
  return 'children' in node && Array.isArray(node.children);
}

export function inspectThumbnailExamples(source: string): string[] {
  return /^#{2,6}\s+Thumbnail\s*(?:\[#[^\]]+\])?\s*$/im.test(source) || [...source.matchAll(/<Preview\b[^>]*>[\s\S]*?<\/Preview>/g)].some(([preview]) => /<Thumbnail\s*\/>/.test(preview))
    ? ['catalogue thumbnail must not be a documentation example'] : [];
}

const publicNames = new Map<string, Set<string>>();
function publicComponentNames(root: string): Set<string> {
  const cached = publicNames.get(root);
  if (cached) return cached;
  const names = new Set<string>();
  for (const file of readdirSync(path.join(root,'src/components/ui')).filter(file=>/\.[jt]sx?$/.test(file))) {
    const ast = ts.createSourceFile(file,readFileSync(path.join(root,'src/components/ui',file),'utf8'),ts.ScriptTarget.Latest,true);
    for (const statement of ast.statements) {
      if (!ts.canHaveModifiers(statement) || !ts.getModifiers(statement)?.some(modifier=>modifier.kind===ts.SyntaxKind.ExportKeyword)) continue;
      if (ts.isFunctionDeclaration(statement) && statement.name) names.add(statement.name.text);
      if (ts.isVariableStatement(statement)) for (const declaration of statement.declarationList.declarations) if (ts.isIdentifier(declaration.name)) names.add(declaration.name.text);
    }
    for (const statement of ast.statements) if (ts.isExportDeclaration(statement) && !statement.isTypeOnly && statement.exportClause && ts.isNamedExports(statement.exportClause)) {
      for (const element of statement.exportClause.elements) if (!element.isTypeOnly) names.add(element.name.text);
    }
  }
  publicNames.set(root,names);return names;
}

export function inspectStructureExamples(source: string, root = process.cwd()): string[] {
  const errors: string[] = [];
  const visit = (node: UnistNode): void => {
    if (isMdxJsxElement(node) && node.name === 'Structure') {
      if (node.attributes.some(attr => 'name' in attr && attr.name === 'code')) errors.push('Structure accepts value or items; code leaves its anatomy empty');
      for (const attr of node.attributes) {
        if (!('name' in attr) || !['items','value'].includes(attr.name) || !attr.value || typeof attr.value === 'string' || !attr.value.value) continue;
        const ast = ts.createSourceFile('structure.ts', `const value = ${attr.value.value}`, ts.ScriptTarget.Latest, true);
        const check = (label: string, code: boolean): void => {
          if (!/^[A-Z]/.test(label)) errors.push(`Structure label must start with a capitalized part or caller label: ${label}`);
          if (code && !/^[A-Z][A-Za-z0-9]*(?:\.[A-Z][A-Za-z0-9]*)*(?:\s*\([^]*\)|\s+[—·][^]*)?$/.test(label)) errors.push(`Structure code node needs one fully qualified part; mark slot/caller prose as plain text: ${label}`);
          if (code) {
            const owner = label.match(/^[A-Za-z0-9]+/)?.[0];
            if (owner && !publicComponentNames(root).has(owner)) errors.push(`Structure code name is not a public owner; qualify the part or mark its slot label as plain text: ${label}`);
          }
        };
        if (attr.name === 'value') {
          const first = ast.statements[0];
          const value = first && ts.isVariableStatement(first) ? first.declarationList.declarations[0]?.initializer : undefined;
          if (value && ts.isStringLiteralLike(value)) for (const line of value.text.split('\n')) {
            const label = line.replace(/^[\s│├└─]*/, '').trim();
            if (label) check(label, true);
          }
        } else {
          const fields = (object: ts.ObjectLiteralExpression): Map<string, ts.Expression> => new Map(object.properties.filter(ts.isPropertyAssignment).map(p => [p.name.getText(ast).replace(/^['"]|['"]$/g,''),p.initializer]));
          const walk = (item: ts.Node): void => {
            if (ts.isObjectLiteralExpression(item)) {
              const props = fields(item), label = props.get('label');
              if (label && ts.isStringLiteralLike(label)) check(label.text, props.get('code')?.kind === ts.SyntaxKind.TrueKeyword);
            }
            ts.forEachChild(item, walk);
          };
          walk(ast);
        }
      }
    }
    if (isParent(node)) for (const child of node.children) visit(child);
  };
  visit(createProcessor().parse(source));
  return errors;
}

// Resolve generated import aliases back to the public parts named in Structures.
export function inspectRecipeStructure(document: string, code: string, moduleSpecifier: string): string[] {
  const tree = createProcessor().parse(document);
  let inStructures = false, structure = "";
  for (const node of tree.children) {
    if (isHeadingNode(node) && node.depth === 2)
      inStructures = node.children.some(child => 'value' in child && typeof child.value === 'string' && child.value.startsWith('Structures'));
    if (inStructures && node.position) structure += document.slice(node.position.start.offset, node.position.end.offset) + '\n';
  }
  const declared = new Set(structure.match(/\b[A-Z][A-Za-z0-9]*(?:\.[A-Z][A-Za-z0-9]*)*/g) ?? []);
  const recipe = ts.createSourceFile('example.jsx', code, ts.ScriptTarget.Latest, true, ts.ScriptKind.JSX);
  const imports = new Map<string, string>(), missing = new Set<string>();
  for (const statement of recipe.statements) {
    if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier) || statement.moduleSpecifier.text !== moduleSpecifier) continue;
    const bindings = statement.importClause?.namedBindings;
    if (bindings && ts.isNamedImports(bindings))
      for (const binding of bindings.elements) imports.set(binding.name.text, binding.propertyName?.text ?? binding.name.text);
  }
  const visit = (node: ts.Node): void => {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const parts = node.tagName.getText(recipe).split('.');
      const local = parts[0];
      const original = local === undefined ? undefined : imports.get(local);
      if (original !== undefined) {
        parts[0] = original;
        const name = parts.join('.');
        if (!declared.has(name)) missing.add(name);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(recipe);
  return [...missing].map(name => `Recipe part is missing from Structures: ${name}`);
}

export function inspectExampleHeadings(source: string): string[] {
  const headings: {depth: number; label: string}[] = [], walk = (node: UnistNode): void => {
    if (isHeadingNode(node)) headings.push({depth:node.depth,label:node.children.map(child=>'value' in child && typeof child.value === 'string' ? child.value : '').join('').replace(/\s*\[#[^\]]+\]/,'')});
    if (isParent(node)) for (const child of node.children) walk(child);
  };
  walk(createProcessor().parse(source));
  const errors: string[] = [], labels = new Set<string>();let examples = false;
  for (const heading of headings) {
    if (heading.depth === 2) examples = heading.label === 'Examples';
    if (!examples || heading.depth < 3) continue;
    if (/^(?:States|Composition|Basic|Default|Static|Autoplay|Processing|Sizes|Variants)$/i.test(heading.label)) errors.push(`Example heading needs a component or variant: ${heading.label}`);
    if (labels.has(heading.label)) errors.push(`Repeated example heading: ${heading.label}`);
    labels.add(heading.label);
  }
  return errors;
}

export async function inspectDocs(root = process.cwd()) {
  const directory = path.join(root, 'apps/web/content');
  const registry: {items: {name: string}[]} = JSON.parse(await fs.readFile(path.join(root, 'registry.json'), 'utf8'));
  const registryNames = new Set<string>(registry.items.map(item => item.name));
  const pages = [];
  for (const kind of ['components', 'docs']) {
    for (const file of (await fs.readdir(path.join(directory, kind), { recursive: true })).filter(file => file.endsWith('.mdx')).sort()) {
      const source = await fs.readFile(path.join(directory, kind, file), 'utf8');
      const slugger = new GithubSlugger();
      const headings = [...source.matchAll(/^#{1,6} (.+)$/gm)].map(match => {
        const explicit = match[1].match(/\[#([^\]]+)\]/)?.[1];
        return { label: match[1].replace(/\s*\[#[^\]]+\]/, ''), id: explicit ?? slugger.slug(match[1]) };
      });
      const ids = [...headings.map(heading => heading.id), ...[...source.matchAll(/<[^>]+\bid=["']([^"']+)["']/g)].map(match => match[1])];
      const errors: string[] = [];
      const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
      if (duplicates.length) errors.push(`duplicate anchors: ${[...new Set(duplicates)].join(', ')}`);
      try { await compile(source, { development: true }); } catch (error) { errors.push(`MDX: ${error instanceof Error ? error.message : String(error)}`); }
      if (kind === 'components') {
        errors.push(...inspectThumbnailExamples(source));
        errors.push(...inspectStructureExamples(source, root));
        errors.push(...inspectExampleHeadings(source));
        const top = [...source.matchAll(/^## (.+)$/gm)].map(match => match[1].replace(/\s*\[#[^\]]+\]/, ''));
        const required = ['Preview', 'Installation', 'Basic usage', 'Structures', 'Examples', 'API reference'];
        const positions = required.map(label => top.indexOf(label));
        if (positions.some(position => position < 0)) errors.push(`missing sections: ${required.filter((_, index) => positions[index] < 0).join(', ')}`);
        else if (positions.some((position, index) => index && position < positions[index - 1])) errors.push('section order');
        if (/localhost:\d+\/r\//.test(source)) errors.push('hardcoded local installer');
        const installs = [...source.matchAll(/<RegistryInstall\s+item=["']([^"']+)["']/g)].map(match => match[1]);
        if (!installs.length) errors.push('missing registry installation control');
        for (const item of installs) if (!registryNames.has(item)) errors.push(`unknown install item: ${item}`);
      }
      pages.push({kind, slug:file.slice(0,-4).split(path.sep).join('/'), headings, ids, errors, source});
    }
  }
  const byRoute = new Map<string, Page>(pages.map(page => [`/${page.kind}/${page.slug}`, page]));
  for (const page of pages) {
      const links = [...page.source.matchAll(/\]\((\/(?:docs|components)\/[^\s)]+)\)|href=["'](\/(?:docs|components)\/[^"']+)["']/g)].map(match => match[1] ?? match[2]).filter((link): link is string => link !== undefined);
    for (const link of links) {
      const [route, anchor] = link.split('#');
      if (!anchor && catalogOverviews.some(page => page.path === route)) continue;
      const target = byRoute.get(route);
      if (!target) page.errors.push(`missing link: ${link}`);
      else if (anchor && !target.ids.includes(decodeURIComponent(anchor))) page.errors.push(`missing linked anchor: ${link}`);
    }
  }
  const inventorySource = await fs.readFile(path.join(root, 'apps/web/src/inventory.ts'), 'utf8');
  const js = ts.transpileModule(inventorySource, {compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
  const inventory = await import(`data:text/javascript;base64,${Buffer.from(js).toString('base64')}`) as Inventory;
  const listed = new Set(Object.keys(inventory.COMPONENT_BY_SLUG));
  const componentPages = pages.filter(page => page.kind === 'components');
  const inventoryErrors = [
    ...componentPages.filter(page => !listed.has(page.slug)).map(page => `unlisted component page: ${page.slug}`),
    ...[...listed].filter(slug => !byRoute.has(`/components/${slug}`)).map(slug => `missing component page: ${slug}`),
    ...inventory.LIBRARIES.flatMap(library => library.components).filter(slug => !listed.has(slug)).map(slug => `unknown library component: ${slug}`),
  ];
  return {pages:pages.map(({source,...page})=>page), inventoryErrors};
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const result = await inspectDocs();
  const errors = [...result.inventoryErrors, ...result.pages.flatMap(page => page.errors.map(error => `${page.kind}/${page.slug}: ${error}`))];
  if (process.argv.includes('--json')) console.log(JSON.stringify(result, null, 2));
  else { errors.forEach(error => console.error(error)); console.log(`${result.pages.length} MDX pages inspected; ${errors.length} issues.`); }
  process.exitCode = errors.length ? 1 : 0;
}
