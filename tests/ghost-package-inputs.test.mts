import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from 'esbuild';
import type { Metafile } from 'esbuild';
import { assertNoDemoInputs } from '../packages/ghost-ui/scripts/build.mts';

test('package boundary rejects resolved static, dynamic and tree-shaken demo inputs', async () => {
  const root = await mkdtemp(join(tmpdir(), 'ghost-package-inputs-'));
  try {
    await mkdir(join(root, 'apps/web/demos'), { recursive: true });
    await writeFile(join(root, 'apps/web/demos/example.js'), 'export const value = "demo";');
    for (const source of [
      'export { value } from "./apps/web/demos/example.js";',
      'export const load = () => import("./apps/web/demos/example.js");',
      'import { value } from "./apps/web/demos/example.js"; export const button = true;',
    ]) {
      const result = await build({ stdin: { contents: source, resolveDir: root }, absWorkingDir: root, write: false, bundle: true, format: 'esm', metafile: true });
      assert.throws(() => assertNoDemoInputs(result.metafile), /Documentation\/example input leaked/);
    }
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('package boundary rejects unresolved docs aliases and normalizes Windows paths', () => {
  for (const source of ['@web/demos/library/tooltip', 'C:\\repo\\apps\\web\\src\\docs\\Preview.tsx', 'src/components/ui/examples/fixture.tsx']) {
    // shortcut: this fixture tests output import paths only; upgrade if assertNoDemoInputs validates full esbuild metadata.
    assert.throws(() => assertNoDemoInputs({ inputs: {}, outputs: { 'dist/index.js': { imports: [{ path: source }] } } } as unknown as Metafile), /Documentation\/example input leaked/);
  }
});

test('public preview owners, dependency packages and metadata strings remain valid', async () => {
  const result = await build({ stdin: { contents: 'export const description = "apps/web/demos/example";' }, write: false, bundle: true, format: 'esm', metafile: true });
  assert.doesNotThrow(() => assertNoDemoInputs(result.metafile));
  // shortcut: this fixture needs only input paths; upgrade if assertNoDemoInputs validates full esbuild metadata.
  assert.doesNotThrow(() => assertNoDemoInputs({
    inputs: { 'src/components/ui/snippet-preview.tsx': { bytes: 0, imports: [] }, 'src/lib/chat-runtime.ts': { bytes: 0, imports: [] }, 'node_modules/vendor/examples/entry.js': { bytes: 0, imports: [] } },
    outputs: {},
  } as Metafile));
});
