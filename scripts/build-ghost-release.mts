#!/usr/bin/env node
// Ghost registry release artifact builder.
//
// Reads the studio-generated index at design/ghost-ui/public/r/registry.json
// (owned by scripts/build-ghost-registry.mts) and emits a clean
// source-distribution artifact under dist/registry/r. This module never
// writes to the studio output and never deletes output trees blindly.
//
// Importing this module performs no I/O; all filesystem work happens inside
// buildRelease() or the CLI entry below.
import { mkdir, readFile, writeFile, lstat, readdir } from "node:fs/promises";
import { resolve, dirname, join, relative, posix } from "node:path";
import { pathToFileURL } from "node:url";
import { createRequire } from "node:module";
import postcss from "postcss";
import type * as TokenSource from "./ui-token-source.mts";
import type * as ThemeSource from "./ui-theme-source.mts";

type RegistryFile = {path:string;type:string;target:string;content:string};
type RegistryItem = {$schema?:string;name:string;type:string;title:string;description:string;files:RegistryFile[];dependencies?:string[];devDependencies?:string[];registryDependencies?:string[];cssVars?:unknown};
type RegistryIndex = {$schema:string;name:string;items:RegistryItem[]};
type TypeScriptApi = typeof import("typescript");
type ExtractImportOptions = {filename?:string;ts?:TypeScriptApi;runtimeOnly?:boolean};
type ImportGuardOptions = {sourcePath?:string};
type ValidateIndexOptions = {allowedDepNames?:Set<string>;ts?:TypeScriptApi};
type ReleaseOptions = {repoRoot?:string;origin?:string;inputFile?:string;outDir?:string;allowedDepNames?:Set<string>|string[];ts?:TypeScriptApi};
type CliOptions = {help?:boolean;origin?:string;input?:string;out?:string;root?:string};
type Contamination = "design HTML"|"screenshot/media asset"|"Agentation toolbar"|"legacy Kumo asset"|"docs module"|"private note"|"unknown registry file"|"unexpected file";

const { generateGhostTokenSource } = createRequire(import.meta.url)("./ui-token-source.mts") as Pick<typeof TokenSource,"generateGhostTokenSource">;
const { assertGeneratedThemeFresh } = createRequire(import.meta.url)("./ui-theme-source.mts") as Pick<typeof ThemeSource,"assertGeneratedThemeFresh">;
const generateGhostTypesetSource = (repoRoot:string):Promise<string> => readFile(join(repoRoot, "design-system/typeset.css"), "utf8");

const REPO_ROOT = resolve(import.meta.dirname, "..");
const DEFAULT_INPUT = join(REPO_ROOT, "design/ghost-ui/public/r/registry.json");
const DEFAULT_OUT_DIR = join(REPO_ROOT, "dist/registry/r");
const SOURCE_PREFIX = "src/components/ui/";
const TARGET_PREFIX = "@ui/";
const UI_SOURCE_PREFIX = "src/components/ui/";
const UI_TARGET_PREFIX = "@ui/";
const ITEM_NAME_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const BASENAME_RE = /^[A-Za-z0-9][A-Za-z0-9._-]*\.(tsx|ts|css)$/;
const RELATIVE_OK_RE = /^\.\/[A-Za-z0-9][A-Za-z0-9._-]*(\.(tsx|ts|jsx|js|css))?$/;
const INTERNAL_SOURCES = new Set(["src/components/ui/internal/responsive-overlay.tsx","src/components/ui/internal/chart-mark.ts","src/components/ui/internal/chart-emphasis.ts","src/components/ui/internal/chart-tooltip.ts","src/components/ui/internal/chart-label-contrast.ts","src/components/ui/internal/popover-arrow.tsx","src/components/ui/internal/astroid.tsx", "src/components/ui/internal/label-presentation.ts", "src/components/ui/internal/progress-sector.ts", "src/components/ui/internal/selection-group.tsx", "src/components/ui/internal/tag-input-policy.ts", "src/components/ui/internal/input-appearance.tsx", "src/components/ui/internal/drag-drop.tsx", "src/components/ui/internal/textarea-control.tsx"]);
const INTERNAL_IMPORT_RE = /^\.\/internal\/(?:label-presentation|progress-sector|selection-group|tag-input-policy|input-appearance|drag-drop|chart-mark|chart-emphasis|chart-tooltip|chart-label-contrast|popover-arrow|astroid|textarea-control|responsive-overlay)(?:\.(?:tsx|ts|js))?$/;
const SELECTION_SIBLING_RE = /^\.\.\/(?:checkbox|checkbox-group|radio-group)$/;
const TEXTAREA_CONTROL_PARENT_IMPORTS = new Set(["../foundation.css", "../textarea.css", "../tooltip", "../validation-tooltip-internal"]);
const SHARED_TOKEN_ITEM = "ghost-tokens";
const SHARED_THEME_ITEM = "ghost-theme";
const SHARED_TYPESET_ITEM = "ghost-typeset";
const UTILITY_ITEMS = new Set(["utils", "base-styled", "chat-model", "chat-input-policy", "message-parts", "snippet-copy", "chat-adapter-tanstack", "chat-adapter-ai-sdk", "selection-group-internal", "input-appearance-internal", "emoji-icon-picker-core", "emoji-icon-picker-react", "emoji-icon-picker-adapters", "emoji-icon-picker-accent", "emoji-icon-picker-data", "emoji-icon-picker-provider", "emoji-icon-picker-lucide"]);
const ADAPTER_SOURCES = new Set(["src/lib/chat-adapters/tanstack.ts", "src/lib/chat-adapters/ai-sdk.ts", "src/lib/chat-adapters/shared.ts"]);
for (const name of ["normalize", "ag-ui", "langchain", "eve"]) ADAPTER_SOURCES.add(`src/lib/chat-adapters/${name}.ts`);
for (const name of ["chat-normalizers", "chat-adapter-ag-ui", "chat-adapter-langchain", "chat-adapter-eve"]) UTILITY_ITEMS.add(name);
const LIBRARY_SOURCES = new Set(["emoji-icon-picker", "emoji-icon-picker-defaults", "emoji-icon-picker-adapters", "emoji-icon-picker-accent", "emoji-icon-picker-data", "use-native-resize"].map(name => `src/lib/${name}.ts`));
LIBRARY_SOURCES.add("src/lib/chat-runtime.ts");
LIBRARY_SOURCES.add("src/lib/chat-runtime-react.tsx");
UTILITY_ITEMS.add("chat-runtime");
UTILITY_ITEMS.add("chat-runtime-react");
UTILITY_ITEMS.add("graph-model");
const SHARED_TOKEN_PATH = `src/components/ui/tokens.css`;
const SHARED_TOKEN_TARGET = `@ui/tokens.css`;

