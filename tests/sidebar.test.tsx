import assert from 'node:assert/strict'
import path from 'node:path'
import { readFileSync } from 'node:fs'
import { after, before, test } from 'node:test'
import { JSDOM } from 'jsdom'
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'


const rootDir = process.cwd()
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/', pretendToBeVisual: true })
for (const key of ['window', 'document', 'navigator', 'Element', 'HTMLElement', 'SVGElement', 'ShadowRoot', 'Node', 'MouseEvent', 'Event', 'DOMRect', 'KeyboardEvent']) Object.defineProperty(globalThis, key, { configurable: true, value: dom.window[key] })
globalThis.getComputedStyle = window.getComputedStyle.bind(window)
globalThis.requestAnimationFrame = window.requestAnimationFrame.bind(window)
globalThis.cancelAnimationFrame = window.cancelAnimationFrame.bind(window)
Object.defineProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT', { configurable: true, value: true })
globalThis.ResizeObserver = dom.window.ResizeObserver = class {observe() {} unobserve() {} disconnect() {}};

let Sidebar: typeof import('../src/components/ui/sidebar').Sidebar
let Demo: typeof import('../apps/web/src/demos/library/sidebar').default
let ResponsiveDemo: typeof import('../apps/web/src/demos/library/sidebar').ResponsiveDemo
before(async () => {
  // Load client modules after JSDOM installs the browser globals.
  const sidebar = await import('../src/components/ui/sidebar')
  const demos = await import('../apps/web/src/demos/library/sidebar')
  Sidebar = sidebar.Sidebar
  Demo = demos.default
  ResponsiveDemo = demos.ResponsiveDemo
})
after(() => dom.window.close())

function required<T>(node: T | null | undefined): T {
  assert.ok(node != null)
  return node
}

function sidebarState(container: HTMLElement) {
  const root = container.firstElementChild
  assert.ok(root instanceof HTMLElement)
  return root.dataset.state
}

function mockMedia(matches: (query: string) => boolean) {
  window.matchMedia = query => ({
    matches: matches(query), media: query, onchange: null,
    addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {},
    dispatchEvent: () => true,
  })
}

function mount(element: React.ReactNode) {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  act(() => root.render(element))
  return { container, render: (node: React.ReactNode) => act(() => root.render(node)), unmount() { act(() => root.unmount()); container.remove() } }
}

test('Sidebar renders hidden panels and keeps controlled and uncontrolled trigger state honest', async () => {
  const closedMarkup = renderToStaticMarkup(React.createElement(Sidebar.Root, { defaultOpen: false },
    React.createElement(Sidebar.Trigger, null),
    React.createElement(Sidebar.Panel, { 'aria-label': 'Primary navigation' }, 'Navigation'),
    React.createElement(Sidebar.Inset, null, 'Page'),
  ))
  assert.match(closedMarkup, /aria-expanded="false"/)
  assert.match(closedMarkup, /aria-controls="[^"]+"/)
  assert.match(closedMarkup, /<aside[^>]*hidden=""[^>]*inert=""/)

  let panelRef: HTMLElement | null = null
  const uncontrolled = mount(React.createElement(Sidebar.Root, { defaultOpen: false },
    React.createElement(Sidebar.Trigger, { 'aria-label': 'Navigation' }),
    React.createElement(Sidebar.Panel, { ref: node => { panelRef = node }, title: 'Primary navigation' }, 'Navigation'),
  ))
  try {
    const trigger = required(uncontrolled.container.querySelector('button'))
    const panel = required(uncontrolled.container.querySelector('aside'))
    assert.equal(panelRef, panel)
    assert.equal(panel.title, 'Primary navigation')
    assert.equal(trigger.getAttribute('aria-controls'), panel.id)
    act(() => trigger.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true })))
    assert.equal(trigger.getAttribute('aria-expanded'), 'true')
    assert.equal(panel.hidden, false)
    assert.equal(panel.hasAttribute('inert'), false)
  } finally { uncontrolled.unmount() }

  let changed: boolean | null = null
  const controlled = mount(React.createElement(Sidebar.Root, { open: false, onOpenChange: value => { changed = value } },
    React.createElement(Sidebar.Trigger, { 'aria-label': 'Navigation' }), React.createElement(Sidebar.Panel, null, 'Navigation'),
  ))
  try {
    const trigger = required(controlled.container.querySelector('button'))
    const panel = required(controlled.container.querySelector('aside'))
    act(() => trigger.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true })))
    assert.equal(changed, true)
    assert.equal(trigger.getAttribute('aria-expanded'), 'false')
    assert.equal(panel.hidden, true)
    controlled.render(React.createElement(Sidebar.Root, { open: true, onOpenChange: value => { changed = value } },
      React.createElement(Sidebar.Trigger, { 'aria-label': 'Navigation', onClick: event => event.preventDefault() }),
      React.createElement(Sidebar.Panel, null, 'Navigation'),
    ))
    const cancelledTrigger = required(controlled.container.querySelector('button'))
    act(() => cancelledTrigger.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true, cancelable: true })))
    assert.equal(changed, true)
    assert.equal(cancelledTrigger.getAttribute('aria-expanded'), 'true')
  } finally { controlled.unmount() }
})

