#!/usr/bin/env node
// Ghost production registry delivery.
//
// Regenerates the fresh studio index, builds the validated release artifact
// with an explicit origin (scripts/build-ghost-release.mts), re-validates the
// emitted JSON, and stages ONLY the exact expected r/*.json files into
// apps/web/public/r/ (Vite copies public/ into dist/client/r/, which the
// ghost-ui-web Worker serves as static assets). This module never copies
// design/, docs, or unvalidated files, and never deletes anything.
//
// Origin modes:
//   production (default): --origin must be https with a public-looking host
//     (no loopback, private-range IP, credentials, query, hash, or path).
//     Reserved example hosts (e.g. https://example.com) pass string
//     validation for offline tests but are never contacted; the final public
//     hostname remains a user decision.
//   local: loopback http(s) explicitly allowed for fixture verification.
//     Fixture verification (verify:release, localhost into dist/registry/r)
//     never stages into apps/web/public.
//
// Importing this module performs no I/O; all work happens in prepareWebRelease()
// or the CLI entry below.
import { execFileSync } from "node:child_process";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import {
  buildRelease,
  classifyContamination,
  expectedArtifactFiles,
  normalizeOrigin,
} from "./build-ghost-release.mts";

const REPO_ROOT = resolve(import.meta.dirname, "..");
const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);
type ReleaseMode = "production" | "local";
type PrepareOptions = { origin?: unknown; mode?: string; repoRoot?: string; inputFile?: string; outDir?: string; stagedDir?: string; regen?: boolean; allowedDepNames?: Set<string> | string[]; ts?: typeof import("typescript") };
type EmittedDocumentsOptions = { origin: string; mode: ReleaseMode };
type CliOptions = { mode: string; regen: boolean; help?: boolean; origin?: string; root?: string; modeSet?: boolean };
const isRecord = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === "object" && !Array.isArray(value);
const errorMessage = (error: unknown): string => error instanceof Error ? error.message : String(error);

function bareHost(hostname: string): string {
  const lower = String(hostname).toLowerCase();
  return lower.startsWith("[") && lower.endsWith("]") ? lower.slice(1, -1) : lower;
}

function isLoopbackHost(hostname: string): boolean {
  const lower = String(hostname).toLowerCase();
  const bare = bareHost(hostname);
  if (LOOPBACK_HOSTS.has(lower) || LOOPBACK_HOSTS.has(bare)) return true;
  if (/^127\./.test(bare)) return true;
  return false;
}

function isPrivateIpv4(host: string): boolean {
  return (
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
    /^169\.254\./.test(host)
  );
}

// Production preflight: normalize, then require https on a public-looking
// host. Never contacts the network; reserved documentation hosts pass string
// validation so offline release-candidate checks stay possible.
export function assertDeployableOrigin(raw: unknown): string {
  const origin = normalizeOrigin(raw);
  const url = new URL(origin);
  if (url.protocol !== "https:") {
    throw new Error(`Invalid production --origin: ${origin} (production requires https:)`);
  }
  if (isLoopbackHost(url.hostname)) {
    throw new Error(`Invalid production --origin: ${origin} (loopback is local-mode only)`);
  }
  const bare = bareHost(url.hostname);
  if (isPrivateIpv4(bare)) {
    throw new Error(`Invalid production --origin: ${origin} (private IP range is not a public host)`);
  }
  if (!bare.includes(".")) {
    throw new Error(`Invalid production --origin: ${origin} (expected a dotted public hostname)`);
  }
  return origin;
}

export function assertOriginForMode(raw: unknown, mode = "production"): string {
  if (mode === "local") return normalizeOrigin(raw);
  if (mode === "production") return assertDeployableOrigin(raw);
  throw new Error(`Invalid --mode: ${JSON.stringify(mode)} (expected "production" or "local")`);
}

