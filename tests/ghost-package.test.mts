import test from "node:test";
// Run the adversarial declaration fixtures in the established package CI lane.
import "./ghost-declarations.test.mts";
import assert from "node:assert/strict";
import cssBaselines from "./fixtures/package-css-baselines.json" with { type: "json" };
import { spawnSync } from "node:child_process";
import { cp, mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { createRequire } from "node:module";
import type { SpawnSyncReturns } from "node:child_process";

type PackageManifest = {
  name: string;
  version: string;
  private: boolean;
  publishConfig?: { access?: string; registry?: string };
  repository?: { url?: string };
  exports: Record<string, { types: string; import: string }>;
  peerDependencies: Record<string, string>;
  peerDependenciesMeta: Record<string, { optional?: boolean }>;
  dependencies: Record<string, string>;
};
type TarballListing = { files: { path: string }[] }[];

const require = createRequire(import.meta.url);
const { generateGhostTokenSource } = require("../scripts/ui-token-source.mts");

const REPO_ROOT = resolve(import.meta.dirname, "..");
const PKG_DIR = join(REPO_ROOT, "packages/ghost-ui");
const LICENSE = await readFile(join(REPO_ROOT, "LICENSE"), "utf8");

const ENTRIES = ["index", "components", "theme", "charts", "markdown", "conversation", "chat-adapter-tanstack", "chat-adapter-ai-sdk"];
const CSS_BUNDLES = ["styles.css", "tokens.css", "components.css", "snippet-preview.css", "typeset.css", "postcard.css", "charts.css", "markdown.css", "conversation.css", "full.css"];
const FORBIDDEN_PATH_PARTS = [
  "design/",
  "docs/",
  ".agents/",
  "agentation",
  "kumo",
  "cloudflare",
  "wrangler",
  ".stories",
  "stories/",
  "storybook",
];

function run(command: string, args: string[], cwd: string): SpawnSyncReturns<string> {
  const result = spawnSync(command, args, { encoding: "utf8", cwd });
  assert.equal(
    result.status,
    0,
    `${command} ${args.join(" ")} failed:\n${result.stdout}\n${result.stderr}`,
  );
  return result;
}

test("ghost import package builds green from the canonical source", () => {
  run(process.execPath, [join(PKG_DIR, "scripts/build.mts")], REPO_ROOT);
});

test("root, aggregate and subpath imports share compound owners and inherited state", async () => {
  const load = (name: string) => import(pathToFileURL(join(PKG_DIR, "dist", name)).href);
  const [core, field, input, components, postcard, voice] = await Promise.all([
    load("index.js"), load("ui/field.js"), load("ui/input.js"), load("components.js"), load("ui/postcard.js"), load("ui/voice-indicator.js"),
  ]);
  assert.equal(core.Field.Root, field.Field.Root);
  assert.equal(core.Input, input.Input);
  assert.equal(components.Postcard, postcard.Postcard);
  assert.equal(components.PostcardRoot, postcard.Postcard.Root);
  assert.equal(core.VoiceIndicator, voice.VoiceIndicator);
  assert.equal(components.VoiceIndicator, voice.VoiceIndicator);
  const React = require("react");
  const { renderToStaticMarkup } = require("react-dom/server");
  const html = renderToStaticMarkup(React.createElement(core.Field.Root, { variant: "subtle" },
    React.createElement(input.Input, { "aria-label": "Mixed imports" })));
  assert.match(html, /<input[^>]*data-variant="subtle"/);
  const card = renderToStaticMarkup(React.createElement(components.Postcard.Root, {},
    React.createElement(postcard.Postcard.Front, {}, "Shared face")));
  assert.match(card, /Shared face/);
  assert.match(card, /data-face="front"/);
});

test("package ships wrappers only — no forked component source", async () => {
  const srcFiles = (await readdir(join(PKG_DIR, "src"))).sort();
  assert.ok(srcFiles.length > 0);
  for (const file of srcFiles) {
    assert.match(file, /\.ts$/, `wrapper sources must be .ts re-exports, found ${file}`);
    assert.ok(
      !file.endsWith(".tsx") && !file.endsWith(".css"),
      `forked implementation file rejected: src/${file}`,
    );
  }
  for (const file of srcFiles) {
    if (file === "css.d.ts") continue;
    const content = await readFile(join(PKG_DIR, "src", file), "utf8");
    assert.match(
      content,
      /from ['"]\.\.\/\.\.\/\.\.\/src\/(?:components\/ui\/|lib\/(?:chat-adapters\/|chat-runtime(?:-react)?['"]|emoji-icon-picker(?:-(?:accent|adapters|data))?['"]))/,
      `${file} must re-export a canonical component implementation`,
    );
  }
});

