import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve, join } from "node:path";
import { spawnSync } from "node:child_process";

test("pagination TSX suite runs as an isolated source consumer", async () => {
  const scratch = await mkdtemp(join(tmpdir(), "ghost-pagination-"));
  const output = join(scratch, "targeted-pagination.test.cjs");
  try {
    await build({
      entryPoints: [resolve("tests/targeted-pagination.test.tsx")],
      outfile: output,
      bundle: true,
      platform: "node",
      format: "cjs",
      jsx: "automatic",
      loader: { ".css": "empty" },
      external: ["jsdom", "react", "react-dom", "react-dom/client"],
      alias: { "@": resolve("src") },
      logLevel: "warning",
    });
    const result = spawnSync(process.execPath, ["--test", output], {
      cwd: process.cwd(),
      env: { ...process.env, NODE_TEST_CONTEXT: undefined, NODE_PATH: resolve("node_modules") },
      encoding: "utf8",
    });
    assert.ifError(result.error);
    assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
    assert.match(result.stdout, /adjacent Pagination uses real labeled links/, "the isolated child suite actually ran");
  } finally {
    await rm(scratch, { recursive: true, force: true });
  }
});
