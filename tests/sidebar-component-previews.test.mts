import test, {after} from "node:test";
import assert from "node:assert/strict";
import {mkdtemp, rm, readFile} from "node:fs/promises";
import {createRequire} from "node:module";
import {resolve, join} from "node:path";
import {pathToFileURL} from "node:url";
import {build} from "esbuild";
import {JSDOM} from "jsdom";

const dom = new JSDOM("<!doctype html><html><body></body></html>", {url:"http://localhost/", pretendToBeVisual:true});
for (const key of ["window", "document", "HTMLElement", "Element", "Node", "Event", "MouseEvent", "MutationObserver", "navigator", "getComputedStyle"] as const) {
  Object.defineProperty(globalThis, key, {value:dom.window[key], configurable:true, writable:true});
}
globalThis.requestAnimationFrame = dom.window.requestAnimationFrame.bind(dom.window);
globalThis.cancelAnimationFrame = dom.window.cancelAnimationFrame.bind(dom.window);
Reflect.set(globalThis,"IS_REACT_ACT_ENVIRONMENT",true);
dom.window.matchMedia = (media: string): MediaQueryList => ({matches:false, media, onchange:null,
  addListener(_listener: ((this: MediaQueryList, event: MediaQueryListEvent) => unknown) | null) {},
  removeListener(_listener: ((this: MediaQueryList, event: MediaQueryListEvent) => unknown) | null) {},
  addEventListener(_type: string, _listener: EventListenerOrEventListenerObject | null, _options?: boolean | AddEventListenerOptions) {},
  removeEventListener(_type: string, _listener: EventListenerOrEventListenerObject | null, _options?: boolean | EventListenerOptions) {},
  dispatchEvent(_event: Event) {return false;}});
function required<T extends Element = HTMLElement>(selector: string, root: ParentNode = document): T {
  const element = root.querySelector<T>(selector);
  assert.ok(element, `missing ${selector}`);
  return element;
}
const require = createRequire(import.meta.url);
const React: typeof import("react") = require("react");
const {act} = React;
const {createRoot}: typeof import("react-dom/client") = require("react-dom/client");
const {createRouter, createRootRoute, createRoute, createMemoryHistory, RouterContextProvider} = await import("@tanstack/react-router");
const directory = await mkdtemp(resolve("node_modules/.sidebar-preview-test-"));
after(async () => {dom.window.close(); await rm(directory,{recursive:true,force:true});});
await build({
  stdin:{contents:'export {DocsSearch} from "./apps/web/src/docs/DocsSearch"; export {Sidebar} from "./src/components/ui/sidebar"; export {COMPONENT_SECTIONS, COMPONENT_BY_SLUG} from "./apps/web/src/inventory";',resolveDir:process.cwd(),loader:"tsx"}, outfile:join(directory,"navigation.mjs"),
  bundle:true, platform:"node", format:"esm", packages:"external", tsconfig:"apps/web/tsconfig.json",
  jsx:"automatic", loader:{".css":"empty"}, logLevel:"silent",
  plugins:[{name:"thumbnail-fixture", setup(builder) {
    builder.onResolve({filter:/^\.\.\/demos\/registry$/}, () => ({path:"registry", namespace:"fixture"}));
    builder.onLoad({filter:/.*/, namespace:"fixture"}, () => ({contents:`
      import {createElement} from "react";
      export const demos = new Proxy({}, {get:(_, slug) => ({Thumbnail:() => {
        if (globalThis.__brokenPreview === slug) throw new Error("thumbnail failed");
        return createElement("button", {"data-thumbnail":slug,onClick:() => {globalThis.__thumbnailClicks = (globalThis.__thumbnailClicks ?? 0) + 1;}}, slug + " thumbnail");
      }})});
    `,resolveDir:process.cwd()}));
  }}],
});
const {DocsSearch, Sidebar, COMPONENT_SECTIONS, COMPONENT_BY_SLUG}: {
  DocsSearch: React.ComponentType<{componentPreviews?: boolean; onNavigate?: () => void}>;
  Sidebar: typeof import("../packages/ghost-ui/dist/types/ui/sidebar.d.ts").Sidebar;
  COMPONENT_SECTIONS: {heading: string}[];
  COMPONENT_BY_SLUG: Record<string, unknown>;
} = await import(pathToFileURL(join(directory,"navigation.mjs")).href);