test("packed tarball contains the MIT license and only allowed package files", async () => {
  const result = run("npm", ["pack", "--dry-run", "--ignore-scripts", "--json"], PKG_DIR);
  const parsed: TarballListing = JSON.parse(result.stdout);
  const files = parsed[0].files.map((entry) => entry.path).sort();
  assert.ok(files.length > 0, "pack must list files");
  for (const file of files) {
    assert.match(
      file,
      /^(package\.json|README\.md|LICENSE|dist\/)/,
      `tarball allowlist violation: ${file}`,
    );
    const lower = file.toLowerCase();
    for (const forbidden of FORBIDDEN_PATH_PARTS) {
      assert.ok(
        !lower.includes(forbidden),
        `tarball contamination rejected: ${file} matches ${forbidden}`,
      );
    }
  }
  assert.ok(files.includes("LICENSE"), "tarball must ship the package MIT license");
  assert.equal(await readFile(join(PKG_DIR, "LICENSE"), "utf8"), LICENSE, "package LICENSE must match repository LICENSE byte-for-byte");
  for (const name of ENTRIES) {
    assert.ok(files.includes(`dist/${name}.js`), `tarball missing dist/${name}.js`);
    assert.ok(files.includes(`dist/${name}.d.ts`), `tarball missing dist/${name}.d.ts`);
  }
  for (const css of CSS_BUNDLES) {
    assert.ok(files.includes(`dist/${css}`), `tarball missing dist/${css}`);
  }
  const compiledModules = files.filter((file) => file.startsWith("dist/ui/"));
  assert.ok(compiledModules.length > 0, "tarball must include compiled canonical modules");
  for (const file of compiledModules) {
    assert.match(file, /^dist\/ui\/[A-Za-z0-9_-]+(?:\.types)?\.js$/, `compiled module allowlist violation: ${file}`);
  }
  for (const required of ["message.js", "conversation.js", "markdown.js"]) {
    assert.ok(compiledModules.includes(`dist/ui/${required}`), `tarball missing canonical module ${required}`);
  }
});

test("exports map and types resolve to shipped files", async () => {
  const pkg: PackageManifest = JSON.parse(await readFile(join(PKG_DIR, "package.json"), "utf8"));
  assert.equal(pkg.name, "@collectivecreation/ghost-ui", "final public identity");
  assert.equal(pkg.version, "0.1.1", "final public version");
  assert.equal(pkg.private, false, "published package must not be private");
  assert.equal(pkg.publishConfig?.access, "public", "scoped package needs public access");
  assert.ok(pkg.exports["."], "core export required");
  for (const name of ENTRIES) {
    const key = name === "index" ? "." : `./${name}`;
    const target = pkg.exports[key];
    assert.ok(target, `exports map missing ${key}`);
    for (const file of [target.types, target.import]) {
      const disk = join(PKG_DIR, file);
      await readFile(disk, "utf8").catch(() => {
        throw new Error(`exports target missing on disk: ${key} -> ${file}`);
      });
    }
  }
  for (const css of CSS_BUNDLES) {
    await readFile(join(PKG_DIR, "dist", css), "utf8").catch(() => {
      throw new Error(`css bundle missing on disk: dist/${css}`);
    });
  }
  // Types must be self-contained: no escapes back to repo source.
  for (const name of ENTRIES) {
    const dts = await readFile(join(PKG_DIR, "dist", `${name}.d.ts`), "utf8");
    for (const match of dts.matchAll(/(?:from|import)\s*["']([^"']+)["']/g)) {
      const spec = match[1];
      if (!spec.startsWith(".")) continue;
      const target = resolve(join(PKG_DIR, "dist", `${name}.d.ts`), "..", spec);
      assert.ok(target.startsWith(join(PKG_DIR, "dist") + "/"), `${name}.d.ts escapes the package: ${spec}`);
      const candidates = [target, `${target}.d.ts`, `${target}.js`, `${target}/index.d.ts`];
      let found = false;
      for (const candidate of candidates) { try { await readFile(candidate); found = true; break; } catch {} }
      assert.ok(found, `${name}.d.ts has dangling relative dependency: ${spec}`);
    }
    assert.ok(dts.includes("export"), `${name}.d.ts declares no exports`);
  }
});

