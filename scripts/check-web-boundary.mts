#!/usr/bin/env node
// P1a production-app boundary guard (extended P1b-4 for the cutover).
//
// Verifies that the isolated production app (default apps/web) does not pull
// dev-only or legacy code back in: studio HTML/demo modules (design/,
// design-system/), Agentation, Kumo, private notes (.agents/, *.md/*.txt
// imports), or the legacy src/routes app. Also verifies build-output
// separation (fail-closed when --check-build is requested: SSR client/server
// shape, no studio artboard HTML, no Agentation/Kumo/private-note asset
// names leaked into the emitted output) and deploy-config separation (the
// app wrangler config must name the production Worker and serve the app
// output dir; the root deploy/build scripts must target apps/web, never the
// studio config), and that the root package stays private.
//
// Importing this module performs no I/O; all filesystem work happens inside
// checkAppBoundary() or the CLI entry below. Import parsing uses the
// installed TypeScript compiler so comments and string literals are never
// mistaken for imports; CSS @import statements are parsed as well. Symlinked
// files are resolved to their real path (repo root canonicalized first, so
// platform links like macOS /var -> /private/var are not false positives) and
// fail as `symlink-escape` when the real target leaves the allowed roots.
// Non-literal computed imports (import(expr)) are not resolvable statically
// and are out of scope by design; runtime-constructed asset URLs (fetch, new
// URL(...)) and CSS url() payload references are not tracked either — this
// checker makes no sandboxing claim about them.
import { readdir, readFile, stat, realpath } from "node:fs/promises";
import {
  resolve,
  dirname,
  join,
  relative,
  basename,
  extname,
  sep,
} from "node:path";
import { fileURLToPath } from "node:url";
import { builtinModules } from "node:module";
import ts from "typescript";

type Violation = { file?: string; from?: string; specifier?: string; target?: string; via?: string[]; reason: string | null; resolved?: string };
type FileViolation = Violation & { file: string };
type AliasMap = Record<string, string[]> | null;
type ExtractImportOptions = { filename?: string; ts?: typeof ts };
type ResolveResult = { resolved: string; real: string; symlinkEscape: boolean };
type CheckContext = { fromFile: string; appDir: string; repoRoot: string; aliasMap: AliasMap };
type DeployOptions = { repoRoot?: string; appDir?: string };
type ReleaseOptions = { appDir?: string; repoRoot?: string; production?: boolean };
type BuildReleaseOptions = { appDir?: string; repoRoot?: string; buildDir?: string };
type BoundaryOptions = { repoRoot?: string; appDir?: string; checkBuild?: boolean; buildDir?: string };
type BoundaryResult = { filesChecked: number; violations: Violation[] };
type BuildReportOptions = { json?: boolean; appDir?: string; checkBuild?: boolean };
type TsConfigShape = { compilerOptions?: { baseUrl?: string; paths?: Record<string, string | string[]> } };

const REPO_ROOT = resolve(import.meta.dirname, "..");
const SOURCE_EXTS = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".mts",
  ".cts",
]);
const CSS_EXT = ".css";
const SCAN_EXTS = new Set([...SOURCE_EXTS, CSS_EXT]);
const SHARED_RUNTIME_FILES = new Set([
  "src/lib/chat-runtime", "src/lib/chat-runtime.ts",
  "src/lib/chat-runtime-react", "src/lib/chat-runtime-react.tsx",
]);

// Local repo-relative roots the new app may import from. Everything else
// under the repo is dev-only or legacy. src/lib is intentionally NOT listed:
// src/lib/catalog.ts imports design-system/ (verified 2026-09-14); only the
// dependency-free cn() helper, exact pure adapters/catalogs and UI source are shared-safe.
const SHARED_LOCAL_PREFIXES = [
  "src/components/ui/",
  "src/lib/utils.ts",
  // These shared design-system styles are inert CSS contracts with no runtime
  // behavior. They are the single sources of truth for theme roles and the
  // Typeset reading system. Other design-system/ paths stay rejected.
  "design-system/tokens.css",
  "design-system/typeset.css",
];

// Bare package names (first path segment, or first two for @scopes) that the
// production app must never import. Matching is exact per path segment —
// e.g. "@cloudflare/vite-plugin" is legitimate Cloudflare tooling and must
// NOT match, while "@cloudflare/kumo/..." must. Never substring-match the
// whole specifier: that would reject legitimate framework strings.
const FORBIDDEN_BARE_PACKAGES = new Set([
  "agentation",
  "agentation-mcp",
  "wrangler",
  "@cloudflare/kumo",
]);
const FORBIDDEN_PATH_SEGMENT = new Set(["kumo"]);

// --- Pure helpers (no I/O) ---