test("Sidebar.Header arranges brand and actions without website or demo CSS", async () => {
  const {renderToStaticMarkup}: typeof import("react-dom/server") = require("react-dom/server");
  const markup = renderToStaticMarkup(React.createElement(Sidebar.Header, null,
    React.createElement("a", {href:"/"}, "Brand"),
    React.createElement("div", null, ["Theme", "GitHub", "Close"].map(label => React.createElement("button", {key:label}, label))),
  ));
  const consumer = new JSDOM(`<html><head></head><body>${markup}</body></html>`);
  try {
    const style = consumer.window.document.createElement("style");
    style.textContent = await readFile(resolve("src/components/ui/sidebar.css"), "utf8");
    consumer.window.document.head.append(style);
    const header = required<HTMLElement>(".ui-sidebar__header",consumer.window.document);
    const computed = consumer.window.getComputedStyle(header);
    assert.equal(computed.display, "flex", "the shared Header must own its row layout");
    assert.equal(computed.alignItems, "center");
    assert.ok(["", "row"].includes(computed.flexDirection));
    assert.ok(["", "nowrap"].includes(computed.flexWrap));
    header.style.flexDirection = "column";
    assert.equal(consumer.window.getComputedStyle(header).flexDirection, "column", "callers can still stack header content");
  } finally {consumer.window.close();}
});

async function mount(path = "/components/accordion", componentPreviews = true) {
  let navigations = 0;
  const base = createRootRoute();
  const routes = (["/", "/components/$slug", "/ai-elements/$slug", "/docs/$slug"] as const).map(routePath => createRoute({getParentRoute:()=>base,path:routePath}));
  const router = createRouter({routeTree:base.addChildren(routes), history:createMemoryHistory({initialEntries:[path]})});
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  await act(async () => {
    await router.load();
    root.render(React.createElement(RouterContextProvider, {router,children:React.createElement(DocsSearch, {componentPreviews,onNavigate:() => {navigations++;}})}));
  });
  return {host,get navigations() {return navigations;},async route(nextPath: string) {
    const next = createRouter({routeTree:base.addChildren(routes),history:createMemoryHistory({initialEntries:[nextPath]})});
    await act(async () => {
      await next.load();
      root.render(React.createElement(RouterContextProvider,{router:next,children:React.createElement(DocsSearch,{componentPreviews,onNavigate:() => {navigations++;}})}));
    });
  },async close() {await act(async () => root.unmount()); host.remove();}};
}
async function componentAnchor(view: Awaited<ReturnType<typeof mount>>, slug: string): Promise<HTMLAnchorElement> {
  for (let depth = 0; depth < 5 && !view.host.querySelector(`a[href="/components/${slug}"]`); depth++) {
    await act(async () => {
      for (const button of view.host.querySelectorAll<HTMLButtonElement>(".ui-sidebar__group-trigger:not([data-panel-open])")) button.click();
    });
  }
  return required<HTMLAnchorElement>(`a[href="/components/${slug}"]`, view.host);
}
const popup = () => document.querySelector<HTMLElement>("[data-component-preview]");
const popupRequired = () => required<HTMLElement>("[data-component-preview]");
async function wait(ms = 280) {await act(async () => {await new Promise(resolve => setTimeout(resolve,ms));});}
async function hover(anchor: HTMLAnchorElement, pointerType = "mouse"): Promise<void> {
  await act(async () => {
    const event = new Event("pointerover", {bubbles:true});
    Object.defineProperty(event,"pointerType",{value:pointerType});
    anchor.dispatchEvent(event);
    anchor.dispatchEvent(new MouseEvent("mouseenter",{bubbles:true}));
  });
}

