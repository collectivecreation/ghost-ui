import assert from 'node:assert/strict';
import test from 'node:test';
import { pinRegistryDependency, registryTokenDependencies } from '../scripts/registry-dependency.mts';
type RegistryItem = { name: string; type?: string; files: { path: string }[]; registryDependencies?: string[]; dependencies?: string[]; devDependencies?: string[] };
type RegistryFile = { path: string; content?: string };
type RegistryIndex = { name: string; homepage: string; items: RegistryItem[] };
const lock = {packages:{'node_modules/react':{version:'19.2.0'},'node_modules/@fix-webm-duration/fix':{version:'1.0.1'}}};
test('registry emitters share idempotent token closure without self/headless dependencies', () => {
  const styled = { name: 'banner', type: 'registry:component', files: [{ path: 'src/components/ui/banner.css' }], registryDependencies: ['utils'] };
  assert.deepEqual(registryTokenDependencies(styled), ['utils', 'ghost-tokens']);
  assert.deepEqual(registryTokenDependencies({ ...styled, registryDependencies: ['utils', 'ghost-tokens'] }), ['utils', 'ghost-tokens']);
  assert.deepEqual(styled.registryDependencies, ['utils']);
  assert.equal(registryTokenDependencies({ ...styled, type: 'registry:lib' }), styled.registryDependencies);
  assert.equal(registryTokenDependencies({ name: 'ghost-tokens', files: [{ path: 'src/components/ui/tokens.css' }] }), undefined);
});
test('bare, scoped and already-pinned registry dependencies resolve to actual lock versions', () => {
  assert.equal(pinRegistryDependency('react', lock), 'react@19.2.0');
  assert.equal(pinRegistryDependency('react@^19.0.0', lock), 'react@19.2.0');
  assert.equal(pinRegistryDependency('@fix-webm-duration/fix', lock), '@fix-webm-duration/fix@1.0.1');
  assert.equal(pinRegistryDependency('@fix-webm-duration/fix@1.0.1', lock), '@fix-webm-duration/fix@1.0.1');
  assert.throws(() => pinRegistryDependency('missing@1.0.0', lock), /Missing locked/);
});

test('component registry preserves the host React and renderer versions', async () => {
  const {readFile}=await import('node:fs/promises');
  const registry: {items:RegistryItem[]}=JSON.parse(await readFile(new URL('../registry.json',import.meta.url),'utf8'));
  for(const item of registry.items)for(const dep of [...item.dependencies??[],...item.devDependencies??[]]) {
    assert.doesNotMatch(dep,/^react(?:-dom)?(?:@|$)/,item.name+' must not upgrade the host framework');
  }
});

test('targeted standard registry index hydrates source bytes and preserves unrelated items', async () => {
  const {mkdtemp, mkdir, writeFile, readFile, rm} = await import('node:fs/promises');
  const {tmpdir} = await import('node:os');
  const {join} = await import('node:path');
  const {spawnSync} = await import('node:child_process');
  const {fileURLToPath} = await import('node:url');
  const root = await mkdtemp(join(tmpdir(), 'ghost-registry-index-'));
  try {
    await mkdir(join(root, 'src/components/ui'), {recursive:true});
    await mkdir(join(root, 'public'));
    const alpha = {name:'alpha', files:[{path:'src/components/ui/alpha.css', type:'registry:file', content:'stale'}]};
    const beta = {name:'beta', files:[], description:'Preserve this item'};
    const index = {name:'ghost-ui', homepage:'https://example.com', items:[alpha,beta]};
    await writeFile(join(root, 'registry.json'), JSON.stringify(index));
    await writeFile(join(root, 'public/registry.json'), JSON.stringify(index));
    await writeFile(join(root, 'package-lock.json'), JSON.stringify({packages:{}}));
    const canonical = '.ui-alpha { color: red; }';
    await writeFile(join(root, 'src/components/ui/alpha.css'), canonical);
    const result = spawnSync(process.execPath, [fileURLToPath(new URL('../scripts/build-registry.mts', import.meta.url)), '--only=alpha'], {cwd:root,encoding:'utf8'});
    assert.equal(result.status, 0, result.stderr);
    const emitted: {files:RegistryFile[]} = JSON.parse(await readFile(join(root, 'public/alpha.json'), 'utf8'));
    const projected: RegistryIndex = JSON.parse(await readFile(join(root, 'public/registry.json'), 'utf8'));
    assert.equal(emitted.files[0].content, canonical);
    assert.deepEqual(projected.items.find(item => item.name === 'alpha')!.files, emitted.files);
    assert.deepEqual(projected.items.find(item => item.name === 'beta'), beta);
    assert.equal(projected.homepage, index.homepage);
  } finally { await rm(root, {recursive:true,force:true}); }
});
