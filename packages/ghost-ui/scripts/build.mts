#!/usr/bin/env node
import { inlineComponentCss, projectComponentCss } from "../../../scripts/inline-component-css.mts";
import { styleClosure } from "../../../scripts/check-style-loading.mts";
// Ghost UI import-package builder (P2a, local testing only).
//
// Bundles the canonical UI and Base UI foundation implementations into
// packages/ghost-ui/dist/ via thin re-export wrappers in packages/ghost-ui/src/.
// Nothing under the source component roots is forked or modified.
//
// Output: dist/<entry>.js (ESM, CSS imports dropped) + dist/<entry>.d.ts
// (rewritten to ./types/ui/*, no escapes outside dist) + concatenated
// CSS bundles (styles/components/charts/conversation/markdown/full).
//
// Importing this module performs no I/O; all work happens in buildPackage()
// or the CLI entry below.
import { mkdir, readFile, writeFile, rm, cp, readdir } from "node:fs/promises";
import { accessSync } from "node:fs";
import { resolve, dirname, join, basename, extname } from "node:path";
import { pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { assertDeclarationClosure } from "./check-declarations.mts";
import type { BuildOptions, Metafile } from "esbuild";
import ts from "typescript";

type Manifest = { components: { source: string }[] };
type BuildPackageOptions = { pkgDir?: string; distDir?: string; esbuild?: typeof import("esbuild"); typesTmp?: string; tsc?: boolean };
type Esbuild = typeof import("esbuild");
const isRecord = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === "object" && !Array.isArray(value);
function requiredMetafile(result: { metafile?: Metafile }): Metafile {
  if (!result.metafile) throw new Error("esbuild did not return requested metadata");
  return result.metafile;
}

const PKG_DIR = resolve(import.meta.dirname, "..");
const REPO_ROOT = resolve(PKG_DIR, "../..");
const { generateGhostTokenSource } = createRequire(import.meta.url)("../../../scripts/ui-token-source.mts");
const FOUNDATION_SRC = join(REPO_ROOT, "src/components/ui");
const UI_SRC = join(REPO_ROOT, "src/components/ui");
const SRC_DIR = join(PKG_DIR, "src");
const DIST_DIR = join(PKG_DIR, "dist");
const COMPONENT_MANIFEST = join(FOUNDATION_SRC, "component-manifest.json");

/** Inspect parsed imports; source filename strings are valid component metadata. */
export function assertNoCssImports(metafile: Metafile) {
  for (const [output, metadata] of Object.entries(metafile.outputs)) {
    if (metadata.imports.some(item => /\.css(?:[?#]|$)/.test(item.path))) {
      throw new Error(`CSS import leaked into ${output}`);
    }
  }
}

export function assertNoDemoInputs(metafile: Metafile) {
  const paths = [...Object.keys(metafile.inputs), ...Object.values(metafile.outputs).flatMap(output => output.imports.map(item => item.path))];
  for (const input of paths) {
    const source = input.replaceAll('\\', '/');
    if (source.split('/').includes('node_modules')) continue;
    if (/^@web\/|(?:^|\/)(?:apps\/web|demos|examples|docs|stories|__fixtures__)(?:\/|$)/.test(source))
      throw new Error(`Documentation/example input leaked into package: ${input}`);
  }
}

export const ENTRIES = [
  "index",
  "components",
  "theme",
  "charts",
  "graphs",
  "graph-model",
  "audio",
  "markdown",
  "conversation",
  "chat-model",
  "chat-runtime",
  "chat-runtime-react",
  "chat-normalizers",
  "chat-adapter-ag-ui",
  "chat-adapter-langchain",
  "chat-adapter-eve",
  "chat-adapter-tanstack",
  "chat-adapter-ai-sdk",
  "emoji-icon-picker",
  "emoji-icon-picker-adapters",
  "emoji-icon-picker-accent",
  "emoji-icon-picker-data",
  "emoji-icon-picker-react",
  "emoji-icon-picker-lucide",
  "emoji-icon-picker-provider",
  "calendar-core",
];

const CONVERSATION_MODULES = [
  "message",
  "message-actions",
  "message-sender",
  "marker",
  "attachment",
  "composer",
  "textarea",
  "activity",
  "shimmer",
  "agent-todo-list",
  "tool-approval",
  "citation",
  "conversation",
  "todo-list",
  "message-scroller",
  "questionnaire",
  "tool",
  "chat",
  "message-parts",
  "chat-model",
];

// Canonical CSS per bundle. Every ghost css file opens with
// `@import "./tokens.css";` — stripped here so tokens ship exactly once at
// the head of styles.css / full.css (font @imports must stay first).

const EXTERNAL = [
  "@xyflow/react",
  "@dagrejs/dagre",
  "@fix-webm-duration/fix",
  "@fix-webm-duration/parser",
  "@react-three/fiber",
  "three",
  "three/*",
  "wavesurfer.js",
  "wavesurfer.js/*",
  "embla-carousel-react",
  "react-resizable-panels",
  "react",
  "react-dom",
  "react/jsx-runtime",
  "@base-ui/react",
  "@base-ui/*",
  "@react-aria/dnd",
  "lucide-react",
  "motion",
  "clsx",
  "tailwind-merge",
  "react-markdown",
  "remark-gfm",
  "@tanstack/*",
  "@fontsource/*",
  "react-syntax-highlighter",
  "react-syntax-highlighter/*",
];
const PURE_ENTRIES = new Set(["graph-model","chat-normalizers","chat-adapter-ag-ui","chat-adapter-langchain","chat-adapter-eve","chat-model", "chat-runtime", "chat-adapter-tanstack", "chat-adapter-ai-sdk", "calendar-core", "emoji-icon-picker", "emoji-icon-picker-adapters", "emoji-icon-picker-accent", "emoji-icon-picker-data"]);

// React component/context factories have no application effects. Annotate only
// proven React bindings, so consumers can remove unused owners from a barrel.
export function annotateReactFactories(content: string, filename: string): string {
  const source = ts.createSourceFile(filename, content, ts.ScriptTarget.Latest, true, filename.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const factories = new Set<string>(["createContext", "forwardRef", "memo"]);
  const direct = new Set<string>(), namespaces = new Set<string>();
  for (const statement of source.statements) {
    if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier) || statement.moduleSpecifier.text !== "react" || statement.importClause?.isTypeOnly) continue;
    const clause = statement.importClause;
    if (clause?.name) namespaces.add(clause.name.text);
    const bindings = clause?.namedBindings;
    if (bindings && ts.isNamespaceImport(bindings)) namespaces.add(bindings.name.text);
    if (bindings && ts.isNamedImports(bindings)) for (const item of bindings.elements) {
      if (!item.isTypeOnly && factories.has((item.propertyName ?? item.name).text)) direct.add(item.name.text);
    }
  }
  const positions: number[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isCallExpression(node) && ts.isVariableDeclaration(node.parent) && node.parent.initializer === node && ts.isVariableStatement(node.parent.parent?.parent) && ts.isSourceFile(node.parent.parent.parent.parent)) {
      const call = node.expression;
      if ((ts.isIdentifier(call) && direct.has(call.text)) || (ts.isPropertyAccessExpression(call) && ts.isIdentifier(call.expression) && namespaces.has(call.expression.text) && factories.has(call.name.text))) positions.push(node.getStart(source));
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  for (const position of positions.sort((a,b) => b-a)) content = content.slice(0,position) + "/* @__PURE__ */ " + content.slice(position);
  return content;
}

const FORBIDDEN_IN_DIST = [
  "agentation",
  "kumo",
  "@cloudflare",
  "cloudflare",
  "wrangler",
  "design/ghost-ui",
  ".agents/",
];

export function stripTokensImport(css: string): string {
  return css
    .split("\n")
    .filter((line) => {
      const value = line.trim();
      return value !== '@import "./tokens.css";' && value !== '@import "./layer-card.css";' && value !== '@import "./resize-grip.css";' && value !== '@import "../ui/tokens.css";' && !value.includes('design-system/tokens.css');
    })
    .join("\n");
}

async function readManifest(): Promise<Manifest> {
  const parsed: unknown = JSON.parse(await readFile(COMPONENT_MANIFEST, "utf8"));
  const isComponent = (component: unknown): component is Manifest["components"][number] => isRecord(component) && typeof component.source === "string";
  if (!isRecord(parsed) || !Array.isArray(parsed.components) || !parsed.components.every(isComponent)) {
    throw new Error("component-manifest.json must contain a components array");
  }
  return { components: parsed.components };
}

// Shared token assembly, generated once from the two authored sources. styles.css and full.css
// both open with exactly one copy of this prelude so registry and package
// consumers receive equivalent bytes.
function assembleTokenPrelude(repoRoot: string = REPO_ROOT): string {
  return generateGhostTokenSource(repoRoot ?? REPO_ROOT);
}

function assertSinglePrelude(css: string, label: string): void {
  const prelude = assembleTokenPrelude();
  if (!css.startsWith(prelude)) {
    throw new Error(`${label} must open with the shared token prelude`);
  }
  if (css.split(prelude).length - 1 !== 1) {
    throw new Error(`${label} must contain the shared token prelude exactly once`);
  }
}

function loadEsbuild(): Esbuild {
  try {
    return createRequire(join(REPO_ROOT, "package.json"))("esbuild") as Esbuild;
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(
      `Cannot resolve esbuild from the repo root (reuse the root install; no separate install needed): ${detail}`,
    );
  }
}

function runTsc(outDir: string): void {
  const tscBin = join(REPO_ROOT, "node_modules/typescript/bin/tsc");
  const result = spawnSync(
    process.execPath,
    [tscBin, "-p", join(PKG_DIR, "tsconfig.json"), "--outDir", outDir],
    { encoding: "utf8" },
  );
  if (result.error || result.status !== 0) {
    throw new Error(`tsc declaration build failed:\n${result.stdout}\n${result.stderr}`);
  }
}

function assertNoForbidden(relPath: string, content: string): void {
  const lower = content.toLowerCase();
  const hits = FORBIDDEN_IN_DIST.filter((s) => lower.includes(s));
  if (hits.length > 0) {
    throw new Error(`Forbidden content in ${relPath}: ${hits.join(", ")}`);
  }
}

function canonicalModuleNames(wrapperSource: string): Set<string> {
  const names = new Set<string>();
  const pattern = /\.\.\/\.\.\/\.\.\/src\/components\/ui\/([^"']+)/g;
  for (const match of wrapperSource.matchAll(pattern)) names.add(match[1]);
  return names;
}

function canonicalModulePath(name: string, uiSrc: string): string {
  const candidates = [`${name}.tsx`, `${name}.ts`];
  for (const candidate of candidates) {
    const path = join(uiSrc, candidate);
    try {
      // This is intentionally synchronous: the module graph is determined
      // before the build starts and a missing wrapper target must fail closed.
      accessSync(path);
      return path;
    } catch {
      // Try the next canonical extension.
    }
  }
  throw new Error(`Cannot resolve canonical package module: src/components/ui/${name}`);
}

// A generated entry selects the package's existing aggregate exports. The
// compiler removes unused chart code; authored implementation is never sliced.
function createNonChartAggregateSource(wrapperSource: string): string {
  const file = ts.createSourceFile("components-entry.ts", wrapperSource, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const names: string[] = [];
  for (const node of file.statements) {
    if (!ts.isExportDeclaration(node) || node.isTypeOnly || !node.moduleSpecifier || !ts.isStringLiteral(node.moduleSpecifier) || node.moduleSpecifier.text !== "../../../src/components/ui/components") continue;
    if (!node.exportClause || !ts.isNamedExports(node.exportClause)) throw Error("Aggregate package exports must be explicit");
    for (const item of node.exportClause.elements) if (!item.isTypeOnly) names.push((item.propertyName ?? item.name).text);
  }
  if (!names.length || names.some(name => name === "TimeseriesChart" || name === "SankeyChart")) throw Error("Components aggregate must select only non-chart exports");
  return `export { ${names.join(", ")} } from "./components";`;
}

function rewriteCanonicalWrapper(source: string, { conversation = false, aggregateEntry = "components" }: { conversation?: boolean; aggregateEntry?: string } = {}): string {
  const output = source
    .replace(/^export \* from "\.\/components";\s*$/m, conversation
      ? CONVERSATION_MODULES.map((name) => `export * from "./ui/${name}.js";`).join("\n")
      : `export * from "./ui/components.js";`)
    .replace(/\.\.\/\.\.\/\.\.\/src\/components\/ui\/([^"']+)/g, "./ui/$1.js")
    .replaceAll("./ui/components.js", `./ui/${aggregateEntry}.js`);
  if (output.includes("../../../src/") || output.includes("from \"./components\"")) {
    throw new Error("Package wrapper retained a source escape or monolithic components re-export");
  }
  return output;
}

export async function buildPackage(options: BuildPackageOptions = {}) {
  const pkgDir = options.pkgDir ? resolve(options.pkgDir) : PKG_DIR;
  const distDir = options.distDir ? resolve(options.distDir) : join(pkgDir, "dist");
  const foundationSrc = join(resolve(pkgDir, "../.."), "src/components/ui");
  const uiSrc = join(resolve(pkgDir, "../.."), "src/components/ui");
  const esbuild = options.esbuild ?? loadEsbuild();

  await rm(distDir, { recursive: true, force: true });
  const typesTmp = options.typesTmp ? resolve(options.typesTmp) : join(pkgDir, `.tmp-types-${process.pid}`);
  await rm(typesTmp, { recursive: true, force: true });
  await mkdir(distDir, { recursive: true });

  // 1. Compile UI owners once as a split ESM graph, with isolated heavy entries.
  const entryPoints = Object.fromEntries(
    ENTRIES.map((name) => [name, join(pkgDir, "src", `${name}.ts`)]),
  );
  const wrapperSources = await Promise.all([
    readFile(join(pkgDir, "src", "components.ts"), "utf8"),
    readFile(join(pkgDir, "src", "conversation.ts"), "utf8"),
    readFile(join(pkgDir, "src", "markdown.ts"), "utf8"),
    readFile(join(pkgDir, "src", "charts.ts"), "utf8"),
    readFile(join(pkgDir, "src", "audio.ts"), "utf8"),
    readFile(join(pkgDir, "src", "graphs.ts"), "utf8"),
  ]);
  const componentManifest = await readManifest();
  const canonicalNames = new Set([
    ...wrapperSources.flatMap((source) => [...canonicalModuleNames(source)]),
    ...CONVERSATION_MODULES,
    ...componentManifest.components.map(component => basename(component.source, extname(component.source))),
  ]);
  const canonicalEntries = Object.fromEntries(
    [...canonicalNames]
      .filter((name) => name !== "components")
      .sort()
      .map((name) => [name, canonicalModulePath(name, uiSrc)]),
  );
  const bundledEntries = Object.fromEntries(
    Object.entries(entryPoints).filter(([name]) => !PURE_ENTRIES.has(name) && !["index", "components", "conversation", "markdown", "charts", "audio", "graphs"].includes(name)),
  );
  const bundleOptions: BuildOptions = {
    entryPoints: bundledEntries,
    metafile: true,
    outdir: distDir,
    bundle: true,
    format: "esm",
    platform: "neutral",
    jsx: "automatic",
    target: "es2022",
    external: EXTERNAL,
    loader: { ".css": "empty" },
    banner: { js: '"use client";' },
    plugins: [{ name: "shared-chat-runtime", setup(build) {
      build.onResolve({ filter: /^\.\/chat-runtime$/ }, args => args.importer === join(REPO_ROOT, "src/lib/chat-runtime-react.tsx") ? { path: "./chat-runtime.js", external: true } : undefined);
      build.onResolve({ filter: /^\.\.\/chat-runtime$/ }, args => args.importer === join(REPO_ROOT, "src/lib/chat-adapters/ag-ui.ts") ? { path: "./chat-runtime.js", external: true } : undefined);
    } }, { name: "canonical-react-factories", setup(build) {
      build.onLoad({ filter: /\.[cm]?tsx?$/ }, async args => {
        if (!args.path.startsWith(UI_SRC + "/")) return;
        return { contents: annotateReactFactories(await readFile(args.path,"utf8"), args.path), loader: args.path.endsWith(".tsx") ? "tsx" : "ts" };
      });
    } }],
    logLevel: "warning",
  };
  const bundleResult = await esbuild.build(bundleOptions);
  // Every public UI entry re-exports this graph so compound contexts stay shared.
  // Inline icons and Sidebar's resize runtime so core imports need no optional peers.
  const canonicalResult = await esbuild.build({
    entryPoints: canonicalEntries,
    metafile: true,
    outdir: join(distDir, "ui"),
    bundle: true,
    splitting: true,
    format: "esm",
    platform: "neutral",
    jsx: "automatic",
    target: "es2022",
    external: EXTERNAL.filter((name) => !["lucide-react", "react-resizable-panels"].includes(name)),
    mainFields: ["module", "main"],
    // Preserve PURE annotations so downstream bundles can remove unused factories and icons.
    minifyIdentifiers: true,
    minifySyntax: true,
    legalComments: "eof",
    loader: { ".css": "empty" },
    banner: { js: '"use client";' },
    plugins: [{ name: "canonical-react-factories", setup(build) {
      build.onLoad({ filter: /\.[cm]?tsx?$/ }, async args => {
        if (!args.path.startsWith(UI_SRC + "/")) return;
        return { contents: annotateReactFactories(await readFile(args.path,"utf8"), args.path), loader: args.path.endsWith(".tsx") ? "tsx" : "ts" };
      });
    } }],
    logLevel: "warning",
  });
  const nonChartResult = await esbuild.build({
    stdin: {
      contents: createNonChartAggregateSource(wrapperSources[0]),
      sourcefile: "components-non-chart.tsx",
      resolveDir: uiSrc,
      loader: "tsx",
    },
    metafile: true,
    outfile: join(distDir, "ui/components-non-chart.js"),
    bundle: true,
    format: "esm",
    platform: "neutral",
    jsx: "automatic",
    target: "es2022",
    external: EXTERNAL,
    loader: { ".css": "empty" },
    banner: { js: '"use client";' },
    plugins: [{ name: "canonical-react-factories", setup(build) {
      build.onLoad({ filter: /\.[cm]?tsx?$/ }, async args => {
        if (!args.path.startsWith(UI_SRC + "/")) return;
        return { contents: annotateReactFactories(await readFile(args.path,"utf8"), args.path), loader: args.path.endsWith(".tsx") ? "tsx" : "ts" };
      });
    } }],
    logLevel: "warning",
  });
  const pureResult = await esbuild.build({
    entryPoints: Object.fromEntries(Object.entries(entryPoints).filter(([name]) => PURE_ENTRIES.has(name))),
    metafile: true, outdir: distDir, bundle: true, format: "esm", platform: "neutral",
    target: "es2022", external: EXTERNAL, logLevel: "warning",
  });
  const bundleMetafile = requiredMetafile(bundleResult);
  const canonicalMetafile = requiredMetafile(canonicalResult);
  const nonChartMetafile = requiredMetafile(nonChartResult);
  const pureMetafile = requiredMetafile(pureResult);
  for (const metafile of [bundleMetafile, canonicalMetafile, nonChartMetafile, pureMetafile]) assertNoDemoInputs(metafile);
  for (const [output, metadata] of Object.entries(pureMetafile.outputs)) {
    if (metadata.imports.length) throw new Error(`Pure adapter leaked runtime imports: ${output}`);
  }
  assertNoCssImports(canonicalMetafile);

  // Keep package source wrappers as the authoring surface, but emit package
  // entry wrappers that point at the split canonical modules under dist/ui.
  const emitWrapper = async (source: string, options: { conversation?: boolean; aggregateEntry?: string } = {}) => {
    const transformed = await esbuild.transform(rewriteCanonicalWrapper(source, options), {
      loader: "ts",
      format: "esm",
      target: "es2022",
    });
    return `"use client";\n${transformed.code}`;
  };
  await writeFile(join(distDir, "index.js"), await emitWrapper(await readFile(entryPoints.index, "utf8")));
  await writeFile(
    join(distDir, "components.js"),
    await emitWrapper(wrapperSources[0], { aggregateEntry: "components-non-chart" }),
  );
  await writeFile(
    join(distDir, "conversation.js"),
    await emitWrapper(wrapperSources[1], { conversation: true }),
  );
  await writeFile(
    join(distDir, "markdown.js"),
    `"use client";\nexport * from "./ui/markdown.js";\n`,
  );
  await writeFile(
    join(distDir, "charts.js"),
    await emitWrapper(wrapperSources[3]),
  );

  await writeFile(join(distDir, "audio.js"), await emitWrapper(wrapperSources[4]));
  await writeFile(join(distDir, "graphs.js"), await emitWrapper(wrapperSources[5]));

  // Chart code remains in its own package entry. The components entry wrapper
  // has no chart implementation to prune because it only re-exports owners.

  // 2. CSS bundles from canonical bytes.
  // The package's styles.css entry is the single token prelude contract.
  // Keep canonical defaults byte-identical with the
  // generated registry item; structural sheets only follow this prelude.
  const tokens = assembleTokenPrelude(resolve(pkgDir, "../.."));
  const base = stripTokensImport(await readFile(join(foundationSrc, "foundation.css"), "utf8"));
  const components = stripTokensImport(
    await readFile(join(foundationSrc, "components.css"), "utf8"),
  );
  const manifest = await readManifest();
  const ownedComponentCss = (await projectComponentCss(manifest, { root: REPO_ROOT })).chunks.map(stripTokensImport);
  const previewCss = await readFile(join(foundationSrc, "snippet-preview.css"), "utf8");
  const syntaxCss = await readFile(join(foundationSrc, "syntax-code.css"), "utf8");
  const typesetCss = await readFile(join(REPO_ROOT, "design-system/typeset.css"), "utf8");
  const postcardClosure = await styleClosure("src/components/ui/postcard.tsx", { root: REPO_ROOT });
  if (postcardClosure.missing.length) throw new Error(`Postcard stylesheet dependency missing: ${postcardClosure.missing.join(", ")}`);
  const postcardStyles = postcardClosure.styles.filter(file => !/\/(?:foundation|tokens)\.css$/.test(file));
  const postcardRoots = new Set(postcardStyles.map(file => resolve(REPO_ROOT, file)));
  const postcardSeen = new Set<string>();
  const postcardRules: string[] = [];
  for (const file of postcardStyles) postcardRules.push(await inlineComponentCss(file, { root: REPO_ROOT, aggregateRoots: postcardRoots, seen: postcardSeen }));
  const postcardCss = postcardRules.join("\n");
  const neutralMarkdownCss = stripTokensImport(await readFile(join(uiSrc, "markdown.css"), "utf8"))
    .replace(/^\s*@import ["']\.\/typeset\.css["'];?\s*$/gm, "");
  await writeFile(join(distDir, "markdown.css"), '@import "./typeset.css";\n@import "./components.css";\n' + neutralMarkdownCss);
  await writeFile(join(distDir, "conversation.css"), '@import "./markdown.css";\n');
  const stylesCss = `${tokens}\n${base}`;
  await writeFile(join(distDir, "styles.css"), stylesCss);
  await writeFile(join(distDir, "tokens.css"), tokens);
  await writeFile(join(distDir, "components.css"), `${components}\n${ownedComponentCss.join("\n")}`);
  await writeFile(join(distDir, "snippet-preview.css"), `${tokens}\n${stripTokensImport(previewCss)}\n${stripTokensImport(syntaxCss)}`);
  await writeFile(join(distDir, "typeset.css"), typesetCss);
  await writeFile(join(distDir, "postcard.css"), postcardCss);
  const chartCss = await readFile(join(uiSrc, "chart.css"), "utf8");
  await writeFile(join(distDir, "charts.css"), chartCss);
  const graphCss = stripTokensImport(await inlineComponentCss("src/components/ui/graph.css", {root: REPO_ROOT})) + "\n" + stripTokensImport(await inlineComponentCss("src/components/ui/node-canvas.css", {root: REPO_ROOT})) + "\n" + stripTokensImport(await inlineComponentCss("src/components/ui/graph-viewport.css", {root: REPO_ROOT}));
  await writeFile(join(distDir, "graphs.css"), graphCss);
  const fullCssBundle = `${stylesCss}\n${components}\n${ownedComponentCss.join("\n")}\n${typesetCss}\n${neutralMarkdownCss}\n${chartCss}\n${graphCss}`;
  await writeFile(join(distDir, "full.css"), fullCssBundle);
  assertSinglePrelude(stylesCss, "dist/styles.css");
  assertSinglePrelude(fullCssBundle, "dist/full.css");

  // 3. Declarations via the repo TypeScript install, then relocate under
  // dist with no escapes outside the package.
  if (options.tsc ?? true) runTsc(typesTmp);
  const uiTypes = join(typesTmp, "src/components/ui");
  const wrapperTypes = join(typesTmp, "packages/ghost-ui/src");
  const distUiTypes = join(distDir, "types/ui");
  await mkdir(distUiTypes, { recursive: true });
  async function copyDeclarations(sourceTypes: string, outputTypes: string): Promise<void> {
    await mkdir(outputTypes, { recursive: true });
    for (const entry of await readdir(sourceTypes, { withFileTypes: true })) {
      const file = entry.name;
      if (entry.isDirectory()) {
        await copyDeclarations(join(sourceTypes, file), join(outputTypes, file));
        continue;
      }
      if (!file.endsWith(".d.ts")) continue;
      let content = await readFile(join(sourceTypes, file), "utf8");
      // Style side-effect imports are meaningless in types; drop them.
      content = content
        .split("\n")
        .filter((line) => !/^\s*import\s+["'](?:\.\/|\.\.\/ui\/)[^"']+\.css["'];?\s*$/.test(line))
        .join("\n");
      content = content.replaceAll("@/components/ui/chat-model", "../../ui/chat-model");
      content = content.replaceAll('"../../lib/emoji-icon-picker', '"../lib/emoji-icon-picker');
      await writeFile(join(outputTypes, file), content);
    }
  }
  for (const [sourceTypes, outputTypes] of [[uiTypes, distUiTypes], [join(typesTmp, "src/lib/chat-adapters"), join(distDir, "types/lib/chat-adapters")]]) {
    await copyDeclarations(sourceTypes, outputTypes);
  }
  const emojiLibTypes = join(distDir, "types/lib");
  await mkdir(emojiLibTypes, { recursive: true });
  for (const file of await readdir(join(typesTmp, "src/lib"))) {
    if ((file.startsWith("emoji-icon-picker") || file.startsWith("chat-runtime")) && file.endsWith(".d.ts")) {
      const content = (await readFile(join(typesTmp, "src/lib", file), "utf8")).replaceAll("../components/ui/", "../ui/").replaceAll("@/components/ui/chat-model", "../ui/chat-model");
      await writeFile(join(emojiLibTypes, file), content);
    }
  }
  for (const name of ENTRIES) {
    const raw = await readFile(join(wrapperTypes, `${name}.d.ts`), "utf8");
    const rewritten = raw.replaceAll(
      "../../../src/components/ui/",
      "./types/ui/",
    ).replaceAll("../../../src/lib/chat-adapters/", "./types/lib/chat-adapters/")
      .replaceAll("../../../src/lib/emoji-icon-picker", "./types/lib/emoji-icon-picker");
    const resolved = rewritten.replaceAll("../../../src/lib/chat-runtime", "./types/lib/chat-runtime");
    if (resolved.includes("../../../src/")) {
      throw new Error(`Unresolved source escape in ${name}.d.ts`);
    }
    await writeFile(join(distDir, `${name}.d.ts`), resolved);
  }
  await assertDeclarationClosure({
    distDir,
    entries: ENTRIES.map((name) => join(distDir, `${name}.d.ts`)),
  });
  await rm(typesTmp, { recursive: true, force: true });

  // 4. Fail-closed self-checks.
  const distFiles = (await readdir(distDir)).sort();
  for (const name of ENTRIES) {
    for (const ext of [".js", ".d.ts"]) {
      if (!distFiles.includes(`${name}${ext}`)) {
        throw new Error(`Missing dist output: dist/${name}${ext}`);
      }
    }
  }
  for (const css of ["styles.css", "components.css", "snippet-preview.css", "typeset.css", "postcard.css", "charts.css", "graphs.css", "markdown.css", "conversation.css", "full.css"]) {
    if (!distFiles.includes(css)) throw new Error(`Missing dist output: dist/${css}`);
  }
  const indexJs = await readFile(join(distDir, "index.js"), "utf8");
  const componentsJs = await readFile(join(distDir, "components.js"), "utf8");
  const chartsJs = await readFile(join(distDir, "charts.js"), "utf8");
  const canonicalChartJs = await readFile(join(distDir, "ui/chart.js"), "utf8");
  const nonChartComponentsJs = await readFile(join(distDir, "ui/components-non-chart.js"), "utf8");
  if (indexJs.includes("lucide-react") || indexJs.includes("d3-sankey")) {
    throw new Error("Core entry must stay lean: unexpected heavy import in dist/index.js");
  }
  if (componentsJs.includes("d3-sankey") || nonChartComponentsJs.includes("d3-sankey")) {
    throw new Error("Components entry must exclude charts: d3-sankey found in its transitive output");
  }
  if (/from ["'](?:react-markdown|remark-gfm|@tanstack\/|ai["'])/.test(componentsJs)) throw new Error("Core components entry leaked optional conversational dependencies");
  if (!componentsJs.includes("./ui/components-non-chart.js") || !chartsJs.includes("./ui/chart.js") || !canonicalChartJs.includes("@tanstack/react-charts")) {
    throw new Error("Charts entry must re-export the typed canonical Chart host");
  }
  if (/Chart|@tanstack\/(?:charts|react-charts)/.test(nonChartComponentsJs)) throw new Error("Ordinary aggregate imports the optional Chart host");
  assertNoCssImports(bundleMetafile);
  assertNoCssImports(nonChartMetafile);
  const emittedJs = new Set([
    ...ENTRIES.map(name => join(distDir, `${name}.js`)),
    ...Object.keys(canonicalMetafile.outputs).filter(file => file.endsWith(".js")),
    ...Object.keys(nonChartMetafile.outputs).filter(file => file.endsWith(".js")),
  ]);
  for (const file of emittedJs) assertNoForbidden(file, await readFile(file, "utf8"));
  const fullCss = await readFile(join(distDir, "full.css"), "utf8");
  const firstImportIdx = fullCss.indexOf("@import");
  const firstRuleIdx = fullCss.search(/^[^@/ \n][^{]*\{/m);
  if (firstImportIdx !== -1 && firstRuleIdx !== -1 && firstImportIdx > firstRuleIdx) {
    throw new Error("dist/full.css has @import after rules (invalid CSS order)");
  }

  return {
    distDir,
    entries: ENTRIES.length,
    files: distFiles,
    jsCount: ENTRIES.length,
    metafile: bundleMetafile,
    dtsCount: ENTRIES.length + (await readdir(distUiTypes)).length + (await readdir(join(distDir, "types/lib/chat-adapters"))).length,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const result = await buildPackage();
    process.stdout.write(
      `Ghost package: ${result.entries} entries → ${result.distDir} (${result.files.length} files)\n`,
    );
  } catch (error) {
    process.stderr.write(`Ghost package build failed: ${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  }
}