// Extract literal module specifiers via the TypeScript AST (comments and
// string literals ignored). CSS files use @import parsing. Returns deduped
// specifiers in source order.
export function extractImports(content: unknown, options: ExtractImportOptions = {}): string[] {
  if (typeof content !== "string") return [];
  const { filename = "file.tsx", ts: tsModule = ts } = options;
  if (typeof filename === "string" && filename.endsWith(CSS_EXT)) {
    const found = [];
    const quoted = /@import\s+(?:url\(\s*)?["']([^"']+)["']\s*\)?/g;
    const bare = /@import\s+url\(\s*([^)"'\s;]+)\s*\)/g;
    let m;
    while ((m = quoted.exec(content)) !== null) found.push(m[1]);
    while ((m = bare.exec(content)) !== null) found.push(m[1]);
    return [...new Set(found)];
  }
  try {
    const sf = tsModule.createSourceFile(
      filename,
      content,
      tsModule.ScriptTarget.Latest,
      true,
      tsModule.ScriptKind.TSX,
    );
    const out: string[] = [];
    const visit = (node: ts.Node): void => {
      if (
        tsModule.isImportDeclaration(node) ||
        tsModule.isExportDeclaration(node)
      ) {
        const ms = node.moduleSpecifier;
        if (ms && tsModule.isStringLiteralLike(ms)) out.push(ms.text);
      } else if (tsModule.isCallExpression(node)) {
        const callee = node.expression;
        if (callee && callee.kind === tsModule.SyntaxKind.ImportKeyword) {
          const arg = node.arguments?.[0];
          if (arg && tsModule.isStringLiteralLike(arg)) out.push(arg.text);
        } else if (
          callee &&
          tsModule.isIdentifier(callee) &&
          callee.text === "require"
        ) {
          const arg = node.arguments?.[0];
          if (arg && tsModule.isStringLiteralLike(arg)) out.push(arg.text);
        }
      }
      tsModule.forEachChild(node, visit);
    };
    visit(sf);
    return [...new Set(out)];
  } catch {
    return [];
  }
}

// Classify a bare (non-relative, non-absolute, non-URL) specifier against the
// forbidden package set. Returns a reason string or null.
export function classifyBareSpecifier(spec: unknown): string | null {
  if (typeof spec !== "string" || spec === "") return "empty-import";
  const lower = spec.toLowerCase();
  const segments = lower.split("/");
  const name = spec.startsWith("@")
    ? segments.slice(0, 2).join("/")
    : segments[0];
  if (FORBIDDEN_BARE_PACKAGES.has(name)) return `forbidden:${name}`;
  if (segments.some((s) => FORBIDDEN_PATH_SEGMENT.has(s))) {
    return "forbidden:kumo-path";
  }
  return null;
}

// Classify a repo-relative import target path. Returns a reason or null.
// Precise path-prefix rules only — never broad substring matches on "docs"
// or "route", so legitimate framework identifiers and comments pass.
export function classifyLocalTarget(repoRelative: string): string | null {
  const rel = String(repoRelative).split(sep).join("/");
  if (rel === "" || rel.startsWith("..") || rel.startsWith("/")) {
    return "escapes-repo";
  }
  if (rel.startsWith("design/")) return "studio-design";
  if (rel.startsWith("design-system/")) {
    // Shared theme/Typeset files are allowlisted; everything else under
    // design-system/ (upstream snapshots, catalog, artboards) remains dev-only.
    if (rel === "design-system/tokens.css" || rel === "design-system/typeset.css") return null;
    return "studio-design";
  }
  if (rel === ".agents" || rel.startsWith(".agents/")) return "private-note";
  if (/(^|\/)private(\/|$)/i.test(rel)) return "private-note";
  // Authored code recipes are public product source, not arbitrary text notes.
  // Their transitive imports are still walked and checked below.
  if (/^apps\/web\/src\/demos\/ui-code\/[a-zA-Z0-9_./-]+\.(?:tsx|jsx)\.txt$/.test(rel)) return null;
  if (/\.md$/i.test(rel) || /\.txt$/i.test(rel)) return "private-note";
  if (
    rel === "src/routes" ||
    rel.startsWith("src/routes/") ||
    rel === "src/router.tsx" ||
    rel === "src/routeTree.gen.ts" ||
    rel === "src/worker.ts" ||
    rel === "src/styles.css"
  ) {
    return "legacy-app";
  }
  if (
    /^src\/lib\/chat-adapters\/(?:ai-sdk|tanstack|shared)(?:\.ts)?$/.test(rel) ||
    SHARED_RUNTIME_FILES.has(rel) ||
    /^src\/lib\/emoji-icon-picker(?:-(?:accent|adapters|data|defaults))?(?:\.ts)?$/.test(rel) ||
    SHARED_LOCAL_PREFIXES.some((prefix) => rel.startsWith(prefix)) ||
    SHARED_LOCAL_PREFIXES.includes(rel)
  ) {
    return null;
  }
  if (rel.startsWith("src/components/")) {
    return "legacy-component";
  }
  if (rel === "src" || rel.startsWith("src/")) return "legacy-app";
  if (
    rel === "apps/web" ||
    rel.startsWith("apps/web/") ||
    rel.startsWith("public/")
  ) {
    return null;
  }
  return null;
}

// Resolve an alias specifier (e.g. "@/...") using a tsconfig paths map of
// { prefix (without trailing *): [targets] }. Returns repo-relative
// candidates or null when no alias matches.
export function resolveAlias(spec: string, aliasMap: AliasMap): string[] | null {
  if (!aliasMap) return null;
  for (const [prefix, targets] of Object.entries(aliasMap)) {
    // Wildcard tsconfig keys ("@/*") arrive with the "*" stripped, so they
    // end in "/". Exact keys ("@components") match the whole specifier only.
    const rest = prefix.endsWith("/")
      ? spec.startsWith(prefix)
        ? spec.slice(prefix.length)
        : null
      : spec === prefix
        ? ""
        : null;
    if (rest === null) continue;
    return (targets ?? []).map((target) => `${target}${rest}`);
  }
  return null;
}

// Load compilerOptions.paths from an app tsconfig (best-effort; null when
// absent or unparseable — JSONC comments stripped minimally).
export async function loadAliasMap(appDir: string, repoRoot?: string): Promise<{ map: AliasMap; baseDir: string }> {
  const root = repoRoot ?? REPO_ROOT;
  let raw;
  try {
    raw = await readFile(join(appDir, "tsconfig.json"), "utf8");
  } catch {
    return { map: null, baseDir: appDir };
  }
  let parsed: TsConfigShape;
  try {
    parsed = JSON.parse(
      raw.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/.*$/gm, "$1"),
    );
  } catch {
    return { map: null, baseDir: appDir };
  }
  const options = parsed?.compilerOptions ?? {};
  const baseDir = options.baseUrl
    ? resolve(appDir, options.baseUrl)
    : appDir;
  const map: Record<string, string[]> = {};
  for (const [key, targets] of Object.entries(options.paths ?? {})) {
    const prefix = key.endsWith("*") ? key.slice(0, -1) : key;
    map[prefix] = (Array.isArray(targets) ? targets : [targets]).map((t) => {
      const rel = relative(root, resolve(baseDir, String(t).replace(/\*$/, "")))
        .split(sep)
        .join("/");
      return rel.endsWith("/") ? rel : `${rel}/`;
    });
  }
  return { map, baseDir };
}

const RESOLVE_EXTS = ["", ".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".css"];

// Resolve a repo-relative import target to an existing repo-relative file.
// Returns the file path or null when it cannot be resolved on disk.
// Symlinks are resolved to their real path: a link inside the app pointing
// outside the allowed roots is reported as { resolved, symlinkEscape: true }
// so checkAppBoundary() can fail it as `symlink-escape`.
export async function resolveLocalFile(repoRelative: string, repoRoot: string): Promise<ResolveResult | null> {
  const abs = resolve(repoRoot, repoRelative);
  const candidates = [...RESOLVE_EXTS.map((ext) => (ext === "" ? abs : abs + ext))];
  let found = null;
  for (const candidate of candidates) {
    try {
      const st = await stat(candidate);
      if (st.isFile()) {
        found = candidate;
        break;
      }
    } catch {
      // try next
    }
  }
  if (!found) {
    for (const index of ["index.ts", "index.tsx", "index.js"]) {
      try {
        const st = await stat(join(abs, index));
        if (st.isFile()) {
          found = join(abs, index);
          break;
        }
      } catch {
        // try next
      }
    }
  }
  if (!found) return null;
  const rel = relative(repoRoot, found).split(sep).join("/");
  let real = null;
  try {
    real = relative(repoRoot, await realpath(found)).split(sep).join("/");
  } catch {
    real = null;
  }
  if (real && real !== rel) {
    return { resolved: rel, real, symlinkEscape: Boolean(classifyLocalTarget(real)) };
  }
  return { resolved: rel, real: real ?? rel, symlinkEscape: false };
}

async function collectSourceFiles(dir: string): Promise<string[]> {
  const out: string[] = [];
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const entry of entries) {
    if (entry.name === "node_modules" || entry.name.startsWith(".")) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...(await collectSourceFiles(full)));
    } else if (entry.isFile() && SCAN_EXTS.has(extname(entry.name))) {
      out.push(full);
    }
  }
  return out.sort();
}