test('Sidebar navigation composes canonical link and disclosure owners without website-specific layout', async () => {
  const markup = renderToStaticMarkup(React.createElement(Sidebar.Root, null,
    React.createElement(Sidebar.Navigation, { 'aria-label': 'Docs' },
      React.createElement(Sidebar.List, null,
        React.createElement('li', null, React.createElement(Sidebar.Item, { href: '/docs', 'aria-current': 'page' }, 'Docs')),
        React.createElement('li', null, React.createElement(Sidebar.Group, { defaultOpen: true },
          React.createElement(Sidebar.GroupTrigger, null, 'Components'),
          React.createElement(Sidebar.GroupContent, null, React.createElement(Sidebar.List, null,
            React.createElement('li', null, React.createElement(Sidebar.Item, { href: '/components/button' }, 'Button')),
          )),
        )),
      ),
    ),
  ))
  assert.match(markup, /<nav[^>]*ui-sidebar__navigation/)
  assert.match(markup, /<a[^>]*href="\/docs"[^>]*ui-sidebar__item/)
  assert.match(markup, /<button[^>]*ui-sidebar__group-trigger/)
  assert.match(markup, /ui-sidebar__group-content/)

  const sidebarCss = readFileSync(path.join(rootDir, 'src/components/ui/sidebar.css'), 'utf8')
  const commandCss = readFileSync(path.join(rootDir, 'src/components/ui/command.css'), 'utf8')
  for (const selector of ['.ui-sidebar__panel[hidden]', '.ui-sidebar__core', '.ui-command-preview', '.ui-command-footer', '[data-command-variant="preview"]', '[data-command-variant="layer"]']) {
    assert.ok((selector.startsWith('.ui-sidebar') ? sidebarCss : commandCss).includes(selector), `preserved owner rule ${selector}`)
  }
})


test('Sidebar disclosure supports compact state, exact hiding, controlled requests and retained content', async () => {
  const requests: string[] = [], visible: boolean[] = []
  const parts = [
    React.createElement(Sidebar.Trigger, { key:'outside', 'aria-label':'Toggle navigation' }),
    React.createElement(Sidebar.Trigger, { key:'hide', targetState:'hidden', 'aria-label':'Hide navigation' }),
    React.createElement(Sidebar.Panel, { key:'panel' },
      React.createElement(Sidebar.Item, {href:'/projects'}, 'Icon', React.createElement(Sidebar.ItemLabel, null, 'Projects')),
      React.createElement(Sidebar.ExpandedOnly, null, React.createElement('input', {defaultValue:'Retained draft'})),
    ),
  ]
  const view = mount(React.createElement(Sidebar.Root, {defaultState:'expanded',collapseTo:'collapsed',onStateChange:s=>requests.push(s),onOpenChange:s=>visible.push(s)}, ...parts))
  try {
    const [toggle, hide] = view.container.querySelectorAll('button')
    assert.ok(toggle && hide)
    const draft = required(view.container.querySelector('input'))
    act(()=>toggle.click())
    assert.equal(sidebarState(view.container),'collapsed')
    assert.equal(required(view.container.querySelector('aside')).hidden,false)
    assert.ok(required(view.container.querySelector('.ui-sidebar__item-label')).classList.contains('ui-sr-only'))
    assert.equal(required(draft.closest<HTMLElement>('.ui-sidebar__expanded-only')).hidden,true)
    assert.deepEqual(visible,[])
    act(()=>hide.click())
    assert.equal(required(view.container.querySelector('aside')).hidden,true)
    assert.deepEqual(visible,[false])
    act(()=>toggle.click())
    assert.equal(view.container.querySelector('input'),draft)
    assert.equal(draft.value,'Retained draft')
    assert.deepEqual(requests,['collapsed','hidden','expanded'])
    assert.deepEqual(visible,[false,true])
    view.render(React.createElement(Sidebar.Root, {state:'collapsed',open:false,onStateChange:s=>requests.push(s)}, ...parts))
    act(()=>required(view.container.querySelector('button')).click())
    assert.equal(requests.at(-1),'expanded')
    assert.equal(sidebarState(view.container),'collapsed','controlled state must wait for caller')
    assert.equal(required(view.container.querySelector('aside')).hidden,false,'state family takes precedence over open')
  } finally {view.unmount()}
})

