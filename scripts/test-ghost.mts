import { build } from 'esbuild'
import { existsSync } from 'node:fs'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'

const scratch = await mkdtemp(join(tmpdir(), 'ghost-contract-tests-'))
try {
  const suites = [
    'input-group-search',
    'polish-p1',
    'graph-editor',
    'targeted-date-picker',
    'skeleton-foundations',
    'snippet',
    'snippet-preview',
    'attachment',
    'calendar',
    'chat-flow',
    'composer-chat-states',
    'composer-closure',
    'message-parts',
  ]
  const requested = process.argv.slice(2)
  if (requested.some(name => !suites.includes(name))) throw new Error('Unknown test suite')
  const entries = requested.length ? [...new Set(requested)] : suites
  const outputs = entries.map(name => join(scratch, `${name}.test.cjs`))
  await build({
    entryPoints: entries.map(name => resolve(`tests/${name}.test.${existsSync(resolve(`tests/${name}.test.tsx`)) ? 'tsx' : 'ts'}`)),
    outdir: scratch, outExtension: { '.js': '.cjs' }, bundle: true, platform: 'node', format: 'cjs',
    external: ['esbuild', 'jsdom', 'react', 'react-dom'],
    // SSR checks need a real base for documentation asset URLs; images are not fetched.
    define: { 'import.meta.url': JSON.stringify(pathToFileURL(resolve('design/ghost-ui/entry.tsx')).href) },
    jsx: 'automatic', loader: { '.css': 'empty' }, logLevel: 'warning',
  })
  const result = spawnSync(process.execPath, ['--test', ...outputs], { stdio: 'inherit', cwd: process.cwd(), env: { ...process.env, NODE_PATH: resolve('node_modules') } })
  if (result.error) throw result.error
  process.exitCode = result.status ?? 1
} finally {
  await rm(scratch, { recursive: true, force: true })
}