function isRemote(spec: string): boolean {
  return /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(spec);
}

const BUILTINS = new Set(
  builtinModules.flatMap((m) => [m, m.replace(/^node:/, "")]),
);

// Build-time generated files that legitimately do not exist before codegen
// (TanStack Router emits routeTree.gen.ts during dev/build).
const GENERATED_BASENAMES = new Set(["routeTree.gen.ts"]);

function isNodeBuiltin(spec: string): boolean {
  if (BUILTINS.has(spec)) return true;
  return spec.startsWith("node:") && BUILTINS.has(spec.slice("node:".length));
}

// Check one specifier. Returns a violation object or null.
export async function checkSpecifier(spec: string, context: CheckContext): Promise<Violation | null> {
  const { fromFile, appDir, repoRoot, aliasMap } = context;
  const fromRel = relative(repoRoot, fromFile).split(sep).join("/");
  if (spec === "") return { specifier: spec, from: fromRel, reason: "empty-import" };
  if (isNodeBuiltin(spec)) return null;
  if (isRemote(spec)) {
    return { specifier: spec, from: fromRel, reason: "remote-import" };
  }
  if (spec.startsWith(".") || spec.startsWith("/") || spec.startsWith("~/")) {
    // Strip Vite query suffixes (?raw, ?url, …) before resolving: the
    // on-disk target is the bare path (family 5A ?raw code excerpts).
    const bare = spec.split("?")[0];
    const base =
      bare.startsWith("/") || bare.startsWith("~/")
        ? repoRoot
        : dirname(fromFile);
    const target = relative(repoRoot, resolve(base, bare)).split(sep).join("/");
    const reason = classifyLocalTarget(target);
    if (reason) return { specifier: spec, from: fromRel, target, reason };
    const resolved = await resolveLocalFile(target, repoRoot);
    if (!resolved) {
      // Generated router tree may not exist until TanStack codegen runs.
      if (GENERATED_BASENAMES.has(`${basename(target)}.ts`)) return null;
      return { specifier: spec, from: fromRel, target, reason: "unresolved-local-import" };
    }
    if (resolved.symlinkEscape) {
      return { specifier: spec, from: fromRel, target: resolved.real, reason: "symlink-escape" };
    }
    return { specifier: spec, from: fromRel, target: resolved.resolved, reason: null, resolved: resolved.resolved };
  }
  const aliasTargets = resolveAlias(spec.split("?")[0], aliasMap);
  if (aliasTargets) {
    for (const target of aliasTargets) {
      const reason = classifyLocalTarget(target);
      if (reason) return { specifier: spec, from: fromRel, target, reason };
      const resolved = await resolveLocalFile(target, repoRoot);
      if (resolved) {
        if (resolved.symlinkEscape) {
          return { specifier: spec, from: fromRel, target: resolved.real, reason: "symlink-escape" };
        }
        return { specifier: spec, from: fromRel, target: resolved.resolved, reason: null, resolved: resolved.resolved };
      }
    }
    return { specifier: spec, from: fromRel, reason: "unresolved-local-import" };
  }
  const bareReason = classifyBareSpecifier(spec);
  if (bareReason) return { specifier: spec, from: fromRel, reason: bareReason };
  return null;
}

// These named authored source documents make the Citation/Chat/Activity examples
// usable without a remote dependency. No other public HTML is approved.
const PUBLIC_SOURCE_DOCUMENTS = new Set([
  "examples/mobile-rollout-plan.html",
  "examples/staging-support-sla.html",
  "examples/receipt-policy.html",
  "examples/refund-terms.html",
]);

