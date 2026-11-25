import fs from 'node:fs'
import path from 'node:path'
import {createRequire} from 'node:module'
import type * as TokenSource from './ui-token-source.mts'
import type * as ThemeSource from './ui-theme-source.mts'
import {pinRegistryDependency, registryTokenDependencies} from './registry-dependency.mts'
const require = createRequire(import.meta.url)
const { generateGhostTokenSource } = require('./ui-token-source.mts') as Pick<typeof TokenSource,'generateGhostTokenSource'>
const { generateGhostThemeVars } = require('./ui-theme-source.mts') as Pick<typeof ThemeSource,'generateGhostThemeVars'>

type RegistryFile = {path:string;type:string;target?:string;content?:string;[key:string]:unknown};
type RegistryItem = {name:string;type?:string;files:RegistryFile[];dependencies?:string[];devDependencies?:string[];registryDependencies?:string[];cssVars?:unknown;$schema?:string;title?:string;description?:string;[key:string]:unknown};
type RegistryIndex = {$schema?:string;name?:string;homepage?:string;items:RegistryItem[];[key:string]:unknown};
type CssRule = {head:string;body:string|null};
type StructuralExtraction = {source:string;prefixes:string[]};
const dependencyLock:import('./registry-dependency.mts').RegistryLock = JSON.parse(fs.readFileSync('package-lock.json', 'utf8'))
const typesetSource = () => fs.readFileSync(path.join(process.cwd(), 'design-system/typeset.css'), 'utf8')

const registry:RegistryIndex = JSON.parse(fs.readFileSync('registry.json', 'utf8'))
const onlyArg = process.argv.find(arg => arg.startsWith('--only='))?.slice(7)
const selected = onlyArg ? new Set(onlyArg.split(',')) : null
if (selected && ([...selected].some(name => !registry.items.some(item => item.name === name)))) throw new Error('Unknown registry item in --only')

if (!fs.existsSync('public')) {
  fs.mkdirSync('public', { recursive: true })
}

// Portable structural CSS lives in real per-component files next to their
// source (e.g. src/components/ui/button.css). The builder ships those files
// verbatim; the table below only covers legacy sheets still generated from
// src/styles.css. Consumers install ghost-tokens FIRST, then these sheets.
const STRUCTURAL_EXTRACTIONS:Record<string,StructuralExtraction> = {
}

function normalizeRegistryContent(_filePath:string, content:string):string {
  return content
    .replaceAll('@import "../ui/tokens.css";', '@import "./tokens.css";')
    .replaceAll('import "../ui/tokens.css";', 'import "./tokens.css";')
}

