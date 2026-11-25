#!/usr/bin/env node
import { readFile, stat } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import postcss from "postcss";
import { styleClosure } from "./check-style-loading.mts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
type StyleRef = string | { path?: string | null; source?: string | null; owner?: string | null };
type ComponentRecord = { name?: string; source?: string; styles?: StyleRef[] };
type ComponentManifest = { components: ComponentRecord[] };
type CssRule = { selector: string; line: number };
type TokenReference = { name: string; fallback: boolean; property: string; optionalAlias: boolean };
type RootEntry = { stylePath: string; line: number };
type CssOptions = {
  root?: string; manifestPath?: string; aggregateStyles?: string[]; canonicalStyles?: Array<string | { path: string }>;
  sharedRootSelectors?: Set<string>; sharedStyles?: string[]; themeStyles?: string[]; typesetStyle?: string;
  typesetAliases?: RegExp[]; dynamicTokenPatterns?: RegExp[]; requireTypeset?: boolean;
};
const errorMessage = (error: unknown): string => (error as Error).message;

// These are the only aggregate rules that are currently deliberate bridges.
// Keep this list small and explicit: adding a component root here hides the
// very class of regression this check is intended to catch.
export const DEFAULT_SHARED_ROOT_SELECTORS = new Set([
  ".ui-button",
]);

// These two names are existing public runtime slots, not docs fixtures.
const PUBLIC_DEMO_CLASSES = new Set(["ui-demo", "ui-snippet-preview-demo"]);
export function exampleSelectors(source: string): string[] {
  const selectors: string[] = [];
  postcss.parse(source).walkRules(rule => {
    const classes = rule.selector.match(/\.[a-zA-Z_][\w-]*/g) ?? [];
    if (classes.some(token => {
      const name = token.slice(1);
      return !PUBLIC_DEMO_CLASSES.has(name) && (name.startsWith("web-") || name === "chart-example" || (name.startsWith("ui-") && /(?:^|-)(?:demo|thumbnail)(?:-|$)/.test(name)));
    })) selectors.push(rule.selector);
  });
  return selectors;
}

const DEFAULT_DYNAMIC_TOKEN_PATTERNS = [
  // Installed Base UI Positioner/Popup geometry and TabsIndicatorCssVars.
  /^(?:anchor-width|available-width|available-height|transform-origin)$/,
  /^(?:positioner|popup)-(?:width|height)$/,
  /^active-tab-(?:left|top|width|height)$/,
  // Chart's measured arrow coordinates: chart.tsx setToken().
  /^ui-chart-arrow-(?:x|y)$/,
];

const DEFAULT_TYPESET_ALIASES = [
  /--ghost-/,
  /--g-/,
  /\.prose\b/,
  /\bghost-typeset\b/,
];

function withoutComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, " "));
}