const PUBLIC_TEXT_ASSETS = new Set([
  "licenses/lobe-icons.txt", "examples/item/README.txt", "images/README.txt", "audio/README.txt", "skill.md", "writing-skill.md", "ghost-ui-skill.md",
  "brand/downloads/LICENSE.txt", "brand/downloads/FONT-LICENSE.txt", "brand/downloads/brand-guide.md",
  "brand/pages/assets.md", "brand/pages/characters.md", "brand/pages/guidelines.md",
  "fonts/typeset/dm-sans-LICENSE.txt", "fonts/typeset/inter-LICENSE.txt", "fonts/typeset/plus-jakarta-sans-LICENSE.txt",
]);

// Check copied assets before a build. The output scan also compares public text bytes.
export async function checkPublicDir(appDir: string, repoRoot: string): Promise<FileViolation[]> {
  const violations: FileViolation[] = [];
  const dir = join(appDir, "public");
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return violations;
  }
  const walk = async (current: string): Promise<void> => {
    const items = await readdir(current, { withFileTypes: true });
    for (const item of items) {
      const full = join(current, item.name);
      if (item.isDirectory()) {
        await walk(full);
        continue;
      }
      if (!item.isFile()) continue;
      const rel = relative(repoRoot, full).split(sep).join("/");
      const lower = item.name.toLowerCase();
      const publicPath = relative(dir, full).split(sep).join("/");
      if (lower.endsWith(".html") || lower.endsWith(".htm")) {
        if (PUBLIC_SOURCE_DOCUMENTS.has(publicPath)) continue;
        violations.push({ file: rel, reason: "studio-asset-html" });
        continue;
      }
      if (lower.includes("agentation")) {
        violations.push({ file: rel, reason: "forbidden:agentation" });
        continue;
      }
      if (lower.split(/[^a-z0-9]+/).includes("kumo")) {
        violations.push({ file: rel, reason: "forbidden:kumo-path" });
        continue;
      }
      if (/\.(?:md|txt)$/.test(lower) && publicPath !== "robots.txt" && !PUBLIC_TEXT_ASSETS.has(publicPath)) {
        violations.push({ file: rel, reason: "private-note" });
      }
    }
  };
  await walk(dir);
  return violations.sort((a, b) => (a.file < b.file ? -1 : 1));
}

// Load studio artboard basenames (design/ghost-ui/*.html) for build-output
// comparison. F4 (2026-09-17): the studio shells are deleted, so this
// returns an empty set on a clean tree — the check is retained to fail
// closed on any residual/reintroduced *.html reaching the output.
// Returns a Set (empty when the studio dir is absent).
export async function loadStudioArtboards(repoRoot: string): Promise<Set<string>> {
  try {
    const entries = await readdir(join(repoRoot, "design/ghost-ui"));
    return new Set(
      entries.filter((name) => name.toLowerCase().endsWith(".html")),
    );
  } catch {
    return new Set();
  }
}

// Verify build output separation for the SSR shape: <build>/ (default
// <app>/dist) holds client/ (static assets incl. hashed JS/CSS) and server/
// (worker entry + manifest). There is no dist/index.html by design —
// TanStack Start renders HTML per request on Cloudflare. Fail-closed: a
// missing output dir is a violation, not a skip. Any emitted *.html matching
// a studio artboard name (other than index.html/404.html) is a leak.
export async function checkBuildOutput(buildDir: string, repoRoot: string, studioArtboards?: Set<string>): Promise<Violation[]> {
  const violations: Violation[] = [];
  const rel = (p: string) => relative(repoRoot, p).split(sep).join("/");
  let entries;
  try {
    entries = await readdir(buildDir, { withFileTypes: true });
  } catch {
    return [{ file: rel(buildDir), reason: "missing-build-output" }];
  }
  const names = entries.map((e) => e.name);
  if (!names.includes("server") || !names.includes("client")) {
    violations.push({ file: rel(buildDir), reason: "missing-ssr-output-dirs" });
    return violations;
  }
  let serverJs = [];
  try {
    serverJs = (await readdir(join(buildDir, "server"), { withFileTypes: true }))
      .filter((e) => e.isFile() && e.name.endsWith(".js"))
      .map((e) => e.name);
  } catch {
    serverJs = [];
  }
  if (!serverJs.length) {
    violations.push({ file: rel(join(buildDir, "server")), reason: "missing-server-bundle" });
  }
  const clientFiles = await collectFilesByExt(join(buildDir, "client"));
  if (!clientFiles.some((f) => f.endsWith(".js"))) {
    violations.push({ file: rel(join(buildDir, "client")), reason: "missing-client-js" });
  }
  if (!clientFiles.some((f) => f.endsWith(".css"))) {
    violations.push({ file: rel(join(buildDir, "client")), reason: "missing-client-css" });
  }
  const artboards = studioArtboards ?? (await loadStudioArtboards(repoRoot));
  const htmlFiles = await collectFilesByExt(buildDir, new Set([".html", ".htm"]));
  for (const full of htmlFiles) {
    const name = basename(full);
    if (name === "index.html" || name === "404.html") continue;
    if (artboards.has(name)) {
      violations.push({ file: rel(full), reason: "studio-artboard-in-output" });
    }
  }
  // P1b-4: no dev-only asset names may leak into the emitted output —
  // Agentation helpers, Kumo assets, or private-note evidence (*.md/*.txt).
  // The production Worker serves hashed JS/CSS plus static assets only.
  for (const v of await checkBuildAssetNames(buildDir, repoRoot)) {
    violations.push(v);
  }
  return violations;
}