function stripCssComments(css:string):string {
  return css.replace(/\/\*[\s\S]*?\*\//g, '')
}

function splitTopLevelRules(css:string):CssRule[] {
  const rules:CssRule[] = []
  let headStart = 0
  let depth = 0
  let head = ''
  let bodyStart = -1
  for (let i = 0; i < css.length; i++) {
    const ch = css[i]
    if (ch === '{') {
      if (depth === 0) {
        head = css.slice(headStart, i)
        bodyStart = i + 1
      }
      depth += 1
    } else if (ch === '}') {
      depth -= 1
      if (depth === 0 && bodyStart !== -1) {
        rules.push({ head, body: css.slice(bodyStart, i) })
        headStart = i + 1
        bodyStart = -1
      }
    } else if (ch === ';' && depth === 0) {
      // At-rules without blocks (@import, @charset): keep verbatim.
      rules.push({ head: css.slice(headStart, i + 1), body: null })
      headStart = i + 1
    }
  }
  return rules
}

function selectorMatches(selector:string, prefixes:string[]):boolean {
  const parts = selector.trim().split(/[\s>+~]+/)
  return parts.some((part) => prefixes.some((prefix) => part.startsWith(prefix)))
}

function extractRules(css:string, prefixes:string[]):string {
  const out:string[] = []
  for (const rule of splitTopLevelRules(css)) {
    if (rule.body === null) continue // no bare at-rules live in the structural ranges
    const head = rule.head.trim()
    if (head.startsWith('@')) {
      const inner = extractRules(rule.body, prefixes)
      if (inner !== '') out.push(`${head} {${inner}}`)
      continue
    }
    if (head === '') continue
    const selectors = head.split(',').map((s) => s.trim()).filter(Boolean)
    const kept = selectors.filter((s) => selectorMatches(s, prefixes))
    if (kept.length === 0) continue
    out.push(`${kept.join(', ')} {${rule.body}}`)
  }
  return out.join('\n')
}

function extractStructuralCss(sourceCss:string, prefixes:string[], label:string):string {
  const extracted = extractRules(stripCssComments(sourceCss), prefixes)
    .trim()
  if (extracted === '') {
    throw new Error(`Structural extraction produced no output for ${label}; source selectors moved?`)
  }
  return [
    '/* Generated portable structural CSS — extracted from src/styles.css by scripts/build-registry.mts.',
    ' * Install after ghost-tokens. Do not hand-edit; edit src/styles.css and rebuild. */',
    extracted,
    '',
  ].join('\n')
}

const builtItems:RegistryItem[] = registry.items.filter((item:RegistryItem) => !selected || selected.has(item.name)).map((item:RegistryItem) => {
  item = {
    ...item,
    ...(item.dependencies ? { dependencies: item.dependencies.map(spec => pinRegistryDependency(spec, dependencyLock)) } : {}),
    ...(item.devDependencies ? { devDependencies: item.devDependencies.map(spec => pinRegistryDependency(spec, dependencyLock)) } : {}),
  }
  if (item.name === 'ghost-tokens') return item
  if (item.name === 'ghost-theme') return { ...item, cssVars: generateGhostThemeVars(process.cwd()) }
  const registryDependencies = registryTokenDependencies(item)
  if (registryDependencies === item.registryDependencies) return item
  return { ...item, registryDependencies }
})
const indexPath = 'public/registry.json'
const index:RegistryIndex = selected && fs.existsSync(indexPath) ? JSON.parse(fs.readFileSync(indexPath, 'utf8')) : registry
const mergedItems = [...(selected ? index.items : [])]
for (const item of builtItems) {
  const old = mergedItems.findIndex(entry => entry.name === item.name)
  if (old < 0) mergedItems.push(item)
  else mergedItems[old] = item
}
for (const item of builtItems) {
  const itemJson = {
    ...item,
    $schema: 'https://ui.shadcn.com/schema/registry-item.json',
  }

  if (item.name === 'ghost-theme') {
    itemJson.cssVars = item.cssVars ?? generateGhostThemeVars(process.cwd())
  }

  for (const file of itemJson.files || []) {
    const filePath = path.join(process.cwd(), file.path)
    if (fs.existsSync(filePath)) {
      file.content = fs.readFileSync(filePath, 'utf8')
    } else {
      const extraction = STRUCTURAL_EXTRACTIONS[file.path]
      if (extraction) {
        const sourceCss = fs.readFileSync(path.join(process.cwd(), extraction.source), 'utf8')
        file.content = extractStructuralCss(sourceCss, extraction.prefixes, file.path)
      }
    }
    if (item.name === 'ghost-tokens' && file.path === 'src/components/ui/tokens.css') {
      file.content = generateGhostTokenSource(process.cwd())
    }
    if (item.name === 'ghost-typeset' && file.path === 'src/components/ui/typeset.css') {
      file.content = typesetSource()
    }
    if (typeof file.content === 'string') file.content = normalizeRegistryContent(file.path, file.content)
    if (file.content === undefined) {
      throw new Error(`Registry item ${item.name} has no content for ${file.path}: file missing and no generator owns it`)
    }
  }

  const outputPath = path.join('public', `${item.name}.json`)
  fs.writeFileSync(outputPath, JSON.stringify(itemJson, null, 2))
  console.log(`Built ${outputPath}`)
}

fs.writeFileSync(indexPath, JSON.stringify({ ...index, items: mergedItems }, null, 2) + '\n')
console.log('Registry build complete!')