test("package metadata exposes every optional peer without making it required", async () => {
  const pkg: PackageManifest = JSON.parse(await readFile(join(PKG_DIR, "package.json"), "utf8"));
  const expected = {
    "lucide-react": "^0.561.0",
    motion: "^12.0.0",
    "@tanstack/charts": "1.1.0",
    "@tanstack/react-charts": "1.1.0",
    "react-markdown": "^10.1.0",
    "remark-gfm": "^4.0.1",
    "react-syntax-highlighter": "^16.1.1",
    "@tanstack/ai": "1.4.0",
    "@tanstack/ai-client": "1.1.0",
    "@tanstack/ai-react": "1.0.2",
  };
  assert.deepEqual(Object.fromEntries(Object.keys(expected).map((name) => [name, pkg.peerDependencies[name]])), expected);
  for (const [name, range] of Object.entries(expected)) {
    assert.equal(pkg.peerDependenciesMeta?.[name]?.optional, true, `${name} must remain an optional peer`);
    if (name.startsWith("@tanstack/")) assert.match(range, /^\d+\.\d+\.\d+$/, `${name} uses the tested type contract`);
    else assert.match(range, /^[~^]/, `${name} peer range remains compatible`);
  }
  // clsx + tailwind-merge are runtime deps (not optional peers): the packaged
  // Postcard implementation imports both, the bundler
  // keeps them external, so consumers must install them. Verified resolving
  // in the strict outside-repo consumer (evidence/r1-strict, 2026-09-17).
  assert.deepEqual(pkg.dependencies, { "class-variance-authority": "^0.7.1", "@fontsource/ibm-plex-sans": "^5.3.0", "@fontsource/nothing-you-could-do": "^5.3.0", "@fontsource/playwrite-ca": "5.3.0", "@react-aria/dnd": "3.12.1", clsx: "^2.1.1", "tailwind-merge": "^3.0.2" }, "optional peers must not become runtime dependencies");
});

test("prepublish guard accepts final identity and rejects provisional/incomplete manifests", async () => {
  const { validateReleaseManifest } = await import(pathToFileURL(join(PKG_DIR, "scripts/validate-release.mts")).href);
  const current: PackageManifest = JSON.parse(await readFile(join(PKG_DIR, "package.json"), "utf8"));
  assert.deepEqual(validateReleaseManifest(current), [], `final identity must validate clean, got: ${validateReleaseManifest(current).join("; ")}`);
  const provisional = { ...current, private: true, name: "@ghost-ui/local-test", version: "0.0.0-local" };
  delete provisional.publishConfig;
  assert.ok(validateReleaseManifest(provisional).some((error: string) => error.includes("private:true")));
  assert.ok(validateReleaseManifest(provisional).some((error: string) => error.includes("provisional")));
  const incomplete = { ...current, private: false, name: "@ghost-ui/future", version: "1.0.0" };
  delete incomplete.publishConfig;
  delete incomplete.repository;
  const errors = validateReleaseManifest(incomplete);
  assert.ok(errors.includes("publishConfig.registry is required"));
  assert.ok(errors.includes("repository.url is required"));
});

