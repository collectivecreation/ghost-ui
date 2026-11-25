import ts from 'typescript';
import { format } from 'prettier';
import { parseSync, transformSync, type PluginObj, type types as BabelTypes } from '@babel/core';

const isLegalComment = ({ value, type }: BabelTypes.Comment) => /@license/i.test(value) || (type === 'CommentBlock' && value.startsWith('!'));

export function docExampleLegalComments(code: string): string[] {
  return (parseSync(code, { configFile: false, babelrc: false, parserOpts: { sourceType: 'unambiguous', plugins: ['jsx'] } })?.comments ?? [])
    .filter(isLegalComment)
    .map(comment => code.slice(comment.start!, comment.end!));
}

export function removeDocExampleLegalComments(code: string): string {
  const comments = (parseSync(code, { configFile: false, babelrc: false, parserOpts: { sourceType: 'unambiguous', plugins: ['jsx'] } })?.comments ?? [])
    .filter(isLegalComment);
  for (const comment of comments.sort((a, b) => b.start! - a.start!))
    code = code.slice(0, comment.start!) + code.slice(comment.end!);
  return code;
}

// Keep bundled examples readable without changing literals inside text or comments.
export async function formatDocExampleCode(code: string): Promise<string> {
  const source = ts.createSourceFile('example.jsx', code, ts.ScriptTarget.Latest, true, ts.ScriptKind.JSX);
  const edits: Array<{ start: number; end: number; text: string }> = [];
  for (const statement of source.statements) {
    for (const comment of ts.getLeadingCommentRanges(code, statement.pos) ?? []) {
      const text = code.slice(comment.pos, comment.end);
      if (/^\/\/ (?:<stdin>|apps\/web\/src\/demos\/[^\n]+)$/.test(text))
        edits.push({ start: comment.pos, end: comment.end, text: '' });
    }
  }
  function visit(node: ts.Node) {
    if (ts.isNumericLiteral(node)) {
      const raw = node.getText(source), value = Number(raw);
      if (/^\d+(?:\.\d+)?e[+-]?\d+$/i.test(raw) && Number.isInteger(value) && value > 0 && value <= 1e9)
        edits.push({ start: node.getStart(source), end: node.end, text: ts.isPropertyAccessExpression(node.parent) && node.parent.expression === node ? `(${value})` : String(value) });
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  for (const edit of edits.sort((a, b) => b.start - a.start))
    code = code.slice(0, edit.start) + edit.text + code.slice(edit.end);
  const formatted = ts.createSourceFile('example.jsx', code, ts.ScriptTarget.Latest, true, ts.ScriptKind.JSX);
  const exported = formatted.statements.find((statement): statement is ts.ExportDeclaration => {
    if (!ts.isExportDeclaration(statement) || !statement.exportClause || !ts.isNamedExports(statement.exportClause)) return false;
    return statement.exportClause.elements.length === 1 && statement.exportClause.elements[0].name.text === 'default';
  });
  const exportClause = exported?.exportClause && ts.isNamedExports(exported.exportClause) ? exported.exportClause : undefined;
  const name = exportClause?.elements[0].propertyName?.text;
  const entry = name && formatted.statements.find(statement => ts.isFunctionDeclaration(statement) && statement.name?.text === name);
  if (entry) {
    const imports = formatted.statements.filter(ts.isImportDeclaration);
    const remaining = formatted.statements.filter(statement => statement !== entry && statement !== exported && !ts.isImportDeclaration(statement));
    const directives = remaining.filter(statement => ts.isExpressionStatement(statement) && ts.isStringLiteral(statement.expression));
    const text = (statement: ts.Statement) => statement.getFullText(formatted).trim();
    code = [...directives.map(text), imports.map(text).join('\n'), 'export default ' + text(entry), ...remaining.filter(statement => !directives.includes(statement)).map(text)].filter(Boolean).join('\n\n');
  }
  // Preserve text children when wrapping would split or absorb explicit spaces.
  code = transformSync(code, {
    configFile: false, babelrc: false, parserOpts: { plugins: ['jsx'] },
    generatorOpts: { retainLines: true },
    plugins: [({ types: t }: { types: typeof BabelTypes }): PluginObj => ({ visitor: {
      Program: { exit(path) {
        for (const statement of path.get('body')) {
          if (!statement.isImportDeclaration()) continue;
          for (const specifier of statement.get('specifiers')) {
            if (!specifier.isImportSpecifier()) continue;
            const imported = t.isIdentifier(specifier.node.imported) ? specifier.node.imported.name : specifier.node.imported.value;
            const local = specifier.node.local.name;
            if (!/^Chat(?:Content|Footer|Header)?\d+$/.test(local) || !local.startsWith(imported)) continue;
            const binding = path.scope.getBinding(local);
            if (!binding) continue;
            const names = [imported, imported + 'Component', imported + 'Imported', imported + 'ForExample'];
            let target = names.find(name => name !== local && !path.scope.hasBinding(name) &&
              binding.referencePaths.every(reference => !reference.scope.hasBinding(name)));
            for (let alias = imported + 'ImportedAlias'; !target; alias += 'Alias')
              if (alias !== local && !path.scope.hasBinding(alias) && binding.referencePaths.every(reference => !reference.scope.hasBinding(alias))) target = alias;
            if (target) binding.scope.rename(local, target);
          }
        }
      } },
      JSXText(path) {
        const [text] = t.react.buildChildren(t.jsxFragment(t.jsxOpeningFragment(), t.jsxClosingFragment(), [path.node]));
        const adjacentSpace = Array.isArray(path.container) && typeof path.key === 'number' && [path.container[path.key - 1], path.container[path.key + 1]].some(node =>
          t.isJSXExpressionContainer(node) && t.isStringLiteral(node.expression) && !node.expression.value.trim());
        if (t.isStringLiteral(text) && (text.value.startsWith(' ') || text.value.endsWith(' ') || adjacentSpace))
          path.replaceWith(t.jsxExpressionContainer(text));
      },
    } })],
  })!.code!;
  return format(code, { parser: 'babel', printWidth: 80, tabWidth: 2, semi: true, singleQuote: false, trailingComma: 'all' });
}
