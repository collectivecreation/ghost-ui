import ts from "typescript"
import { extractImports } from "./build-ghost-release.mts"
import { pinRegistryDependency, registryTokenDependencies } from "./registry-dependency.mts"
import { mkdir, readFile, writeFile, access } from 'node:fs/promises'
import { resolve } from 'node:path'
import { createRequire } from 'node:module'
import type * as TokenSource from './ui-token-source.mts'
import type * as ThemeSource from './ui-theme-source.mts'

type RegistryFile = {path:string;type?:string;target?:string;content?:string;[key:string]:unknown};
type RegistryItem = {name:string;type?:string;files:RegistryFile[];dependencies?:string[];devDependencies?:string[];registryDependencies?:string[];[key:string]:unknown};
type RegistryIndex = {$schema?:string;name?:string;homepage?:string;items:RegistryItem[];[key:string]:unknown};
type RegistryLock = import('./registry-dependency.mts').RegistryLock;

const require = createRequire(import.meta.url)
const { generateGhostTokenSource } = require('./ui-token-source.mts') as Pick<typeof TokenSource,'generateGhostTokenSource'>
const { generateGhostThemeVars } = require('./ui-theme-source.mts') as Pick<typeof ThemeSource,'generateGhostThemeVars'>

// Registry installs flatten files by target basename. Keep authored UI CSS
// imports local to that install layout; the shared token item owns the only
// token sheet and is installed first through registryDependencies.
function normalizeRegistryContent(_name:string, content:string):string {
  return content
    .replace(/(["'])\.\.\/\.\.\/lib\//g, '$1@/lib/')
    .replaceAll('@import "../ui/tokens.css";', '@import "./tokens.css";')
    .replaceAll('import "../ui/tokens.css";', 'import "./tokens.css";')
}

// The public registry is generated from owned source, never hand-maintained copies.
const root = resolve(import.meta.dirname, '..')
const output = resolve(root, 'design/ghost-ui/public/r')
const onlyArgument = process.argv.find(value => value.startsWith('--only='))?.slice(7)
const selected = onlyArgument ? new Set(onlyArgument.split(',')) : null
const emit = async (name:string, value:unknown):Promise<void> => { if (!selected || selected.has(name)) await writeFile(resolve(output, name + '.json'), JSON.stringify(value, null, 2) + '\n') }
const tokenItem = {
  $schema: 'https://ui.shadcn.com/schema/registry-item.json',
  name: 'ghost-tokens',
  type: 'registry:file',
  title: 'Ghost UI tokens',
  description: 'Canonical Ghost UI shadcn theme roles, neutral palettes, geometry, and status tokens. Install once before structural styles.',
  dependencies: ['@fontsource/ibm-plex-sans@5.3.0', '@fontsource/nothing-you-could-do@5.3.0', '@fontsource/playwrite-ca@5.3.0'],
  files: [{
    path: 'src/components/ui/tokens.css',
    type: 'registry:file',
    target: '@ui/tokens.css',
    content: generateGhostTokenSource(root),
  }],
}
// Brand + radius preset. Metadata only (no files): cssVars are generated
// by parsing the canonical token source, never a third defaults copy.
// A consumer installs ghost-theme after ghost-tokens and swaps brand
// plus card radius app-wide with one import.
const themeItem = {
  $schema: 'https://ui.shadcn.com/schema/registry-item.json',
  name: 'ghost-theme',
  type: 'registry:theme',
  title: 'Ghost Theme',
  description: 'Brand and radius preset proving one-import theming. Install after ghost-tokens; overrides brand plus card radius in light and dark.',
  registryDependencies: ['ghost-tokens'],
  files: [],
  cssVars: generateGhostThemeVars(root),
}
const typesetItem = {
  $schema: 'https://ui.shadcn.com/schema/registry-item.json',
  name: 'ghost-typeset',
  type: 'registry:style',
  title: 'Ghost Typeset',
  description: 'The portable shadcn-aligned prose contract for documentation and long-form content.',
  registryDependencies: ['ghost-tokens'],
  files: [{
    path: 'src/components/ui/typeset.css',
    type: 'registry:file',
    target: '@ui/typeset.css',
    content: await readFile(resolve(root, 'design-system/typeset.css'), 'utf8'),
  }],
}
// Canonical Snippet and SnippetPreview include their shared syntax source.
const files = [
  "timeline.tsx", "timeline.css",
  "diagram.tsx", "diagram-layout.ts", "node-canvas.tsx", "node-canvas.css", "graph-model.ts", "graph-types.ts", "graph-id.ts", "graph-connectors.ts", "graph-view-types.ts", "graph-anchors.ts", "node-card.tsx", "node-card.css", "node-port.tsx", "node-port.css", "node-path.tsx", "edge-path.tsx", "edge-path.css", "graph-surface-internal.tsx", "graph.css", "graph-viewport.tsx", "graph-viewport.css",
  "stepper.tsx", "stepper.css",
  "kanban.tsx", "kanban-model.ts", "kanban.css",
  "file-upload.tsx", "file-upload.utils.ts", "file-upload.css",
  "collapsible.css",
  "context-menu.css", "menubar.css", "navigation-menu.css", "toast.css",
  "calendar.tsx", "calendar.css", "calendar.types.ts", "calendar.utils.ts",
  "date-picker.tsx", "date-picker.css", "date-input.tsx", "date-input.css", "date-input.utils.ts",
  "breadcrumb.tsx", "breadcrumb.css", "emoji-icon-picker.tsx", "emoji-icon-picker.css", "emoji-icon-picker-state.tsx", "emoji-icon-picker-lucide.tsx", "emoji-icon-picker-provider.tsx",
  "choice-group.tsx", "choice-group.css", "tag-group.tsx", "tag-group.css",
  "tag-item.tsx", "tag-item.css", "internal/selection-group.tsx", "internal/tag-input-policy.ts",
  "carousel.tsx",
  "carousel.css",
  "resizable.tsx",
  "resizable.css",
  "resize-grip.css",
  "audio-player.tsx", "audio-player.css", "audio-recorder.tsx", "audio-recorder.css",
  "voice-indicator.tsx", "voice-indicator-liquid.tsx", "voice-indicator.css", "transcript.tsx", "transcript.css",
  "avatar-starters.ts",
  "card.tsx",
  "card.css",
  "item.tsx",
  "item.css",
  "aspect-ratio.tsx",
  "aspect-ratio.css",
  "label.tsx",
  "label.css",
  "internal/label-presentation.ts",
  "internal/input-appearance.tsx",
  "skeleton.tsx",
  "skeleton.css",
  "loader.tsx",
  "loader.css",

  'chart.tsx',
  'chart-toolbar.tsx',
  'chart.css',
  'internal/chart-mark.ts',
  'internal/chart-emphasis.ts',
  'internal/chart-tooltip.ts',
  'internal/chart-label-contrast.ts',
  'internal/popover-arrow.tsx',
  'internal/astroid.tsx',
  'internal/drag-drop.tsx',
  'validation-tooltip-internal.ts',
  'fieldset.css',
  'fill-in-the-blank.css',
  'fill-in-the-blank.tsx',
  'ranking-field.css',
  'ranking-field.tsx',
  'signature.css',
  'signature.tsx',
  'choice-matrix.css',
  'choice-matrix.tsx',
  'rating.css',
  'rating.tsx',
  'slider.css',
  'chat-input-policy.tsx',
  'chat.tsx', 'chat.css',
  'message-parts.tsx', 'message-actions.tsx', 'message-actions.css', 'message-sender.tsx', 'message-sender.css', 'todo-list.tsx', 'todo-list.css', 'conversation.tsx', 'conversation.css', 'message-scroller.tsx', 'message-scroller.css', 'conversation-grouping.ts', 'questionnaire.tsx', 'questionnaire.css', 'kbd.tsx', 'kbd.css', 'tool.tsx', 'tool.css',
  'composer.tsx', 'composer.css', 'textarea.tsx', 'internal/textarea-control.tsx', 'textarea.css', 'activity.tsx', 'activity.css', 'shimmer.tsx', 'shimmer.css', 'agent-todo-list.tsx', 'tool-approval.tsx', 'citation.tsx', 'citation.css',
  'chat-model.ts', 'message.tsx', 'message.css', 'marker.tsx', 'marker.css', 'attachment.tsx', 'attachment.css',
  'table-of-contents.tsx', 'table-of-contents.css', 'scroll-spy.ts', 'snippet.tsx', 'snippet.css', 'snippet-copy.ts', 'tree-view.tsx', 'tree-view.css',
  'table.tsx', 'table.css', 'table-resize-handle.tsx', 'data-grid.tsx', 'data-grid.css', 'data-grid.types.ts', 'data-grid.utils.ts', 'data-grid-table.tsx', 'use-data-grid-controller.ts', 'data-grid-resize.tsx',
  'link.tsx', 'link.css', 'link-part.tsx',
  'sidebar.tsx', 'sidebar.css', 'button.tsx', 'button.css', 'button-group.tsx', 'button-group.css', 'components.tsx', 'postcard.tsx', 'postcard.css',
  'postcard-only.tsx', 'postcard-default.tsx', 'postcard-progress.tsx',
  'progress.tsx', 'progress.css', 'internal/progress-sector.ts',
  'meter.tsx', 'meter.css',
  'components.css', 'layer-card.tsx', 'layer-card.css',
  'accordion.tsx', 'alert-dialog.tsx', 'autocomplete.tsx', 'autocomplete.css', 'avatar.tsx',
  'badge.tsx', 'badge.css', 'command.tsx', 'command.css',
  'checkbox.tsx', 'checkbox-group.tsx', 'checkbox-group.css', 'collapsible.tsx', 'combobox.tsx', 'combobox.css',
  'internal/responsive-overlay.tsx', 'context-menu.tsx', 'dialog.tsx', 'dialog.css', 'overlay-regions.tsx', 'overlay-regions.css', 'drawer.tsx', 'drawer.css', 'field.tsx', 'fieldset.tsx',
  'form.tsx', 'input.tsx', 'input.css', 'input-group.tsx', 'input-group.css', 'tag-input.tsx', 'tag-input.css', 'dropdown-menu.tsx', 'dropdown-menu.css', 'menubar.tsx',
  'navigation-menu.tsx', 'number-field.tsx', 'otp-field.tsx', 'popover.tsx', 'popover.css',
  'preview-card.tsx', 'preview-card.css', 'snippet-preview.tsx', 'snippet-preview.css', 'syntax-code.tsx', 'syntax-code.css', 'syntax-highlight.tsx',
  'radio-group.tsx', 'radio-group.css', 'scroll-area.tsx', 'scroll-area.css', 'select.tsx', 'select.css', 'separator.tsx', 'separator.css',
  'shared-background.tsx', 'shared-background.css',
  'empty-state.tsx', 'empty-state.css',
  'slider.tsx', 'switch.tsx', 'switch.css', 'tabs.tsx', 'tabs.css', 'toast.tsx', 'toggle.tsx', 'toggle.css',
  'toggle-group.tsx', 'toggle-group.css', 'toolbar.tsx', 'toolbar.css', 'tooltip.tsx', 'tooltip.css', 'member-types.ts',
]
for (const optional of ['base-styled.tsx', 'foundation.css']) {
  try { await access(resolve(root, 'src/components/ui', optional)); files.push(optional) } catch {}
}
const item = {
  $schema: 'https://ui.shadcn.com/schema/registry-item.json',
  name: 'ghost-kit',
  type: 'registry:ui',
  title: 'Ghost UI',
  description: 'Quiet components built on Base UI. Your source, your defaults.',
  dependencies: ['embla-carousel-react@8.6.0', 'react-resizable-panels@4.14.5', '@react-aria/dnd@3.12.1', '@base-ui/react@1.8.0', '@tanstack/react-table@9.2.8', '@fontsource/ibm-plex-sans@5.3.0', '@fontsource/nothing-you-could-do@5.3.0', '@fontsource/playwrite-ca@5.3.0', 'lucide-react@0.561.0', '@tanstack/charts@1.1.0', '@tanstack/react-charts@1.1.0', 'motion@12.0.0', 'clsx@2.1.1', 'tailwind-merge@3.0.2', 'class-variance-authority@0.7.1', 'react-syntax-highlighter@16.1.1'],
  devDependencies: ['@types/react-syntax-highlighter@15.5.13'],
  registryDependencies: ['ghost-tokens', 'ghost-typeset', 'markdown'],
  files: await Promise.all(files.map(async name => ({
    path: `src/components/ui/${name}`,
    type: /\.(tsx|ts)$/.test(name) ? 'registry:component' : 'registry:file',
    target: `@ui/${name}`,
    content: normalizeRegistryContent(name, await readFile(resolve(root, `src/components/ui/${name}`), 'utf8')),
  }))),
}
item.files.push({
  path: 'src/lib/utils.ts',
  type: 'registry:component',
  target: '@lib/utils.ts',
  content: await readFile(resolve(root, 'src/lib/utils.ts'), 'utf8'),
})
item.files.push({
  path: 'src/lib/use-native-resize.ts',
  type: 'registry:lib',
  target: '@lib/use-native-resize.ts',
  content: await readFile(resolve(root, 'src/lib/use-native-resize.ts'), 'utf8'),
})
for (const name of ['emoji-icon-picker', 'emoji-icon-picker-defaults', 'emoji-icon-picker-adapters', 'emoji-icon-picker-accent', 'emoji-icon-picker-data']) {
  item.files.push({ path: `src/lib/${name}.ts`, type: 'registry:lib', target: `@lib/${name}.ts`, content: await readFile(resolve(root, `src/lib/${name}.ts`), 'utf8') });
}
item.dependencies.push('@xyflow/react@12.12.1', '@dagrejs/dagre@3.1.3', '@tanstack/react-virtual@3.14.13', 'emojibase-data@17.0.0', 'wavesurfer.js@8.0.3', '@fix-webm-duration/fix@1.0.1', '@fix-webm-duration/parser@1.0.1', '@react-three/fiber@9.8.2', 'three@0.186.1');
item.devDependencies.push('@types/three@0.186.0');
await mkdir(output, { recursive: true })
const neutralNames = new Set(["chart","command","otp-field","preview-card","table-of-contents","scroll-spy","time-input","time-picker","accordion","alert-dialog","form","number-field","switch","postcard","voice-indicator","transcript","audio-player","audio-recorder","calendar","date-picker","date-input","avatar","autocomplete","pagination","breadcrumb","emoji-icon-picker","emoji-icon-picker-core","emoji-icon-picker-react","emoji-icon-picker-data","emoji-icon-picker-adapters","emoji-icon-picker-accent","emoji-icon-picker-lucide","emoji-icon-picker-provider","banner","choice-group","tag-group","tag-item","tag-input","selection-group-internal","combobox","shimmer","resizable","carousel","card","item","aspect-ratio","label","skeleton","loader","message-actions","message-sender","message-scroller","todo-list","tooltip","toggle","toggle-group","toolbar","context-menu","menubar","navigation-menu","drawer","toast","dropdown-menu","kbd","badge","tree-view","slider","rating","choice-matrix","signature","ranking-field","fill-in-the-blank","fieldset","dialog","empty-state","layer-card","foundation","base-styled","chat-model","link","button","progress","separator","message","marker","attachment","composer","utils","input-group","input","input-appearance-internal","textarea","activity","collapsible","citation","popover","select","field","conversation","questionnaire","button-group","checkbox","checkbox-group","shared-background","fieldset","progress-clock","radio-group","tool","markdown","snippet","scroll-area","tabs","table","data-grid","chat","chat-input-policy","message-parts","meter","chat-adapter-tanstack","chat-adapter-ai-sdk","chat-runtime","chat-runtime-react","snippet-copy","snippet-preview"])
for (const name of ["sidebar", "chat-normalizers", "chat-adapter-ag-ui", "chat-adapter-langchain", "chat-adapter-eve"]) neutralNames.add(name)
neutralNames.add("file-upload")
neutralNames.add("kanban")
for (const name of ["diagram", "node-canvas", "graph-model", "graph-viewport", "node-card", "node-port", "node-path", "edge-path"]) neutralNames.add(name)
neutralNames.add("stepper")
neutralNames.add("timeline")
const authoredRegistry:RegistryIndex = JSON.parse(await readFile(resolve(root, 'registry.json'), 'utf8'))
const lock:RegistryLock = JSON.parse(await readFile(resolve(root, 'package-lock.json'), 'utf8'))
const pinDependency = (spec:string):string => pinRegistryDependency(spec, lock)
const neutralItems:RegistryItem[] = await Promise.all(authoredRegistry.items.filter((entry:RegistryItem) => neutralNames.has(entry.name)).map(async (entry:RegistryItem) => ({
  ...entry,
  $schema: item.$schema,
  registryDependencies: registryTokenDependencies(entry),
  dependencies: (entry.dependencies ?? []).map(pinDependency),
  ...(entry.devDependencies ? { devDependencies: entry.devDependencies.map(pinDependency) } : {}),
  files: await Promise.all(entry.files.map(async (file:RegistryFile) => ({
    ...file,
    type: file.path.startsWith('src/lib/') && file.path !== 'src/lib/utils.ts' ? 'registry:lib' : /\.(tsx|ts)$/.test(file.path) ? 'registry:component' : 'registry:file',
    target: file.target ?? `@ui/${file.path.split('/').at(-1)}`,
    content: normalizeRegistryContent(file.path, await readFile(resolve(root, file.path), 'utf8')),
  }))),
})))
// Declare packages actually imported by the complete kit; optional leaves stay separate.
const kitDependencies = new Map<string,string>()
const packageNames = new Set<string>()
for (const file of item.files) for (const spec of extractImports(file.content, { filename: file.path, ts })) {
  if (spec.startsWith('.') || spec.startsWith('@/')) continue
  const name = spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0]
  if (!['react', 'react-dom'].includes(name)) packageNames.add(name)
}
for (const spec of [...item.dependencies, ...packageNames]) {
  const pinned = pinDependency(spec)
  kitDependencies.set(pinned.slice(0, pinned.lastIndexOf('@')), pinned)
}
item.dependencies = [...kitDependencies.values()]
const allItems:RegistryItem[] = [tokenItem, themeItem, typesetItem, item, ...neutralItems]
if (selected && [...selected].some(name => !allItems.some(entry => entry.name === name))) throw Error('Unknown --only registry item')
for (const entry of allItems) await emit(entry.name, entry)
const index:RegistryIndex = selected ? JSON.parse(await readFile(resolve(output, 'registry.json'), 'utf8')) : {$schema: 'https://ui.shadcn.com/schema/registry.json', name: 'ghost-ui', homepage: 'https://ghost-ui.com', items: []}
const previous = index.items.filter(entry => !selected?.has(entry.name))
index.items = selected ? [...previous, ...allItems.filter(entry => selected.has(entry.name))] : allItems
await writeFile(resolve(output, 'registry.json'), JSON.stringify(index, null, 2) + '\n')
console.log(selected ? `Ghost registry: ${[...selected].join(", ")} projected; unrelated item files preserved` : `Ghost registry: ${item.files.length} source files → design/ghost-ui/public/r/ghost-kit.json`)