test('Sidebar edge peek preserves disclosure and supports pointer travel, focus and Escape', async () => {
  mockMedia(query => query.includes("hover"))
  const requests: string[] = []
  const view = mount(React.createElement(Sidebar.Root, {defaultState:'hidden',onStateChange:s=>requests.push(s)},
    React.createElement(Sidebar.EdgeTrigger, {'aria-label':'Reveal navigation'}),
    React.createElement(Sidebar.Panel, null, React.createElement('a',{href:'#project'},'Project')),
  ))
  function pointer(target: Element,type: string,relatedTarget: EventTarget | null = null,pointerType='mouse') {
    const event = new dom.window.MouseEvent(type,{bubbles:true,relatedTarget})
    Object.defineProperty(event,'pointerType',{value:pointerType})
    act(()=>target.dispatchEvent(event))
  }
  try {
    const edge = required(view.container.querySelector('button'))
    const panel = required(view.container.querySelector('aside'))
    const link = required(panel.querySelector('a'))
    pointer(edge,'pointerover',null,'touch')
    assert.equal(panel.hidden,true)
    pointer(edge,'pointerover')
    assert.equal(panel.hidden,false)
    assert.equal(panel.hasAttribute('data-peek'),true)
    assert.equal(sidebarState(view.container),'hidden')
    assert.deepEqual(requests,[])
    pointer(edge,'pointerout',panel)
    assert.equal(panel.hidden,false,'crossing from edge to panel must keep it open')
    act(()=>link.focus())
    pointer(panel,'pointerout',document.body)
    assert.equal(panel.hidden,false,'focused navigation remains reachable')
    act(()=>link.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true})))
    assert.equal(panel.hidden,true)
    assert.equal(document.activeElement,edge)
    pointer(edge,'pointerover')
    act(()=>edge.click())
    assert.equal(sidebarState(view.container),'expanded')
    assert.equal(panel.hasAttribute('data-peek'),false)
    assert.deepEqual(requests,['expanded'])
  } finally {view.unmount()}
})

test('Sidebar returns focus from an inside hide trigger to the outside trigger', async () => {
  const view=mount(React.createElement(Sidebar.Root,{defaultState:'expanded'},
    React.createElement(Sidebar.Trigger,{'aria-label':'Outside'}),
    React.createElement(Sidebar.Panel,null,React.createElement(Sidebar.Trigger,{targetState:'hidden','aria-label':'Inside'})),
  ))
  try {
    const [outside,inside]=view.container.querySelectorAll('button')
    assert.ok(outside && inside)
    act(()=>{inside.focus();inside.click()})
    assert.equal(required(view.container.querySelector('aside')).hidden,true)
    assert.equal(document.activeElement,outside)
  } finally {view.unmount()}
})


test('Ghost Chat reopens from its page toolbar after collapsing from the sidebar header', async () => {
  const view = mount(React.createElement(Demo))
  try {
    const toggle = (area: string) => required(view.container.querySelector<HTMLButtonElement>(`${area} button[aria-label="Toggle navigation"]`))
    assert.equal(sidebarState(view.container), 'expanded')
    await act(async () => toggle('.sidebar-demo__header').click())
    assert.equal(sidebarState(view.container), 'collapsed')
    await act(async () => toggle('.sidebar-demo__toolbar').click())
    assert.equal(sidebarState(view.container), 'expanded')
  } finally {view.unmount()}
})

test('Ghost Chat switches real component views and shares pin state with the project directory', async () => {
  const view = mount(React.createElement(Demo))
  const link = (name: string) => required([...view.container.querySelectorAll('a')].find(a => a.textContent === name))
  try {
    assert.ok(view.container.querySelector('.ui-composer'))
    assert.equal(view.container.querySelectorAll('.sidebar-demo__project-shortcut').length, 3)
    const projects = required(view.container.querySelector<HTMLAnchorElement>('a[href="#projects"]'))
    assert.ok(projects.querySelector('.lucide-folder'))
    assert.equal(required(projects.querySelector('.ui-sidebar__item-label + .ui-badge--counter.ui-badge--subtle')).textContent, '4')
    assert.equal(required(projects.closest('.ui-collapsible')).classList.contains('ui-stack'), false)
    assert.equal(view.container.querySelectorAll('.sidebar-demo__project-shortcut .lucide-folder').length, 0)
    assert.ok(view.container.querySelector('.sidebar-demo__project-shortcut .sidebar-demo__shortcut-grip[draggable="true"] .lucide-grip-vertical'))
    act(() => projects.click())
    assert.equal(view.container.querySelectorAll('.sidebar-demo__directory-row.ui-item').length, 6)
    act(() => required(view.container.querySelector<HTMLButtonElement>('button[aria-label="Unpin Spring launch"]')).click())
    assert.equal(view.container.querySelectorAll('.sidebar-demo__directory-row').length, 5)
    act(() => link('Recent chats').click())
    assert.equal(required(view.container.querySelector('.sidebar-demo__toolbar h2')).textContent, 'Chats')
    assert.ok(view.container.querySelector('.ui-composer'))
    act(() => link('Help me outline a launch brief').click())
    assert.ok(view.container.querySelector('.sidebar-demo__transcript.ui-chat'))
    assert.equal(view.container.querySelectorAll('.ui-message').length, 4)
    assert.equal(required(view.container.querySelector('textarea')).readOnly, true)
  } finally {view.unmount()}
})