test("Section labels replace top-level groups; AI and UI components stay flat and sorted", async () => {
  const view=await mount('/docs/styling',false);
  try {
    const navigation=required<HTMLElement>("nav",view.host);
    const labels=[...navigation.querySelectorAll('.docs-sidebar-section')];
    assert.deepEqual(labels.map(label=>label.textContent),['Getting started','AI Elements','UI Components','Libraries','Articles','Brand']);
    assert.equal(navigation.querySelector('a[href="/"]'),null,'the logo supplies Home');
    const collator=new Intl.Collator('en',{sensitivity:'base'});
    assert.equal(required<HTMLAnchorElement>('a[href="/docs/styling"]',navigation).getAttribute('aria-current'),'page');
    const sectionNames=['Getting started','AI Elements','UI Components','Libraries','Articles','Brand'];
    const nestedGroups=[...labels[0].closest('.ui-sidebar__group')!.querySelectorAll<HTMLButtonElement>(':scope > .ui-sidebar__group-content > .ui-sidebar__group > button')].map(button=>button.textContent);
    assert.deepEqual(nestedGroups,['Guides','Skills'],'former nested groups stay under their section');
    const rootGroups=[...navigation.querySelectorAll<HTMLButtonElement>(':scope > .ui-sidebar__group > button')].map(button=>button.textContent).filter(label=>!sectionNames.includes(label??''));
    assert.ok(!rootGroups.some(label=>COMPONENT_SECTIONS.some(section=>section.heading===label)),'component categories no longer appear as groups');
    assert.ok(labels.every(label=>label.getAttribute('aria-expanded')==='true'),'section labels start expanded');
    const linksUnder=(section:Element) => [...section.closest('.ui-sidebar__group')!.querySelectorAll('a')].map(anchor=>anchor.textContent??'');
    const aiLabels=linksUnder(labels[1]).slice(1);
    assert.equal(required<HTMLAnchorElement>('a[href="/ai-elements/overview"]', navigation).textContent, "Overview");
    const uiLabels=linksUnder(labels[2]);
    assert.deepEqual(aiLabels,[...aiLabels].sort(collator.compare),'AI Elements are flat and sorted');
    assert.deepEqual(uiLabels.slice(1),[...uiLabels.slice(1)].sort(collator.compare),'UI Components are flat and sorted after Overview');
    const destinations=[...navigation.querySelectorAll<HTMLAnchorElement>('a[href^="/components/"], a[href^="/ai-elements/"]')].map(anchor=>anchor.getAttribute('href')).filter(href=>!href?.endsWith("/overview"));
    assert.deepEqual([...new Set(destinations.map(href=>href?.split("/").at(-1)))].sort(),Object.keys(COMPONENT_BY_SLUG).sort());
    const manifest: {components: {name: string}[]} = JSON.parse(await readFile('src/components/ui/component-manifest.json','utf8'));
    assert.deepEqual(Object.keys(COMPONENT_BY_SLUG).sort(),manifest.components.map(item=>item.name).sort(),'new canonical components must stay discoverable');
    await act(async()=>{(labels[1] as HTMLButtonElement).click();});
    assert.equal(labels[1].getAttribute('aria-expanded'),'false','section labels collapse');
  } finally {await view.close();}
});

test("component preview composes one router anchor and mounts only after deliberate hover", async () => {
  const view = await mount();
  try {
    const anchor = required<HTMLAnchorElement>('a[href="/components/accordion"]',view.host);
    assert.equal(anchor.getAttribute("aria-current"),"page");
    assert.ok(anchor.classList.contains("ui-sidebar__item"));
    assert.equal(required<HTMLElement>(".docs-sidebar-ember",anchor).dataset.character,"ember");
    assert.equal(required<SVGElement>("svg",anchor).getAttribute("aria-hidden"),"true");
    assert.equal(anchor.querySelector("a,button"),null);
    assert.equal(document.querySelector("[data-thumbnail]"),null);
    await hover(anchor);
    assert.equal(popup(),null,"a passing pointer must not open immediately");
    await wait();
    assert.equal(popupRequired().dataset.componentPreview,"accordion");
    assert.equal(popupRequired().getAttribute("aria-label"),"Accordion preview");
    assert.ok(popupRequired().querySelector(".ui-popover-arrow"));
    const stage = required<HTMLElement>(".website-component-preview",popupRequired());
    const layer = stage.closest<HTMLElement>("[data-ui-layer-card]");
    assert.ok(layer);
    assert.ok(layer.hasAttribute("inert"));
    assert.equal(layer.getAttribute("aria-hidden"),"true");
    assert.equal(layer.dataset.variant,"basic");
    assert.equal(layer.dataset.primarySurface,"card");
    assert.equal(layer.dataset.hasSecondary,"false");
    assert.equal(layer.querySelector(".ui-layer-card__secondary"),null);
    assert.ok(stage.classList.contains("ui-layer-card__primary"));
    assert.equal(layer.contains(popupRequired().querySelector(".ui-popover-arrow")),false,"arrow stays outside the clipped layer");
    assert.equal(required<HTMLElement>("[data-thumbnail]",stage).dataset.thumbnail,"accordion");
    anchor.addEventListener("click", event => event.preventDefault(), {once:true});
    await act(async () => anchor.dispatchEvent(new MouseEvent("click",{bubbles:true,cancelable:true})));
    await wait(30);
    assert.equal(view.navigations,1);
    assert.equal(popup(),null,"same-route click also closes the preview");
  } finally {await view.close();}
});