// Collect every absolute http(s) URL string in a JSON value, except $schema
// identifiers (spec constants, not registry URLs).
export function collectUrls(value: unknown, out: string[] = []): string[] {
  if (typeof value === "string") {
    if (/^https?:\/\//.test(value)) out.push(value);
    return out;
  }
  if (Array.isArray(value)) {
    for (const entry of value) collectUrls(entry, out);
    return out;
  }
  if (value !== null && typeof value === "object") {
    for (const [key, entry] of Object.entries(value)) {
      if (key === "$schema") continue;
      collectUrls(entry, out);
    }
    return out;
  }
  return out;
}

// Re-validate emitted artifact bytes: exact expected set, single origin,
// production rejects any loopback URL hiding in transitive fields.
export function validateEmittedArtifact(documents: Map<string, unknown>, { origin, mode }: EmittedDocumentsOptions): true {
  const index = documents.get("r/registry.json");
  if (!isRecord(index)) throw new Error("Release artifact is missing r/registry.json");
  if (index.homepage !== origin) {
    throw new Error(`Release homepage mismatch: ${JSON.stringify(index.homepage)} (expected ${origin})`);
  }
  if (Array.isArray(index.items)) {
    for (const item of index.items) {
      if (isRecord(item) && Array.isArray(item.files) &&
          item.files.some(file => isRecord(file) && Object.hasOwn(file, "content"))) {
        throw new Error(`Registry catalog embeds file content for ${item.name}`);
      }
    }
  }
  for (const [name, doc] of documents) {
    for (const found of collectUrls(doc)) {
      if (found !== origin && !found.startsWith(`${origin}/r/`)) {
        throw new Error(`Foreign URL in ${name}: ${found} (expected ${origin}/r/<name>.json)`);
      }
      if (mode === "production") {
        let host = "";
        try {
          host = new URL(found).hostname;
        } catch {
          throw new Error(`Unparseable URL in ${name}: ${found}`);
        }
        if (isLoopbackHost(host)) {
          throw new Error(`Loopback URL in production artifact ${name}: ${found}`);
        }
      }
    }
  }
  return true;
}

export async function prepareWebRelease(options: PrepareOptions = {}) {
  const repoRoot = options.repoRoot ? resolve(options.repoRoot) : REPO_ROOT;
  const mode = options.mode ?? "production";
  const origin = assertOriginForMode(options.origin, mode);
  const validatedMode: ReleaseMode = mode === "local" ? "local" : "production";
  const inputFile = options.inputFile
    ? resolve(options.inputFile)
    : join(repoRoot, "design/ghost-ui/public/r/registry.json");
  const outDir = options.outDir ? resolve(options.outDir) : join(repoRoot, "dist/registry/r");
  const stagedDir = options.stagedDir ? resolve(options.stagedDir) : join(repoRoot, "apps/web/public/r");

  if (options.regen !== false) {
    try {
      execFileSync("node", [join(repoRoot, "scripts/build-ghost-registry.mts")], {
        cwd: repoRoot,
        stdio: "pipe",
      });
    } catch (error) {
      throw new Error(`Registry regeneration failed: ${errorMessage(error)}`);
    }
  }

  const result = await buildRelease({
    origin,
    repoRoot,
    inputFile,
    outDir,
    ...(options.allowedDepNames !== undefined ? { allowedDepNames: options.allowedDepNames } : {}),
    ...(options.ts !== undefined ? { ts: options.ts } : {}),
  });

  // Re-read emitted bytes (never trust the in-memory copy for staging).
  const documents = new Map<string, unknown>();
  for (const name of result.files) {
    const raw = await readFile(join(result.artifactRoot, name), "utf8");
    try {
      documents.set(name, JSON.parse(raw));
    } catch {
      throw new Error(`Emitted artifact is not valid JSON: ${name}`);
    }
  }
  validateEmittedArtifact(documents, { origin, mode: validatedMode });

  // Stage ONLY the exact expected files. No deletes: anything unexpected
  // already present fails closed with a contamination label.
  await mkdir(stagedDir, { recursive: true });
  const existing = await readdir(stagedDir);
  const expectedBasenames = new Set(result.files.map((name) => name.slice("r/".length)));
  const unexpected = existing.filter((entry) => !expectedBasenames.has(entry)).sort();
  if (unexpected.length > 0) {
    const details = unexpected.map((f) => `r/${f} (${classifyContamination(`r/${f}`)})`).join(", ");
    throw new Error(
      `Refusing to stage into ${stagedDir}: unexpected existing files: ${details}. Remove them manually; release never deletes blindly.`,
    );
  }
  for (const name of result.files) {
    await writeFile(join(stagedDir, name.slice("r/".length)), `${JSON.stringify(documents.get(name), null, 2)}\n`);
  }

  return {
    origin,
    mode,
    inputFile,
    outDir: result.outDir,
    stagedDir,
    files: result.files,
    itemCount: result.itemCount,
  };
}

function parseCliArgs(argv: string[]): CliOptions {
  const opts: CliOptions = { mode: "production", regen: true };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") {
      opts.help = true;
      continue;
    }
    if (arg === "--no-regen") {
      opts.regen = false;
      continue;
    }
    const eq = arg.indexOf("=");
    let key = arg;
    let value;
    if (eq !== -1) {
      key = arg.slice(0, eq);
      value = arg.slice(eq + 1);
    }
    if (key === "--origin" || key === "--mode" || key === "--root") {
      const name = key.slice(2);
      const val = value ?? argv[++i];
      if (val === undefined || val.startsWith("--")) throw new Error(`Missing value for ${key}`);
      if (name === "origin" && opts.origin !== undefined) throw new Error(`Duplicate option: ${key}`);
      if (name === "mode" && opts.modeSet) throw new Error(`Duplicate option: ${key}`);
      if (name === "root" && opts.root !== undefined) throw new Error(`Duplicate option: ${key}`);
      if (name === "mode") opts.modeSet = true;
      if (name === "origin") opts.origin = val;
      else if (name === "mode") opts.mode = val;
      else opts.root = val;
      continue;
    }
    throw new Error(`Unknown option: ${arg}`);
  }
  return opts;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  (async () => {
    try {
      const opts = parseCliArgs(process.argv.slice(2));
      if (opts.help) {
        process.stdout.write(
          "Usage: node scripts/prepare-web-release.mts --origin https://registry.example [--mode production|local] [--root <repo>] [--no-regen]\n",
        );
        process.exitCode = 0;
        return;
      }
      const result = await prepareWebRelease({
        origin: opts.origin,
        mode: opts.mode,
        repoRoot: opts.root,
        regen: opts.regen,
      });
      process.stdout.write(
        `Web release (${result.mode}): ${result.itemCount} items from ${result.origin} staged → ${result.stagedDir}\n`,
      );
    } catch (error) {
      process.stderr.write(`Web release failed: ${errorMessage(error)}\n`);
      process.exitCode = 1;
    }
  })();
}