test("packed dist entries import cleanly with separated heavy deps", async () => {
  const distUrl = (file: string) => pathToFileURL(join(PKG_DIR, "dist", file)).href;
  const core = await import(distUrl("index.js"));
  for (const name of ["Accordion", "Dialog", "Tooltip"]) {
    assert.ok(core[name], `core missing export ${name}`);
  }
  const components = await import(distUrl("components.js"));
  assert.ok(components.Button && components.Tabs && components.Progress.Clock && components.Progress.Background && components.Postcard);
  assert.ok(!("GhostButton" in components) && !("GhostTabs" in components), "legacy component aliases must not be public");
  assert.ok(!("SankeyChart" in components), "charts must not ship in the components entry");
  assert.ok(!("TimeseriesChart" in components), "charts must not ship in the components entry");
  const charts = await import(distUrl("charts.js"));
  assert.ok(charts.Chart, "optional charts entry must export the canonical Chart host");
  const conversation = await import(distUrl("conversation.js"));
  assert.ok(conversation.Message && conversation.Composer && conversation.Chat && conversation.MessageParts);
  const markdown = await import(distUrl("markdown.js"));
  assert.ok(markdown.Markdown);
  const tanstack = await import(distUrl("chat-adapter-tanstack.js"));
  assert.equal(typeof tanstack.createTanStackAdapter, "function");
  const aiSdk = await import(distUrl("chat-adapter-ai-sdk.js"));
  assert.equal(typeof aiSdk.createAiSdkAdapter, "function");
  const indexJs = await readFile(join(PKG_DIR, "dist/index.js"), "utf8");
  assert.ok(!indexJs.includes("lucide-react") && !indexJs.includes("d3-sankey"));
  const componentsJs = await readFile(join(PKG_DIR, "dist/components.js"), "utf8");
  assert.ok(!componentsJs.includes("d3-sankey"));
});

