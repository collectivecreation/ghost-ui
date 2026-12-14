import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'

const rules = await readFile('skills/component-design/rules.json', 'utf8')
type CraftRule = { id: string; title: string; rule: string; good: string; avoid: string; check: string }
function isCraftRule(value: unknown): value is CraftRule {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false
  const fields: (keyof Omit<CraftRule, 'id'>)[] = ['title', 'rule', 'good', 'avoid', 'check']
  const item = value as Record<string, unknown>
  return typeof item.id === 'string' && /^[a-z][a-z-]*$/.test(item.id) && fields.every(key => typeof item[key] === 'string' && item[key].trim().length > 0)
}
const ids = new Set<string>()
const parsedRules: unknown = JSON.parse(rules)
if (!Array.isArray(parsedRules)) throw new Error('The craft skill must contain rules.')
for (const value of parsedRules) {
  if (!isCraftRule(value) || ids.has(value.id)) {
    const id = value !== null && typeof value === 'object' && 'id' in value ? value.id : undefined
    throw new Error(`Invalid or duplicate craft rule: ${id}`)
  }
  ids.add(value.id)
}
if (!parsedRules.length) throw new Error('The craft skill must contain rules.')

// Each skill has one authored owner; public files and downloads are projections.
const skills = [
  ['component-design', 'skills/component-design/SKILL.md', ['apps/web/public/skill.md', 'design/ghost-ui/public/skill/SKILL.md']],
  ['ghost-ui', 'skills/ghost-ui/SKILL.md', ['apps/web/public/ghost-ui-skill.md']],
  ['technical-writing', 'skills/technical-writing/SKILL.md', [ 'apps/web/public/writing-skill.md']],
 ] as const
const check = process.argv.includes('--check')
for (const [name, owner, targets] of skills) {
  const source = await readFile(owner, 'utf8')
  if (!source.startsWith(`---\nname: ${name}\n`) || !/^description: .+\n/m.test(source) || !/^---\n[\s\S]+?\n---\n\n# /m.test(source)) {
    throw new Error(`Invalid public skill metadata: ${name}`)
  }
  for (const target of targets) {
    if (check) {
      // The legacy design projection is optional in a clean checkout.
      const actual = await readFile(target, 'utf8').catch((error: unknown) => {
        if (target.startsWith('design/') && error !== null && typeof error === 'object' && 'code' in error && error.code === 'ENOENT') return undefined
        throw error
      })
      if (actual !== undefined && actual !== source) throw new Error(`Stale skill download: ${target}`)
    } else {
      await mkdir(dirname(target), { recursive: true })
      await writeFile(target, source)
    }
  }
}
const rulesTarget = 'design/ghost-ui/public/skill/rules.json'
if (!check) await writeFile(rulesTarget, rules)
else {
  const actual = await readFile(rulesTarget, 'utf8').catch((error: unknown) => {
    if (error !== null && typeof error === 'object' && 'code' in error && error.code === 'ENOENT') return undefined
    throw error
  })
  if (actual !== undefined && actual !== rules) throw new Error(`Stale skill download: ${rulesTarget}`)
}
console.log(`${check ? 'Verified' : 'Built'} portable skills and their downloads.`)