test('Responsive Ghost Chat opens the same workspace in a mobile Drawer', async () => {
  const previous = window.matchMedia
  mockMedia(query => query.includes('max-width'))
  const view = mount(React.createElement(ResponsiveDemo))
  try {
    assert.equal(sidebarState(view.container), 'hidden')
    const outside = required(view.container.querySelector<HTMLButtonElement>('button[aria-label="Toggle navigation"]'))
    act(() => outside.click())
    assert.equal(sidebarState(view.container), 'expanded')
    const panel = required(document.querySelector('.ui-sidebar__panel--drawer'))
    assert.equal(panel.getAttribute('aria-label'), 'Ghost Chat navigation')
    assert.ok(panel.querySelector('.sidebar-demo__account-row'))
    assert.ok(view.container.querySelector('.ui-composer'))
    act(() => required(panel.querySelector<HTMLButtonElement>('button[aria-label="Toggle navigation"]')).click())
    assert.equal(sidebarState(view.container), 'hidden')
  } finally {view.unmount(); window.matchMedia = previous}
})

test('Project grip drags the whole row and records the insertion side', async () => {
  mockMedia(query => query.includes("hover"))
  const view = mount(React.createElement(Demo))
  let preview: Element | undefined
  const transfer = {setData() {},setDragImage(row: Element) {preview = row}, effectAllowed:"",dropEffect:""}
  const event = (target: Element,type: string,y=0) => {
    const e = new MouseEvent(type,{bubbles:true,cancelable:true,clientY:y})
    Object.defineProperty(e,'dataTransfer',{value:transfer})
    act(() => target.dispatchEvent(e))
  }
  try {
    const rows = () => [...view.container.querySelectorAll<HTMLElement>('.sidebar-demo__group [data-project-row]')]
    const [first,second] = rows()
    assert.ok(first && second)
    assert.equal(required(first.querySelector('button')).draggable,false)
    event(required(first.querySelector('[draggable=true]')),'dragstart')
    assert.equal(preview,first)
    assert.equal(first.dataset.dragging,'true')
    event(second,'dragover',10)
    assert.equal(second.dataset.dropPosition,'after')
    event(second,'drop',10)
    assert.deepEqual(rows().map(row=>row.dataset.projectRow),['research','launch','editorial'])
    assert.equal(view.container.querySelector('[data-drop-position]'),null)
  } finally {view.unmount()}
})

test('Project grip pointer capture moves and commits the entire row', async () => {
  const view=mount(React.createElement(Demo))
  const rows=()=>[...view.container.querySelectorAll<HTMLElement>('.sidebar-demo__group [data-project-row]')]
  const [source,target]=rows()
  assert.ok(source && target)
  const grip=required(source.querySelector<HTMLElement>('[draggable=true]'))
  grip.setPointerCapture=()=>{}
  target.getBoundingClientRect=()=>new dom.window.DOMRect(0,30,0,30)
  const pointer=(type: string,y: number)=>{const e=new MouseEvent(type,{bubbles:true,cancelable:true,clientY:y,button:0});Object.defineProperty(e,'pointerType',{value:'mouse'});act(()=>grip.dispatchEvent(e))}
  try {
    pointer('pointerdown',10)
    pointer('pointermove',50)
    assert.equal(source.style.transform,'translateY(40px)')
    assert.equal(target.dataset.dropPosition,'after')
    pointer('pointerup',50)
    assert.deepEqual(rows().map(row=>row.dataset.projectRow),['research','launch','editorial'])
    assert.equal(source.style.transform,'')
    assert.equal(view.container.querySelector('[data-drop-position]'),null)
  } finally {view.unmount()}
})