test("real clean consumer imports components and SSRs Button plus Message without chart or adapter peers", async () => {
  const dir = await mkdtemp(join(tmpdir(), "ghost-clean-consumer-"));
  try {
    await cp(join(PKG_DIR, "dist"), join(dir, "dist"), { recursive: true });
    await cp(join(PKG_DIR, "package.json"), join(dir, "package.json"));
    const nm = join(dir, "node_modules");
    await mkdir(nm, { recursive: true });
    for (const peer of [
      "react",
      "react-dom",
      "clsx",
      "tailwind-merge",
      "lucide-react",
      "motion",
      "react-syntax-highlighter",
      "@react-aria/dnd",
      "embla-carousel-react",
      "react-resizable-panels",
      "@tanstack/react-table",
      "@tanstack/react-virtual",
    ]) {
      await mkdir(dirname(join(nm, peer)), { recursive: true });
      await symlink(join(REPO_ROOT, "node_modules", peer), join(nm, peer), "dir");
    }
    await symlink(join(REPO_ROOT, "node_modules", "@base-ui"), join(nm, "@base-ui"), "dir");
    const fixture = join(dir, "consumer.mjs");
    await writeFile(fixture, `
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Button, Message, MessageBody } from "./dist/components.js";

const html = renderToStaticMarkup(React.createElement(
  "div",
  null,
  React.createElement(Button, null, "Send"),
  React.createElement(Message, { actor: "assistant" }, React.createElement(MessageBody, null, "Ready")),
));
if (!html.includes("ui-button") || !html.includes("ui-message") || !html.includes("Ready")) {
  throw new Error("clean consumer SSR did not render Button and Message");
}
`);
    run(process.execPath, [fixture], dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("Button declaration consumers can resolve the declared variant dependency outside this repository", async () => {
  const ts = (await import("typescript")).default;
  const { extractImports } = await import("../scripts/build-ghost-release.mts");
  const metadata = JSON.parse(await readFile(join(PKG_DIR, "package.json"), "utf8"));
  assert.ok(metadata.dependencies["class-variance-authority"]);
  const dir = await mkdtemp(join(tmpdir(), "ghost-button-types-"));
  try {
    const declaration = join(dir, "button.d.ts");
    const content = await readFile(join(PKG_DIR, "dist/types/ui/button.d.ts"), "utf8");
    await writeFile(declaration, content);
    const dependencies = extractImports(content, { filename: declaration, ts }).filter(spec => spec.startsWith("class-variance-authority"));
    assert.ok(dependencies.length > 0, "exercise actual emitted declarations");
    const options = { moduleResolution: ts.ModuleResolutionKind.NodeNext, preserveSymlinks: true };
    for (const spec of dependencies) assert.equal(ts.resolveModuleName(spec, declaration, options, ts.sys).resolvedModule, undefined);
    await mkdir(join(dir, "node_modules"));
    await symlink(join(REPO_ROOT, "node_modules/class-variance-authority"), join(dir, "node_modules/class-variance-authority"), "dir");
    for (const spec of dependencies) assert.ok(ts.resolveModuleName(spec, declaration, options, ts.sys).resolvedModule, spec);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test("charts entry imports with its documented TanStack peers", async () => {
  const dir = await mkdtemp(join(tmpdir(), "ghost-chart-consumer-"));
  try {
    await cp(join(PKG_DIR, "dist"), join(dir, "dist"), { recursive: true });
    await cp(join(PKG_DIR, "package.json"), join(dir, "package.json"));
    const nm = join(dir, "node_modules");
    await mkdir(nm, { recursive: true });
    for (const peer of ["react", "react-dom", "lucide-react", "motion", "clsx", "tailwind-merge"]) {
      await symlink(join(REPO_ROOT, "node_modules", peer), join(nm, peer), "dir");
    }
    await symlink(join(REPO_ROOT, "node_modules", "@base-ui"), join(nm, "@base-ui"), "dir");
    await symlink(join(REPO_ROOT, "node_modules", "@tanstack"), join(nm, "@tanstack"), "dir");
    const fixture = join(dir, "consumer.mjs");
    await writeFile(fixture, `
import { Chart } from "./dist/charts.js";
if (typeof Chart !== "function") {
  throw new Error("Chart entry did not load with TanStack peers supplied");
}
`);
    run(process.execPath, [fixture], dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("root stays private with the registry contract intact", async () => {
  const root = JSON.parse(await readFile(join(REPO_ROOT, "package.json"), "utf8"));
  assert.equal(root.private, true, "root package must stay private:true");
  assert.ok(!("workspaces" in root), "no workspace publishing config on root");
  assert.ok(root.scripts["ghost:registry"], "registry build contract must survive");
  assert.ok(root.scripts["build:registry"], "registry release contract must survive");
});

test("package styles.css is the single token entry: prelude bytes match the registry and occur once", async () => {
  // Token migration closure: canonical definitions plus aliases ship
  // exactly once at the head of styles.css/full.css (byte-identical with
  // the ghost-tokens registry payload); structural bundles carry values
  // only through var() references, never repeated definitions.
  const prelude = generateGhostTokenSource(REPO_ROOT);
  const styles = await readFile(join(PKG_DIR, "dist", "styles.css"), "utf8");
  const full = await readFile(join(PKG_DIR, "dist", "full.css"), "utf8");
  assert.ok(styles.startsWith(prelude), "styles.css must open with the shared token prelude");
  assert.equal(styles.split(prelude).length - 1, 1, "styles.css must contain one token prelude");
  assert.equal(full.split(prelude).length - 1, 1, "full.css must contain one token prelude");
  for (const name of ["components.css", "postcard.css", "conversation.css", "markdown.css"]) {
    const content = await readFile(join(PKG_DIR, "dist", name), "utf8");
    assert.equal(
      (content.match(/(?:^|[;{])\s*--primary\s*:/gm) ?? []).length,
      0,
      `dist/${name} must not repeat canonical token definitions`,
    );
  }
});

test("dist CSS relative @imports resolve to shipped files (P2b consumer proof)", async () => {
  // P2b found dist/charts.css is a one-line `@import "./components.css"`;
  // a consumer bundler can only resolve it when the target ships beside it.
  const cssFiles = (await readdir(join(PKG_DIR, "dist"))).filter((f) => f.endsWith(".css"));
  assert.ok(cssFiles.length > 0, "no css bundles on disk");
  for (const file of cssFiles) {
    const content = await readFile(join(PKG_DIR, "dist", file), "utf8");
    for (const match of content.matchAll(/@import\s+(?:url\(\s*)?["']([^"']+)["']/g)) {
      const spec = match[1];
      if (spec.startsWith("./") || spec.startsWith("../")) {
        const target = resolve(join(PKG_DIR, "dist"), dirname(file), spec);
        await readFile(target, "utf8").catch(() => {
          throw new Error(`dangling css @import: dist/${file} -> ${spec}`);
        });
        continue;
      }
      // Bare @imports must resolve through the package's declared hard
      // dependency (@fontsource/ibm-plex-sans, required by tokens.css) —
      // never through an undeclared package.
      const name = spec.startsWith("@") ? spec.split("/").slice(0, 2).join("/") : spec.split("/")[0];
      const pkg = JSON.parse(await readFile(join(PKG_DIR, "package.json"), "utf8"));
      assert.ok(
        name in (pkg.dependencies ?? {}),
        `${file} has a bare @import outside the declared dependencies: ${spec}`,
      );
    }
  }
});

test("core entry imports without optional peers; optional entries fail cleanly (P2b matrix, offline)", async () => {
  // Mirrors the P2b clean-consumer matrix without network: an isolated dir
  // with only dependencies and required peers resolvable. Core must import; every
  // optional entry must reject naming its missing optional package.
  const dir = await mkdtemp(join(tmpdir(), "ghost-p2b-"));
  try {
    await cp(join(PKG_DIR, "dist"), join(dir, "dist"), { recursive: true });
    await cp(join(PKG_DIR, "package.json"), join(dir, "package.json"));
    const metadata: PackageManifest = JSON.parse(await readFile(join(dir, "package.json"), "utf8"));
    const nm = join(dir, "node_modules");
    await mkdir(nm, { recursive: true });
    const required = new Set([
      ...Object.keys(metadata.dependencies ?? {}),
      ...Object.keys(metadata.peerDependencies ?? {}).filter(name => !metadata.peerDependenciesMeta?.[name]?.optional),
    ]);
    for (const dependency of required) {
      const target = join(nm, dependency);
      await mkdir(dirname(target), { recursive: true });
      await symlink(join(REPO_ROOT, "node_modules", dependency), target, "dir");
    }
    const core = await import(pathToFileURL(join(dir, "dist", "index.js")).href);
    assert.ok(core.Dialog, "core must import with required peers only");
    const { VoiceIndicator } = await import(pathToFileURL(join(dir, "dist", "ui", "voice-indicator.js")).href);
    assert.equal(core.VoiceIndicator, VoiceIndicator, "the direct VoiceIndicator export must load without graphics peers");
    const React = require("react");
    const { renderToStaticMarkup } = require("react-dom/server");
    const voice = renderToStaticMarkup(React.createElement(VoiceIndicator, { state: "error", size: "sm" }));
    assert.match(voice, /data-renderer="static"/);
    assert.match(voice, /<svg[^>]*aria-hidden="true"/);
    assert.match(voice, />Error<\/span>/);
    // Lazy highlighting changes linking order; the error must still name a declared optional peer.
    const optionalPeers = new Set(Object.entries(metadata.peerDependenciesMeta).filter(([, meta]) => meta.optional).map(([name]) => name));
    for (const entry of ["components", "conversation"]) {
      await assert.rejects(
        import(pathToFileURL(join(dir, "dist", `${entry}.js`)).href),
        (error) => {
          if (typeof error !== "object" || error === null || !("code" in error)) return false;
          if (error.code !== "ERR_MODULE_NOT_FOUND") return false;
          const missingPackage = String("message" in error ? error.message : undefined).match(/^Cannot find package '([^']+)'/)?.[1];
          return missingPackage !== undefined && optionalPeers.has(missingPackage);
        },
        `${entry} must fail naming a declared missing optional peer`,
      );
    }
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("components entry tree-shakes a Message consumer without unrelated owners", async () => {
  const { build } = await import("esbuild");
  const result = await build({
    stdin: {
      contents: [
        'import { Message, MessageBody } from "./packages/ghost-ui/dist/components.js";',
        "globalThis.__messageReceipt = [Message, MessageBody];",
      ].join("\n"),
      resolveDir: REPO_ROOT,
      sourcefile: "message-consumer.tsx",
      loader: "tsx",
    },
    bundle: true,
    format: "esm",
    platform: "browser",
    target: "es2022",
    minify: true,
    write: false,
    metafile: true,
    external: [
      "react",
      "react-dom",
      "react/jsx-runtime",
      "@base-ui/*",
      "lucide-react",
      "motion",
      "clsx",
      "tailwind-merge",
    ],
  });
  const code = result.outputFiles[0].text;
  // Shared canonical owners include the icons used by Message rather than a Lucide peer import.
  assert.ok(code.length <= Math.ceil(13_211 * 1.2), `Message consumer bundle is ${code.length}B`);
  for (const unrelated of ["VerticalCalendar", "CalendarEvent", "Questionnaire", "Snippet", "TableOfContents", "react-markdown", "remark-gfm", "@tanstack/ai-client", "@tanstack/ai-react"]) {
    assert.doesNotMatch(code, new RegExp(unrelated.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), `Message consumer retained unrelated ${unrelated}`);
  }
  assert.doesNotMatch(code, /from\s*["'](?:react-markdown|remark-gfm|@tanstack\/)/, "Message consumer retained optional runtime import");
});

test("dist bundle sizes stay within measured canonical baseline (flag >20% growth)", async () => {
  // B16a baseline: bytes of packages/ghost-ui/dist built from the current
  // canonical source (sibling UI-gap work included). P2a recorded only CSS
  // line counts, so this table is the first byte baseline; growth beyond
  // 1.2x fails with the filename so the cause can be traced to a source
  // change. Shrinkage never fails.
  const { stat } = await import("node:fs/promises");
  const BASELINE = {
    // 2026-09-28: Accordion now composes the canonical SharedBackground and
    // embeds Lucide's small SVG path. The core entry still excludes optional
    // icon and chart packages (checked by the package build).
    // 2026-10-01: current canonical controls; lean core still excludes doc owners/icons.
    "index.js": 41405,
    // 2026-09-16: VerticalCalendar v2 merged into the components entry
    // (local ./vertical-calendar bundle, d3-free); re-baselined 29574→72482.
    // 2026-09-17: canonical Postcard relocation + control fixes + new
    // GhostSharedBackground primitive (R1/batch19 working tree, no heavy
    // dep leak — d3 absent, motion/clsx/tailwind-merge external);
    // re-baselined 72482→102923.
    // 2026-09-20: Preview docs surface now owns the full streaming-safe
    // source disclosure implementation; re-baselined 102923→130720.
    // 2026-10-02 B5: components.js is now a small export wrapper. The
    // complete canonical graph is measured separately below so this budget
    // cannot hide growth behind a tiny barrel.
    "components.js": 10340,
    // 2026-10-02 B5: charts re-export the canonical split component owner;
    // implementation bytes are included in the complete module graph below.
    "charts.js": 130,
    ...cssBaselines,
    "charts.css": 7786,
  };
  for (const [file, base] of Object.entries(BASELINE)) {
    const { size } = await stat(join(PKG_DIR, "dist", file)).catch(() => {
      throw new Error(`dist budget: missing file dist/${file}`);
    });
    assert.ok(
      size <= Math.ceil(base * 1.2),
      `dist budget: dist/${file} grew ${size}B vs baseline ${base}B (>20%)`,
    );
  }
  const moduleFiles = (await readdir(join(PKG_DIR, "dist", "ui"))).filter((file) => file.endsWith(".js"));
  const moduleBytes = (await Promise.all(moduleFiles.map(async (file) => (await stat(join(PKG_DIR, "dist", "ui", file))).size))).reduce((sum, size) => sum + size, 0);
  // Oct27 pre-change builder: 1,150,716B; measured before sharing the root graph.
  const moduleBaseline = 1150716;
  assert.ok(
    moduleBytes <= Math.ceil(moduleBaseline * 1.2),
    `dist budget: complete components module graph grew ${moduleBytes}B vs baseline ${moduleBaseline}B (>20%)`,
  );
});


test("CSS leak guard checks real imports and permits Preview filename metadata", async () => {
  const { build } = await import("esbuild");
  const { assertNoCssImports } = await import("../packages/ghost-ui/scripts/build.mts");
  const bundle = await build({
    stdin: { contents: 'import "./styles.css"; export const filename = "Component.css";', resolveDir: REPO_ROOT },
    bundle: true, write: false, metafile: true, external: ["*.css"], format: "esm",
  });
  assert.throws(() => assertNoCssImports(bundle.metafile), /CSS import leaked/);
  const metadataOnly = await build({
    stdin: { contents: 'export const filename = "Component.css";' },
    bundle: true, write: false, metafile: true, format: "esm",
  });
  assert.doesNotThrow(() => assertNoCssImports(metadataOnly.metafile));
});