// Scan every emitted build file name for dev-only leaks: Agentation,
// Kumo-named files, and private-note evidence (*.md/*.txt). Name-based only
// (never content sniffing): a minified bundle mentioning a word in a string
// is not a leak, but a copied helper/asset/evidence file is.
export async function checkBuildAssetNames(buildDir: string, repoRoot: string): Promise<FileViolation[]> {
  const violations: FileViolation[] = [];
  const rel = (p: string) => relative(repoRoot, p).split(sep).join("/");
  const walked = new Set<string>();
  const walk = async (dir: string): Promise<void> => {
    let entries;
    try {
      entries = await readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) await walk(full);
      else if (entry.isFile()) walked.add(full);
    }
  };
  await walk(buildDir);
  for (const full of [...walked].sort()) {
    const file = rel(full);
    const lower = basename(full).toLowerCase();
    if (lower.includes("agentation")) {
      violations.push({ file, reason: "forbidden:agentation" });
      continue;
    }
    if (lower.split(/[^a-z0-9]+/).includes("kumo")) {
      violations.push({ file, reason: "forbidden:kumo-path" });
      continue;
    }
    if (lower.endsWith(".md") || lower.endsWith(".txt")) {
      // robots.txt is standard crawler control, not a private note.
      if (lower === "robots.txt") continue;
      // Public text must match its canonical source at the exact client path.
      const publicPath = relative(buildDir, full).split(sep).join("/").replace(/^client\//, "");
      if (relative(buildDir, full).split(sep).join("/") === "client/" + publicPath && PUBLIC_TEXT_ASSETS.has(publicPath)) {
        try {
          const source = await readFile(join(repoRoot, "apps/web/public", publicPath));
          if ((await readFile(full)).equals(source)) continue;
        } catch {
          // Missing attribution cannot establish an allowed build asset.
        }
      }
      violations.push({ file, reason: "private-note" });
    }
  }
  return violations.sort((a, b) => (a.file < b.file ? -1 : 1));
}

async function collectFilesByExt(dir: string, exts = new Set([".js", ".css"])): Promise<string[]> {
  const out: string[] = [];
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await collectFilesByExt(full, exts)));
    else if (entry.isFile() && exts.has(extname(entry.name).toLowerCase())) out.push(full);
  }
  return out.sort();
}

// Verify the root workspace stays private.
export async function checkDeployConfig(options: DeployOptions = {}): Promise<Violation[]> {
  const { repoRoot = REPO_ROOT, appDir = join(REPO_ROOT, "apps/web") } = options;
  const violations: Violation[] = [];
  const rel = (p: string) => relative(repoRoot, p).split(sep).join("/");

  // 1. The app wrangler config must name the production Worker and serve the
  // app's own output dir — never the studio worker name or studio/dist paths.
  const cfgFile = join(appDir, "wrangler.jsonc");
  let raw;
  try {
    raw = await readFile(cfgFile, "utf8");
  } catch {
    return [{ file: rel(cfgFile), reason: "missing-deploy-config" }];
  }
  let cfg;
  try {
    cfg = JSON.parse(
      raw.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/.*$/gm, "$1"),
    );
  } catch {
    return [{ file: rel(cfgFile), reason: "unparseable-deploy-config" }];
  }
  if (cfg.name !== "ghost-ui-web") {
    violations.push({ file: rel(cfgFile), reason: "deploy-config-name" });
  }
  const assetsDir =
    typeof cfg.assets === "string" ? cfg.assets : cfg.assets?.directory;
  if (typeof assetsDir !== "string" || assetsDir === "") {
    violations.push({ file: rel(cfgFile), reason: "deploy-config-assets" });
  } else {
    const assetRel = relative(repoRoot, resolve(appDir, assetsDir))
      .split(sep)
      .join("/");
    const appRel = relative(repoRoot, appDir).split(sep).join("/");
    if (!assetRel.startsWith(`${appRel}/dist`)) {
      violations.push({
        file: rel(cfgFile),
        target: assetRel,
        reason: "deploy-config-studio-asset",
      });
    }
  }
  if (typeof cfg.main === "string" && cfg.main !== "") {
    const mainRel = relative(repoRoot, resolve(appDir, cfg.main))
      .split(sep)
      .join("/");
    const appRel = relative(repoRoot, appDir).split(sep).join("/");
    if (!mainRel.startsWith(`${appRel}/`)) {
      violations.push({
        file: rel(cfgFile),
        target: mainRel,
        reason: "deploy-config-studio-asset",
      });
    }
  }

  // 2. The root scripts must cut over: deploy targets the app config (never
  // the studio config), build runs the production pipeline (never the
  // studio build).
  let pkg;
  try {
    pkg = JSON.parse(await readFile(join(repoRoot, "package.json"), "utf8"));
  } catch {
    return [...violations, { file: "package.json", reason: "cannot-verify-root" }];
  }
  const deploy = String(pkg.scripts?.deploy ?? "");
  const appCfgRef = relative(repoRoot, cfgFile).split(sep).join("/");
  // The vite Cloudflare plugin emits a no-bundle deploy config from the app
  // config at build time; deploying it targets the same production app, so
  // the gate accepts either ref (the studio config stays rejected below).
  const distCfgRef = relative(repoRoot, join(appDir, "dist/server/wrangler.json")).split(sep).join("/");
  if (deploy && !deploy.includes(appCfgRef) && !deploy.includes(distCfgRef)) {
    violations.push({ file: "package.json", reason: "deploy-not-production" });
  }
  if (deploy.includes("wrangler.ghost.jsonc")) {
    violations.push({ file: "package.json", reason: "deploy-targets-studio" });
  }
  const build = String(pkg.scripts?.build ?? "");
  if (!build.includes("web:build") && !build.includes("web:verify")) {
    violations.push({ file: "package.json", reason: "build-not-production" });
  }
  if (build.includes("design:build")) {
    violations.push({ file: "package.json", reason: "build-targets-studio" });
  }
  return violations.sort((a, b) =>
    `${a.file}${a.reason}` < `${b.file}${b.reason}` ? -1 : 1,
  );
}

