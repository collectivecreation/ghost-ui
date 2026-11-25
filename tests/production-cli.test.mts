import assert from 'node:assert/strict';
import test from 'node:test';
import {spawnSync} from 'node:child_process';
const run = (...args: string[]) => spawnSync(process.execPath, ['bin/ghost-ui.mts', ...args], {encoding:'utf8',env:{...process.env,GHOST_REGISTRY_ORIGIN:''}});
test('CLI resolves a real item at the supplied origin and never invents a host', () => {
  const local = run('add','button','--origin','http://localhost:3110');
  assert.equal(local.status,0);assert.match(local.stdout,/http:\/\/localhost:3110\/r\/button.json/);
  const noOrigin = run('add','button');assert.equal(noOrigin.status,0);assert.doesNotMatch(noOrigin.stdout,/https?:\/\//);
  assert.notEqual(run('add','button','--origin','https://user:secret@example.com').status,0);
  assert.notEqual(run('add','missing').status,0);
});
test('CLI uses current manifest owners and does not offer retired block workflows', () => {
  const list=run('ls');assert.equal(list.status,0);assert.match(list.stdout,/VoiceIndicator/);
  assert.doesNotMatch(run('blocks').stdout,/shadcn|ghost-ui\.com/);
  const doc=run('doc','Button');assert.equal(doc.status,0);const document:unknown=JSON.parse(doc.stdout);assert.ok(document&&typeof document==='object'&&'source' in document);assert.equal(document.source,'src/components/ui/button.tsx');
});
