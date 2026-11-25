import { transformSync } from '@babel/core';
import type { NodePath, PluginObj, Visitor, types as BabelTypes } from '@babel/core';
import ts from 'typescript';
import postcss from 'postcss';
import * as cssTree from 'css-tree';
import {readFileSync} from 'node:fs';
import path from 'node:path';

const packagePurity = new Map<string, boolean>();
function sideEffectFreeImport(specifier: string): boolean {
  if (/^@\/(?:components\/ui|lib)\//.test(specifier) || ['react', 'lucide-react'].includes(specifier)) return true;
  if (specifier.startsWith('.') || specifier.startsWith('/')) return false;
  const name = specifier.startsWith('@') ? specifier.split('/').slice(0, 2).join('/') : specifier.split('/')[0];
  if (!packagePurity.has(name)) {
    let pure = false;
    try { pure = JSON.parse(readFileSync(path.join(process.cwd(), 'node_modules', name, 'package.json'), 'utf8')).sideEffects === false; }
    catch (error) { if (!(error instanceof Error) || !('code' in error) || error.code !== 'ENOENT') throw error; }
    packagePurity.set(name, pure);
  }
  return packagePurity.get(name)!;
}

function reactFactory(callee: NodePath): boolean {
  const factories = ['forwardRef', 'memo', 'createContext', 'createRef'];
  if (callee.isIdentifier()) {
    const binding = callee.scope.getBinding(callee.node.name)?.path;
    return binding?.isImportSpecifier() === true && binding.parentPath.isImportDeclaration() && binding.parentPath.node.source.value === 'react' &&
      binding.node.imported.type === 'Identifier' && factories.includes(binding.node.imported.name);
  }
  if (!callee.isMemberExpression() || callee.node.computed) return false;
  const object = callee.get('object');
  if (!object?.isIdentifier() || callee.node.property.type !== 'Identifier') return false;
  const binding = callee.scope.getBinding(object.node.name)?.path;
  return (binding?.isImportNamespaceSpecifier() === true || binding?.isImportDefaultSpecifier() === true) &&
    binding.parentPath.isImportDeclaration() && binding.parentPath.node.source.value === 'react' &&
    factories.includes(callee.node.property.name);
}

// Creating React elements does not invoke their components; evaluating props still can have effects.
function pureRecipeValue(value: NodePath<BabelTypes.Node | null | undefined>): boolean {
  if (!value.node || value.isPure()) return true;
  if (value.isJSXText()) return true;
  if (value.isJSXExpressionContainer()) { const expression=value.get('expression');return !!expression&&(expression.isJSXEmptyExpression()||pureRecipeValue(expression)); }
  if (value.isJSXElement()) {
    const name=value.get('openingElement.name');
    const attributes=value.get('openingElement.attributes'),children=value.get('children');
    if (!name?.isJSXIdentifier()||!Array.isArray(attributes)||!Array.isArray(children)) return false;
    return attributes.every(attribute =>
      attribute.isJSXAttribute() ? pureRecipeValue(attribute.get('value')) : false
    ) && children.every(pureRecipeValue);
  }
  if (value.isJSXFragment()) {const children=value.get('children');return Array.isArray(children)&&children.every(pureRecipeValue);}
  if (value.isArrayExpression()) {const elements=value.get('elements');return Array.isArray(elements)&&elements.every(element => !element.node || pureRecipeValue(element));}
  if (value.isObjectExpression()) {const properties=value.get('properties');return Array.isArray(properties)&&properties.every(property =>
    property.isObjectProperty() && !property.node.computed && pureRecipeValue(property.get('value'))
  );}
  if(!value.isCallExpression())return false;
  const callee=value.get('callee'),argumentsList=value.get('arguments');
  return !!callee&&(reactFactory(callee)||(callee.isIdentifier()&&value.node.leadingComments?.some(comment=>/[@#]__PURE__/.test(comment.value))===true))&&
    Array.isArray(argumentsList)&&argumentsList.every(argument => !argument.isSpreadElement() && pureRecipeValue(argument));
}


// Specialize only the sole, statically configured root. Runtime state stays runtime state.
export function focusDocExampleCode(code: string): string {
  let changed;
  do {
    changed = false;
    code = transformSync(code, {
      configFile: false, babelrc: false, compact: false, parserOpts: { plugins: ['jsx'] },
      plugins: [({ types: t }: {types: typeof BabelTypes}): PluginObj => {
        type Evaluation = { confident: boolean; value?: unknown };
        const constant = (path: NodePath<BabelTypes.Node | null | undefined>): Evaluation => {
          if (!path.node || !path.isPure()) return { confident: false };
          return path.evaluate();
        };
        const scalar = (path: NodePath<BabelTypes.Node | null | undefined>): Evaluation => {
          const result = constant(path);
          return result.confident && (result.value == null || ['string', 'boolean', 'number', 'undefined'].includes(typeof result.value))
            ? result : { confident: false };
        };
        const replace = (path: NodePath<BabelTypes.Node>, node: BabelTypes.Node) => {
          if (t.isNodesEquivalent(path.node, node)) return;
          path.replaceWith(t.cloneNode(node, true)); changed = true;
        };
        const exitsBlock = (statement: BabelTypes.Statement): boolean => t.isReturnStatement(statement) || t.isThrowStatement(statement) ||
          (t.isBlockStatement(statement) && statement.body.some(exitsBlock));
        const nativeFrame = (element: NodePath<BabelTypes.JSXElement>): boolean => {
          const tag = element.get('openingElement').get('name');
          return tag.isJSXIdentifier() && /^[a-z]/.test(tag.node.name);
        };
        const transparentFrame = (element: NodePath<BabelTypes.JSXElement>): boolean => {
          const tag = element.get('openingElement').get('name');
          if (!tag.isJSXIdentifier()) return false;
          const fn = tag.scope.getBinding(tag.node.name)?.path;
          if (!fn?.isFunctionDeclaration()) return false;
          const parameter = fn.get('params')[0];
          if (!parameter?.isObjectPattern()) return false;
          const child = parameter.get('properties').find(property => property.isObjectProperty() && t.isIdentifier(property.node.key, {name: 'children'}));
          const name = child?.get('value');
          const binding = name?.isIdentifier() ? fn.scope.getBinding(name.node.name) : undefined;
          return !!binding?.referencePaths.length && binding.referencePaths.every(reference => {
            let node: NodePath | null = reference.parentPath;
            if (!node?.isJSXExpressionContainer()) return false;
            for (node = node.parentPath; node && node !== fn; node = node.parentPath) {
              if (node.isJSXElement() && !nativeFrame(node)) return false;
              if (!node.isJSXElement() && !node.isJSXFragment() && !node.isReturnStatement() && !node.isBlockStatement()) return false;
            }
            return node === fn;
          });
        };
        const safeCallSite = (site: NodePath<BabelTypes.JSXElement>): boolean => {
          for (let node: NodePath | null = site.parentPath; node; node = node.parentPath) {
            if (node.isJSXElement() && !nativeFrame(node) && !transparentFrame(node)) return false;
            if (node.isJSXAttribute() || node.isVariableDeclarator() || node.isCallExpression() || node.isObjectProperty()) return false;
            if (node.isReturnStatement()) {
              const fn = node.getFunctionParent();
              if (!fn?.isFunctionDeclaration()) return false;
              const owner = fn.node.id ? fn.scope.parent?.getBinding(fn.node.id.name) : undefined;
              return !!owner && owner.referencePaths.every(reference => reference.isJSXIdentifier() ||
                (reference.parentPath?.isExportSpecifier() && t.isIdentifier(reference.parentPath.node.exported, {name: 'default'})));
            }
            if (node.isFunction()) return false;
          }
          return false;
        };
        const visitor: Visitor = {
          Program: { enter(path: NodePath<BabelTypes.Program>) {
            // Fixed props can specialize private demo helpers without moving hooks or changing component identity.
            path.traverse({ FunctionDeclaration(fn: NodePath<BabelTypes.FunctionDeclaration>) {
              const owner = fn.node.id ? fn.scope.parent?.getBinding(fn.node.id.name) : undefined;
              if (!owner?.constant || !owner.referencePaths.length) return;
              const sites = new Set<NodePath<BabelTypes.JSXElement>>();
              for (const reference of owner.referencePaths) {
                const parent = reference.parentPath;
                if (!reference.isJSXIdentifier() || (!parent?.isJSXOpeningElement() && !parent?.isJSXClosingElement())) return;
                const element = parent.parentPath;
                if (!element.isJSXElement()) return;
                sites.add(element);
              }
              if ([...sites].some(site => !safeCallSite(site) || site.get('openingElement.attributes').some(attr => !attr.isJSXAttribute() || (t.isJSXIdentifier(attr.node.name) && ['key','ref'].includes(attr.node.name.name))))) return;
              let parameter: NodePath | undefined = fn.get('params')[0];
              if (!parameter?.node) return;
              if (parameter.isAssignmentPattern()) parameter = parameter.get('left');
              if (!parameter.isObjectPattern()) return;
              for (const property of parameter.get('properties')) {
                if (!property.isObjectProperty() || property.node.computed || !t.isIdentifier(property.node.key)) continue;
                const propertyValue = property.get('value');
                const target = propertyValue.isAssignmentPattern() ? propertyValue.get('left') : propertyValue;
                if (!target.isIdentifier()) continue;
                const binding = fn.scope.getBinding(target.node.name);
                if (!binding?.constant || !binding.referencePaths.length || binding.referencePaths.some(reference => reference.isJSXIdentifier())) continue;
                const propertyName = property.node.key.name;
                const values = [...sites].map((site): Evaluation => {
                  if (propertyName === 'children' && site.node.children.some(child => !t.isJSXText(child) || child.value.trim())) return {confident:false};
                  const attribute = site.get('openingElement').get('attributes').findLast((attr): attr is NodePath<BabelTypes.JSXAttribute> => attr.isJSXAttribute() && t.isJSXIdentifier(attr.node.name, {name: propertyName}));
                  const attributeValue = attribute?.get('value');
                  let result: Evaluation = !attribute ? {confident:true,value:undefined}
                    : !attributeValue?.node ? {confident:true,value:true}
                    : attributeValue.isStringLiteral() ? {confident:true,value:attributeValue.node.value}
                    : attributeValue.isJSXExpressionContainer() ? scalar(attributeValue.get('expression')) : {confident:false};
                  if (result.confident && result.value === undefined && propertyValue.isAssignmentPattern()) result = scalar(propertyValue.get('right'));
                  return result;
                });
                if (values.every(value => value.confident && Object.is(value.value, values[0].value)))
                  for (const reference of [...binding.referencePaths]) replace(reference, t.valueToNode(values[0].value));
              }
            }});
            const exported = path.get('body').find((p): p is NodePath<BabelTypes.ExportNamedDeclaration> => p.isExportNamedDeclaration() && p.node.specifiers.some(s => t.isIdentifier(s.exported, {name: 'default'})));
            const exportSpecifier = exported?.node.specifiers.find((s): s is BabelTypes.ExportSpecifier => t.isExportSpecifier(s) && t.isIdentifier(s.exported, {name: 'default'}));
            const name = exportSpecifier?.local.name;
            const root = name ? path.scope.getBinding(name)?.path : undefined;
            if (!root?.isFunctionDeclaration() || root.node.params.length || root.node.body.body.length !== 1) return;
            const statement = root.get('body').get('body')[0];
            if (!statement.isReturnStatement()) return;
            const returned = statement.get('argument');
            const children = returned.isJSXFragment() ? returned.get('children').filter((p: NodePath<BabelTypes.Node>) => !p.isJSXText() || p.node.value.trim()) : [returned];
            const element = children.length === 1 ? children[0] : undefined;
            if (!element?.isJSXElement() || element.node.children.some(n => !t.isJSXText(n) || n.value.trim())) return;
            const tag = element.get('openingElement').get('name');
            if (!tag.isJSXIdentifier()) return;
            const binding = tag.scope.getBinding(tag.node.name);
            if (!binding?.constant || !binding.path.isFunctionDeclaration() || binding === root.scope.getBinding(name!) || binding.referencePaths.some(p => !p.findParent(p => p === element))) return;
            const fn = binding.path.node;
            if (fn.async || fn.generator || fn.params.length > 1) return;
            let usesArguments = false;
            binding.path.traverse({ ReferencedIdentifier(p) { if (p.node.name === 'arguments' && p.getFunctionParent() === binding.path) usesArguments = true; } });
            if (usesArguments) return;
            const props = new Map<string, BabelTypes.Expression>();
            for (const attr of element.get('openingElement.attributes')) {
              if (!attr.isJSXAttribute() || !t.isJSXIdentifier(attr.node.name) || ['key', 'ref'].includes(attr.node.name.name)) return;
              const value = attr.get('value');
              const evaluated = !value.node ? { confident: true, value: true }
                : value.isStringLiteral() ? { confident: true, value: value.node.value }
                : value.isJSXExpressionContainer() ? constant(value.get('expression')) : { confident: false };
              if (!evaluated.confident) return;
              props.set(attr.node.name.name, t.valueToNode(evaluated.value));
            }
            const declarations: BabelTypes.VariableDeclarator[] = [];
            const param = fn.params[0];
            if (param && t.isObjectPattern(param)) {
              for (const property of param.properties) {
                if (!t.isObjectProperty(property) || property.computed || !t.isIdentifier(property.key)) return;
                const target = t.isAssignmentPattern(property.value) ? property.value.left : property.value;
                if (!t.isIdentifier(target)) return;
                const supplied = props.get(property.key.name);
                const value = supplied && !t.isUnaryExpression(supplied, { operator: 'void' }) ? supplied
                  : t.isAssignmentPattern(property.value) ? property.value.right : t.unaryExpression('void', t.numericLiteral(0));
                declarations.push(t.variableDeclarator(t.cloneNode(target), t.cloneNode(value, true)));
              }
            } else if (param && t.isIdentifier(param)) {
              declarations.push(t.variableDeclarator(t.cloneNode(param), t.objectExpression([...props].map(([key, value]) => t.objectProperty(t.stringLiteral(key), value)))));
            } else if (param) return;
            const body = t.cloneNode(fn.body, true);
            if (declarations.length) body.body.unshift(t.variableDeclaration('const', declarations));
            root.get('body').replaceWith(body);
            binding.path.remove();
            path.scope.crawl(); changed = true;
          }, exit(path: NodePath<BabelTypes.Program>) {
            path.scope.crawl();
            path.traverse({
              VariableDeclarator(variable: NodePath<BabelTypes.VariableDeclarator>) {
                if (!t.isIdentifier(variable.node.id)) return;
                const binding = variable.scope.getBinding(variable.node.id.name);
                const init = variable.get('init');
                if (binding?.constant && !binding.referenced && (pureRecipeValue(init) || init.evaluate().confident)) {
                  variable.remove(); changed = true;
                }
              },
              FunctionDeclaration(fn: NodePath<BabelTypes.FunctionDeclaration>) {
                const binding = fn.node.id ? fn.scope.parent?.getBinding(fn.node.id.name) : undefined;
                if (binding && !binding.referenced) { fn.remove(); changed = true; }
              },
              ImportDeclaration(declaration: NodePath<BabelTypes.ImportDeclaration>) {
                if (!declaration.node.specifiers.length) return;
                for (const specifier of declaration.get('specifiers')) {
                  if (!specifier.scope.getBinding(specifier.node.local.name)?.referenced) { specifier.remove(); changed = true; }
                }
                if (!declaration.node.specifiers.length && sideEffectFreeImport(declaration.node.source.value)) declaration.remove();
              },
            });
          } },
          ReferencedIdentifier(path) {
            const binding = path.scope.getBinding(path.node.name);
            if (!binding?.constant || !binding.path.isVariableDeclarator()) return;
            const init = binding.path.get('init');
            if (path.isJSXIdentifier()) {
              if (init.isIdentifier() && init.node.name !== path.node.name) replace(path, t.jsxIdentifier(init.node.name));
              return;
            }
            const result = scalar(init);
            if (result.confident) replace(path, t.valueToNode(result.value));
          },
          MemberExpression: { exit(path: NodePath<BabelTypes.MemberExpression>) {
            if (path.parentPath.isCallExpression() && path.parentPath.node.callee === path.node) return;
            const object = path.get('object').resolve();
            if (!object.isObjectExpression() || !object.isPure()) return;
            const owner = object.parentPath;
            if (owner?.isVariableDeclarator() && t.isIdentifier(owner.node.id)) {
              const binding = owner.scope.getBinding(owner.node.id.name);
              if (!binding?.constant || binding.referencePaths.some(reference => {
                let member: NodePath | null = reference.parentPath;
                if (!member?.isMemberExpression() || member.node.object !== reference.node) return true;
                while (member.parentPath?.isMemberExpression() && member.parentPath.node.object === member.node) member = member.parentPath;
                const parent = member.parentPath;
                return (parent?.isAssignmentExpression() && parent.node.left === member.node) || parent?.isUpdateExpression() || parent?.isUnaryExpression({ operator: 'delete' }) || (parent?.isCallExpression() && parent.node.callee === member.node);
              })) return;
            }
            const key = path.node.computed ? scalar(path.get('property')) : { confident: true, value: t.isIdentifier(path.node.property) ? path.node.property.name : undefined };
            if (!key.confident || key.value === '__proto__') return;
            const properties = object.node.properties;
            if (properties.some(p => !t.isObjectProperty(p) || p.computed)) return;
            const property = properties.findLast((p): p is BabelTypes.ObjectProperty => t.isObjectProperty(p) && (t.isIdentifier(p.key) ? p.key.name : t.isStringLiteral(p.key) || t.isNumericLiteral(p.key) ? p.key.value : undefined) === key.value);
            if (property) replace(path, property.value);
          } },
          Expression: { exit(path: NodePath<BabelTypes.Expression>) {
            if (path.isIdentifier() || path.isLiteral() || path.isJSX() || path.isFunction() || path.isObjectExpression() || path.isArrayExpression()) return;
            const result = scalar(path);
            if (result.confident) replace(path, t.valueToNode(result.value));
          } },
          ConditionalExpression: { exit(path: NodePath<BabelTypes.ConditionalExpression>) {
            const result = scalar(path.get('test'));
            if (result.confident) replace(path, result.value ? path.node.consequent : path.node.alternate);
          } },
          LogicalExpression: { exit(path: NodePath<BabelTypes.LogicalExpression>) {
            const first = path.get('left');
            if (path.node.operator === '??' && first.isIdentifier() && first.scope.getBinding(first.node.name)?.constant && first.resolve().isFunctionDeclaration()) {
              replace(path, first.node); return;
            }
            const result = scalar(first);
            if (!result.confident) return;
            const left = path.node.operator === '&&' ? !result.value : path.node.operator === '||' ? !!result.value : result.value != null;
            replace(path, left ? path.node.left : path.node.right);
          } },
          BlockStatement: { exit(path: NodePath<BabelTypes.BlockStatement>) {
            const statements = path.get('body');
            const exit = statements.findIndex(statement => exitsBlock(statement.node));
            if (exit < 0) return;
            for (const statement of statements.slice(exit + 1)) {
              if (!statement.isReturnStatement() && !statement.isThrowStatement()) continue;
              statement.remove(); changed = true;
            }
          } },
          IfStatement: { exit(path: NodePath<BabelTypes.IfStatement>) {
            const result = scalar(path.get('test'));
            if (!result.confident) return;
            const branch = result.value ? path.node.consequent : path.node.alternate;
            if (branch) replace(path, branch);
            else { path.remove(); changed = true; }
          } },
        };
        return { visitor };
      }],
    })!.code!;
  } while (changed);
  return code;
}

// Styles belong to the recipe only when its reachable code can use the selector.
export function focusDocExampleCss(css: string | undefined, code: string): string {
  if (!css) return '';
  const prefixes: Array<string | undefined> = [];
  const source = ts.createSourceFile('example.jsx', code, ts.ScriptTarget.Latest, true, ts.ScriptKind.JSX);
  function visit(node: ts.Node) {
    if (ts.isTemplateExpression(node) && node.head.text) prefixes.push(node.head.text.trim().split(/\s+/).at(-1));
    if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken && ts.isStringLiteral(node.left)) prefixes.push(node.left.text.trim().split(/\s+/).at(-1));
    ts.forEachChild(node, visit);
  }
  visit(source);
  const present = (name: string) => ['dark', 'light'].includes(name) || name.startsWith('ui-') || code.includes(name) || prefixes.some(prefix => prefix && name.startsWith(prefix));
  function possible(node: cssTree.CssNode): boolean {
    if (node.type === 'ClassSelector') return present(cssTree.ident.decode(node.name));
    if (node.type === 'PseudoClassSelector' && node.name === 'not') return true;
    if (node.type === 'PseudoClassSelector' && ['is', 'where', 'has'].includes(node.name))
      return !node.children || node.children.toArray().some(possible);
    if (!('children' in node) || !node.children) return true;
    const children = node.children.toArray();
    return node.type === 'SelectorList' ? children.some(possible) : children.every(possible);
  }
  const root = postcss.parse(css);
  root.walkRules(rule => {
    if (rule.parent?.type === 'atrule' && /keyframes$/i.test(rule.parent.name)) return;
    const selectors = rule.selectors.filter(selector => possible(cssTree.parse(selector, { context: 'selector' })));
    if (selectors.length) rule.selectors = selectors;
    else rule.remove();
  });
  root.walkAtRules(rule => { if (rule.nodes && !rule.nodes.length) rule.remove(); });
  return root.nodes.some(node => node.type !== 'comment') ? root.toString().trim() + '\n' : '';
}
