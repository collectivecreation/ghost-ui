import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { setTimeout } from 'node:timers/promises';

const config = 'apps/web/dist/server/wrangler.json';
const revision = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
const paths = ['/', '/docs/introduction', '/components/button'];

function wranglerJson(command: string[]) {
  return JSON.parse(execFileSync('./node_modules/.bin/wrangler', [...command, '--config', config, '--json'], { encoding: 'utf8' }));
}

function entryAssets(html: string) {
  return [...new Set(html.match(/\/assets\/index-[\w-]+\.(?:css|js)/g) ?? [])].sort();
}

async function verify() {
  const deployment = wranglerJson(['deployments', 'status']);
  const versions = deployment.versions as { version_id: string; percentage: number }[];
  assert.equal(versions.length, 1, 'Production must serve one version');
  assert.equal(versions[0].percentage, 100, 'The version must serve all production traffic');
  const version = wranglerJson(['versions', 'view', versions[0].version_id]);
  assert.equal(version.annotations?.['workers/tag'], revision, 'Cloudflare active Worker does not match this commit');

  for (const path of paths) {
    const file = `apps/web/dist/client${path === '/' ? '' : path}/index.html`;
    const expected = entryAssets(await readFile(file, 'utf8'));
    assert.ok(expected.some(url => url.endsWith('.js')) && expected.some(url => url.endsWith('.css')), `Build has no JS or CSS for ${path}`);
    const response = await fetch(`https://ghost-ui.com${path}?release=${revision}`, { signal: AbortSignal.timeout(10000) });
    assert.equal(response.status, 200, `Production route ${path}`);
    assert.deepEqual(entryAssets(await response.text()), expected, `Production JS or CSS differs at ${path}`);
  }
}

for (let attempt = 1; ; attempt++) {
  try {
    await verify();
    console.log(`Production serves ${revision} and matches the build on ${paths.length} public pages.`);
    break;
  } catch (error) {
    if (attempt === 4) throw error;
    await setTimeout(10000);
  }
}
