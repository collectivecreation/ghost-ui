#!/usr/bin/env node

import { readdir, stat } from 'node:fs/promises'
import { resolve, basename } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const assets = resolve(root, 'dist/ghost-ui/assets')
const files = await readdir(assets)
const javascript = await Promise.all(
  files
    .filter((file) => file.endsWith('.js'))
    .map(async (file) => ({ file, bytes: (await stat(resolve(assets, file))).size })),
)
const styles = await Promise.all(
  files
    .filter((file) => file.endsWith('.css'))
    .map(async (file) => ({ file, bytes: (await stat(resolve(assets, file))).size })),
)

const inputs = (await readdir(resolve(root, 'design/ghost-ui')))
  .filter((file) => file.endsWith('.html'))
  .map((file) => basename(file, '.html'))
// Multi-artboard build: every HTML input gets its own `<name>-<hash>.js`
// entry chunk, so there is no single `entry-` chunk by design.
const entry = javascript.filter(({ file }) =>
  inputs.some((name) => file.startsWith(`${name}-`) && file.endsWith('.js')),
)
const missing = inputs.filter(
  (name) =>
    !javascript.some(
      ( { file } ) => file.startsWith(`${name}-`) && file.endsWith('.js'),
    ),
)
const tooLarge = javascript.filter(({ bytes }) => bytes > 250_000)
const stylesTooLarge = styles.filter(({ bytes }) => bytes > 180_000)

if (missing.length) {
  throw new Error(`Ghost bundle missing entry chunks for: ${missing.join(', ')}.`)
}
if (entry.length < inputs.length) {
  throw new Error(`Expected at least one entry chunk per HTML input (${inputs.length}), found ${entry.length}.`)
}
if (tooLarge.length || stylesTooLarge.length) {
  const failures = [...tooLarge, ...stylesTooLarge]
    .map(({ file, bytes }) => `${file}: ${(bytes / 1_000).toFixed(1)} kB`)
    .join('\n')
  throw new Error(`Ghost bundle budget exceeded:\n${failures}`)
}

const largest = javascript.toSorted((a, b) => b.bytes - a.bytes)[0]
console.log(
  `Ghost bundle: ${entry.length} entry chunks for ${inputs.length} pages; largest chunk ${(largest.bytes / 1_000).toFixed(1)} kB (${largest.file}).`,
)