export const FORBIDDEN_IMPORT_SUBSTRINGS = [
  "agentation",
  "kumo",
  "@cloudflare/",
  "wrangler",
  "design",
  "docs",
  "route",
];

const LOCALHOST_NAMES = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

// --- Pure helpers (no I/O) ---

export function normalizeOrigin(raw:unknown):string {
  if (typeof raw !== "string" || raw.trim() === "") {
    throw new Error("Release origin is required: pass --origin https://example.com");
  }
  const trimmed = raw.trim();
  let url;
  try {
    url = new URL(trimmed);
  } catch {
    throw new Error(`Invalid --origin URL: ${trimmed}`);
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error(`Invalid --origin protocol: ${url.protocol} (expected https:, or http: for localhost only)`);
  }
  if (url.protocol === "http:" && !LOCALHOST_NAMES.has(url.hostname)) {
    throw new Error("Invalid --origin: http: is only allowed for localhost, 127.0.0.1, or [::1]");
  }
  if (url.username !== "" || url.password !== "") {
    throw new Error("Invalid --origin: must not include credentials");
  }
  if (url.search !== "") {
    throw new Error("Invalid --origin: must not include a query string");
  }
  if (url.hash !== "") {
    throw new Error("Invalid --origin: must not include a hash");
  }
  if (url.pathname !== "/") {
    throw new Error('Invalid --origin: must not include a path (expected "/" only)');
  }
  return `${url.protocol}//${url.host}`;
}

export function validateItemName(name:unknown, seen?:Set<string>):string {
  if (typeof name !== "string" || name.length === 0 || name.length > 64 || !ITEM_NAME_RE.test(name)) {
    throw new Error(`Invalid registry item name: ${JSON.stringify(name)}`);
  }
  if (seen) {
    if (seen.has(name)) throw new Error(`Duplicate registry item name: ${name}`);
    seen.add(name);
  }
  return name;
}

export function validateSourcePath(filePath:unknown):string {
  if (typeof filePath !== "string" || filePath === "") {
    throw new Error(`Invalid source path: ${JSON.stringify(filePath)}`);
  }
  if (filePath.includes("\\")) {
    throw new Error(`Unsafe source path (backslash): ${filePath}`);
  }
  if (ADAPTER_SOURCES.has(filePath) || LIBRARY_SOURCES.has(filePath)) return posix.basename(filePath);
  if (INTERNAL_SOURCES.has(filePath)) return filePath.slice(SOURCE_PREFIX.length);
  const sourcePrefix = filePath === "src/lib/utils.ts" ? "src/lib/" : filePath.startsWith(UI_SOURCE_PREFIX) ? UI_SOURCE_PREFIX : SOURCE_PREFIX;
  if (filePath !== "src/lib/utils.ts" && !filePath.startsWith(sourcePrefix)) {
    throw new Error(`Foreign local path: ${filePath} (expected ${SOURCE_PREFIX}... or ${UI_SOURCE_PREFIX}...)`);
  }
  const rest = filePath.slice(sourcePrefix.length);
  if (rest === "" || rest.includes("/")) {
    throw new Error(`Unsafe source path (subdirectory or empty): ${filePath}`);
  }
  if (rest === "." || rest === ".." || rest.includes("..")) {
    throw new Error(`Path traversal rejected: ${filePath}`);
  }
  if (!BASENAME_RE.test(rest)) {
    throw new Error(`Unsafe source path: ${filePath}`);
  }
  return rest;
}

export function validateTarget(target:unknown, basename:string, sourcePath = `${SOURCE_PREFIX}${basename}`):unknown {
  if (sourcePath === "src/lib/utils.ts") {
    if (target !== "@lib/utils.ts") throw new Error(`Foreign target: ${JSON.stringify(target)} (expected @lib/utils.ts)`);
    return target;
  }
  if (ADAPTER_SOURCES.has(sourcePath)) {
    const expected = `@lib/chat-adapters/${posix.basename(sourcePath)}`;
    if (target !== expected) throw new Error(`Foreign target: ${JSON.stringify(target)} (expected ${JSON.stringify(expected)})`);
    return target;
  }
  if (LIBRARY_SOURCES.has(sourcePath)) {
    const expected = `@lib/${posix.basename(sourcePath)}`;
    if (target !== expected) throw new Error(`Foreign target: ${JSON.stringify(target)} (expected ${JSON.stringify(expected)})`);
    return target;
  }
  const targetPrefix = sourcePath.startsWith(UI_SOURCE_PREFIX) ? UI_TARGET_PREFIX : TARGET_PREFIX;
  const expected = `${targetPrefix}${basename}`;
  if (target !== expected) {
    throw new Error(`Foreign target: ${JSON.stringify(target)} (expected ${JSON.stringify(expected)})`);
  }
  return target;
}

