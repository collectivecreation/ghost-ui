import { transformSync } from '@babel/core';
import type { NodePath, PluginObj, Visitor, types as BabelTypes } from '@babel/core';
import { createHash } from 'node:crypto';

type ImportUse = { module: string; name: string; helper: string; line: number };
type ImportGroup = { owner: string; module: string; name: string; helpers: readonly string[]; examples: readonly { filename: string }[] };
type AuditReview = { activation: string; fingerprint: string };

export const exampleImportProbe = 'ghost-ui/docs-example-import-probe';

function jsxTag(reference: NodePath): NodePath<BabelTypes.JSXOpeningElement | BabelTypes.JSXClosingElement> | undefined {
  if (!reference.isJSXIdentifier()) return;
  let tag: NodePath<BabelTypes.JSXIdentifier | BabelTypes.JSXMemberExpression> = reference;
  while (tag.parentPath?.isJSXMemberExpression() && tag.parentPath.node.object === tag.node) tag = tag.parentPath;
  const parent = tag.parentPath;
  if (parent && (parent.isJSXOpeningElement() || parent.isJSXClosingElement()) && parent.node.name === tag.node) return parent;
}

// Audit JSX-only imports. Other references can use a component as data, call it,
// or pass it to another owner, so this probe makes no claim about those uses.
export function probeExampleImports(code: string): { code: string; imports: ImportUse[] } {
  const imports: ImportUse[] = [];
  const plugin = (api: { types: typeof BabelTypes }): PluginObj => {
    const { types: t } = api;
    const visitor: Visitor = { Program(program: NodePath<BabelTypes.Program>) {
      for (const declaration of program.get('body')) {
        if (!declaration.isImportDeclaration()) continue;
        for (const specifier of declaration.get('specifiers')) {
          const binding = program.scope.getBinding(specifier.node.local.name);
          if (!binding?.referencePaths.length) continue;
          const tags = binding.referencePaths.map(jsxTag);
          if (tags.some(tag => !tag)) continue;

          const module = declaration.node.source.value;
          const name = specifier.isImportSpecifier()
            ? specifier.node.imported.type === 'Identifier' ? specifier.node.imported.name : specifier.node.imported.value
            : specifier.isImportNamespaceSpecifier() ? '*' : 'default';
          for (const opening of tags) {
            if (!opening?.isJSXOpeningElement()) continue;
            const owner = opening.findParent((node: NodePath) => node.isFunctionDeclaration());
            const id = imports.length;
            const location = opening.node.loc?.start;
            if (!location) continue;
            imports.push({ module, name, helper: owner?.isFunctionDeclaration() ? owner.node.id?.name ?? '<module>' : '<module>', line: location.line });
            const key = t.callExpression(t.memberExpression(t.identifier('Symbol'), t.identifier('for')), [t.stringLiteral(exampleImportProbe)]);
            const probe = t.memberExpression(t.identifier('globalThis'), key, true);
            opening.pushContainer('attributes', t.jsxSpreadAttribute(t.callExpression(probe, [t.numericLiteral(id)])));
          }
        }
      }
    } };
    return { visitor };
  };
  const result = transformSync(code, {
    configFile: false,
    babelrc: false,
    parserOpts: { plugins: ['jsx'] },
    plugins: [plugin],
  });
  if (!result?.code) throw Error('Could not instrument example imports');
  return { code: result.code, imports };
}

export function unobservedExampleImports(imports: readonly ImportUse[], seen: ReadonlySet<number>) {
  const byImport = new Map<string, { module: string; name: string; uses: { helper: string; line: number }[]; observed: boolean }>();
  for (const [id, use] of imports.entries()) {
    const key = JSON.stringify([use.module, use.name]);
    const entry = byImport.get(key) ?? { module: use.module, name: use.name, uses: [], observed: false };
    entry.uses.push({ helper: use.helper, line: use.line });
    entry.observed ||= seen.has(id);
    byImport.set(key, entry);
  }
  return [...byImport.values()].filter(entry => !entry.observed).map(({ module, name, uses }) => ({ module, name, uses }));
}

export function dependencyReviewPlan(groups: readonly ImportGroup[], recipes: ReadonlyMap<string, string>): Record<string, string> {
  const owners = new Map<string, string[]>();
  for (const { owner, module, name, helpers, examples } of groups) {
    const inputs = owners.get(owner) ?? [];
    for (const { filename } of examples) {
      if (!recipes.has(filename)) throw Error('Missing audited recipe ' + filename);
      inputs.push(JSON.stringify([filename, module, name, [...helpers].sort(), recipes.get(filename)]));
    }
    owners.set(owner, inputs);
  }
  return Object.fromEntries([...owners].sort(([a], [b]) => a.localeCompare(b)).map(([owner, inputs]) => [
    owner, createHash('sha256').update(inputs.sort().join('\n')).digest('hex'),
  ]));
}

export function dependencyReviewErrors(plan: Readonly<Record<string, string>>, reviews: Readonly<Record<string, unknown>>) {
  const errors = [];
  for (const [owner, fingerprint] of Object.entries(plan)) {
    const review = Object.hasOwn(reviews, owner) ? reviews[owner] : undefined;
    const validReview = (value: unknown): value is AuditReview => typeof value === 'object' && value !== null &&
      'activation' in value && typeof value.activation === 'string' && 'fingerprint' in value && typeof value.fingerprint === 'string';
    if (!validReview(review) || !review.activation.trim()) {
      errors.push({ owner, reason: 'Missing evidence of when this demo uses the flagged imports' });
    } else if (review.fingerprint !== fingerprint) {
      errors.push({ owner, reason: 'Flagged imports or their recipe code changed since review' });
    }
  }
  for (const owner of Object.keys(reviews)) {
    if (!Object.hasOwn(plan, owner)) errors.push({ owner, reason: 'This owner has no remaining flagged imports. Remove its review.' });
  }
  return errors;
}
