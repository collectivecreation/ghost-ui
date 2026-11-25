#!/usr/bin/env node
// P1a closure: explicit prestep for `web:typecheck`.
//
// `apps/web/src/routeTree.gen.ts` is TanStack Router codegen output and is
// gitignored by design. A fresh checkout has no such file, so a bare `tsc`
// fails with TS2307 (router.tsx) + TS2345 (index route). This guard makes the
// requirement explicit instead of a hidden warm-cache assumption:
//
// - `npm run web:typecheck` fails fast here with an actionable message.
// - `npm run web:verify` builds first (`web:build` regenerates the file via
//   the existing TanStack vite plugin), so the typecheck step always passes.
//
// No dependencies beyond node:fs. Import performs no I/O.
import { stat } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const GENERATED = resolve(REPO_ROOT, "apps/web/src/routeTree.gen.ts");

export async function ensureWebRoutes(repoRoot: string = REPO_ROOT): Promise<{ ok: boolean; path: string }> {
  const target = resolve(repoRoot, "apps/web/src/routeTree.gen.ts");
  try {
    const st = await stat(target);
    if (st.isFile()) return { ok: true, path: target };
  } catch {
    // fall through to the actionable failure below
  }
  return { ok: false, path: target };
}

const invokedAsCli =
  process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (invokedAsCli) {
  const result = await ensureWebRoutes();
  if (result.ok) process.exit(0);
  console.error(
    [
      "web:typecheck requires generated apps/web/src/routeTree.gen.ts (gitignored).",
      "Run `npm run web:build` first, or `npm run web:verify` for the full",
      "fresh-checkout path (build regenerates routes, then typechecks, then checks SSR output).",
    ].join("\n"),
  );
  process.exit(1);
}