// Extract literal module specifiers. With an optional TypeScript module
// (ts) the parse ignores comments; otherwise a conservative regex fallback
// is used. Non-literal computed imports (import(expr)) are not resolvable
// statically and are out of scope by design.
// runtimeOnly follows this repo's verbatimModuleSyntax:false contract and excludes
// erased type edges; the default retains declaration dependencies.
export function extractImports(content:unknown, options:ExtractImportOptions = {}):string[] {
  if (typeof content !== "string") return [];
  const { filename = "file.tsx", ts, runtimeOnly = false } = options;
  const isCss = typeof filename === "string" && filename.endsWith(".css");
  if (runtimeOnly && !ts && !isCss) throw new Error("runtimeOnly import analysis requires TypeScript");
  if (ts && !isCss) {
    try {
      const sf = ts.createSourceFile(filename, content, ts.ScriptTarget.Latest, true);
      const out:string[] = [];
      const visit = (node:import("typescript").Node):void => {
        if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
          if (runtimeOnly) {
            if (ts.isImportDeclaration(node)) {
              const clause = node.importClause;
              if (clause?.isTypeOnly || (clause && !clause.name && clause.namedBindings && ts.isNamedImports(clause.namedBindings) && clause.namedBindings.elements.length > 0 && clause.namedBindings.elements.every(element => element.isTypeOnly))) return;
            } else if (node.isTypeOnly || (node.exportClause && ts.isNamedExports(node.exportClause) && node.exportClause.elements.length > 0 && node.exportClause.elements.every(element => element.isTypeOnly))) return;
          }
          const ms = node.moduleSpecifier;
          if (ms && ts.isStringLiteralLike(ms)) out.push(ms.text);
        } else if (ts.isImportEqualsDeclaration(node)) {
          if ((!runtimeOnly || !node.isTypeOnly) && ts.isExternalModuleReference(node.moduleReference) && node.moduleReference.expression && ts.isStringLiteralLike(node.moduleReference.expression)) out.push(node.moduleReference.expression.text);
        } else if (!runtimeOnly && ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument) && ts.isStringLiteralLike(node.argument.literal)) {
          out.push(node.argument.literal.text);
        } else if (ts.isCallExpression(node)) {
          const callee = node.expression;
          if (callee && callee.kind === ts.SyntaxKind.ImportKeyword) {
            const arg = node.arguments?.[0];
            if (arg && ts.isStringLiteralLike(arg)) out.push(arg.text);
          } else if (callee && ts.isIdentifier(callee) && callee.text === "require") {
            const arg = node.arguments?.[0];
            if (arg && ts.isStringLiteralLike(arg)) out.push(arg.text);
          }
        }
        ts.forEachChild(node, visit);
      };
      visit(sf);
      return [...new Set(out)];
    } catch (error) {
      if (runtimeOnly) throw error;
      // fall through to regex
    }
  }
  const found:string[] = [];
  if (isCss) {
    postcss.parse(content, { from: filename }).walkAtRules(/^import$/i, rule => {
      const match = rule.params.match(/^(?:url\(\s*)?["']([^"']+)["']/i) ?? rule.params.match(/^url\(\s*([^)"'\s;]+)/i);
      if (match) found.push(match[1]!);
    });
    return [...new Set(found)];
  }
  const patterns = [
    /(?:import|export)\s[^;]*?\bfrom\s*["']([^"']+)["']/g,
    /import\s*["']([^"']+)["']/g,
    /import\s*\(\s*["']([^"']+)["']\s*\)/g,
    /require\s*\(\s*["']([^"']+)["']\s*\)/g,
  ];
  for (const re of patterns) {
    let m;
    re.lastIndex = 0;
    while ((m = re.exec(content)) !== null) found.push(m[1]);
  }
  return [...new Set(found)];
}

export function findForbiddenImports(specifiers:unknown[], { sourcePath }:ImportGuardOptions = {}):{specifier:unknown;reason:string}[] {
  const hits = [];
  for (const spec of specifiers) {
    if (typeof spec !== "string" || spec === "") {
      hits.push({ specifier: spec, reason: "empty-import" });
      continue;
    }
    const lower = spec.toLowerCase();
    if (spec.startsWith(".")) {
      const selectionSibling = sourcePath === "src/components/ui/internal/selection-group.tsx" && SELECTION_SIBLING_RE.test(spec);
      const textareaControlParent = sourcePath === "src/components/ui/internal/textarea-control.tsx" && TEXTAREA_CONTROL_PARENT_IMPORTS.has(spec);
      const local = sourcePath && posix.normalize(posix.join(posix.dirname(sourcePath), spec));
      const librarySource = local && (LIBRARY_SOURCES.has(local) || LIBRARY_SOURCES.has(`${local}.ts`));
      if (!RELATIVE_OK_RE.test(spec) && !INTERNAL_IMPORT_RE.test(spec) && !selectionSibling && !textareaControlParent && !librarySource) {
        hits.push({ specifier: spec, reason: "foreign-local-path" });
        continue;
      }
      const bad = FORBIDDEN_IMPORT_SUBSTRINGS.find((s) => lower.includes(s));
      if (bad) hits.push({ specifier: spec, reason: `forbidden:${bad}` });
      continue;
    }
    if (spec === "@/lib/utils") continue;
    if (LIBRARY_SOURCES.has(`${spec.replace(/^@\//, "src/")}.ts`)) continue;
    if (((sourcePath !== undefined && ADAPTER_SOURCES.has(sourcePath)) || sourcePath === "src/lib/chat-runtime.ts") && spec === "@/components/ui/chat-model") continue;
    if (spec.startsWith("/") || spec.startsWith("@/") || spec.startsWith("~/")) {
      hits.push({ specifier: spec, reason: "foreign-local-path" });
      continue;
    }
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(spec)) {
      hits.push({ specifier: spec, reason: "remote-import" });
      continue;
    }
    const bad = FORBIDDEN_IMPORT_SUBSTRINGS.find((s) => lower.includes(s));
    if (bad) hits.push({ specifier: spec, reason: `forbidden:${bad}` });
  }
  return hits;
}

/** Adapter utilities may read type contracts, never import a runtime SDK. */
export function assertPureAdapterSource(content:string, sourcePath:string, ts?:TypeScriptApi):void {
  if (!ADAPTER_SOURCES.has(sourcePath)) return;
  if (!ts) throw new Error(`TypeScript parser required for pure adapter validation: ${sourcePath}`);
  const compiler = ts;
  const source = compiler.createSourceFile(sourcePath, content, compiler.ScriptTarget.Latest, true, compiler.ScriptKind.TS);
  function visit(node:import("typescript").Node):void {
    if (compiler.isImportDeclaration(node) || compiler.isExportDeclaration(node)) {
      const specifier = node.moduleSpecifier;
      const spec = specifier && compiler.isStringLiteralLike(specifier) ? specifier.text : undefined;
      // The native client bridge reuses Ghost's neutral store/command owner.
      if (sourcePath === "src/lib/chat-adapters/ag-ui.ts" && spec === "../chat-runtime") return;
      if (typeof spec === "string" && !spec.startsWith("./")) {
        const typeOnly = compiler.isImportDeclaration(node)
          ? node.importClause?.isTypeOnly || (node.importClause && !node.importClause.name && node.importClause.namedBindings && compiler.isNamedImports(node.importClause.namedBindings) && node.importClause.namedBindings.elements.length > 0 && node.importClause.namedBindings.elements.every(element => element.isTypeOnly))
          : node.isTypeOnly;
        if (!typeOnly) throw new Error(`Runtime import rejected in pure adapter ${sourcePath}: ${spec}`);
      }
    } else if (compiler.isCallExpression(node) && (node.expression.kind === compiler.SyntaxKind.ImportKeyword || (compiler.isIdentifier(node.expression) && ["require", "fetch"].includes(node.expression.text)))) {
      throw new Error(`Runtime loading/network rejected in pure adapter ${sourcePath}`);
    }
    compiler.forEachChild(node, visit);
  }
  visit(source);
}

export function validateDependencySpec(spec:unknown, allowedNames:Set<string>|string[]|undefined):{name:string;version:string} {
  if (typeof spec !== "string" || spec === "") {
    throw new Error(`Invalid registry dependency: ${JSON.stringify(spec)}`);
  }
  if (spec !== spec.trim() || /\s/.test(spec)) {
    throw new Error(`Invalid registry dependency (whitespace): ${JSON.stringify(spec)}`);
  }
  const idx = spec.lastIndexOf("@");
  if (idx <= 0) throw new Error(`Invalid registry dependency (missing version): ${spec}`);
  const name = spec.slice(0, idx);
  const version = spec.slice(idx + 1);
  if (name === "" || version === "") {
    throw new Error(`Invalid registry dependency: ${spec}`);
  }
  if (version.includes("/") || version.includes(":")) {
    throw new Error(`Invalid registry dependency version: ${spec}`);
  }
  const allowed:Set<string> = allowedNames instanceof Set ? allowedNames : new Set(allowedNames ?? []);
  if (!allowed.has(name)) {
    throw new Error(`Unknown registry dependency: ${spec} (package ${name} is not in package.json)`);
  }
  if (findForbiddenImports([name]).length) throw new Error(`Forbidden dependency: ${name}`);
  return { name, version };
}

export function resolveRegistryDependencies(deps:unknown, origin:unknown, knownNames:Set<string>|string[]|undefined):string[]|undefined {
  if (deps === undefined) return undefined;
  if (!Array.isArray(deps)) throw new Error("Invalid registryDependencies: expected an array");
  if (typeof origin !== "string" || !/^https?:\/\/[^/]+$/.test(origin)) {
    throw new Error(`Invalid origin for registryDependencies: ${JSON.stringify(origin)}`);
  }
  const known:Set<string> = knownNames instanceof Set ? knownNames : new Set(knownNames ?? []);
  const seen = new Set<string>();
  return deps.map((dep) => {
    if (typeof dep !== "string" || dep === "") {
      throw new Error(`Invalid registryDependency: ${JSON.stringify(dep)}`);
    }
    if (seen.has(dep)) throw new Error(`Duplicate registryDependency: ${dep}`);
    seen.add(dep);
    if (dep.includes("://")) {
      if (!dep.startsWith(`${origin}/r/`) || !dep.endsWith(".json")) {
        throw new Error(`Foreign registryDependency URL: ${dep} (expected ${origin}/r/<name>.json)`);
      }
      const inner = dep.slice(`${origin}/r/`.length, -".json".length);
      if (!ITEM_NAME_RE.test(inner) || !known.has(inner)) {
        throw new Error(`Unknown registryDependency reference: ${dep}`);
      }
      return dep;
    }
    if (!ITEM_NAME_RE.test(dep)) throw new Error(`Invalid registryDependency name: ${dep}`);
    if (!known.has(dep)) throw new Error(`Missing registryDependency reference: ${dep}`);
    return `${origin}/r/${dep}.json`;
  });
}

export function expectedArtifactFiles(index:RegistryIndex):string[] {
  const names = (index?.items ?? []).map((item) => item?.name).filter((n) => typeof n === "string");
  return [...names.map((n) => `r/${n}.json`), "r/registry.json"].sort();
}

export function findUnexpectedFiles(existingFiles:string[], expectedFiles:string[]):string[] {
  const expected = new Set(expectedFiles ?? []);
  return (existingFiles ?? []).filter((f) => !expected.has(f)).sort();
}

export function classifyContamination(relativePath:string):Contamination {
  const lower = String(relativePath).toLowerCase();
  if (/\.html?$/i.test(lower)) return "design HTML";
  if (/\.(png|jpe?g|gif|svg|webp|avif|ico|bmp|mp4|mov|webm)$/i.test(lower)) return "screenshot/media asset";
  if (lower.includes("agentation")) return "Agentation toolbar";
  if (lower.includes("kumo")) return "legacy Kumo asset";
  if (lower.endsWith(".md") || lower.includes("docs") || lower.includes("/doc/")) return "docs module";
  if (lower.includes("private") || lower.includes(".agents/") || lower.endsWith(".txt")) return "private note";
  if (lower.endsWith(".json")) return "unknown registry file";
  return "unexpected file";
}

export function validateThemeCssVars(cssVars:unknown, itemName:string):true {
  if (cssVars === null || typeof cssVars !== "object" || Array.isArray(cssVars)) {
    throw new Error(`Invalid cssVars for ${itemName}: expected an object with light/dark`);
  }
  for (const mode of ["light", "dark"]) {
    const scope:unknown = Reflect.get(cssVars, mode);
    if (scope === null || typeof scope !== "object" || Array.isArray(scope)) {
      throw new Error(`Invalid cssVars.${mode} for ${itemName}: expected an object of CSS custom properties`);
    }
    const keys = Object.keys(scope);
    if (keys.length === 0) {
      throw new Error(`Invalid cssVars.${mode} for ${itemName}: must not be empty`);
    }
    for (const key of keys) {
      if (!key.startsWith("--") || /\s/.test(key)) {
        throw new Error(`Invalid cssVars key for ${itemName}: ${JSON.stringify(key)} (expected --custom-property)`);
      }
      const value = Reflect.get(scope, key);
      if (typeof value !== "string" || value.trim() === "") {
        throw new Error(`Invalid cssVars value for ${itemName}: ${JSON.stringify(key)} must be a non-empty string`);
      }
    }
  }
  const extra = Object.keys(cssVars).filter((k) => k !== "light" && k !== "dark");
  if (extra.length > 0) {
    throw new Error(`Invalid cssVars for ${itemName}: unexpected scopes ${extra.join(", ")} (expected light/dark only)`);
  }
  return true;
}

export function assertContentFresh(entryContent:string, diskContent:string, label:string):true {
  if (entryContent !== diskContent) {
    throw new Error(
      `Stale generated content for ${label}: registry content does not match source on disk. Regenerate with ghost:registry before release.`,
    );
  }
  return true;
}

export function assertGeneratedTokenFresh(entryContent:string, repoRoot:string, label = SHARED_TOKEN_ITEM):true {
  const generated = generateGhostTokenSource(repoRoot);
  if (entryContent !== generated) {
    throw new Error(
      `Stale generated content for ${label}: shared token content does not match ui-token-source.cjs output. Regenerate with ghost:registry before release.`,
    );
  }
  return true;
}

export function validateRegistryIndex(index:RegistryIndex, options:ValidateIndexOptions = {}):{itemNames:string[];fileCount:number} {
  const { allowedDepNames, ts } = options;
  if (allowedDepNames === undefined) {
    throw new Error("validateRegistryIndex requires allowedDepNames (package.json dependency names)");
  }
  if (index === null || typeof index !== "object" || Array.isArray(index)) {
    throw new Error("Invalid registry index: expected an object");
  }
  if (typeof index.$schema !== "string" || index.$schema === "") {
    throw new Error("Invalid registry index: $schema must be a non-empty string");
  }
  if (index.name !== "ghost-ui") {
    throw new Error(`Invalid registry index name: ${JSON.stringify(index.name)} (expected "ghost-ui")`);
  }
  if (!Array.isArray(index.items) || index.items.length === 0) {
    throw new Error("Invalid registry index: items must be a non-empty array");
  }
  const seenNames = new Set<string>();
  for (let i = 0; i < index.items.length; i++) {
    const item = index.items[i];
    const where = `items[${i}]`;
    if (item === null || typeof item !== "object" || Array.isArray(item)) {
      throw new Error(`Invalid registry item at ${where}: expected an object`);
    }
    validateItemName(item.name, seenNames);
    const isSharedTokenItem = item.name === SHARED_TOKEN_ITEM;
    const isThemeItem = item.name === SHARED_THEME_ITEM;
    if (
      item.type !== "registry:ui" &&
      item.type !== "registry:block" &&
      !(UTILITY_ITEMS.has(item.name) && item.type === "registry:lib") &&
      !(item.name === "foundation" && item.type === "registry:style") &&
      !(isSharedTokenItem && item.type === "registry:file") &&
      !(isThemeItem && item.type === "registry:theme") &&
      !(item.name === SHARED_TYPESET_ITEM && item.type === "registry:style")
    ) {
      throw new Error(`Invalid item type for ${item.name}: ${JSON.stringify(item.type)}`);
    }
    if (item.type === "registry:theme" && !isThemeItem) {
      throw new Error(`Invalid theme item: ${JSON.stringify(item.name)} (only ${SHARED_THEME_ITEM} may use registry:theme)`);
    }
    if (isThemeItem && item.type !== "registry:theme") {
      throw new Error(`Invalid item type for ${SHARED_THEME_ITEM}: ${JSON.stringify(item.type)} (expected "registry:theme")`);
    }
    if (item.name === SHARED_TYPESET_ITEM && item.type !== "registry:style") {
      throw new Error(`Invalid item type for ${SHARED_TYPESET_ITEM}: ${JSON.stringify(item.type)} (expected "registry:style")`);
    }
    if (item.cssVars !== undefined && !isThemeItem) {
      throw new Error(`Invalid cssVars for ${item.name}: cssVars are only allowed on ${SHARED_THEME_ITEM}`);
    }
    if (typeof item.title !== "string" || item.title.trim() === "") {
      throw new Error(`Invalid title for ${item.name}`);
    }
    if (typeof item.description !== "string" || item.description.trim() === "") {
      throw new Error(`Invalid description for ${item.name}`);
    }
    if (!Array.isArray(item.files) || (item.files.length === 0 && !isThemeItem)) {
      throw new Error(`Invalid files for ${item.name}: expected a non-empty array`);
    }
    if (isThemeItem) {
      if (!Array.isArray(item.files) || item.files.length !== 0) {
        throw new Error(`${SHARED_THEME_ITEM} must be a metadata-only registry:theme item with no files`);
      }
      validateThemeCssVars(item.cssVars, item.name);
      if (!Array.isArray(item.registryDependencies) || !item.registryDependencies.includes(SHARED_TOKEN_ITEM)) {
        throw new Error(`${SHARED_THEME_ITEM} must depend on ${SHARED_TOKEN_ITEM}`);
      }
    }
    if (isSharedTokenItem) {
      if (item.type !== "registry:file" || item.files.length !== 1 || item.registryDependencies?.length) {
        throw new Error(`${SHARED_TOKEN_ITEM} must be the exact standalone registry:file shared token item`);
      }
      const [sharedFile] = item.files;
      if (sharedFile?.path !== SHARED_TOKEN_PATH || sharedFile?.target !== SHARED_TOKEN_TARGET || sharedFile?.type !== "registry:file") {
        throw new Error(`${SHARED_TOKEN_ITEM} must target ${SHARED_TOKEN_TARGET} from ${SHARED_TOKEN_PATH}`);
      }
    }
    for (const dep of item.dependencies ?? []) validateDependencySpec(dep, allowedDepNames);
    for (const dep of item.devDependencies ?? []) validateDependencySpec(dep, allowedDepNames);
    if (item.registryDependencies !== undefined) {
      if (!Array.isArray(item.registryDependencies)) {
        throw new Error(`Invalid registryDependencies for ${item.name}: expected an array`);
      }
      const depSeen = new Set<string>();
      for (const dep of item.registryDependencies) {
        if (typeof dep !== "string" || dep === "") {
          throw new Error(`Invalid registryDependency for ${item.name}: ${JSON.stringify(dep)}`);
        }
        if (depSeen.has(dep)) throw new Error(`Duplicate registryDependency for ${item.name}: ${dep}`);
        depSeen.add(dep);
      }
    }
    const seenPaths = new Set<string>();
    for (let j = 0; j < item.files.length; j++) {
      const file = item.files[j];
      const flabel = `${item.name}/${file?.path ?? `files[${j}]`}`;
      if (file === null || typeof file !== "object" || Array.isArray(file)) {
        throw new Error(`Invalid file entry for ${flabel}: expected an object`);
      }
      const basename = validateSourcePath(file.path);
      validateTarget(file.target, basename, file.path);
      if (seenPaths.has(file.path)) throw new Error(`Duplicate file path for ${item.name}: ${file.path}`);
      seenPaths.add(file.path);
      if (basename.endsWith(".css") && file.type !== "registry:file") {
        throw new Error(`Invalid file type for ${flabel}: css must be registry:file`);
      }
      const adapterSource = ADAPTER_SOURCES.has(file.path) || LIBRARY_SOURCES.has(file.path);
      if ((basename.endsWith(".tsx") || basename.endsWith(".ts")) && file.type !== (adapterSource ? "registry:lib" : "registry:component")) {
        throw new Error(`Invalid file type for ${flabel}: tsx/ts must be registry:component`);
      }
      if (file.type !== "registry:component" && file.type !== "registry:file" && !(adapterSource && file.type === "registry:lib")) {
        throw new Error(`Invalid file type for ${flabel}: ${JSON.stringify(file.type)}`);
      }
      if (typeof file.content !== "string" || file.content.length === 0) {
        throw new Error(`Invalid string content for ${flabel}`);
      }
      const specifiers = extractImports(file.content, { filename: basename, ts });
      assertPureAdapterSource(file.content, file.path, ts);
      const hits = findForbiddenImports(specifiers, { sourcePath: file.path });
      if (hits.length > 0) {
        const first = hits[0];
        throw new Error(`Forbidden import in ${flabel}: ${first.specifier} (${first.reason})`);
      }
    }
  }
  for (const item of index.items) {
    for (const dep of item.registryDependencies ?? []) {
      if (typeof dep === "string" && !dep.includes("://")) {
        if (!seenNames.has(dep)) throw new Error(`Missing registryDependency reference: ${item.name} -> ${dep}`);
        if (dep === item.name) throw new Error(`Self-referencing registryDependency: ${item.name}`);
      }
    }
  }
  // Each item must install independently with only its explicit registry closure.
  const items = new Map(index.items.map(item => [item.name, item]));
  const dependencyName = (dep:string):string => dep.includes("://") ? (dep.split("/").at(-1) ?? "").replace(/\.json$/, "") : dep;
  for (const item of index.items) {
    const closure = new Map<string, RegistryItem>();
    function visit(name:string, chain:string[] = []):void {
      if (chain.includes(name)) throw new Error(`Cyclic registryDependency: ${[...chain, name].join(" -> ")}`);
      if (closure.has(name)) return;
      const member = items.get(name);
      if (!member) throw new Error(`Missing registryDependency reference: ${name}`);
      closure.set(name, member);
      for (const dep of member.registryDependencies ?? []) visit(dependencyName(dep), [...chain, name]);
    }
    visit(item.name);
    const paths = new Map<string, RegistryFile>();
    for (const member of closure.values()) for (const file of member.files) {
      const existing = paths.get(file.path);
      if (existing && existing.content !== file.content) throw new Error(`Conflicting closure source: ${file.path}`);
      paths.set(file.path, file);
    }
    const packages = new Set(["react", "react-dom", ...[...closure.values()].flatMap(member => [...member.dependencies ?? [], ...member.devDependencies ?? []].map(dep => validateDependencySpec(dep, allowedDepNames).name))]);
    for (const file of item.files) {
      for (const spec of extractImports(file.content, { filename: file.path, ts })) {
        if (spec === "@/lib/utils" || spec === "@/components/ui/chat-model" || LIBRARY_SOURCES.has(`${spec.replace(/^@\//, "src/")}.ts`)) {
          const local = `${spec.replace(/^@\//, "src/")}.ts`;
          if (!paths.has(local)) throw new Error(`Missing local import in ${item.name}: ${spec}`);
          continue;
        }
        if (spec.startsWith(".")) {
          const base = posix.join(posix.dirname(file.path), spec);
          const candidates = [base, `${base}.ts`, `${base}.tsx`, base.replace(/\.js$/, ".ts"), base.replace(/\.js$/, ".tsx")];
          if (!candidates.some(path => paths.has(path))) throw new Error(`Missing local import in ${item.name}: ${spec}`);
        } else {
          const pkg = spec.startsWith("@") ? spec.split("/").slice(0, 2).join("/") : spec.split("/")[0];
          if (!packages.has(pkg)) throw new Error(`Undeclared package import in ${item.name}: ${spec}`);
        }
      }
    }
  }
  return { itemNames: [...seenNames], fileCount: index.items.reduce((n, i) => n + i.files.length, 0) };
}

// --- I/O layer ---

async function listRelativeFiles(root:string):Promise<string[]> {
  try {
    const stat = await lstat(root);
    if (stat.isSymbolicLink()) throw new Error(`Symlink artifact directory rejected: ${root}`);
  } catch (error) {
    if (error !== null && typeof error === "object" && "code" in error && error.code === "ENOENT") return [];
    throw error;
  }
  const out:string[] = [];
  async function walk(dir:string):Promise<void> {
    const entries = await readdir(dir, { withFileTypes: true });
    entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    for (const entry of entries) {
      const full = join(dir, entry.name);
      if (entry.isSymbolicLink()) throw new Error(`Symlink artifact entry rejected: ${full}`);
      if (entry.isDirectory()) await walk(full);
      else if (entry.isFile() || entry.isSymbolicLink()) out.push(relative(root, full).split("\\").join("/"));
    }
  }
  await walk(root);
  return out.sort();
}

async function rejectLinkedParents(path:string):Promise<void> {
  // Check every existing ancestor, not just the final file. No deletes occur.
  for (let current = resolve(path); ; current = dirname(current)) {
    try {
      if ((await lstat(current)).isSymbolicLink()) throw new Error(`Symlink path rejected: ${current}`);
    } catch (error) {
      if (!(error !== null && typeof error === "object" && "code" in error && error.code === "ENOENT")) throw error;
    }
    if (dirname(current) === current) break;
  }
}

function parseCliArgs(argv:string[]):CliOptions {
  const opts:CliOptions = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") {
      opts.help = true;
      continue;
    }
    const eq = arg.indexOf("=");
    let key = arg;
    let value;
    if (eq !== -1) {
      key = arg.slice(0, eq);
      value = arg.slice(eq + 1);
    }
    if (key === "--origin" || key === "--input" || key === "--out" || key === "--root") {
      const name = ({"--origin":"origin","--input":"input","--out":"out","--root":"root"} as const)[key];
      const val = value ?? argv[++i];
      if (val === undefined || val.startsWith("--")) {
        throw new Error(`Missing value for ${key}`);
      }
      if (opts[name] !== undefined) throw new Error(`Duplicate option: ${key}`);
      opts[name] = val;
      continue;
    }
    throw new Error(`Unknown option: ${arg}`);
  }
  return opts;
}

