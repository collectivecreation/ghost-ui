import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { createRequire } from "node:module";
import { build } from "esbuild";
import { JSDOM } from "jsdom";
import type * as ReactTypes from "react";
import type {Root} from "react-dom/client";
import { previewPageDirection } from "../apps/web/src/website/workspace-scroll.ts";
type Example = {id:string;label:string;headingId?:string;exampleLabelHidden?:boolean;exampleLegacyId?:string;code?:string;maxWidth?:string;children?:ReactTypes.ReactNode};
type PageActions = {pageUrl:string;markdown:string;markdownUrl?:string;title?:string;next?:{label:string;href:string}};
type WorkspaceProps = {slug:string;title:string;toc:Array<{id:string;label:string;depth:number}>;actions:PageActions;examples:Example[];Body?:ReactTypes.ComponentType;fallback?:ReactTypes.ReactNode};
type WorkspaceBundle = {ComponentWorkspace:ReactTypes.ComponentType<WorkspaceProps>;WebsiteShell:ReactTypes.ComponentType<{children?:ReactTypes.ReactNode}>;DocHeading:ReactTypes.ComponentType<{as?:string;id:string;children?:ReactTypes.ReactNode}>;GuidePage:ReactTypes.ComponentType<{key?:string;slug:string;title:string;toc:Array<{id:string;label:string}>;actions:PageActions;children?:ReactTypes.ReactNode}>};
function isWorkspaceBundle(value:unknown):value is WorkspaceBundle {
  return typeof value==='object'&&value!==null&&'ComponentWorkspace' in value&&typeof value.ComponentWorkspace==='function'&&'WebsiteShell' in value&&typeof value.WebsiteShell==='function'&&'DocHeading' in value&&typeof value.DocHeading==='function'&&'GuidePage' in value&&typeof value.GuidePage==='function';
}
type ReactApi = typeof import('react');
type ClientApi = typeof import('react-dom/client');
type RouterApi = typeof import('@tanstack/react-router');
function isReactApi(value:unknown):value is ReactApi {return typeof value==='object'&&value!==null&&'createElement' in value&&typeof value.createElement==='function'&&'act' in value&&typeof value.act==='function'&&'useState' in value&&typeof value.useState==='function';}
function isClientApi(value:unknown):value is ClientApi {return typeof value==='object'&&value!==null&&'createRoot' in value&&typeof value.createRoot==='function';}
function isRouterApi(value:unknown):value is RouterApi {return typeof value==='object'&&value!==null&&'createRouter' in value&&typeof value.createRouter==='function'&&'createRootRoute' in value&&typeof value.createRootRoute==='function'&&'createRoute' in value&&typeof value.createRoute==='function'&&'createMemoryHistory' in value&&typeof value.createMemoryHistory==='function'&&'RouterContextProvider' in value&&typeof value.RouterContextProvider==='function';}

function mustQuery(parent: ParentNode, selector: string): HTMLElement {
  const element = parent.querySelector(selector);
  assert.ok(element instanceof HTMLElement, `Expected ${selector} to match an HTML element`);
  return element;
}

function mustQuerySvg(parent: ParentNode, selector: string): SVGElement {
  const element = parent.querySelector(selector);
  assert.ok(element instanceof SVGElement, `Expected ${selector} to match an SVG element`);
  return element;
}

function mustQueryAll(parent: ParentNode, selector: string): HTMLElement[] {
  const elements: HTMLElement[] = [];
  for (const element of parent.querySelectorAll(selector)) {
    assert.ok(element instanceof HTMLElement, `Expected ${selector} to match HTML elements`);
    elements.push(element);
  }
  return elements;
}

function mustQueryAllSvg(parent: ParentNode, selector: string): SVGElement[] {
  const elements: SVGElement[] = [];
  for (const element of parent.querySelectorAll(selector)) {
    assert.ok(element instanceof SVGElement, `Expected ${selector} to match SVG elements`);
    elements.push(element);
  }
  return elements;
}

function child(parent: HTMLElement, index: number): HTMLElement {
  const element = parent.children.item(index);
  assert.ok(element instanceof HTMLElement, `Expected child ${index} to be an HTML element`);
  return element;
}

function lastChild(parent: HTMLElement): HTMLElement {
  const element = parent.lastElementChild;
  assert.ok(element instanceof HTMLElement, "Expected a final HTML child");
  return element;
}

function lastGuideScroll(scrolls:Array<{id:string;behavior?:ScrollBehavior}>):{id:string;behavior?:ScrollBehavior} {
  const last=scrolls.at(-1);
  assert.ok(last,"Expected a guide scroll event");
  return last;
}

