import test from "node:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkDeclarationClosure } from "../packages/ghost-ui/scripts/check-declarations.mts";

async function fixture(setup: (dir: string) => Promise<void>) {
  const dir = await mkdtemp(join(tmpdir(), "ghost-declarations-"));
  await mkdir(join(dir, "nested"), { recursive: true });
  try {
    await setup(dir);
    return await checkDeclarationClosure({ distDir: dir, entries: [join(dir, "index.d.ts")] });
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

test("accepts recursive relative declarations, import types, and .js specifiers", async () => {
  const errors = await fixture(async (dir) => {
    await writeFile(join(dir, "index.d.ts"), 'export { Thing } from "./nested/thing.js";');
    await writeFile(join(dir, "nested/thing.d.ts"), 'import type { Base } from "../shared/base"; export type Thing = Base;');
    await mkdir(join(dir, "shared"));
    await writeFile(join(dir, "shared/base.d.ts"), "export type Base = string;");
  });
  assert.deepEqual(errors, []);
});

test("rejects a missing target in a nested export", async () => {
  const errors = await fixture(async (dir) => {
    await writeFile(join(dir, "index.d.ts"), 'export * from "./nested/child";');
    await writeFile(join(dir, "nested/child.d.ts"), 'export type { MissingProofType } from "./missing";');
  });
  assert.ok(errors.some((error) => error.includes("./missing") && error.includes("missing target")));
});

test("rejects untransformed repository aliases in shipped declarations", async () => {
  for (const alias of ["@/components/ui/chat-model", "~/private/model"]) {
    const errors = await fixture(async (dir) => {
      await writeFile(join(dir, "index.d.ts"), `export type X = import("${alias}").ChatPart;`);
    });
    assert.ok(errors.some(error => error.includes("unresolved source alias")));
  }
});

test("rejects nested imports that escape dist", async () => {
  const errors = await fixture(async (dir) => {
    await writeFile(join(dir, "index.d.ts"), 'export * from "./nested/child";');
    await writeFile(join(dir, "nested/child.d.ts"), 'import type { Escape } from "../../../unshipped-proof/missing"; export type X = Escape;');
  });
  assert.ok(errors.some((error) => error.includes("lexical escape")));
});

test("rejects symlink targets outside dist", async () => {
  const dir = await mkdtemp(join(tmpdir(), "ghost-declarations-link-"));
  const outside = await mkdtemp(join(tmpdir(), "ghost-declarations-outside-"));
  try {
    await mkdir(join(dir, "nested"));
    await writeFile(join(dir, "index.d.ts"), 'export * from "./nested/escape";');
    await writeFile(join(outside, "escape.d.ts"), "export type Escaped = never;");
    await symlink(join(outside, "escape.d.ts"), join(dir, "nested/escape.d.ts"));
    const errors = await checkDeclarationClosure({ distDir: dir, entries: [join(dir, "index.d.ts")] });
    assert.ok(errors.some((error) => error.includes("symlink escape")));
  } finally {
    await rm(dir, { recursive: true, force: true });
    await rm(outside, { recursive: true, force: true });
  }
});

test("follows declarations before JavaScript when both are shipped", async () => {
  const errors = await fixture(async (dir) => {
    await writeFile(join(dir, "index.d.ts"), 'export * from "./nested/child.js";');
    await writeFile(join(dir, "nested/child.js"), "export const x = 1;");
    await writeFile(join(dir, "nested/child.d.ts"), 'export * from "../../outside";');
  });
  assert.ok(errors.some((error) => error.includes("lexical escape")));
});

test("validates reference paths without a dot prefix", async () => {
  const errors = await fixture(async (dir) => {
    await writeFile(join(dir, "index.d.ts"), '/// <reference path="missing.d.ts" />\nexport {};');
  });
  assert.ok(errors.some((error) => error.includes("missing.d.ts") && error.includes("missing target")));
});

test("rejects an escaping import-type expression in a nested declaration", async () => {
  const errors = await fixture(async (dir) => {
    await writeFile(join(dir, "index.d.ts"), 'export * from "./nested/child";');
    await writeFile(join(dir, "nested/child.d.ts"), 'export type X = import("../../outside").X;');
  });
  assert.ok(errors.some((error) => error.includes("lexical escape")));
});

test("terminates internal symlink cycles and resolves .mjs declarations", async () => {
  const errors = await fixture(async (dir) => {
    await writeFile(join(dir, "index.d.ts"), 'export * from "./nested/child.mjs";');
    await writeFile(join(dir, "nested/child.d.mts"), 'export * from "../alias";');
    await symlink(join(dir, "index.d.ts"), join(dir, "alias.d.ts"));
  });
  assert.deepEqual(errors, []);
});

test("rejects a starting declaration symlink outside dist", async () => {
  const outside = await mkdtemp(join(tmpdir(), "ghost-declarations-entry-"));
  try {
    await writeFile(join(outside, "outside.d.ts"), "export {};");
    const errors = await fixture(async (dir) => {
      await symlink(join(outside, "outside.d.ts"), join(dir, "index.d.ts"));
    });
    assert.ok(errors.some((error) => error.includes("symlink escape")));
  } finally { await rm(outside, { recursive: true, force: true }); }
});