// Verify staged release assets under <app>/public/r (opt-in only — ordinary
// local development must not require a release candidate). The staged set
// must be exactly registry.json plus one <name>.json per indexed item, every
// document must parse, item names must match their filenames, and every
// absolute URL must share the index homepage origin. With production:true the
// shared origin must additionally be https on a non-loopback host. Never
// contacts the network.
export async function checkReleaseAssets(options: ReleaseOptions = {}): Promise<Violation[]> {
  const { appDir = join(REPO_ROOT, "apps/web"), repoRoot = REPO_ROOT, production = false } = options;
  const violations: Violation[] = [];
  const rel = (p: string) => relative(repoRoot, p).split(sep).join("/");
  const dir = join(appDir, "public/r");
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return [{ file: rel(dir), reason: "missing-release-assets" }];
  }
  for (const entry of entries) {
    if (!entry.isFile()) {
      violations.push({ file: rel(join(dir, entry.name)), reason: "unexpected-release-entry" });
    }
  }
  const files = entries.filter((e) => e.isFile()).map((e) => e.name).sort();
  let index: unknown = null;
  if (files.includes("registry.json")) {
    try {
      index = JSON.parse(await readFile(join(dir, "registry.json"), "utf8")) as unknown;
    } catch {
      violations.push({ file: rel(join(dir, "registry.json")), reason: "invalid-release-json" });
    }
  } else {
    violations.push({ file: rel(dir), reason: "missing-release-index" });
  }
  const indexItems = isJsonRecord(index) ? index.items : undefined;
  const itemNames = Array.isArray(indexItems)
    ? indexItems.map((item: unknown) => isJsonRecord(item) ? item.name : undefined).filter((n): n is string => typeof n === "string")
    : [];
  const expected = index ? ["registry.json", ...itemNames.map((n) => `${n}.json`)].sort() : null;
  if (expected) {
    for (const name of files) {
      if (!expected.includes(name)) {
        violations.push({ file: rel(join(dir, name)), reason: "unexpected-release-file" });
      }
    }
    for (const name of expected) {
      if (!files.includes(name)) {
        violations.push({ file: rel(join(dir, name)), reason: "missing-release-file" });
      }
    }
  }
  const documents = new Map<string, unknown>();
  for (const name of files) {
    if (expected && !expected.includes(name)) continue;
    try {
      documents.set(name, JSON.parse(await readFile(join(dir, name), "utf8")) as unknown);
    } catch {
      if (!violations.some((v) => v.file === rel(join(dir, name)))) {
        violations.push({ file: rel(join(dir, name)), reason: "invalid-release-json" });
      }
    }
  }
  for (const [name, doc] of documents) {
    if (name !== "registry.json" && (!isJsonRecord(doc) || doc.name !== name.replace(/\.json$/, ""))) {
      violations.push({ file: rel(join(dir, name)), reason: "release-name-mismatch" });
    }
  }
  const urls: string[] = [];
  const collect = (value: unknown): void => {
    if (typeof value === "string") {
      if (/^https?:\/\//.test(value)) urls.push(value);
      return;
    }
    if (Array.isArray(value)) {
      for (const entry of value) collect(entry);
      return;
    }
    if (value !== null && typeof value === "object") {
      for (const [key, entry] of Object.entries(value)) {
        if (key === "$schema") continue;
        collect(entry);
      }
    }
  };
  for (const doc of documents.values()) collect(doc);
  const indexHomepage = isJsonRecord(index) ? index.homepage : undefined;
  const homepage = typeof indexHomepage === "string" ? indexHomepage : null;
  if (index && homepage) {
    for (const found of urls) {
      if (found !== homepage && !found.startsWith(`${homepage}/r/`)) {
        violations.push({ file: rel(dir), target: found, reason: "release-origin-mismatch" });
        break;
      }
    }
    if (production) {
      let ok = homepage.startsWith("https://");
      let host = "";
      try {
        host = new URL(homepage).hostname.toLowerCase();
      } catch {
        ok = false;
      }
      const bare = host.startsWith("[") && host.endsWith("]") ? host.slice(1, -1) : host;
      if (
        !ok ||
        ["localhost", "127.0.0.1", "::1", "[::1]"].includes(host) ||
        ["localhost", "127.0.0.1", "::1"].includes(bare) ||
        /^127\./.test(bare) ||
        !bare.includes(".")
      ) {
        violations.push({ file: rel(join(dir, "registry.json")), target: homepage, reason: "release-localhost-origin" });
      }
    }
  }
  return violations.sort((a, b) =>
    `${a.file}${a.reason}` < `${b.file}${b.reason}` ? -1 : 1,
  );
}

function isJsonRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object";
}

// Build-path deploy gate (G3a): when --check-build is requested and staged
// release assets exist (apps/web/public/r/ or emitted <build>/client/r/),
// the staged homepage must be a production https non-loopback dotted host.
// Absent dirs pass so ordinary dev stays unblocked. String validation only,
// never contacts the network. Remediation names the production preflight.
export const BUILD_RELEASE_REMEDIATION =
  "run web:release:prepare --origin https://<final-host> then web:check:release:production";

export function isProductionHomepage(homepage: unknown): boolean {
  if (typeof homepage !== "string" || !homepage.startsWith("https://")) return false;
  let host = "";
  try {
    host = new URL(homepage).hostname.toLowerCase();
  } catch {
    return false;
  }
  const bare = host.startsWith("[") && host.endsWith("]") ? host.slice(1, -1) : host;
  if (["localhost", "127.0.0.1", "::1", "[::1]"].includes(host)) return false;
  if (["localhost", "127.0.0.1", "::1"].includes(bare)) return false;
  if (/^127\./.test(bare)) return false;
  if (!bare.includes(".")) return false;
  return true;
}