test("explicit example survives pane changes; real reading updates preview after a rapid jump", async ({mock}) => {
  const previousNodeEnv = process.env.NODE_ENV;
  // TanStack's Node export enables browser navigation in its supported test mode.
  process.env.NODE_ENV = "test";
  const directory = mkdtempSync(join(process.cwd(), "node_modules/.website-scroll-test-"));
  const dom = new JSDOM("<!doctype html><html><body><div id='app'></div></body></html>", {
    url: "http://localhost/components/accordion", pretendToBeVisual: true,
  });
  const globals = ["window", "document", "navigator", "HTMLElement", "Element", "Node", "NodeFilter", "DocumentFragment", "Event", "MouseEvent", "KeyboardEvent", "MutationObserver", "getComputedStyle", "matchMedia", "requestAnimationFrame", "cancelAnimationFrame", "ResizeObserver", "IS_REACT_ACT_ENVIRONMENT", "self", "SVGElement", "IntersectionObserver"];
  const prior = new Map(globals.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  for (const key of globals.slice(0, 14)) Object.defineProperty(globalThis, key, { configurable: true, writable: true, value: dom.window[key] });
  let mobile = false, reducedMotion = false;
  const mediaListeners = new Map<object, () => void>();
  const wrapMediaListener = (target: object, listener: EventListenerOrEventListenerObject | (((this: MediaQueryList, event: MediaQueryListEvent) => unknown) | null)) => {
    if (typeof listener === "function") return () => (listener as (this: object, event: Event) => void).call(target, new dom.window.Event("change"));
    if (listener && typeof (listener as EventListenerObject).handleEvent === "function") return () => (listener as EventListenerObject).handleEvent(new dom.window.Event("change"));
    return undefined;
  };
  dom.window.matchMedia = (query:string) => { const mql = {media:query,onchange:null,get matches() {return query.includes("prefers-reduced-motion") ? reducedMotion : mobile && query === "(max-width: 959px)";},dispatchEvent:()=>true,
    addEventListener(_type:string, listener:EventListenerOrEventListenerObject|null) { const wrapped = listener && wrapMediaListener(mql, listener); if (listener && wrapped && !mediaListeners.has(listener)) mediaListeners.set(listener, wrapped); },
    removeEventListener(_type:string, listener:EventListenerOrEventListenerObject|null) { if (listener) mediaListeners.delete(listener); },
    addListener(listener:((this:MediaQueryList,event:MediaQueryListEvent)=>unknown)|null) { const wrapped = listener && wrapMediaListener(mql, listener); if (listener && wrapped && !mediaListeners.has(listener)) mediaListeners.set(listener, wrapped); },
    removeListener(listener:((this:MediaQueryList,event:MediaQueryListEvent)=>unknown)|null) { if (listener) mediaListeners.delete(listener); }}; return mql; };
  Object.defineProperty(globalThis,"matchMedia",{configurable:true,writable:true,value:dom.window.matchMedia});
  Object.defineProperty(globalThis,"self",{configurable:true,writable:true,value:dom.window});
  Object.defineProperty(globalThis,"SVGElement",{configurable:true,writable:true,value:dom.window.SVGElement});
  Object.defineProperty(globalThis,"requestAnimationFrame",{configurable:true,writable:true,value:(callback:FrameRequestCallback)=>dom.window.requestAnimationFrame(()=>callback(performance.now()))});
  Object.defineProperty(globalThis,"cancelAnimationFrame",{configurable:true,writable:true,value:dom.window.cancelAnimationFrame.bind(dom.window)});
  Object.defineProperty(globalThis,"ResizeObserver",{configurable:true,writable:true,value:class{observe(){}unobserve(){}disconnect(){}}});
  Object.defineProperty(globalThis,"IntersectionObserver",{configurable:true,writable:true,value:class{#callback:IntersectionObserverCallback;constructor(callback:IntersectionObserverCallback){this.#callback=callback;}observe(target:Element){this.#callback([{target,isIntersecting:true,intersectionRatio:1} as IntersectionObserverEntry],this as unknown as IntersectionObserver);}disconnect(){}}});
  Object.defineProperty(globalThis,"IS_REACT_ACT_ENVIRONMENT",{configurable:true,writable:true,value:true});
  const closeFocusOptions: FocusOptions[] = [];
  const nativeFocus = dom.window.HTMLElement.prototype.focus;
  dom.window.HTMLElement.prototype.focus = function (options) {
    if (this.getAttribute('aria-label') === 'Close drawer' && options) closeFocusOptions.push(options);
    nativeFocus.call(this, options);
  };
  Object.defineProperty(dom.window, "innerHeight", {value:900, configurable:true});
  dom.window.scrollTo = () => {};
  dom.window.HTMLElement.prototype.getAnimations = () => [];
  const offsets: Record<string,number> = { overview: 32, examples: 900, "example-one": 1000, "example-two": 1060, "example-three": 2600 };
  const rect = (top:number):DOMRect => ({ top, bottom: top + 20, left: 0, right: 500, width: 500, height: 20, x: 0, y: top, toJSON() {return this;} });
  dom.window.HTMLElement.prototype.getBoundingClientRect = function (): DOMRect {
    if (this.classList.contains("workspace-reading")) return { ...rect(120), height: 780, bottom: 900 };
    if (this.classList.contains("workspace-heading-marker")) { const parent = this.parentElement; assert.ok(parent); const bounds=parent.getBoundingClientRect(); return {...bounds,height:24,bottom:bounds.top+24}; }
    const reader = document.querySelector(".workspace-reading");
    assert.ok(reader === null || reader instanceof HTMLElement, "the active reader is an HTML element when mounted");
    const offsetId=this.id||this.closest("section[id]")?.id;
    return rect(120 + (offsetId ? offsets[offsetId] ?? 0 : 0) - (reader?.scrollTop ?? window.scrollY));
  };
  Object.defineProperty(dom.window.HTMLElement.prototype, "clientHeight", { get() { return 780; } });
  Object.defineProperty(dom.window.HTMLElement.prototype, "scrollHeight", { get() { return 3000; } });
  let deferSmooth = false, pendingSmoothTop: number | undefined;
  dom.window.HTMLElement.prototype.scrollTo = function (arg?: number | ScrollToOptions, y?:number) {
    const top=typeof arg==='number'?arg:arg?.top??0;
    const behavior=typeof arg==='number'?undefined:arg?.behavior;
    if (deferSmooth && behavior === 'smooth') {pendingSmoothTop=top;return;}
    const previous = this.scrollTop;
    this.scrollTop = Math.max(0, Math.min(2220, top));
    if (this.scrollTop !== previous) this.dispatchEvent(new dom.window.Event("scroll"));
  };
  const guideScrolls: Array<{id:string;behavior?:ScrollBehavior}> = [];
  dom.window.HTMLElement.prototype.scrollIntoView = function (options?:ScrollIntoViewOptions) {guideScrolls.push({id:this.id, ...options});};
  let root:Root|undefined;
  let reactAct:ReactApi['act']|undefined;
  try {
    const outfile = join(directory, "workspace.cjs");
    await build({
      stdin:{contents:'export {ComponentWorkspace} from "./apps/web/src/website/ComponentWorkspace"; export {WebsiteShell} from "./apps/web/src/website/WebsiteShell"; export {DocHeading} from "./apps/web/src/docs/DocHeading"; export {GuidePage} from "./apps/web/src/website/GuidePage";', resolveDir:process.cwd(), loader:"tsx"}, outfile,
      bundle: true, platform: "node", format: "cjs", jsx: "automatic",
      external: ["react", "react-dom", "react-dom/*", "@base-ui/*", "@tanstack/*", "lucide-react", "clsx", "tailwind-merge"],
      alias: { "@": join(process.cwd(), "src") }, loader: { ".css": "empty" }, logLevel: "silent",
      plugins: [{ name: "mdx-fixture", setup(build) { build.onLoad({ filter: /apps\/web\/src\/components\/mdx\.tsx$/ }, () => ({ contents: "export const mdxComponents = {};", loader: "js" })); } }],
    });
    const require = createRequire(import.meta.url);
    const reactCandidate:unknown=require("react"),clientCandidate:unknown=require("react-dom/client"),routerCandidate:unknown=require("@tanstack/react-router");
    assert.ok(isReactApi(reactCandidate)&&isClientApi(clientCandidate)&&isRouterApi(routerCandidate),"the harness dependencies expose their required APIs");
    const React=reactCandidate;
    reactAct=React.act;
    const {createRoot}=clientCandidate;
    const {createRouter,createRootRoute,createRoute,createMemoryHistory,RouterContextProvider}=routerCandidate;
    const candidate:unknown=require(outfile);
    assert.ok(isWorkspaceBundle(candidate),'the bundle exports the existing workspace owners');
    const { ComponentWorkspace, WebsiteShell, DocHeading, GuidePage } = candidate;
    const route = createRootRoute();
    const router = createRouter({ routeTree: route.addChildren([createRoute({ getParentRoute: () => route, path: "/components/$slug" })]), history: createMemoryHistory({ initialEntries: ["/components/accordion"] }) });
    await router.load();
    const examples = ["one", "two", "three"].map((id, index) => ({ id: `example-${id}`, label: ["Multiple", "Controlled", "Final"][index], headingId: "examples", exampleLabelHidden: index === 0, code: id, children: React.createElement("button", null, id) }));
    const Body = () => React.createElement(React.Fragment, null, React.createElement("h2", { id: "examples" }, "Multiple"), ...examples.map(example => React.createElement("section", { id: example.id, key: example.id }, !example.exampleLabelHidden && React.createElement("h3", null, example.label))));
    const appRoot=createRoot(mustQuery(document,"#app"));root=appRoot;
    const settle = async (ms = 600) => React.act(async () => { await new Promise(resolve => setTimeout(resolve, ms)); });
    const userScroll = (node:HTMLElement, options:ScrollToOptions) => {node.dispatchEvent(new dom.window.WheelEvent("wheel",{deltaY:(options.top ?? node.scrollTop)-node.scrollTop,bubbles:true}));node.scrollTo(options);};
    await React.act(async () => appRoot.render(React.createElement(RouterContextProvider, { router, children:null }, React.createElement(WebsiteShell, null, React.createElement(ComponentWorkspace, { slug: "accordion", title: "Accordion", toc: [{ id: "examples", label: "Multiple", depth: 2 }], actions: { pageUrl: "/components/accordion", markdown: "# Accordion", markdownUrl: "/components/accordion.md", title: "Accordion" }, examples, Body })))));
    await settle();
    // Boolean DOM comparisons keep failure reports from inspecting the entire React tree.
    const current = () => mustQuery(document, ".website-workspace").getAttribute("data-active-example");
    const dots = () => mustQuery(document, ".workspace-example-dots");
    assert.equal(dots().getAttribute("role"), "group");
    assert.equal(dots().children.length, 3);
    assert.equal(mustQueryAll(dots(), "button").length, 3, "each visible dot is a real control");
    assert.equal(child(dots(),0).getAttribute("aria-current"), "true");
    assert.equal(current(), "example-one", "opening Docs must keep the explicitly selected short example");
    assert.ok(document.getElementById("examples") === null, "initial full preview defers the hidden documentation tree");
    const secondDot = mustQuery(dots(), "button:nth-child(2)");
    assert.equal(secondDot.getAttribute("aria-label"), "Go to slide 2");
    assert.ok(secondDot.classList.contains("ui-carousel__indicator"), "documentation uses the canonical Carousel control");
    secondDot.focus();
    await React.act(async () => secondDot.click());
    assert.equal(current(), "example-two", "clicking a dot selects its actual example");
    assert.equal(mustQueryAll(document, ".workspace-stage > .workspace-live-demo").length, 1, "switching immediately unmounts the outgoing live demo");
    assert.equal(mustQuery(document, ".website-workspace").dataset.layout, "preview", "direct example selection keeps full preview open");
    assert.ok(document.getElementById("examples") === null, "dot navigation does not mount hidden documentation and block the transition");
    assert.equal(router.latestLocation.hash, "example-two");
    assert.ok(document.activeElement === secondDot, "selection retains focus on its control");
    assert.equal(mustQueryAll(document, ".workspace-stage > .workspace-live-demo:not([inert])").length, 1, "only the current example is interactive during a transition");
    // A short transition can finish before the test host resumes.
    for (const outgoing of mustQueryAll(document, '.workspace-stage > .workspace-live-demo[inert]'))
      assert.equal(outgoing.getAttribute('aria-hidden'), 'true', "any outgoing example stays hidden from assistive technology");
    await settle(350);
    assert.equal(mustQueryAll(document, ".workspace-stage > .workspace-live-demo").length, 1, "the outgoing example is removed after its transition");
    await React.act(async () => {window.location.hash="example-one";window.dispatchEvent(new dom.window.Event("hashchange"));});
    await settle(350);
    assert.equal(current(), "example-one", "history restores the preview without mounting hidden documentation");
    assert.ok(document.getElementById("examples") === null);
    const openDocs = [...mustQueryAll(document, ".workspace-utilities button")].find(node => node.textContent === "Docs");
    assert.ok(openDocs, "the workspace exposes Docs");
    await React.act(async () => openDocs.click());
    await settle();
    assert.ok(mustQuery(document, '#examples > .workspace-heading-marker[data-active]'), "an example whose label shares its parent heading keeps its marker even with sibling examples");
    const readingPane = mustQuery(document, ".workspace-reading");
    let unchangedScrollEvents = 0;
    readingPane.addEventListener("scroll", () => unchangedScrollEvents++);
    readingPane.scrollTo({top:readingPane.scrollTop});
    assert.equal(unchangedScrollEvents, 0, "the synthetic platform emits scroll only after the position changes");
    await React.act(async () => readingPane.scrollTo({top:readingPane.scrollTop+2}));
    await settle(60);
    assert.equal(current(), "example-one", "browser fragment and layout scrolls cannot release an explicit destination without reader input");
    await React.act(async () => userScroll(readingPane, {top:840}));
    await settle(60);
    assert.equal(current(), "example-two", "a small scroll resumes the unchanged spy candidate after an explicit jump");
    assert.match(mustQuery(document, ".ui-table-of-contents__trigger").textContent, /Controlled/, "the sticky heading follows the same visible example");
    assert.ok(mustQuery(document, '#example-two .workspace-heading-marker[data-active]'), "the marker and preview agree before the heading reaches the top");
    await React.act(async () => userScroll(readingPane, {top:780}));
    await settle(60);
    assert.equal(current(), "example-one", "reverse scrolling uses the same reading line");
    await React.act(async () => userScroll(readingPane, {top:980}));
    await settle(60);
    const sidebar = mustQuery(document, '[data-website-version]');
    assert.equal(sidebar.dataset.sidebarOpen, "false");
    const toggle = mustQuery(document, '.website-sidebar-control button[aria-label="Browse documentation, current Accordion"]');
    toggle.focus();
    await React.act(async () => toggle.dispatchEvent(new dom.window.MouseEvent("click", {bubbles:true})));
    assert.equal(sidebar.dataset.sidebarOpen, "true");
    assert.ok(document.activeElement === toggle, "expansion preserves the focused main toggle");
    assert.ok(document.querySelector('.website-sidebar-rail') === null, "documentation has no icon state");
    assert.ok(document.querySelector('button[aria-label="Minimize sidebar"]') === null, "documentation exposes only its main toggle");
    assert.deepEqual([...mustQueryAll(document, '.docs-sidebar-section')].map(label => label.textContent), ["Getting started", "AI Elements", "UI Components", "Libraries", "Articles", "Brand"]);
    await React.act(async () => toggle.dispatchEvent(new dom.window.MouseEvent("click", {bubbles:true})));
    assert.equal(sidebar.dataset.sidebarOpen, "false");
    assert.ok(document.activeElement === toggle, "hiding preserves the same visible toggle");
    assert.equal(current(), "example-two", "navigation visibility never changes preview identity");
    await settle();
    const reader = mustQuery(document, ".workspace-reading");
    await React.act(async () => router.navigate({hash:"example-one", replace:true, resetScroll:false, hashScrollIntoView:false}));
    await settle(50);
    const realSetTimeout = setTimeout;
    mock.timers.enable({apis:["setTimeout"]});
    await React.act(async () => userScroll(reader, { top: 1040 }));
    await React.act(async () => {await new Promise(resolve => realSetTimeout(resolve, 60));});
    assert.equal(current(), "example-two", "reader scrolling selects the heading at the reading inset");
    assert.equal(child(dots(),1).getAttribute("aria-current"), "true", "dots follow the same selected example as the preview");
    assert.notEqual(router.latestLocation.hash, "example-two", "passive reading does not navigate the router during the scroll burst");
    await React.act(async () => mock.timers.tick(120));
    await React.act(async () => reader.dispatchEvent(new dom.window.Event("scroll")));
    await React.act(async () => mock.timers.tick(120));
    assert.notEqual(router.latestLocation.hash, "example-two", "continued scrolling postpones the hash commit");
    await React.act(async () => mock.timers.tick(60));
    mock.timers.reset();
    assert.equal(router.latestLocation.hash, "example-two", "the latest reading section commits to router history after scrolling settles");
    assert.equal(router.latestLocation.state.__hashScrollIntoViewOptions, false, "automatic section updates never ask the router to scroll again");
    assert.equal(mustQueryAll(document, ".workspace-heading-marker").length, 3, "every previewable heading retains an availability marker");
    const activeMarkerParent=mustQuery(document, ".workspace-heading-marker[data-active]").parentElement;
    assert.ok(activeMarkerParent);
    assert.match(activeMarkerParent.textContent, /Controlled/);
    assert.equal(mustQueryAll(document, ".workspace-reading-gosh[data-visible]").length, 1, "one full Gosh moves between active headings");
    const embedded = document.createElement("div");
    embedded.className = "web-preview";
    embedded.innerHTML = '<h3 id="example-three">Embedded demo heading</h3>';
    mustQuery(embedded, "h3").getBoundingClientRect = () => rect(130);
    mustQuery(document,"#example-three").before(embedded);
    await React.act(async () => userScroll(reader, {top:1500}));
    await settle(50);
    assert.equal(current(), "example-two", "embedded demo IDs cannot hijack documentation reading");
    assert.equal(mustQuery(document, ".workspace-reading-gosh").hasAttribute("data-visible"), false, "a long active section does not paint a clipped Gosh under the header");
    await React.act(async () => userScroll(reader, {top:1040}));
    embedded.remove();
    await React.act(async () => { window.location.hash = "example-one"; window.dispatchEvent(new dom.window.Event("hashchange")); });
    await settle(50);
    await React.act(async () => userScroll(reader, { top: 1040 }));
    await settle();
    assert.equal(current(), "example-two", "a real scroll during jump suppression is coalesced, not lost");
    await React.act(async () => { window.location.hash = "example-three"; window.dispatchEvent(new dom.window.Event("hashchange")); });
    await settle();
    assert.equal(current(), "example-three", "a clamped end jump preserves explicit context");
    assert.equal(child(dots(),2).getAttribute("aria-current"), "true");
    await React.act(async () => {
      mustQuery(document,"#examples").tabIndex = -1;
      mustQuery(document,"#examples").focus();
      userScroll(reader, {top:0});
    });
    await settle(50);
    assert.equal(mustQuery(document, ".website-workspace").dataset.layout, "split", "keyboard focus scrolling to earlier content keeps Docs visible");
    await React.act(async () => reader.dispatchEvent(new dom.window.WheelEvent("wheel", {deltaY:-80, bubbles:true, cancelable:true})));
    await settle(50);
    assert.equal(mustQuery(document, ".website-workspace").dataset.layout, "split", "an upward gesture at the top keeps Docs enabled");
    await settle(50);
    await React.act(async () => userScroll(reader, {top:1040}));
    await settle(50);
    await React.act(async () => userScroll(reader, {top:0}));
    await settle(50);
    const workspace = () => mustQuery(document, ".website-workspace");
    assert.equal(workspace().dataset.layout, "split", "returning to the top never changes the user layout");
    await React.act(async () => { window.location.hash = "example-one"; window.dispatchEvent(new dom.window.Event("hashchange")); });
    await settle(50);
    await React.act(async () => openDocs.click());
    assert.equal(workspace().dataset.layout, "preview", "only the explicit Docs toggle returns to Preview");
    assert.equal(current(), "example-one");
    await settle(220);
    const wheel = (deltaY:number) => mustQuery(document, ".workspace-stage").dispatchEvent(new dom.window.WheelEvent("wheel", {deltaY, bubbles:true, cancelable:true}));
    await React.act(async () => {wheel(80);wheel(110);wheel(-60);wheel(60);});
    await settle(60);
    assert.equal(workspace().dataset.layout, "preview", "later gestures page examples instead of reopening reading");
    assert.equal(current(), "example-two", "trackpad momentum commits only one example");
    assert.equal(reader.scrollTop, 1040, "the hidden reader follows the selected preview");
    assert.match(mustQuery(document, ".ui-table-of-contents__trigger").textContent, /Controlled/);
    await settle(350);
    await React.act(async () => wheel(-90));
    await settle(60);
    assert.equal(current(), "example-one", "reverse gestures select the previous example");
    assert.equal(mustQuery(document, ".workspace-stage > .workspace-live-demo:not([inert])").dataset.direction, "previous");
    const docs = [...mustQueryAll(document, ".workspace-utilities button")].find(node => node.textContent === "Docs");
    assert.ok(docs?.closest(".website-header"), "desktop Gallery controls share the header row");
    assert.equal(document.querySelector("footer.workspace-utilities"), null);
    assert.ok(docs, "the workspace exposes Docs");
    await React.act(async () => docs.click());
    await settle(50);
    assert.equal(workspace().dataset.layout, "split", "manual reading opens without immediately bouncing at its top");
    await React.act(async () => userScroll(reader, {top:0}));
    await settle(50);
    assert.equal(workspace().dataset.layout, "split", "manual split stays enabled at the reading start");
    await React.act(async () => reader.dispatchEvent(new dom.window.KeyboardEvent("keydown", {key:"Home",bubbles:true,cancelable:true})));
    assert.equal(workspace().dataset.layout, "split", "Home never changes the enabled layout");
    await React.act(async () => docs.click());
    window.history.replaceState(window.history.state, "", window.location.pathname);
    await React.act(async () => appRoot.render(React.createElement(RouterContextProvider, {router,children:null}, React.createElement(WebsiteShell, null, React.createElement(ComponentWorkspace, {key:"fresh", slug:"accordion", title:"Accordion examples", toc:[{id:"examples",label:"Multiple",depth:2}], actions:{pageUrl:"/components/accordion",markdown:"# Accordion",markdownUrl:"/components/accordion.md",title:"Accordion"}, examples, Body})))));
    await settle(50);
    assert.equal(workspace().dataset.layout, "preview");
    offsets.examples=100;offsets["example-one"]=100;
    await React.act(async () => wheel(90));
    await settle(50);
    assert.equal(workspace().dataset.layout, "split", "the first downward gesture still opens reading");
    assert.equal(reader.scrollTop, 0, "initial reading preserves the real top rather than subtracting its padding");
    assert.equal(mustQuery(document, ".website-header").dataset.scrolled, undefined, "the split header starts without a divider");
    assert.ok(document.querySelector('.website-header-actions [aria-label="Copy page"]') === null, "the split header leaves the actions inline at the top");
    assert.equal(current(), "example-one", "initial entry does not skip the first preview");
    assert.match(mustQuery(document, ".ui-table-of-contents__trigger").textContent,/Multiple/,"initial Docs entry follows the readable section instead of pinning Overview");
    offsets.examples=900;offsets["example-one"]=1000;
    await React.act(async () => mustQuery(document, 'button[aria-label="Maximize docs"]').click());
    assert.equal(workspace().dataset.layout, "docs");
    assert.equal(sidebar.dataset.sidebarOpen, "false", "maximizing Docs leaves a closed sidebar closed");
    assert.ok(document.querySelector(".workspace-utilities") === null, "desktop Docs has no bottom toolbar");
    assert.ok(document.querySelector('.website-header .workspace-utility-button') === null, "Docs-only header omits Code and Install");
    await React.act(async () => {
      mustQuery(document, '.website-sidebar-control button').click();
      mustQuery(document, 'button[aria-label="Minimize docs"]').click();
    });
    assert.equal(sidebar.dataset.sidebarOpen, "true", "pane changes keep an open sidebar open");
    assert.ok(mustQuery(document, ".workspace-utilities"), "split view restores preview controls");
    assert.ok(mustQuery(document, ".website-header .workspace-header-utilities"), "split view keeps preview controls in the header");
    await React.act(async () => mustQuery(document, 'button[aria-label="Maximize docs"]').click());
    assert.equal(workspace().dataset.layout, "docs");
    assert.equal(sidebar.dataset.sidebarOpen, "true", "maximizing Docs leaves an open sidebar open");
    assert.ok(document.querySelector('.workspace-page-outline[aria-label="On this page"]'), "maximized Docs renders its page outline");
    await React.act(async () => mustQuery(document, 'button[aria-label="Minimize docs"]').click());
    await React.act(async () => {mobile=true; for (const listener of mediaListeners.values()) listener();});
    assert.equal(workspace().dataset.layout, "docs");
    assert.ok(document.querySelector(".workspace-utilities") === null);
    await React.act(async () => mustQuery(document, 'button[aria-label="Show gallery"]').click());
    assert.equal(workspace().dataset.layout, "preview");
    assert.equal(current(), "example-one");
    assert.ok(mustQuery(document, '.website-header-actions button[aria-label="Search documentation"]'), 'mobile Preview keeps search in the top-right header');
    const sectionIcons = mustQueryAllSvg(document, '.ui-table-of-contents__trigger > .ui-button-icon > svg');
    assert.equal(sectionIcons.length, 2);
    assert.ok(sectionIcons[0].classList.contains('lucide-dot'));
    assert.ok(sectionIcons[1].classList.contains('lucide-chevron-down'));
    const previewActions = mustQuery(document, '.website-header-actions [aria-label="Search and document actions"]');
    const previewMore = mustQuery(previewActions, 'button[aria-label="More page actions"]');
    assert.ok(mustQuerySvg(previewMore, '.ui-icon-button-icon > svg.lucide-chevron-down'));
    assert.equal(mustQuery(document, '.website-navigation-control .website-component-label').textContent,'Accordion examples');
    const mobilePageTrigger = mustQuery(document, '.website-navigation-control .website-drawer-control button');
    assert.ok(mustQuery(document, '.website-navigation-lane > .website-document-mark[data-character="gosh"]'));
    assert.ok(mustQuery(mobilePageTrigger, '.website-document-mark-slot'));
    assert.equal(mobilePageTrigger.querySelector('.lucide-menu'),null);
    assert.equal(document.querySelector('.website-header-actions [aria-label="Open navigation"]'),null);
    assert.deepEqual([...mustQueryAll(document, '.workspace-utilities button')].map(button=>button.textContent), ["Gallery","Docs","Code","Install"]);
    assert.ok(mustQuery(document, "footer.workspace-utilities"), "phone preview controls remain in the footer");
    assert.ok([...mustQueryAll(document, '.workspace-utilities .ui-toggle-content')].every(content => content.firstElementChild?.querySelector('svg')), "each preview toggle starts with its icon");
    assert.ok(document.querySelector('.website-header button[aria-label="Code for Multiple"]') === null, "preview utilities belong to the bottom bar");
    await React.act(async () => previewMore.click());
    const showDocs = [...mustQueryAll(document, '[role="menuitem"]')].find(item => item.textContent === "Show docs");
    assert.ok(showDocs, "Preview offers Show docs in the Search action menu");
    await React.act(async () => showDocs.click());
    assert.equal(workspace().dataset.layout, "docs");
    assert.ok(document.querySelector(".workspace-utilities") === null, "mobile Docs has no footer or hidden duplicate toolbar");
    assert.ok(mustQuery(document, '.website-header-actions button[aria-label="Search documentation"]'), 'mobile Doc keeps the same search trigger in the header');
    await React.act(async () => appRoot.render(React.createElement(RouterContextProvider, {router,children:null}, React.createElement(WebsiteShell, null, React.createElement(ComponentWorkspace, {key:"no-preview",slug:"accordion",title:"Accordion",toc:[],actions:{pageUrl:"/components/accordion",markdown:"# Accordion",markdownUrl:"/components/accordion.md",title:"Accordion"},examples:[],fallback:React.createElement("p",null,"Documentation only")})))));
    assert.equal(workspace().dataset.layout, "docs");
    assert.ok(document.querySelector('.website-header .workspace-utility-button') === null, "Docs without previews also omit header utilities");
    assert.ok(document.querySelector('.website-header .web-copy-page-actions') === null, "mobile Copy does not stick in the header");
    assert.ok(mustQuery(document, '.workspace-intro .web-copy-page-actions'),"mobile Copy remains available in the scrollable introduction");
    assert.ok(document.querySelector('button[aria-label="Show gallery"]') === null, "a page without a preview has no dead gallery control");
    assert.ok(document.querySelector(".workspace-example-dots") === null);
    // Check first-open ordering with a document that has never mounted.
    for (const utilityMobile of [false,true]) {
      await React.act(async()=>{mobile=utilityMobile;for(const listener of mediaListeners.values())listener();});
      let mounts=0, mountedBehindDrawer=false;
      const DeferredBody=()=>{React.useState(()=>{mounts++;mountedBehindDrawer=Boolean(mustQuery(document, '.workspace-drawer'));return null;});return React.createElement('p',{'data-deferred-body':''},'Full document');};
      window.history.replaceState(window.history.state,'',window.location.pathname);
      await React.act(async()=>appRoot.render(React.createElement(RouterContextProvider,{router,children:null},React.createElement(WebsiteShell,null,React.createElement(ComponentWorkspace,{key:`first-utility-${mobile}`,slug:'accordion',title:'Accordion',toc:[],actions:{pageUrl:'/components/accordion',markdown:'# Accordion',title:'Accordion'},examples,Body:DeferredBody})))));
      assert.equal(mounts,0);
      const code=mustQuery(document, '.workspace-utilities button[aria-label="Code for Multiple"]');
      await React.act(async()=>code.click());
      const codeDrawer = mustQuery(document, '.workspace-drawer');
      assert.equal(mustQuery(codeDrawer, '.ui-drawer-header').textContent?.trim(), 'Code', 'the drawer header contains only the Code title');
      assert.ok(mustQuery(document, '.workspace-reader-surface').hasAttribute('inert'), 'the underlying reader is unavailable while the drawer is open');
      await settle(150);
      assert.ok(document.activeElement === mustQuery(document, 'button[aria-label="Close drawer"]'), 'initial focus stays on Close');
      assert.equal(closeFocusOptions.at(-1)?.preventScroll,true,'focusing Close must not scroll the entering drawer');
      assert.equal(mounts,1,'the document mounts once after the drawer opens');
      assert.equal(mountedBehindDrawer,true,'the first document render can see the committed drawer');
      await React.act(async()=>mustQuery(document, 'button[aria-label="Close drawer"]').click());
      await settle(80);
      assert.equal(workspace().dataset.layout,'preview');
      assert.ok(document.activeElement === code, 'closing returns focus to the same Code control');
      assert.equal(mounts,1,'closing retains the loaded document state');
      await React.act(async()=>mustQuery(document, '.workspace-utilities button[aria-label="Install"]').click());
      await settle(80);
      if(mobile)assert.deepEqual([...mustQueryAll(document, '.workspace-utilities button')].map(button=>button.textContent),['Gallery','Docs','Code','Install'],'the footer stays available while the drawer is open');
      await React.act(async()=>[...mustQueryAll(document, '.workspace-utilities button')].find(button=>button.textContent === "Docs").click());
      await settle(50);
      assert.equal(workspace().dataset.layout,mobile?'docs':'split','Doc opens reading directly from a utility drawer');
      assert.equal(workspace().hasAttribute('data-utility'),false);
      if(mobile)assert.ok(document.activeElement === mustQuery(document, '.workspace-reading'), 'Doc moves focus into the pane when its footer unmounts');
    }
    const renderExamples = async (list:Example[]) => React.act(async () => appRoot.render(React.createElement(RouterContextProvider, {router,children:null}, React.createElement(WebsiteShell, null, React.createElement(ComponentWorkspace, {key:`count-${list.length}`,slug:"accordion",title:"Accordion",toc:[],actions:{pageUrl:"/components/accordion",markdown:"# Accordion",markdownUrl:"/components/accordion.md",title:"Accordion",next:{label:"Activity",href:"/components/activity"}},examples:list})))));
    await renderExamples(examples.slice(0,1));
    assert.ok(document.querySelector(".workspace-example-dots") === null, "one example has no false scroll hint");
    const many = Array.from({length:12}, (_, i) => ({...examples[0],id:`many-${i}`,label:`Example ${i+1}`}));
    await React.act(async () => {mobile=false; for (const listener of mediaListeners.values()) listener();});
    await renderExamples(many);
    assert.equal(dots().children.length, 5, "large documentation pages have a bounded hint");
    assert.equal(mustQueryAll(dots(), "button").length, 5);
    assert.equal(child(dots(),0).getAttribute("aria-current"), "true", "the first example begins at the first dot");
    const stage = mustQuery(document, ".workspace-stage");
    const next = async () => React.act(async () => stage.dispatchEvent(new dom.window.KeyboardEvent("keydown", {key:"ArrowDown",bubbles:true,cancelable:true})));
    const previewDot = mustQuery(dots(), "button:nth-child(2)");
    await React.act(async () => previewDot.dispatchEvent(new dom.window.MouseEvent("mouseenter")));
    await settle(300);
    const openExample = mustQuery(document, 'button[aria-label="Open Example 2"]');
    assert.ok(openExample, "hover opens a card action for the previewed example");
    const openPreview=openExample.closest(".ui-preview"); assert.ok(openPreview); assert.ok(mustQuery(openPreview, ".ui-popover-arrow"), "the clickable preview keeps its arrow");
    assert.equal(current(), "many-0", "hover keeps the current example selected");
    await React.act(async () => openExample.click());
    assert.equal(current(), "many-1");
    assert.equal(router.state.location.hash, "many-1");
    assert.ok(document.querySelector('.docs-documentation-preview--example') === null);
    await React.act(async () => mustQueryAll(dots(), "button")[0].click());
    await React.act(async () => mustQueryAll(dots(), "button")[1].click());
    assert.equal(current(), "many-1");
    assert.equal(workspace().dataset.layout, "preview");
    await settle(350);
    await React.act(async () => wheel(90));
    assert.equal(current(), "many-2", "a wheel gesture after dot navigation selects another example rather than reopening Docs");
    assert.equal(workspace().dataset.layout, "preview");
    assert.equal(document.querySelector(".workspace-next-page"), null);
    const touch = (type: string, y: number) => {
      const event = new dom.window.Event(type, {bubbles:true,cancelable:true});
      const point = [{clientX:100,clientY:y}];
      Object.defineProperties(event, {touches:{value:type === "touchend" ? [] : point},changedTouches:{value:point}});
      stage.dispatchEvent(event);
    };
    await React.act(async () => {touch("touchstart",200);touch("touchmove",120);touch("touchmove",40);});
    assert.equal(current(), "many-2", "the swipe waits for release");
    await React.act(async () => touch("touchend",40));
    assert.equal(current(), "many-3", "a long swipe advances one example");
    await React.act(async () => mustQueryAll(dots(), "button")[0].click());
    assert.equal(current(), "many-0");
    for (let index=1; index<12; index++) {
      await next();
      assert.equal(current(), `many-${index}`);
      assert.equal(child(dots(),index===11?4:Math.min(index,3)).getAttribute("aria-current"), "true");
      if (index === 5) assert.equal(mustQueryAll(dots(), ".ui-carousel__indicator--empty").length, 0, "middle examples fill the window");
    }
    const nextBanner = mustQuery(document, ".workspace-next-page");
    assert.equal(nextBanner.textContent, "Next: Activity");
    assert.ok(nextBanner.closest(".workspace-next-footer"), "the next example link stays in the preview footer");
    assert.equal(nextBanner.getAttribute("href"), "/components/activity");
    assert.equal(child(dots(),4).getAttribute("aria-current"), "true");
    assert.equal(mustQueryAll(dots(), ".ui-carousel__indicator--empty").length, 0, "the final example reaches the last dot without empty slots");
    for(let index=10;index>=0;index--){
      await React.act(async () => stage.dispatchEvent(new dom.window.KeyboardEvent("keydown", {key:"ArrowUp",bubbles:true,cancelable:true})));
      assert.equal(current(),`many-${index}`);
      assert.equal(child(dots(),index===0?0:index>=8?index-7:1).getAttribute("aria-current"),"true","reverse navigation crosses the middle before the dot window moves");
    }
    assert.equal(mustQueryAll(document, ".workspace-stage > .workspace-live-demo:not([inert])").length,1,"rapid selection has only one interactive example");
    await settle(350);
    assert.equal(mustQueryAll(document, ".workspace-stage > .workspace-live-demo").length,1);
    await React.act(async () => {reducedMotion=true;for(const listener of mediaListeners.values())listener();});
    await renderExamples(examples.slice(0,2));
    await React.act(async () => child(dots(),1).click());
    await settle(100);
    assert.equal(current(),"example-two","reduced motion still allows navigation");
    assert.equal(mustQueryAll(document, ".workspace-stage > .workspace-live-demo").length,1,"reduced motion completes without a spatial transition");
    const tableExamples=Array.from({length:44},(_,index)=>({...examples[0],id:`table-${index}`,label:`Table example ${index+1}`}));
    for(let index=0;index<44;index++)offsets[`table-${index}`]=400+index*40;
    offsets.properties=2200;offsets.api=2800;
    const TableBody=()=>React.createElement(React.Fragment,null,
      React.createElement('h2',{id:'examples'},'Examples'),
      ...tableExamples.map(example=>React.createElement('section',{id:example.id,key:example.id,className:'workspace-example','data-example-id':example.id},React.createElement('h3',null,example.label))),
      React.createElement('h2',{id:'properties'},'Properties'),React.createElement('h2',{id:'api'},'API reference'));
    await React.act(async()=>appRoot.render(React.createElement(RouterContextProvider,{router,children:null},React.createElement(WebsiteShell,null,React.createElement(ComponentWorkspace,{key:'table-end',slug:'table',title:'Table',toc:[{id:'examples',label:'Examples',depth:2},{id:'properties',label:'Properties',depth:2},{id:'api',label:'API reference',depth:2}],actions:{pageUrl:'/components/table',markdown:'# Table',markdownUrl:'/components/table.md',title:'Table'},examples:tableExamples,Body:TableBody})))));
    await React.act(async()=>[...mustQueryAll(document, '.workspace-utilities button')].find(button=>button.textContent === "Docs").click());
    const tableReader=mustQuery(document, '.workspace-reading');
    await React.act(async()=>userScroll(tableReader, {top:offsets['table-42']-260}));await settle(60);
    assert.equal(current(),'table-42','the penultimate Table example is selected before the end jump');
    await React.act(async()=>userScroll(tableReader, {top:offsets.properties-20}));await settle(60);
    assert.equal(current(),'table-43','Properties after the examples selects the final Table preview');
    assert.equal(lastChild(dots()).getAttribute('aria-current'),'true','Properties uses the last dot');
    await React.act(async()=>userScroll(tableReader, {top:2220}));await settle(60);
    assert.equal(current(),'table-43','the API reference retains the actual final Table preview');
    assert.match(mustQuery(document, '.workspace-stage > .workspace-live-demo:not([inert])').getAttribute('aria-label') ?? '',/^44 of 44:/);
    assert.equal(lastChild(dots()).getAttribute('aria-current'),'true','the API reference uses the last dot');
    await React.act(async()=>userScroll(tableReader, {top:offsets['table-42']-260}));await settle(60);
    assert.equal(current(),'table-42','scrolling back restores the preceding example');
    assert.equal(child(dots(),3).getAttribute('aria-current'),'true');
    await React.act(async()=>{window.location.hash='api';window.dispatchEvent(new dom.window.Event('hashchange'));});
    assert.equal(current(),'table-43','direct API navigation selects the last preview without a scroll callback');
    assert.equal(lastChild(dots()).getAttribute('aria-current'),'true');
    await React.act(async()=>{window.location.hash='table-42';window.dispatchEvent(new dom.window.Event('hashchange'));});
    assert.equal(current(),'table-42','history can restore an exact preceding example');
    await React.act(async()=>mustQuery(document, 'button.ui-table-of-contents__trigger').click());
    const apiLink=mustQuery(document, '.ui-table-of-contents__panel a[href="#api"]');
    assert.ok(apiLink,'the contents popup offers API reference');
    await React.act(async()=>apiLink.click());
    assert.equal(current(),'table-43','the contents link selects the final preview immediately');
    assert.equal(lastChild(dots()).getAttribute('aria-current'),'true');
    await React.act(async()=>{window.location.hash='api';});
    await React.act(async()=>appRoot.render(React.createElement(RouterContextProvider,{router,children:null},React.createElement(WebsiteShell,null,React.createElement(ComponentWorkspace,{key:'table-api-deep-link',slug:'table',title:'Table',toc:[{id:'examples',label:'Examples',depth:2},{id:'properties',label:'Properties',depth:2},{id:'api',label:'API reference',depth:2}],actions:{pageUrl:'/components/table',markdown:'# Table',markdownUrl:'/components/table.md',title:'Table'},examples:tableExamples,Body:TableBody})))));
    assert.equal(current(),'table-43','an initial API hash resolves before the deferred documentation mounts');
    assert.equal(workspace().dataset.layout,'split');
    assert.equal(lastChild(dots()).getAttribute('aria-current'),'true');
    await React.act(async()=>{window.location.hash='missing-section';window.dispatchEvent(new dom.window.Event('hashchange'));});
    assert.equal(current(),'table-43','an unknown section cannot change the current preview');
    const linkedExamples = [{...examples[0],id:'line',headingId:'line',exampleLegacyId:'example-chart-line-3',exampleLabelHidden:true,label:'Line'}];
    offsets.line=1000; offsets.ending=1800; offsets.setup=800;
    const LinkedBody = () => React.createElement(React.Fragment,null,React.createElement(DocHeading,{as:'h4',id:'line'},React.createElement('code',null,'Line')),React.createElement('section',{id:'example-chart-line-3'},'Code'),React.createElement(DocHeading,{id:'ending'},'Ending'));
    const renderLinked = async (key:string) => React.act(async()=>appRoot.render(React.createElement(RouterContextProvider,{router,children:null},React.createElement(WebsiteShell,null,React.createElement(ComponentWorkspace,{key,slug:'chart',title:'Chart',toc:[{id:'line',label:'Line',depth:4},{id:'ending',label:'Ending',depth:2}],actions:{pageUrl:'/components/chart',markdown:'# Chart',title:'Chart'},examples:linkedExamples,Body:LinkedBody})))));
    window.history.replaceState(window.history.state,'','#example-chart-line-3');
    await renderLinked('legacy-link'); await settle(60);
    assert.equal(workspace().dataset.layout,'split','an exact legacy preview fragment opens the desktop reader');
    assert.equal(current(),'line');
    assert.equal(router.latestLocation.hash,'line','legacy fragments resolve to the heading name');
    const headingLink=mustQuery(document, '#line > a');
    assert.equal(headingLink.getAttribute('href'),'#line');
    assert.equal(mustQuery(headingLink, 'code').textContent,'Line','rich heading text remains intact');
    assert.equal(mustQuerySvg(document, '#line > button .doc-heading-hash').getAttribute('aria-hidden'),'true','the copy glyph is decorative and separate from the heading link');
    const modified=new dom.window.MouseEvent('click',{bubbles:true,cancelable:true,ctrlKey:true});
    await React.act(async()=>headingLink.dispatchEvent(modified));
    assert.equal(modified.defaultPrevented,false,'modified heading clicks keep native link behavior');
    await settle(50);
    await React.act(async()=>headingLink.click()); await settle(50);
    assert.equal(document.activeElement.id,'line','heading activation moves focus without another scroll');
    assert.equal(mustQuery(document, '.workspace-reading').scrollTop,980);
    await React.act(async()=>{userScroll(mustQuery(document, '.workspace-reading'), {top:300,behavior:'instant'});reducedMotion=false;deferSmooth=true;mustQuery(document, '#ending > a').click();}); await settle(50);
    assert.equal(pendingSmoothTop,1780,'the link asks the reader for a smooth destination');
    const linkedReader=mustQuery(document, '.workspace-reading');
    await React.act(async()=>{linkedReader.scrollTop=1400;linkedReader.dispatchEvent(new dom.window.Event('scroll'));}); await settle(100);
    await React.act(async()=>linkedReader.dispatchEvent(new dom.window.Event('scroll'))); await settle(120);
    assert.equal(router.latestLocation.hash,'ending','intermediate smooth-scroll headings cannot overwrite the destination');
    deferSmooth=false;
    await React.act(async()=>userScroll(linkedReader, {top:pendingSmoothTop,behavior:'instant'})); await settle(220);
    assert.equal(router.latestLocation.hash,'ending','the destination remains stable after animation settles');
    await React.act(async()=>{offsets.ending+=40;linkedReader.scrollTop+=38.5;linkedReader.dispatchEvent(new dom.window.Event('scroll'));}); await settle(220);
    assert.equal(router.latestLocation.hash,'ending','inline layout changes keep the explicit target when its heading stays at the reading inset');
    await React.act(async()=>{mobile=true; for(const listener of mediaListeners.values())listener();});
    window.history.replaceState(window.history.state,'','#line');
    await renderLinked('mobile-link'); await settle(60);
    assert.equal(workspace().dataset.layout,'docs','a mobile fragment opens Docs with inline previews');
    await React.act(async()=>{window.location.hash='%E0%A4%A';window.dispatchEvent(new dom.window.Event('hashchange'));});
    assert.equal(current(),'line','malformed fragments are harmless');
    offsets.setup=100;offsets.details=180;
    const guide = (key:string) => React.createElement(RouterContextProvider,{router,children:null},React.createElement(WebsiteShell,null,React.createElement(GuidePage,{key,slug:'installation',title:'Installation',toc:[{id:'setup',label:'Setup'},{id:'details',label:'Details'}],actions:{pageUrl:'/docs/installation',markdown:'# Installation',title:'Installation'}},React.createElement(DocHeading,{id:'setup'},'Setup'),React.createElement(DocHeading,{id:'details'},'Details'))));
    reducedMotion=true;
    window.history.replaceState(window.history.state,'','#setup');
    await React.act(async()=>appRoot.render(guide('guide'))); await settle(60);
    assert.equal(lastGuideScroll(guideScrolls).id,'setup','guide direct links resolve inside the article');
    assert.equal(lastGuideScroll(guideScrolls).behavior,'instant','reduced motion avoids smooth scrolling');
    const guideActive=()=>mustQuery(document, '.website-guide-outline a[aria-current]')?.getAttribute('href');
    assert.equal(guideActive(),'#setup','guide contents preserve explicit navigation even if the reading line selects the next heading');
    await React.act(async()=>{reducedMotion=false;mustQuery(document, '#setup > a').click();});
    assert.equal(lastGuideScroll(guideScrolls).behavior,'smooth');
    assert.ok(document.activeElement instanceof HTMLElement);
    assert.equal(document.activeElement.id,'setup');
    const scrollCount=guideScrolls.length;
    await React.act(async()=>{window.location.hash='missing';window.dispatchEvent(new dom.window.Event('hashchange'));}); await settle(50);
    assert.equal(guideScrolls.length,scrollCount,'unknown guide fragments do not scroll');
    await React.act(async()=>{window.location.hash='setup';window.dispatchEvent(new dom.window.PopStateEvent('popstate'));}); await settle(50);
    assert.equal(lastGuideScroll(guideScrolls).id,'setup','guide history navigation returns to its section');
    await React.act(async()=>{window.dispatchEvent(new dom.window.WheelEvent('wheel',{deltaY:200}));window.scrollY=200;window.dispatchEvent(new dom.window.Event('scroll'));});await settle(60);
    assert.equal(guideActive(),'#details','guide reading resumes on the first user scroll with the same computed candidate');
    await React.act(async()=>{window.scrollY=0;window.dispatchEvent(new dom.window.Event('scroll'));});await settle(60);
    assert.ok(document.activeElement instanceof HTMLElement);
    assert.equal(document.activeElement.id,'setup','passive reading never moves keyboard focus');
    const defaultPreview=[{...examples[0],id:"preview",headingId:"preview",label:"Default",exampleLabelHidden:true}];
    const PreviewBody=()=>React.createElement(DocHeading,{id:"preview"},"Preview");
    window.history.replaceState(window.history.state,"","#preview");
    await React.act(async()=>appRoot.render(React.createElement(RouterContextProvider,{router,children:null},React.createElement(WebsiteShell,null,React.createElement(ComponentWorkspace,{key:"merged-preview-label",slug:"table",title:"Table",toc:[{id:"preview",label:"Preview",depth:2}],actions:{pageUrl:"/components/table",markdown:"# Table",title:"Table",next:{label:"Tabs",href:"/components/tabs"}},examples:defaultPreview,Body:PreviewBody})))));
    await settle(60);
    if (workspace().dataset.layout === "preview") {
      await React.act(async () => mustQuery(document, '.workspace-utilities button[aria-pressed="false"]').click());
    }
    assert.equal(workspace().dataset.layout, "docs", "the docking fixture starts in the mobile reader");
    const header = mustQuery(document, ".website-header");
    const headerReader = mustQuery(document, ".workspace-reading");
    const introTitle = mustQuery(headerReader, ".workspace-intro h1");
    const introActions = mustQuery(headerReader, ".workspace-document-actions");
    headerReader.getBoundingClientRect = () => ({...rect(0),bottom:400,height:400});
    introTitle.getBoundingClientRect = () => rect(40 - headerReader.scrollTop);
    introActions.getBoundingClientRect = () => rect(100 - headerReader.scrollTop);
    await React.act(async()=>{headerReader.scrollTop=0;headerReader.dispatchEvent(new Event("scroll"));});
    assert.equal(mustQuery(document, ".website-header").dataset.scrolled, undefined);
    const scrollContainer=headerReader.closest(".ui-scroll"); assert.ok(scrollContainer instanceof HTMLElement); assert.equal(scrollContainer.dataset.scrollbar, "hidden");
    assert.ok(header.querySelector(".ui-table-of-contents__trigger") === null,"docs-only title remains inline while visible");
    const galleryActions = mustQuery(introActions, '[aria-label="Gallery and document actions"]');
    const copyButton = mustQuery(introActions, '[aria-label="Copy page"]');
    assert.equal(copyButton.textContent, "", "mobile uses icon-only Copy with its accessible name");
    assert.ok(!galleryActions.contains(copyButton), "Copy is separate from the Gallery menu");
    assert.equal(mustQuery(galleryActions, '[aria-label="Show gallery"]').dataset.size, "base");
    assert.equal(introActions.lastElementChild?.getAttribute("aria-label"), "Page navigation");
    const galleryMenu = mustQuery(galleryActions, '[aria-label="More page actions"]');
    await React.act(async () => galleryMenu.click());
    const installItem = mustQuery(document, '[role="menuitem"]');
    assert.equal(installItem.textContent?.trim(), "Install component");
    assert.ok(installItem.querySelector("svg.lucide-terminal"));
    await React.act(async () => installItem.click());
    assert.equal(workspace().dataset.utility, "install");
    await React.act(async () => mustQuery(document, 'button[aria-label="Close drawer"]').click());
    assert.equal(workspace().dataset.utility, undefined);
    const scrollHeader = async (top:number) => React.act(async()=>{headerReader.scrollTop=top;headerReader.dispatchEvent(new Event("scroll"));});
    await scrollHeader(59);
    assert.equal(mustQuery(document, ".website-header").dataset.scrolled, "true", "the divider appears before the title docks");
    assert.ok(header.querySelector(".ui-table-of-contents__trigger") === null,"one visible pixel keeps the title inline");
    await scrollHeader(60);
    assert.equal(mustQuery(header, ".ui-table-of-contents__value").textContent,"Preview","after the title passes, the selector uses the heading rather than the example label");
    assert.ok(document.querySelector('.website-header-actions [aria-label="Copy page"]') === null,"visible actions remain inline after the title docks");
    await scrollHeader(119);
    assert.ok(document.querySelector('.website-header-actions [aria-label="Copy page"]') === null,"one visible pixel keeps the actions inline");
    await scrollHeader(120);
    const searchGroup = mustQuery(document, '.website-header-actions [aria-label="Search and document actions"]');
    assert.ok(mustQuery(searchGroup, 'button[aria-label="Search documentation"]'));
    assert.ok(mustQuerySvg(searchGroup, "svg.lucide-ellipsis-vertical"), "sticky Search actions use the vertical ellipsis");
    assert.equal(introActions.dataset.docked,"true");
    assert.ok(introActions.hasAttribute("inert"), "docked inline actions are unavailable to keyboard focus");
    assert.ok(!introActions.querySelector('[aria-label="Page navigation"]'));
    assert.equal(header.querySelector('[aria-label="Page navigation"]'), null, "mobile sticky controls omit adjacent arrows");
    await scrollHeader(119);
    assert.ok(document.querySelector('.website-header-actions [aria-label="Search and document actions"]') === null,"the actions return when the inline row re-enters");
    assert.equal(introActions.dataset.docked,undefined);
    assert.ok(mustQuery(introActions, '[aria-label="Page navigation"]'), "visible document actions include adjacent navigation");
    assert.match(mustQuery(document, ".workspace-stage > .workspace-live-demo:not([inert])").getAttribute("aria-label") ?? "",/Default$/,"the example keeps its separate preview label");
    await React.act(async()=>mustQuery(header, "button.ui-table-of-contents__trigger").click());
    assert.match(mustQuery(document, '.ui-table-of-contents__panel a[href="#preview"]').textContent,/^Preview/,"the heading outline uses the same canonical heading label");
    await React.act(async () => appRoot.unmount());
    root = undefined;
  } finally {
    mock.timers.reset();
    if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousNodeEnv;
    const currentRoot=root; if (currentRoot) { assert.ok(reactAct,"React was validated before the root was created"); await reactAct(async()=>currentRoot.unmount()); }
    dom.window.close();
    for (const [key, descriptor] of prior) { if (descriptor) Object.defineProperty(globalThis, key, descriptor); else Reflect.deleteProperty(globalThis,key); }
    rmSync(directory, { recursive: true, force: true });
  }
});

test("wheel reversals cannot rearm a committed preview gesture", () => {
  const gesture = { lastAt: 0, total: 0, committed: false };
  assert.equal(previewPageDirection(gesture, 56, 10), 1);
  assert.equal(previewPageDirection(gesture, -60, 35), 0);
  assert.equal(previewPageDirection(gesture, 72, 60), 0);
  assert.equal(previewPageDirection(gesture, 80, 260), 0);
  assert.equal(previewPageDirection(gesture, 56, 460), 0);
  assert.equal(previewPageDirection(gesture, -56, 800), -1);
});
