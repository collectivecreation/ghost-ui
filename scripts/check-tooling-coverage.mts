import { execFileSync } from 'node:child_process';
import { relative, resolve } from 'node:path';
import ts from 'typescript';

const root = resolve(import.meta.dirname, '..');
const projects = ['tsconfig.tooling.json', 'tsconfig.tests.json', 'tsconfig.tests-react.json'];
const covered = projects.map(project => {
  const config = ts.getParsedCommandLineOfConfigFile(resolve(root, project), {}, {
    ...ts.sys,
    onUnRecoverableConfigFileDiagnostic: diagnostic => {
      throw Error(ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'));
    },
  });
  if (!config?.options.strict || config.options.allowJs || config.errors.length) {
    throw Error(`${project} must resolve to a strict TypeScript project without JavaScript inputs`);
  }
  return new Set(config.fileNames.map(file => relative(root, file)));
});

const retainedJavaScript = new Set([
  // Closed review evidence with workspace-only drivers. See the local test evidence audit.
  'tests/ai-work-components-review-policy.test.mjs',
  'tests/checkbox-field-pointer.test.mjs',
  'tests/emoji-icon-native-hover.test.mjs',
  'tests/input-capture-proof.test.mjs',
  'tests/input-coordinate-proof-proposed.test.mjs',
  'tests/input-coordinate-proof.test.mjs',
  'tests/input-r6-evidence-scope.test.mjs',
  'tests/input-ranking-native-drag.test.mjs',
  'tests/input-raw-capture-controls.test.mjs',
  'tests/input-signature-native-guard.test.mjs',
  'tests/slider-drag-guard.test.mjs',
  'tests/table-grid-bound-page.test.mjs',
  // Runs in the isolated release consumer with its own Playwright dependency.
  'tests/fixtures/release-consumer/smoke.mjs',
  'scripts/agent-turn-report-hook.mjs',
  'scripts/browser-tool-policy-hook.mjs',
  'scripts/build-website-v01.mjs',
  'scripts/capture-brand-thumbnails.mjs',
  'scripts/capture-component-states.mjs',
  'scripts/check-push-freshness.mjs',
  'scripts/execution-guard.mjs',
  'scripts/execution-parallel-guard.mjs',
  'scripts/ghost-worker.mjs',
  'scripts/guard-orca-opencode-plugin.mjs',
  'scripts/orca-opencode-status.v2-adapter.js',
]);
const tracked = execFileSync('git', ['ls-files', '-z', '--', 'scripts', 'tests', 'packages/ghost-ui/scripts', 'bin'], { cwd: root, encoding: 'utf8' }).split('\0');
const trackedJsx = execFileSync('git', ['ls-files', '-z', '--', '*.jsx'], { cwd: root, encoding: 'utf8' }).split('\0').filter(Boolean);
for (const file of trackedJsx) {
  console.error(`Tracked JSX requires TypeScript source or a private export: ${file}`);
  process.exitCode = 1;
}
let retained = 0;
for (const file of tracked) {
  if (/\.[cm]?js$/.test(file)) {
    if (retainedJavaScript.has(file)) {
      retained++;
      continue;
    }
    console.error(`Maintained JavaScript requires a reviewed exception: ${file}`);
    process.exitCode = 1;
  } else if (/\.[cm]?tsx?$/.test(file)) {
    const project = file.startsWith('tests/') ? (file.endsWith('.mts') ? 1 : 2) : 0;
    if (!covered[project].has(file)) {
      console.error(`${file} is missing from ${projects[project]}`);
      process.exitCode = 1;
    }
  }
}
if (!process.exitCode) console.log(`Tooling coverage: all tracked tooling is configured TypeScript or one of ${retained} reviewed JavaScript exceptions.`);