function splitSelectors(source: string): string[] {
  const selectors: string[] = [];
  let current = "";
  let parens = 0;
  let brackets = 0;
  let quote: string | null = null;
  for (const char of source) {
    if (quote) {
      current += char;
      if (char === quote) quote = null;
      continue;
    }
    if (char === "\"" || char === "'") {
      quote = char;
      current += char;
    } else if (char === "(") {
      parens += 1;
      current += char;
    } else if (char === ")") {
      parens = Math.max(0, parens - 1);
      current += char;
    } else if (char === "[") {
      brackets += 1;
      current += char;
    } else if (char === "]") {
      brackets = Math.max(0, brackets - 1);
      current += char;
    } else if (char === "," && parens === 0 && brackets === 0) {
      if (current.trim()) selectors.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  if (current.trim()) selectors.push(current.trim());
  return selectors;
}

export function normalizeSelector(selector: string): string {
  return selector.replace(/\s+/g, " ").trim();
}

/**
 * Extract CSS rules without a CSS dependency. This deliberately keeps nested
 * rules inside @media/@supports blocks, while ignoring at-rule preludes and
 * keyframe declarations. It is enough for ownership checks and remains safe
 * for malformed CSS: an unterminated block is still scanned up to EOF.
 */
export function extractCssRules(source: string): CssRule[] {
  const css = withoutComments(source);
  const rules: CssRule[] = [];
  let segmentStart = 0;
  const stack: string[] = [];
  for (let index = 0; index < css.length; index += 1) {
    const char = css[index];
    if (char === "{") {
      const prelude = css.slice(segmentStart, index).trim();
      if (prelude && !prelude.startsWith("@")) {
        for (const selector of splitSelectors(prelude)) {
          const normalized = normalizeSelector(selector);
          if (normalized && !normalized.startsWith("@")) {
            rules.push({ selector: normalized, line: css.slice(0, index).split("\n").length });
          }
        }
      }
      stack.push(prelude);
      segmentStart = index + 1;
    } else if (char === ";" && stack.length === 0) {
      // Keep @import/@charset statements out of the first selector prelude.
      segmentStart = index + 1;
    } else if (char === "}") {
      stack.pop();
      segmentStart = index + 1;
    }
  }
  return rules;
}

function isSimpleRootSelector(selector: string): boolean {
  // A root is intentionally narrow. Descendant and sibling rules are not
  // ownership collisions; only a selector that can style the component's
  // outer node is compared across files.
  if (!selector || /[\s>+~]/.test(selector)) return false;
  if (/^[.#][\w-]+(?:[:\[][^\s]*)?$/.test(selector)) return true;
  return /^\[[^\]]+\](?:[:.][^\s]*)?$/.test(selector);
}

function rootSelectors(rules: CssRule[]): CssRule[] {
  return rules.filter((rule) => isSimpleRootSelector(rule.selector));
}

function keyframeNames(source: string): string[] {
  return [...withoutComments(source).matchAll(/@(?:-webkit-)?keyframes\s+([\w-]+)/g)].map((match) => match[1]);
}

function customProperties(source: string): Set<string> {
  return new Set([...withoutComments(source).matchAll(/--([\w-]+)["']?\s*:/g)].map((match) => match[1]));
}

function referencedProperties(source: string): TokenReference[] {
  const references: Array<Omit<TokenReference, "optionalAlias">> = [];
  postcss.parse(source).walkDecls(decl => {
    for (const match of decl.value.matchAll(/var\(\s*--([\w-]+)\s*(,?)/g)) {
      references.push({ name: match[1], fallback: match[2] === ",", property: decl.prop });
    }
  });
  const guarded = new Set(references.filter(ref => ref.fallback).map(ref => ref.name));
  for (const ref of references) if (!ref.fallback) guarded.delete(ref.name);
  return references.map(ref => ({ ...ref, optionalAlias: ref.property.startsWith("--") && guarded.has(ref.property.slice(2)) }));
}

function propertyIsAllowed(name: string, patterns: RegExp[]): boolean {
  return patterns.some((pattern) => pattern.test(name));
}

function readStyleRef(ref: StyleRef): { path: string | null | undefined; owner: string | null } {
  if (typeof ref === "string") return { path: ref, owner: null };
  if (ref && typeof ref === "object") return { path: ref.path ?? ref.source, owner: ref.owner ?? null };
  return { path: null, owner: null };
}

async function fileExists(file: string): Promise<boolean> {
  try {
    return (await stat(file)).isFile();
  } catch {
    return false;
  }
}

async function readJson(file: string): Promise<unknown> {
  return JSON.parse(await readFile(file, "utf8"));
}

async function readText(root: string, relativePath: string | undefined, errors: string[], label: string): Promise<string | null> {
  if (!relativePath) {
    errors.push(`${label}: missing path`);
    return null;
  }
  const file = join(root, relativePath);
  try {
    return await readFile(file, "utf8");
  } catch (error) {
    errors.push(`${label}: cannot read ${relativePath}: ${errorMessage(error)}`);
    return null;
  }
}

function addRoot(map: Map<string, RootEntry[]>, selector: string, entry: RootEntry): void {
  if (!map.has(selector)) map.set(selector, []);
  map.get(selector)!.push(entry);
}

/**
 * Check canonical component CSS ownership, aggregate collisions, theme token
 * references, and the Typeset public alias boundary. The result is an array
 * instead of an exception so callers can compose it with existing gates.
 */
export async function checkComponentCssIntegrity({
  root = ROOT,
  manifestPath = "src/components/ui/component-manifest.json",
  aggregateStyles = ["src/components/ui/components.css"],
  canonicalStyles,
  sharedRootSelectors = DEFAULT_SHARED_ROOT_SELECTORS,
  sharedStyles = [],
  themeStyles = ["design-system/tokens.css"],
  typesetStyle = "design-system/typeset.css",
  typesetAliases = DEFAULT_TYPESET_ALIASES,
  dynamicTokenPatterns = DEFAULT_DYNAMIC_TOKEN_PATTERNS,
  requireTypeset = true,
}: CssOptions = {}): Promise<string[]> {
  const errors: string[] = [];
  const sharedRoots = new Set(sharedRootSelectors);
  const manifest = await readText(root, manifestPath, errors, "component manifest");
  if (!manifest) return errors;

  let parsed: ComponentManifest;
  try {
    parsed = JSON.parse(manifest) as ComponentManifest;
  } catch (error) {
    errors.push(`component manifest: invalid JSON: ${errorMessage(error)}`);
    return errors;
  }
  if (!Array.isArray(parsed.components)) {
    errors.push("component manifest: components must be an array");
    return errors;
  }

  const ownerByStyle = new Map<string, Set<string>>();
  for (const component of parsed.components) {
    for (const ref of component.styles ?? []) {
      const { path, owner } = readStyleRef(ref);
      if (!path) {
        errors.push(`${component.name ?? "component"}: style entry is missing a path`);
        continue;
      }
      const resolvedOwner = owner || component.name;
      if (!resolvedOwner) errors.push(`missing owner for canonical style ${path}`);
      if (!ownerByStyle.has(path)) ownerByStyle.set(path, new Set());
      if (resolvedOwner) ownerByStyle.get(path)!.add(resolvedOwner);
    }
  }

  const paths = canonicalStyles
    ? canonicalStyles.map((entry) => typeof entry === "string" ? entry : entry.path).filter((path): path is string => Boolean(path))
    : [...ownerByStyle.keys()];
  const rootsBySelector = new Map<string, RootEntry[]>();
  const keyframesByName = new Map<string, string[]>();
  const declaredThemeTokens = new Set<string>();

  for (const themePath of themeStyles) {
    const source = await readText(root, themePath, errors, "theme source");
    if (source) {
      for (const name of customProperties(source)) declaredThemeTokens.add(name);
      for (const alias of [ /--ghost-/, /--g-/ ]) {
        if (alias.test(source)) errors.push(`theme token drift: ${themePath} contains legacy alias ${alias}`);
      }
    }
  }

  const sourceTokensByStyle = new Map<string | null | undefined, Set<string>>();
  const reachableStyles = new Set([...paths, ...themeStyles, ...aggregateStyles]);
  for (const component of parsed.components) {
    if (!component.source) continue;
    const closure = await styleClosure(component.source, { root });
    for (const style of closure.styles) reachableStyles.add(style);
    const provided = new Set<string>();
    for (const file of closure.files) {
      try { for (const name of customProperties(await readFile(join(root, file), "utf8"))) provided.add(name); } catch {}
    }
    for (const ref of component.styles ?? []) {
      const { path: style } = readStyleRef(ref);
      if (!sourceTokensByStyle.has(style)) sourceTokensByStyle.set(style, new Set());
      for (const name of provided) sourceTokensByStyle.get(style)!.add(name);
    }
  }

  for (const style of reachableStyles) {
    if (!(await fileExists(join(root, style)))) continue; // Missing owners are reported below.
    for (const selector of exampleSelectors(await readFile(join(root, style), "utf8"))) {
      errors.push(`example CSS in reusable stylesheet: ${style} ${selector}`);
    }
  }

  const sharedStyleSet = new Set(sharedStyles);
  for (const stylePath of paths) {
    const owners = ownerByStyle.get(stylePath);
    if (!owners || owners.size === 0) {
      errors.push(`missing owner for canonical style ${stylePath}`);
    }
    if (!(await fileExists(join(root, stylePath)))) {
      errors.push(`canonical style is missing: ${stylePath}`);
      continue;
    }
    const source = await readFile(join(root, stylePath), "utf8");
    postcss.parse(source).walkRules(rule => {
      if (!splitSelectors(rule.selector).some(selector => /(?:^|[\s>+~])svg(?:\.[\w-]+)?$/.test(selector))) return;
      rule.walkDecls("stroke-width", decl => {
        if (!/^var\(\s*--icon-stroke\s*\)$/.test(decl.value.trim())) {
          errors.push(`theme icon drift: ${stylePath} ${rule.selector} must use var(--icon-stroke)`);
        }
      });
    });
    const rules = extractCssRules(source);
    const roots = rootSelectors(rules);
    for (const rootRule of roots) {
      addRoot(rootsBySelector, rootRule.selector, { stylePath, line: rootRule.line });
    }

    const localTokens = new Set([...customProperties(source), ...(sourceTokensByStyle.get(stylePath) ?? [])]);
    for (const { name, fallback, optionalAlias } of referencedProperties(source)) {
      if (/^(?:ghost|g)-/.test(name)) {
        errors.push(`theme token drift: ${stylePath} references legacy token --${name}`);
      } else if (!declaredThemeTokens.has(name) && !localTokens.has(name) && !fallback && !optionalAlias && !propertyIsAllowed(name, dynamicTokenPatterns)) {
        errors.push(`theme token drift: ${stylePath} references undeclared token --${name}`);
      }
    }
    for (const name of keyframeNames(source)) {
      if (!keyframesByName.has(name)) keyframesByName.set(name, []);
      keyframesByName.get(name)!.push(stylePath);
    }
  }

  for (const [name, styles] of keyframesByName) {
    const distinctStyles = [...new Set(styles)];
    if (distinctStyles.length > 1) errors.push(`canonical CSS keyframe collision: ${name} is declared by ${distinctStyles.join(", ")}`);
  }

  for (const [selector, entries] of rootsBySelector) {
    const distinctStyles = [...new Set(entries.map((entry) => entry.stylePath))];
    if (distinctStyles.length > 1 && !sharedRoots.has(selector) && !distinctStyles.every((path) => sharedStyleSet.has(path))) {
      errors.push(`canonical CSS root selector collision: ${selector} is owned by ${distinctStyles.join(", ")}`);
    }
  }

  for (const aggregatePath of aggregateStyles) {
    const source = await readText(root, aggregatePath, errors, "aggregate style");
    if (!source) continue;
    for (const rule of extractCssRules(source)) {
      if (!isSimpleRootSelector(rule.selector)) continue;
      const owners = rootsBySelector.get(rule.selector);
      if (!owners || sharedRoots.has(rule.selector)) continue;
      const ownerPaths = [...new Set(owners.map((entry) => entry.stylePath))];
      errors.push(`aggregate CSS root selector collision: ${aggregatePath}:${rule.line} duplicates ${rule.selector} owned by ${ownerPaths.join(", ")}`);
    }
  }

  if (requireTypeset) {
    const source = await readText(root, typesetStyle, errors, "Typeset source");
    if (source) {
      for (const alias of typesetAliases) {
        if (alias.test(source)) errors.push(`Typeset alias drift: ${typesetStyle} contains legacy alias ${alias}`);
      }
      for (const token of ["--typeset-size", "--typeset-leading", "--typeset-flow"]) {
        if (!source.includes(token)) errors.push(`Typeset source is missing ${token}`);
      }
    }
  }

  return errors;
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  const errors = await checkComponentCssIntegrity();
  if (errors.length > 0) {
    console.error(`Component CSS integrity: FAIL (${errors.length} finding${errors.length === 1 ? "" : "s"})`);
    for (const error of errors) console.error(`- ${error}`);
    process.exitCode = 1;
  } else {
    console.log("Component CSS integrity: PASS");
  }
}