test("rapid component switches replace the single popup and Escape dismisses it", async () => {
  const view = await mount();
  try {
    const accordion = required<HTMLAnchorElement>('a[href="/components/accordion"]',view.host);
    const button = await componentAnchor(view,"button");
    await hover(accordion); await wait();
    await hover(button); await wait();
    assert.equal(document.querySelectorAll("[data-component-preview]").length,1);
    assert.equal(popupRequired().dataset.componentPreview,"button");
    assert.equal(required<HTMLElement>("[data-thumbnail]",popupRequired()).dataset.thumbnail,"button");
    assert.equal(required<HTMLAnchorElement>("a.website-component-preview-link.ui-preview-action",popupRequired()).getAttribute("href"),"/components/button");
    await act(async () => document.dispatchEvent(new dom.window.KeyboardEvent("keydown",{key:"Escape",bubbles:true})));
    await wait(30);
    assert.ok(!popup(),"preview should be closed");
  } finally {await view.close();}
});

test("library component leaves have previews and route changes clean them up", async () => {
  const view = await mount("/ai-elements/activity");
  try {
    const anchor = required<HTMLAnchorElement>('a[href="/ai-elements/activity"]',view.host);
    await hover(anchor); await wait();
    assert.equal(popupRequired().dataset.componentPreview,"activity");
    await view.route("/docs/installation");
    await wait(30);
    assert.ok(!popup(),"preview should be closed");
    const current = required<HTMLAnchorElement>('a[href="/docs/installation"]',view.host);
    assert.equal(current.getAttribute("aria-current"),"page");
    const ember = required<HTMLElement>(".docs-sidebar-ember",current);
    assert.equal(ember.dataset.character,"ember");
    assert.equal(ember.classList.contains("brand-float"),false);
    assert.equal(view.host.querySelector('a:not([aria-current="page"]) .docs-sidebar-ember'),null);
  } finally {await view.close();}
  assert.equal(popup(),null);
});

test("keyboard focus opens a preview and blur closes it without moving focus into the thumbnail", async () => {
  const view = await mount();
  try {
    const anchor = required<HTMLAnchorElement>('a[href="/components/accordion"]',view.host);
    await act(async () => {
      document.dispatchEvent(new dom.window.KeyboardEvent("keydown",{key:"Tab",bubbles:true}));
      anchor.focus();
    });
    await wait();
    assert.equal(popupRequired().dataset.componentPreview,"accordion");
    assert.equal(document.activeElement,anchor);
    await act(async () => anchor.blur());
    await wait(180);
    assert.ok(!popup(),"preview should be closed");
  } finally {await view.close();}
});

test("mobile drawer component links stay direct and ordinary documentation has no preview trigger", async () => {
  const view = await mount("/components/accordion", false);
  try {
    const anchor = required<HTMLAnchorElement>('a[href="/components/accordion"]',view.host);
    assert.equal(anchor.getAttribute("data-popup-open"),null);
    assert.equal(required<HTMLElement>(".docs-sidebar-ember",anchor).dataset.character,"ember");
    await hover(anchor); await wait();
    assert.ok(!popup(),"preview should be closed");
    assert.equal(required<HTMLAnchorElement>('a[href="/docs/installation"]',view.host).classList.contains("ui-link--always"),false);
    anchor.addEventListener("click", event => event.preventDefault(), {once:true});
    await act(async () => anchor.dispatchEvent(new MouseEvent("click",{bubbles:true,cancelable:true})));
    assert.equal(view.navigations,1);
  } finally {await view.close();}
  assert.match(await readFile("apps/web/src/website/WebsiteShell.tsx","utf8"), /<DocsSearch\b[^>]*\scomponentPreviews=\{!mobile\}/);
  assert.match(await readFile("apps/web/src/routes/__root.tsx","utf8"), /aria-label="Mobile documentation">\s*<DocsSearch componentPreviews=\{false\}/);
});