export async function checkBuildStagedRelease(options: BuildReleaseOptions = {}): Promise<Violation[]> {
  const {
    appDir = join(REPO_ROOT, "apps/web"),
    repoRoot = REPO_ROOT,
    buildDir = join(appDir, "dist"),
  } = options;
  const violations: Violation[] = [];
  const rel = (p: string) => relative(repoRoot, p).split(sep).join("/");
  const publicDir = join(appDir, "public/r");
  let publicExists = false;
  try {
    publicExists = (await stat(publicDir)).isDirectory();
  } catch {
    publicExists = false;
  }
  if (publicExists) {
    for (const v of await checkReleaseAssets({ appDir, repoRoot, production: true })) {
      if (v.reason === "missing-release-assets") continue;
      violations.push(v);
    }
  }
  const emittedDir = join(buildDir, "client/r");
  let emittedExists = false;
  try {
    emittedExists = (await stat(emittedDir)).isDirectory();
  } catch {
    emittedExists = false;
  }
  if (emittedExists) {
    const regFile = join(emittedDir, "registry.json");
    let index = null;
    let parsed = false;
    try {
      index = JSON.parse(await readFile(regFile, "utf8")) as unknown;
      parsed = true;
    } catch {
      violations.push({ file: rel(regFile), reason: "invalid-release-json" });
    }
    if (parsed) {
      const homepageValue = isJsonRecord(index) ? index.homepage : undefined;
      const homepage = typeof homepageValue === "string" ? homepageValue : null;
      if (!homepage) {
        violations.push({ file: rel(regFile), reason: "missing-release-index" });
      } else if (!isProductionHomepage(homepage)) {
        violations.push({ file: rel(regFile), target: homepage, reason: "release-localhost-origin" });
      }
    }
  }
  return violations.sort((a, b) =>
    `${a.file}${a.reason}` < `${b.file}${b.reason}` ? -1 : 1,
  );
}

// Verify the root workspace stays private.
export async function checkRootPrivate(repoRoot: string): Promise<Violation[]> {
  let raw;
  try {
    raw = await readFile(join(repoRoot, "package.json"), "utf8");
  } catch {
    return [{ file: "package.json", reason: "cannot-verify-root" }];
  }
  try {
    const pkg = JSON.parse(raw);
    if (pkg.private !== true) return [{ file: "package.json", reason: "root-not-private" }];
  } catch {
    return [{ file: "package.json", reason: "cannot-verify-root" }];
  }
  return [];
}

// Full boundary check. Options: { appDir, repoRoot, checkBuild, buildDir }.
// Returns { filesChecked, violations } — violations is a sorted array of
// { file|from, specifier?, target?, reason } objects.
export async function checkAppBoundary(options: BoundaryOptions = {}): Promise<BoundaryResult> {
  let repoRoot = options.repoRoot ?? REPO_ROOT;
  // Canonicalize once so platform symlinks above the repo (e.g. macOS
  // /var -> /private/var) are not mistaken for boundary escapes.
  try {
    repoRoot = await realpath(repoRoot);
  } catch {
    // fall through with the lexical root
  }
  const appDir = options.appDir
    ? resolve(repoRoot, options.appDir)
    : join(repoRoot, "apps/web");
  const violations: Violation[] = [];
  const push = (v: Violation) => violations.push(v);

  let appStat = null;
  try {
    appStat = await stat(appDir);
  } catch {
    appStat = null;
  }
  if (!appStat?.isDirectory()) {
    push({
      file: relative(repoRoot, appDir).split(sep).join("/"),
      reason: "missing-app-dir",
    });
    return { filesChecked: 0, violations };
  }

  const { map: aliasMap } = await loadAliasMap(appDir, repoRoot);
  const files = await collectSourceFiles(appDir);
  // Transitive closure over local imports: walk every reachable local file so
  // an allowed entry cannot smuggle a forbidden module one hop away.
  const queue = [...files];
  const seen = new Set(files.map((f) => relative(repoRoot, f).split(sep).join("/")));
  const chains = new Map();
  let filesChecked = 0;

  // Pass 1: collect the full local import graph (transitive closure) so
  // violation chains are complete regardless of file visit order.
  const edges: { file: string; fromRel: string; spec: string }[] = [];
  while (queue.length) {
    const file = queue.shift()!;
    const fromRel = relative(repoRoot, file).split(sep).join("/");
    // An entry file that is itself a symlink escaping the app dir into a
    // forbidden root is a boundary violation before imports are considered.
    try {
      const realRel = relative(repoRoot, await realpath(file)).split(sep).join("/");
      if (realRel !== fromRel && classifyLocalTarget(realRel)) {
        push({ file: fromRel, target: realRel, reason: "symlink-escape" });
        continue;
      }
    } catch {
      // fall through to the unreadable-file handling below
    }
    let content;
    try {
      content = await readFile(file, "utf8");
    } catch {
      push({ file: fromRel, reason: "unreadable-file" });
      continue;
    }
    filesChecked += 1;
    for (const spec of extractImports(content, { filename: file })) {
      edges.push({ file, fromRel, spec });
      const probe = await checkSpecifier(spec, {
        fromFile: file,
        appDir,
        repoRoot,
        aliasMap,
      });
      if (probe && !probe.reason && probe.resolved) {
        const abs = resolve(repoRoot, probe.resolved);
        if (!chains.has(probe.resolved)) {
          chains.set(probe.resolved, [...(chains.get(fromRel) ?? []), fromRel].slice(-4));
        }
        if (!seen.has(probe.resolved) && (abs.startsWith(appDir + sep) || SHARED_RUNTIME_FILES.has(probe.resolved))) {
          seen.add(probe.resolved);
          queue.push(abs);
        }
      }
    }
  }

  // Pass 2: evaluate every collected edge against the boundary rules.
  for (const { file, fromRel, spec } of edges) {
    const result = await checkSpecifier(spec, {
      fromFile: file,
      appDir,
      repoRoot,
      aliasMap,
    });
    if (!result?.reason) continue;
    const chain = chains.get(fromRel);
    push({
      from: fromRel,
      specifier: result.specifier,
      ...(result.target ? { target: result.target } : {}),
      ...(chain ? { via: chain } : {}),
      reason: result.reason,
    });
  }

  for (const v of await checkPublicDir(appDir, repoRoot)) push(v);
  for (const v of await checkRootPrivate(repoRoot)) push(v);
  for (const v of await checkDeployConfig({ repoRoot, appDir })) push(v);

  if (options.checkBuild) {
    const buildDir = options.buildDir
      ? resolve(repoRoot, options.buildDir)
      : join(appDir, "dist");
    for (const v of await checkBuildOutput(buildDir, repoRoot)) push(v);
    for (const v of await checkBuildStagedRelease({ appDir, repoRoot, buildDir })) push(v);
  }

  violations.sort((a, b) => {
    const ka = (a.from ?? a.file ?? "") + (a.specifier ?? "");
    const kb = (b.from ?? b.file ?? "") + (b.specifier ?? "");
    return ka < kb ? -1 : ka > kb ? 1 : 0;
  });
  return { filesChecked, violations };
}