function loadTypeScriptIfAvailable():TypeScriptApi|undefined {
  try {
    return createRequire(import.meta.url)("typescript");
  } catch {
    return undefined;
  }
}

export async function buildRelease(options:ReleaseOptions = {}) {
  const repoRoot = options.repoRoot ? resolve(options.repoRoot) : REPO_ROOT;
  const origin = normalizeOrigin(options.origin);
  const inputFile = options.inputFile ? resolve(options.inputFile) : join(repoRoot, "design/ghost-ui/public/r/registry.json");
  const outDir = options.outDir ? resolve(options.outDir) : join(repoRoot, "dist/registry/r");
  const artifactRoot = dirname(outDir);
  if (outDir !== join(artifactRoot, "r")) throw new Error("Artifact output must end in /r");
  await rejectLinkedParents(outDir);

  let allowed = options.allowedDepNames;
  if (allowed === undefined) {
    const pkgRaw = await readFile(join(repoRoot, "package.json"), "utf8").catch((error:unknown) => {
      throw new Error(`Cannot read package.json for dependency names: ${error instanceof Error ? error.message : String(error)}`);
    });
    let pkg;
    try {
      pkg = JSON.parse(pkgRaw);
    } catch {
      throw new Error("Invalid package.json: malformed JSON");
    }
    allowed = new Set([...Object.keys(pkg.dependencies ?? {}), ...Object.keys(pkg.devDependencies ?? {})]);
  }
  const allowedSet = allowed instanceof Set ? allowed : new Set(allowed ?? []);
  const ts = options.ts !== undefined ? options.ts : loadTypeScriptIfAvailable();

  const indexRaw = await readFile(inputFile, "utf8").catch((error) => {
    throw new Error(`Cannot read registry index ${inputFile}: ${error.message}`);
  });
  let index:RegistryIndex;
  try {
    index = JSON.parse(indexRaw);
  } catch {
    throw new Error(`Invalid registry index JSON: ${inputFile}`);
  }
  validateRegistryIndex(index, { allowedDepNames: allowedSet, ts });
  const knownNames = new Set<string>(index.items.map((item:RegistryItem) => item.name));

  const diskContents = new Map<string, string>();
  for (const item of index.items) {
    if (item.name === SHARED_THEME_ITEM) {
      assertGeneratedThemeFresh(item.cssVars, repoRoot, item.name);
      continue;
    }
    for (const file of item.files) {
      const diskPath = resolve(repoRoot, file.path);
      await rejectLinkedParents(diskPath);
      const rel = relative(repoRoot, diskPath);
      if (rel === "" || rel.startsWith("..") || resolve(repoRoot, rel) !== diskPath) {
        throw new Error(`Unsafe resolved source path: ${file.path}`);
      }
      // Tokens are generated from design-system/tokens.css plus the
      // compatibility source. They intentionally have no component file at
      // the registry path, so validate the generated payload instead.
      if (item.name === SHARED_TOKEN_ITEM && file.path === SHARED_TOKEN_PATH) {
        assertGeneratedTokenFresh(file.content, repoRoot, `${item.name}/${file.path}`);
        diskContents.set(`${item.name}::${file.path}`, file.content);
        continue;
      }
      if (item.name === SHARED_TYPESET_ITEM && file.path === "src/components/ui/typeset.css") {
        const generated = await generateGhostTypesetSource(repoRoot);
        assertContentFresh(file.content, generated, `${item.name}/${file.path}`);
        diskContents.set(`${item.name}::${file.path}`, generated);
        continue;
      }
      const stat = await lstat(diskPath).catch(() => {
        throw new Error(`Missing source file on disk: ${file.path}`);
      });
      if (typeof stat.isSymbolicLink === "function" && stat.isSymbolicLink()) {
        throw new Error(`Symlink source rejected: ${file.path}`);
      }
      if (!stat.isFile()) throw new Error(`Not a regular file: ${file.path}`);
      const disk = await readFile(diskPath, "utf8");
      const normalizedDisk = disk
        .replace(/(["'])\.\.\/\.\.\/lib\//g, '$1@/lib/')
        .replaceAll('@import "../ui/tokens.css";', '@import "./tokens.css";')
        .replaceAll('import "../ui/tokens.css";', 'import "./tokens.css";');
      assertContentFresh(file.content, normalizedDisk, `${item.name}/${file.path}`);
      diskContents.set(`${item.name}::${file.path}`, normalizedDisk);
    }
  }

  const expected = expectedArtifactFiles(index);
  const existing = await listRelativeFiles(artifactRoot);
  const unexpected = findUnexpectedFiles(existing, expected);
  if (unexpected.length > 0) {
    const details = unexpected.map((f) => `${f} (${classifyContamination(f)})`).join(", ");
    throw new Error(
      `Refusing to overwrite clean artifact: unexpected existing files under ${relative(repoRoot, artifactRoot) || artifactRoot}: ${details}. Remove them manually; release never deletes blindly.`,
    );
  }

  const outputItems = index.items.map((item:RegistryItem) => {
    const resolved = resolveRegistryDependencies(item.registryDependencies, origin, knownNames);
    const files = item.files.map((file:RegistryFile) => ({
      path: file.path,
      type: file.type,
      target: file.target,
      content: diskContents.get(`${item.name}::${file.path}`) ?? file.content,
    }));
    const out = {
      $schema: item.$schema ?? "https://ui.shadcn.com/schema/registry-item.json",
      name: item.name,
      type: item.type,
      title: item.title,
      description: item.description,
      ...(item.dependencies ? { dependencies: [...item.dependencies] } : {}),
      ...(item.devDependencies ? { devDependencies: [...item.devDependencies] } : {}),
      ...(resolved ? { registryDependencies: resolved } : {}),
      ...(item.cssVars !== undefined ? { cssVars: item.cssVars } : {}),
      files,
    };
    return out;
  });

  const outputIndex = {
    $schema: index.$schema,
    name: index.name,
    homepage: origin,
    items: outputItems.map(item => ({
      ...item,
      files: item.files.map(({ path, type, target }) => ({ path, type, target })),
    })),
  };

  await mkdir(outDir, { recursive: true });
  for (const item of outputItems) {
    await writeFile(join(outDir, `${item.name}.json`), `${JSON.stringify(item, null, 2)}\n`);
  }
  await writeFile(join(outDir, "registry.json"), `${JSON.stringify(outputIndex, null, 2)}\n`);

  return {
    origin,
    inputFile,
    outDir,
    artifactRoot,
    files: expected,
    itemCount: outputItems.length,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  (async () => {
    try {
      const opts = parseCliArgs(process.argv.slice(2));
      if (opts.help) {
        process.stdout.write(
          "Usage: node scripts/build-ghost-release.mts --origin https://example.com [--input <registry.json>] [--out <dist/registry/r>] [--root <repo>]\n",
        );
        process.exitCode = 0;
        return;
      }
      if (!opts.origin) {
        throw new Error("Release origin is required: pass --origin https://example.com");
      }
      const result = await buildRelease({
        origin: opts.origin,
        inputFile: opts.input,
        outDir: opts.out,
        repoRoot: opts.root,
      });
      process.stdout.write(
        `Ghost release: ${result.itemCount} items → ${relative(REPO_ROOT, result.outDir) || result.outDir} (homepage ${result.origin})\n`,
      );
    } catch (error) {
      process.stderr.write(`Ghost release failed: ${error instanceof Error ? error.message : String(error)}\n`);
      process.exitCode = 1;
    }
  })();
}