test("touch pointers do not open desktop hover previews", async () => {
  const view = await mount();
  try {
    await hover(required<HTMLAnchorElement>('a[href="/components/accordion"]',view.host),"touch");
    await wait();
    assert.ok(!popup(),"touch pointers must not open previews");
  } finally {await view.close();}
});

test("one shared hover marker follows inactive sidebar links", async () => {
  const view = await mount("/components/accordion", false);
  try {
    const links = [required<HTMLAnchorElement>('a[href="/docs/installation"]',view.host), await componentAnchor(view,"button")];
    const marker = required<HTMLElement>(".docs-sidebar-hover > .ui-shared-background__pill",view.host);
    assert.equal(marker.getAttribute("aria-hidden"),"true");
    for (const [index, link] of links.entries()) {
      const top = 32 * (index + 1);
      link.getBoundingClientRect = () => new dom.window.DOMRect(16, top, 200, 32);
      await act(async () => link.dispatchEvent(new MouseEvent("mouseover",{bubbles:true})));
      assert.equal(marker.style.transform,`translate(16px, ${top}px)`);
      assert.equal(marker.hasAttribute("data-visible"),true);
    }
    const current = required<HTMLAnchorElement>('a[aria-current="page"]',view.host);
    await act(async () => current.dispatchEvent(new MouseEvent("mouseover",{bubbles:true})));
    assert.equal(marker.hasAttribute("data-visible"),false);
    assert.ok(current.querySelector(".docs-sidebar-ember"));
  } finally {await view.close();}
});

test("a broken thumbnail is contained and switching to another component recovers", async () => {
  const view = await mount();
  const previousError = console.error;
  Reflect.set(globalThis,"__brokenPreview","accordion");
  console.error = () => {};
  try {
    await hover(required<HTMLAnchorElement>('a[href="/components/accordion"]',view.host)); await wait();
    assert.match(popupRequired().textContent,/Preview unavailable/);
    assert.equal(required<HTMLAnchorElement>("a.website-component-preview-link",popupRequired()).getAttribute("href"),"/components/accordion");
    assert.ok(view.host.querySelector('a[href="/components/accordion"]'));
    await hover(await componentAnchor(view,"button")); await wait();
    assert.equal(required<HTMLElement>("[data-thumbnail]",popupRequired()).dataset.thumbnail,"button");
  } finally {Reflect.deleteProperty(globalThis,"__brokenPreview"); console.error = previousError; await view.close();}
});

test("the whole-card pointer link keeps the destination native and closes on activation", async () => {
  const view = await mount();
  Reflect.set(globalThis,"__thumbnailClicks",0);
  try {
    await hover(required<HTMLAnchorElement>('a[href="/components/accordion"]',view.host)); await wait();
    const link = required<HTMLAnchorElement>("a.website-component-preview-link",popupRequired());
    assert.equal(link.getAttribute("href"),"/components/accordion");
    assert.equal(link.getAttribute("aria-label"),"Open Accordion documentation");
    assert.equal(link.tabIndex,-1,"the original sidebar anchor remains the keyboard interface");
    assert.equal(link.getAttribute("aria-hidden"),"true");
    assert.equal(link.querySelector("a,button"),null,"thumbnail controls are siblings, not nested interactive content");
    link.addEventListener("click",event => event.preventDefault(),{once:true});
    await act(async () => link.dispatchEvent(new MouseEvent("click",{bubbles:true,cancelable:true})));
    await wait(30);
    assert.equal(view.navigations,1);
    assert.ok(!popup(),"preview closes even for the current component route");
    assert.equal(Reflect.get(globalThis,"__thumbnailClicks"),0);
  } finally {Reflect.deleteProperty(globalThis,"__thumbnailClicks");await view.close();}
});

test("the pointer link permits a native modified click", async () => {
  const view = await mount();
  try {
    await hover(required<HTMLAnchorElement>('a[href="/components/accordion"]',view.host)); await wait();
    const link = required<HTMLAnchorElement>("a.website-component-preview-link",popupRequired());
    let defaultPrevented;
    // Stop JSDOM navigation after recording the application's event result.
    document.addEventListener("click",event => {defaultPrevented=event.defaultPrevented;event.preventDefault();},{once:true});
    await act(async () => link.dispatchEvent(new MouseEvent("click",{bubbles:true,cancelable:true,ctrlKey:true})));
    assert.equal(defaultPrevented,false);
    assert.equal(link.getAttribute("href"),"/components/accordion");
  } finally {await view.close();}
});