function formatReport(result: BoundaryResult, { json = false, appDir, checkBuild = false }: BuildReportOptions = {}): string {
  const needsRemediation =
    checkBuild &&
    result.violations.some((v) => String(v.reason ?? "").includes("release"));
  if (json) {
    if (!needsRemediation) return JSON.stringify({ appDir, checkBuild, ...result }, null, 2);
    return JSON.stringify({ appDir, checkBuild, ...result, remediation: BUILD_RELEASE_REMEDIATION }, null, 2);
  }
  if (!result.violations.length) {
    return `web-boundary: OK — ${result.filesChecked} files checked, no violations.`;
  }
  const lines = [
    `web-boundary: ${result.violations.length} violation(s) in ${result.filesChecked} files:`,
  ];
  for (const v of result.violations) {
    const where = v.from ?? v.file ?? "?";
    const what = v.specifier ? ` import ${JSON.stringify(v.specifier)}` : "";
    const target = v.target ? ` -> ${v.target}` : "";
    const via = v.via ? ` (via ${v.via.join(" -> ")})` : "";
    lines.push(`  [${v.reason}] ${where}${what}${target}${via}`);
  }
  if (needsRemediation) lines.push(`  Fix: ${BUILD_RELEASE_REMEDIATION}`);
  return lines.join("\n");
}

const invokedAsCli =
  process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (invokedAsCli) {
  const args = process.argv.slice(2);
  const get = (flag: string): string | null => {
    const i = args.indexOf(flag);
    return i >= 0 && i + 1 < args.length ? args[i + 1] : null;
  };
  const appOpt = get("--app");
  const buildOpt = get("--build-dir");
  const checkBuild = args.includes("--check-build");
  const checkPublic = args.includes("--check-public");
  const checkRelease = args.includes("--check-release");
  const production = args.includes("--production");
  const json = args.includes("--json");
  if (args.includes("--help") || args.includes("-h")) {
    console.log(
      [
        "Usage: node scripts/check-web-boundary.mts [--app <dir>] [--check-public] [--check-build] [--build-dir <dir>] [--check-release [--production]] [--json]",
        "",
        "  --app       production app dir (default: apps/web, relative to repo root)",
        "  --check-public  only verify assets copied from <app>/public",
        "  --check-build  also verify build output separation (fail-closed when missing)",
        "  --build-dir build output dir (default: <app>/dist)",
        "  --check-release  verify staged registry assets under <app>/public/r (opt-in; never part of the default boundary)",
        "  --production  with --check-release, require a shared https non-loopback origin",
        "  --json      machine-readable report",
      ].join("\n"),
    );
    process.exit(0);
  }
  if (checkPublic) {
    const violations = await checkPublicDir(resolve(REPO_ROOT, appOpt ?? "apps/web"), REPO_ROOT);
    if (json) console.log(JSON.stringify({ violations }, null, 2));
    else if (!violations.length) console.log("web-boundary: public assets OK.");
    else for (const { reason, file } of violations) console.error(`  [${reason}] ${file}`);
    process.exitCode = violations.length ? 1 : 0;
  } else if (checkRelease) {
    checkReleaseAssets({
      repoRoot: REPO_ROOT,
      appDir: appOpt ? resolve(REPO_ROOT, appOpt) : join(REPO_ROOT, "apps/web"),
      production,
    })
      .then((violations) => {
        if (json) {
          console.log(JSON.stringify({ appDir: appOpt ?? "apps/web", checkRelease, production, violations }, null, 2));
        } else if (!violations.length) {
          console.log(
            `web-boundary: release assets OK — staged registry shares one${production ? " production" : ""} origin.`,
          );
        } else {
          console.log(`web-boundary: ${violations.length} release-asset violation(s):`);
          for (const v of violations) {
            console.log(`  [${v.reason}] ${v.file ?? "?"}${v.target ? ` -> ${v.target}` : ""}`);
          }
        }
        process.exitCode = violations.length ? 1 : 0;
      })
      .catch((error) => {
        console.error(`web-boundary: checker error: ${error?.message ?? error}`);
        process.exitCode = 1;
      });
  } else {
  checkAppBoundary({
    repoRoot: REPO_ROOT,
    ...(appOpt ? { appDir: appOpt } : {}),
    ...(checkBuild ? { checkBuild: true } : {}),
    ...(buildOpt ? { buildDir: buildOpt } : {}),
  })
    .then((result) => {
      console.log(formatReport(result, { json, appDir: appOpt ?? "apps/web", checkBuild }));
      process.exitCode = result.violations.length ? 1 : 0;
    })
    .catch((error) => {
      console.error(`web-boundary: checker error: ${error?.message ?? error}`);
      process.exitCode = 1;
    });
  }
}
