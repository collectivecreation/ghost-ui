#!/usr/bin/env node

import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

const PROVISIONAL_NAME = "@ghost-ui/local-test";
type ReleaseManifest = {
  private?: unknown;
  name?: unknown;
  version?: unknown;
  publishConfig?: unknown;
  repository?: unknown;
  license?: unknown;
  files?: unknown;
  scripts?: unknown;
};
const record = (value: unknown): Record<string, unknown> | undefined => value !== null && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : undefined;

/**
 * Validate a manifest before npm can perform a publication request.
 *
 * The provisional package deliberately fails this check. A future release
 * must update the identity and explicit target together; no environment flag
 * can turn this guard into permission to publish.
 */
export function validateReleaseManifest(input: unknown): string[] {
  const manifest: ReleaseManifest = record(input) ?? {};
  const publishConfig = record(manifest.publishConfig);
  const repository = record(manifest.repository);
  const scripts = record(manifest.scripts);
  const errors = [];
  if (manifest?.private === true) errors.push("package is private:true");
  if (manifest?.name === PROVISIONAL_NAME) errors.push("package name is provisional");
  if (typeof manifest.name !== "string" || !manifest.name || manifest.name.startsWith("@ghost-ui/local-test")) {
    errors.push("release package name is not finalized");
  }
  if (typeof manifest.version !== "string" || !manifest.version || /local|0\.0\.0/i.test(manifest.version)) {
    errors.push("release package version is not finalized");
  }
  if (typeof publishConfig?.registry !== "string" || !publishConfig.registry) errors.push("publishConfig.registry is required");
  if (typeof repository?.url !== "string" || !repository.url) errors.push("repository.url is required");
  if (typeof manifest.license !== "string" || !manifest.license) errors.push("license is required");
  if (!Array.isArray(manifest?.files) || manifest.files.length === 0) {
    errors.push("files allowlist is required");
  }
  if (scripts?.prepack !== "node scripts/build.mts") {
    errors.push("prepack must rebuild the release artifact");
  }
  return errors;
}

export function formatReleaseValidation(errors: string[]): string {
  return [
    "Ghost UI publication refused: release identity/target is not approved.",
    ...errors.map((error: string) => `- ${error}`),
    "Choose and document the final identity and target before changing this guard.",
  ].join("\n");
}

async function main() {
  const manifest = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));
  const errors = validateReleaseManifest(manifest);
  if (errors.length > 0) {
    process.stderr.write(`${formatReleaseValidation(errors)}\n`);
    process.exitCode = 1;
    return;
  }
  process.stdout.write("Ghost UI release prerequisites passed.\n");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
