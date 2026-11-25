import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { join, resolve } from "node:path";
import test from "node:test";
import { build } from "esbuild";

test("native and contextual labels preserve associations, state and render behavior", async () => {
  const scratch = await mkdtemp(join(process.cwd(), "field-label-test-"));
  const output = join(scratch, "field-label.runtime.test.cjs");
  try {
    await build({
      entryPoints: [resolve("tests/field-label.test.tsx")],
      outfile: output,
      bundle: true,
      platform: "node",
      format: "cjs",
      jsx: "automatic",
      loader: { ".css": "empty" },
      external: ["jsdom", "react", "react-dom", "react-dom/client"],
      alias: { "@": resolve("src") },
      logLevel: "silent",
    });
    const env: NodeJS.ProcessEnv = { ...process.env, NODE_PATH: resolve("node_modules") };
    delete env.NODE_TEST_CONTEXT;
    const result = spawnSync(process.execPath, ["--test", "--test-reporter=spec", output], { cwd: process.cwd(), env, encoding: "utf8" });
    if (result.error) throw result.error;
    process.stdout.write(result.stdout);
    process.stderr.write(result.stderr);
    assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
    assert.match(result.stdout, /native Label forwards association/);
    assert.match(result.stdout, /Field Label uses Base UI relationships/);
    assert.match(result.stdout, /non-native rendered labels/);
  } finally {
    await rm(scratch, { recursive: true, force: true });
  }
});
