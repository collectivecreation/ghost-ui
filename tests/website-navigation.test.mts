import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createRequire } from "node:module";
import { buildSync } from "esbuild";
import { JSDOM } from "jsdom";
import type { Root } from "react-dom/client";
import type { FunctionComponent, ReactNode } from "react";

interface NavigationBundle {
  WebsiteShell: FunctionComponent<{ children?: ReactNode }>;
  WebsiteHeader: FunctionComponent;
  MobileGallery: FunctionComponent;
  GuidePage: FunctionComponent<{
    slug: string;
    title: string;
    description: string;
    toc: { id: string; label: string; depth: number }[];
    actions: { pageUrl: string; markdown: string; markdownUrl: string; title: string; previous?: {label: string; href: string}; next?: {label: string; href: string} };
    children?: ReactNode;
  }>;
  NotFoundPage: FunctionComponent;
  ComponentLoadingSkeleton: FunctionComponent<{ slug: string }>;
}

function requireFunctions<Exports>(load: NodeJS.Require, id: string, names: (keyof Exports & string)[]): Exports {
  const exports: unknown = load(id);
  assert.ok(typeof exports === "object" && exports !== null, `Expected exports from ${id}`);
  for (const name of names) {
    assert.equal(typeof Reflect.get(exports, name), "function", `Expected ${id} to export ${name}`);
  }
  return exports as Exports;
}

function html(node: Element | null, message = "Expected an HTML element"): HTMLElement {
  assert.ok(node instanceof HTMLElement, message);
  return node;
}

function element(parent: ParentNode, selector: string): HTMLElement {
  return html(parent.querySelector(selector), `Expected ${selector} to match an HTML element`);
}

test("website navigation, pending route chrome and compact guide headers", async () => {
  const previousNodeEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = "test";
  const directory = mkdtempSync(
    join(process.cwd(), "node_modules/.website-navigation-test-"),
  );
  const dom = new JSDOM(
    "<!doctype html><html><body><div id='app'></div></body></html>",
    { url: "http://localhost/", pretendToBeVisual: true },
  );
  const prior = new Map<string, PropertyDescriptor | undefined>();
  for (const key of [
    "window",
    "document",
    "navigator",
    "HTMLElement",
    "Element",
    "Node",
    "NodeFilter",
    "DocumentFragment",
    "Event",
    "MouseEvent",
    "KeyboardEvent",
    "MutationObserver",
    "IntersectionObserver",
    "getComputedStyle",
    "self",
  ]) {
    prior.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, {
      configurable: true,
      writable: true,
      value: dom.window[key],
    });
  }
  let mobile = true;
  type MediaListener = EventListenerOrEventListenerObject | ((event: MediaQueryListEvent) => unknown);
  const mediaListeners = new Map<MediaListener, () => void>();
  dom.window.matchMedia = (query: string): MediaQueryList => {
    const list: MediaQueryList = {
      media: query,
      onchange: null,
      get matches() { return mobile && ["(max-width: 959px)", "(max-width: 639px)"].includes(query); },
      addEventListener(_type: string, listener: MediaListener) { add(listener); },
      removeEventListener(_type: string, listener: MediaListener) { mediaListeners.delete(listener); },
      addListener(listener) { if (listener) add(listener); },
      removeListener(listener) { if (listener) mediaListeners.delete(listener); },
      dispatchEvent() { return true; },
    };
    function add(listener: MediaListener) {
      mediaListeners.set(listener, () => {
        const event = Object.assign(new dom.window.Event("change"), { matches: list.matches, media: list.media });
        if (typeof listener === "function") listener.call(list, event);
        else listener.handleEvent(event);
      });
    }
    return list;
  };
  dom.window.scrollTo = () => {};
  // JSDOM has no layout. Mounted controls with no hidden ancestor have a client rect.
  dom.window.HTMLElement.prototype.getClientRects = function () {
    const rectangles = this.closest("[hidden]") ? [] : [this.getBoundingClientRect()];
    return Object.assign(rectangles, {item: (index: number) => rectangles[index] ?? null}) as unknown as DOMRectList;
  };
  globalThis.requestAnimationFrame = dom.window.requestAnimationFrame.bind(
    dom.window,
  );
  globalThis.cancelAnimationFrame = dom.window.cancelAnimationFrame.bind(
    dom.window,
  );
  const resizeObservers = new Set<ResizeFixture>();
  class ResizeFixture implements ResizeObserver {
    target?: Element;

    constructor(privateCallback: ResizeObserverCallback) { this.callback = privateCallback; }

    private readonly callback: ResizeObserverCallback;

    observe(target: Element) { this.target = target; resizeObservers.add(this); }
    unobserve(_target: Element) {}
    disconnect() { resizeObservers.delete(this); }
    notify() { this.callback([], this); }
  }
  globalThis.ResizeObserver = ResizeFixture;

  const intersections = new Set<IntersectionFixture>();
  let sidebarSearchVisible = true;
  class IntersectionFixture implements IntersectionObserver {
    readonly root: Element | Document | null;
    readonly rootMargin = "0px";
    readonly scrollMargin = "0px";
    readonly thresholds: readonly number[] = [0];
    target?: Element;

    private readonly callback: IntersectionObserverCallback;

    constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
      this.callback = callback;
      this.root = options?.root ?? null;
    }

    observe(target: Element) {
      this.target = target;
      intersections.add(this);
      this.notify(sidebarSearchVisible);
    }

    unobserve(_target: Element) {}
    takeRecords(): IntersectionObserverEntry[] { return []; }
    disconnect() { intersections.delete(this); }

    notify(isIntersecting: boolean) {
      const { target } = this;
      assert.ok(target);
      const boundingClientRect = target.getBoundingClientRect();
      this.callback([{
        target,
        isIntersecting,
        intersectionRatio: isIntersecting ? 1 : 0,
        boundingClientRect,
        intersectionRect: isIntersecting ? boundingClientRect : new dom.window.DOMRect(),
        rootBounds: null,
        time: performance.now(),
      }], this);
    }
  }
  globalThis.IntersectionObserver = IntersectionFixture;
  Object.defineProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT", { configurable: true, writable: true, value: true });
  let root: Root | undefined;
  const mountedRoot = () => { assert.ok(root); return root; };
  try {
    const outfile = join(directory, "shell.cjs");
    buildSync({
      stdin: {contents:'export {WebsiteShell, WebsiteHeader} from "./apps/web/src/website/WebsiteShell"; export {GuidePage} from "./apps/web/src/website/GuidePage"; export {NotFoundPage} from "./apps/web/src/website/NotFoundPage"; export {ComponentLoadingSkeleton} from "./apps/web/src/website/LoadingState"; import {ComponentTile} from "./apps/web/src/website/HomePage"; import {COMPONENT_BY_SLUG} from "./apps/web/src/inventory"; export function MobileGallery() { return <>{["date-input", "date-picker", "calendar", "postcard"].map(slug => <ComponentTile key={slug} entry={COMPONENT_BY_SLUG[slug]} forceState="displayed" />)}</> }', resolveDir:process.cwd(), loader:"tsx"},
      outfile,
      bundle: true,
      platform: "node",
      format: "cjs",
      packages: "external",
      jsx: "automatic",
      alias: { "@": join(process.cwd(), "src") },
      loader: { ".css": "empty" },
      logLevel: "silent",
    });
    const require = createRequire(import.meta.url);
    const React = requireFunctions<Pick<typeof import("react"), "act" | "createElement">>(require, "react", ["act", "createElement"]);
    const { createRoot, hydrateRoot } = requireFunctions<typeof import("react-dom/client")>(require, "react-dom/client", ["createRoot", "hydrateRoot"]);
    const { renderToString } = requireFunctions<Pick<typeof import("react-dom/server"), "renderToString">>(require, "react-dom/server", ["renderToString"]);
    const {
      createRouter,
      createRootRoute,
      createRoute,
      createMemoryHistory,
      RouterContextProvider,
    } = requireFunctions<Pick<typeof import("@tanstack/react-router"),
      "createRouter" | "createRootRoute" | "createRoute" | "createMemoryHistory" | "RouterContextProvider"
    >>(require, "@tanstack/react-router", [
      "createRouter", "createRootRoute", "createRoute", "createMemoryHistory", "RouterContextProvider",
    ]);
    const { WebsiteShell, WebsiteHeader, GuidePage, NotFoundPage, ComponentLoadingSkeleton, MobileGallery } = requireFunctions<NavigationBundle>(require, outfile, [
      "WebsiteShell", "WebsiteHeader", "GuidePage", "NotFoundPage", "ComponentLoadingSkeleton", "MobileGallery",
    ]);
    const route = createRootRoute({
      component: () => React.createElement(WebsiteShell, null, "Fixture"),
    });
    let finishLoader: (() => void) | undefined;
    const delayed = new Promise<void>(resolve => { finishLoader = resolve; });
    const router = createRouter({
      routeTree: route.addChildren([
        createRoute({
          getParentRoute: () => route,
          path: "/",
          component: () => null,
        }),
        createRoute({getParentRoute: () => route, path: "/components/$slug", loader: () => delayed, component: () => null}),
        createRoute({getParentRoute: () => route, path: "/docs/$", component: () => null}),
      ]),
      history: createMemoryHistory({ initialEntries: ["/"] }),
    });
    const withRouter = (children: ReactNode) => React.createElement(RouterContextProvider, { router, children });
    await router.load();
    const app = html(document.getElementById("app"));
    const initialShell = withRouter(React.createElement(WebsiteShell, null, "Fixture"));
    app.innerHTML = renderToString(initialShell);
    const serverSearch = app.querySelector('.website-header-search');
    assert.ok(serverSearch?.querySelector('svg'), 'homepage Search exists in server markup before mobile detection');
    await React.act(async () => {
      root = hydrateRoot(app, initialShell);
    });
    assert.ok(app.querySelector('.website-header-search') === serverSearch, 'hydration and mobile detection preserve the original server Search control');
    const skeletonHost = document.createElement("div");
    document.body.append(skeletonHost);
    const skeletonRoot = createRoot(skeletonHost);
    await React.act(async () => skeletonRoot.render(React.createElement(ComponentLoadingSkeleton, { slug: "emoji-icon-picker" })));
    assert.equal(skeletonHost.querySelectorAll(".ui-skeleton").length, 2, "the homepage loading thumbnail reserves both picker triggers");
    assert.equal(element(skeletonHost, ".website-thumbnail-skeleton").style.width, "80px");
    await React.act(async () => skeletonRoot.unmount());
    skeletonHost.remove();
    const click = async (label: string) => {
      const button = element(document, `button[aria-label="${label}"]`);
      assert.ok(button, label);
      await React.act(async () => {
        button.click();
        await new Promise((resolve) => setTimeout(resolve, 40));
      });
    };
    assert.ok(document.querySelector('.website-header-actions [aria-label="Open navigation"] .lucide-panel-left'));
    await click("Open navigation");
    assert.ok(document.querySelector('.website-sidebar--mobile [aria-label="Close navigation"] .lucide-x'));
    assert.deepEqual([...document.querySelectorAll(".website-navigation-actions button")].map(button => button.getAttribute("aria-label")), ["Use dark theme", "Close navigation"]);
    assert.equal(document.querySelector(".website-navigation .ui-drawer-footer"), null);
    assert.equal(document.querySelector(".website-navigation-footer, .website-navigation-current"), null, "a page without an active link has no return control or footer");
    assert.equal(html(element(document, ".website-sidebar--mobile").closest(".ui-drawer")).getAttribute("data-swipe-direction"), "left");
    const navigationCore = element(document, '.website-sidebar--mobile .ui-sidebar__core');
    const navigationHeader = element(document, '.website-sidebar--mobile .ui-sidebar__header');
    assert.equal(navigationHeader.dataset.scrolled, undefined);
    const navigationSearch = navigationCore.querySelector('.website-sidebar-search');
    assert.equal(navigationCore.querySelector('a[href="/"]'), null, 'the homepage drawer omits its Home row');
    assert.ok(document.querySelector('.website-header-actions [aria-label="Open navigation"]'), 'the mobile menu sits with Search');
    assert.ok(navigationSearch, 'the drawer keeps one real Search control');
    assert.equal(document.querySelector('.website-navigation-actions .website-sidebar-search-handoff'), null, 'visible drawer Search needs no handoff');
    // Let the initial current-page reveal finish before simulating a later user scroll.
    await React.act(async () => { await new Promise(resolve => requestAnimationFrame(resolve)); });
    const currentMenu = element(navigationCore, 'a');
    const previousCurrent = currentMenu.getAttribute('aria-current');
    currentMenu.setAttribute('aria-current', 'page');
    currentMenu.getBoundingClientRect = () => new dom.window.DOMRect(0, 100 - navigationCore.scrollTop, 0, 32);
    navigationCore.getBoundingClientRect = () => new dom.window.DOMRect(0, 0, 0, 60);
    Object.defineProperty(navigationCore, 'clientHeight', {configurable:true,value:60});
    Object.defineProperty(navigationCore, 'scrollHeight', {configurable:true,value:1000});
    const returnScrolls: ScrollToOptions[] = [];
    navigationCore.scrollTo = (options?: number | ScrollToOptions, top?: number) => {
      const position = typeof options === "number" ? { left: options, top } : options ?? {};
      returnScrolls.push(position);
      navigationCore.scrollTop = position.top ?? 0;
      navigationCore.dispatchEvent(new Event("scroll"));
    };
    await React.act(async () => {
      navigationSearch.getBoundingClientRect = () => new dom.window.DOMRect(0, -100, 0, 32);
      navigationCore.scrollTop = 200;
      navigationCore.dispatchEvent(new Event('scroll'));
    });
    const mobileHandoff = document.querySelector('.website-navigation-actions .website-sidebar-search-handoff');
    assert.equal(navigationHeader.dataset.scrolled, 'true', 'the divider appears when the navigation content scrolls');
    assert.ok(mobileHandoff, 'mobile navigation retains search after its field scrolls away');
    const backToCurrent = element(document, '.website-navigation-current');
    assert.ok(backToCurrent);
    assert.equal(backToCurrent.getAttribute('aria-label'), 'Back to current page');
    assert.equal(backToCurrent.textContent, '');
    assert.ok(backToCurrent.querySelector('.lucide-chevrons-up'));
    assert.ok(backToCurrent.closest('.ui-sidebar__header .website-navigation-actions'));
    assert.ok(document.querySelector('.website-navigation-actions .website-github'),'existing header utilities remain reachable');
    assert.equal(html(mobileHandoff.nextElementSibling).getAttribute('aria-label'),'Close navigation');
    assert.equal(navigationHeader.querySelector('.website-mobile-brand .gosh-logo')?.textContent?.trim(), '', 'when scrolled the drawer uses the mark alone');
    assert.equal(navigationCore.nextElementSibling,null,'the drawer body is free of footer controls even while the return button is visible');
    await React.act(async () => backToCurrent.click());
    assert.equal(navigationCore.scrollTop, 86, 'centers the active menu rather than jumping to list start');
    assert.equal(returnScrolls.at(-1)?.behavior,'instant','keyboard activation does not animate');
    assert.equal(document.activeElement,currentMenu,'keyboard activation focuses the current link');
    assert.equal(document.querySelector('.website-navigation-current'),null,'the return control leaves the header when the current link is visible');
    assert.ok(document.querySelector('.website-navigation-actions .website-github'),'GitHub returns to its slot');
    await React.act(async () => {
      navigationSearch.getBoundingClientRect = () => new dom.window.DOMRect(0, 12, 240, 32);
      navigationCore.scrollTop = 0;
      navigationCore.dispatchEvent(new Event('scroll'));
    });
    assert.equal(navigationHeader.dataset.scrolled, undefined, 'returning to the top removes the divider');
    Reflect.deleteProperty(currentMenu, "getBoundingClientRect");
    Reflect.deleteProperty(navigationCore, "getBoundingClientRect");
    if (previousCurrent === null) currentMenu.removeAttribute('aria-current');
    else currentMenu.setAttribute('aria-current', previousCurrent);

    await click("Close navigation");
    const popup = document.querySelector(".website-sidebar--mobile");
    assert.ok(
      !popup ||
        popup.hasAttribute("hidden") ||
        popup.hasAttribute("data-closed") ||
        popup.hasAttribute("data-ending-style"),
    );
    const mobileSearch = element(document, '.website-header button[aria-label="Search documentation"]');
    mobileSearch.focus();
    await React.act(async () => {
      mobileSearch.dispatchEvent(new dom.window.MouseEvent('click', {bubbles:true, detail:1}));
      await new Promise(resolve => setTimeout(resolve,40));
    });
    const searchDrawer = element(document, '.website-command-discovery.ui-command-drawer');
    assert.equal(searchDrawer.dataset.swipeDirection, "down", "mobile search opens from the bottom");
    assert.ok(searchDrawer.classList.contains("ui-drawer--snap"));
    await React.act(async () => { await new Promise(resolve => setTimeout(resolve, 80)); });
    assert.equal(document.activeElement?.getAttribute("aria-label"), "Search docs and components", "search is ready to type after entry");
    const commandSurfaceStyles = document.createElement("style");
    commandSurfaceStyles.textContent = ["src/components/ui/drawer.css", "src/components/ui/command.css"]
      .map(path => readFileSync(path, "utf8")).join("\n");
    document.head.append(commandSurfaceStyles);
    const searchSurface = getComputedStyle(searchDrawer);
    assert.equal(searchSurface.transition, "transform var(--motion-standard) var(--motion-ease), clip-path var(--motion-standard) var(--motion-ease)");
    assert.equal(searchSurface.boxShadow, "var(--shadow)");
    assert.ok(["", "none"].includes(searchSurface.borderTopStyle));
    assert.equal(searchSurface.minWidth, "0px", "the popup can shrink with the viewport");
    const drawerViewportStyle = getComputedStyle(html(searchDrawer.parentElement));
    assert.equal(drawerViewportStyle.overflow, "visible", "the viewport preserves the drawer frame");
    assert.equal(searchSurface.overflow, "hidden", "the popup owns rounded clipping");
    assert.match(drawerViewportStyle.maxWidth, /100dvw.*--drawer-gutter-left.*--drawer-gutter-right/);
    commandSurfaceStyles.remove();
    const closeSearch = async () => React.act(async () => {
      element(document, 'input[aria-label="Search docs and components"]').dispatchEvent(new dom.window.KeyboardEvent('keydown', {key:'Escape', bubbles:true, cancelable:true}));
      await new Promise(resolve => setTimeout(resolve,80));
    });
    await closeSearch();
    assert.equal(document.activeElement,mobileSearch,'mobile dismissal restores the visible header trigger');
    await click('Search documentation');
    assert.ok(document.querySelector('.ui-command-drawer'), 'keyboard button activation still opens mobile search');
    await closeSearch();
    await React.act(async () => {
      window.dispatchEvent(new dom.window.KeyboardEvent('keydown', {key:'k', ctrlKey:true, bubbles:true, cancelable:true}));
      await new Promise(resolve => setTimeout(resolve,40));
    });
    assert.ok(document.querySelector('.ui-command-drawer'), 'mobile Control K opens search');
    await closeSearch();
    await React.act(async () => {
      mobile = false;
      for (const listener of mediaListeners.values()) listener();
    });
    assert.equal(element(document, ".site-v2").dataset.sidebarOpen, "true");
    const homeHeader = element(document, ".website-header");
    assert.equal(homeHeader.dataset.scrolled, undefined);
    await React.act(async () => {window.scrollY = 1; window.dispatchEvent(new Event("scroll"));});
    assert.equal(homeHeader.dataset.scrolled, "true", "the divider follows window scroll immediately");
    await React.act(async () => {window.scrollY = 0; window.dispatchEvent(new Event("scroll"));});
    assert.equal(homeHeader.dataset.scrolled, undefined, "the divider clears at rest");
    const headerActions=element(homeHeader, '.website-header-actions');
    let actionWidth=326;
    headerActions.getBoundingClientRect = () => new dom.window.DOMRect(0, 0, actionWidth, 0);
    const resizeActions=async()=>React.act(async()=>{for(const observer of resizeObservers)if(observer.target===headerActions)observer.notify();});
    await resizeActions();
    assert.equal(homeHeader.style.getPropertyValue('--website-header-actions-width'),'326px');
    actionWidth=180;await resizeActions();
    assert.equal(homeHeader.style.getPropertyValue('--website-header-actions-width'),'180px','reader space follows actual controls after a resize or search handoff');
    const sidebarSearch = () => document.querySelector('.website-sidebar:not([hidden]) .website-sidebar-search');
    const searchButton=html(sidebarSearch());
    const desktopCore = html(searchButton.closest('.ui-sidebar__core'));
    const navigationLane = element(homeHeader, '.website-navigation-lane');
    await React.act(async () => {desktopCore.scrollTop = 20; desktopCore.dispatchEvent(new Event('scroll'));});
    assert.equal(navigationLane.dataset.scrolled, undefined, 'local scrolling keeps the full header until Search clips out');
    assert.equal(homeHeader.dataset.scrolled, undefined, 'menu scrolling does not mark the page as scrolled');
    await React.act(async () => {desktopCore.scrollTop = -1; desktopCore.dispatchEvent(new Event('scroll'));});
    assert.equal(navigationLane.dataset.scrolled, undefined, 'returning to the top or rubber-banding removes the local divider');
    assert.equal(html(searchButton.closest('nav')).firstElementChild,searchButton,'Search is the first item in the navigation flow');
    assert.equal(document.querySelector('.website-sidebar > .ui-sidebar__header'),null,'no separately spaced search region');
    assert.match(searchButton.textContent,/Search components/);
    assert.equal(element(searchButton, 'kbd').dataset.size, 'sm', 'sidebar Search shortcut is one size down');
    assert.ok(searchButton.querySelector('kbd'));
    assert.equal(searchButton.closest('.ui-input-surface'),null,'the trigger uses the actual Button appearance');
    assert.equal(searchButton.dataset.variant,'ghost');
    assert.equal(searchButton.querySelectorAll(':scope > .ui-button-icon').length,2,'canonical leading and trailing treatments');
    assert.ok(html(searchButton.lastElementChild).querySelector('kbd'));
    assert.equal(searchButton.dataset.size,'base','sidebar Search uses the32px navigation role');
    assert.equal(element(homeHeader, '.website-github').textContent,'Star');
    assert.ok(homeHeader.querySelector('.website-github .lucide-github'),'GitHub uses the requested outline mark');
    assert.ok(element(homeHeader, '.website-github').classList.contains('ui-button--sm'),'Star matches the28px document controls');
    assert.ok(element(homeHeader, '.website-github').classList.contains('ui-link--plain'),'GitHub uses neutral button-like hover text');
    assert.equal(element(homeHeader, '.website-theme').dataset.size,'icon-sm');
    assert.ok(homeHeader.querySelector('.website-header-search'), 'header Search stays mounted; responsive CSS gives the open desktop sidebar visible ownership');
    assert.equal(homeHeader.querySelector('.website-sidebar-search-handoff'),null,'visible Search needs no second trigger');
    const scrollSidebar = async (top: number) => React.act(async()=>{
      searchButton.getBoundingClientRect = () => new dom.window.DOMRect(0, 32 - top, 240, 32);
      desktopCore.getBoundingClientRect = () => new dom.window.DOMRect(0, 0, 256, 500);
      desktopCore.scrollTop = top;
      desktopCore.dispatchEvent(new Event('scroll'));
    });
    await scrollSidebar(63);
    assert.equal(homeHeader.querySelector('.website-sidebar-search-handoff'),null,'even one visible pixel keeps Search in the sidebar');
    assert.match(element(homeHeader, '.gosh-logo').textContent, /ghost ui/, 'the wordmark stays while Search is partly visible');
    assert.equal(element(homeHeader, '.website-navigation-lane').getAttribute('data-scrolled'), null);
    await scrollSidebar(64);
    const handoff=element(homeHeader, '.website-sidebar-search-handoff');
    assert.ok(handoff,'clipping Search reveals the icon');
    assert.ok(handoff.closest('.website-navigation-control'),'handoff stays in the sidebar header row');
    assert.equal(handoff.closest('.website-navigation-control')?.lastElementChild?.querySelector('button')?.getAttribute('aria-label'),'Toggle sidebar','the sidebar toggle stays rightmost during handoff');
    assert.equal(element(homeHeader, '.gosh-logo').textContent, '', 'the scrolled sidebar shows the mark alone');
    handoff.focus();
    await React.act(async()=>{handoff.click();await new Promise(resolve=>setTimeout(resolve,40));});
    const handoffInput=element(document, 'input[aria-label="Search docs and components"]');
    assert.ok(handoffInput,'the handoff opens the same command');
    await React.act(async()=>{handoffInput.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));await new Promise(resolve=>setTimeout(resolve,80));});
    assert.equal(document.activeElement,handoff,'Escape restores the handoff trigger');
    await scrollSidebar(0);
    assert.equal(homeHeader.querySelector('.website-sidebar-search-handoff'),null,'scrolling back removes the extra icon');
    assert.match(element(homeHeader, '.gosh-logo').textContent, /ghost ui/, 'the wordmark returns with the inline search');
    const actions=element(homeHeader, '.website-header-actions');
    assert.equal(element(actions, '.website-github').getAttribute('href'),'https://github.com/collectivecreation/ghost-ui');
    const scrollHome=async()=>React.act(async()=>window.dispatchEvent(new Event('scroll')));
    await scrollHome();
    assert.equal(sidebarSearch(),searchButton,'scrolling does not move the search control');
    searchButton.focus();
    await React.act(async()=>{searchButton.click();await new Promise(resolve=>setTimeout(resolve,40));});
    const searchInput=element(document, 'input[aria-label="Search docs and components"]');
    assert.ok(searchInput);
    await React.act(async()=>{searchInput.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));await new Promise(resolve=>setTimeout(resolve,80));});
    assert.equal(document.activeElement,searchButton);
    const sidebarToggle=element(homeHeader, '[aria-label="Toggle sidebar"]');
    assert.ok(sidebarToggle.querySelector(".lucide-x"));
    sidebarToggle.focus();
    await click('Toggle sidebar');
    assert.equal(element(document, '.site-v2').dataset.sidebarOpen,'false');
    assert.ok(sidebarToggle.querySelector(".lucide-panel-left"));
    assert.equal(sidebarSearch(),null);
    assert.equal(element(homeHeader, '.gosh-logo').textContent,'');
    assert.equal(document.activeElement,sidebarToggle);
    const utilitySearch=element(homeHeader, '.website-header-search');
    assert.equal(utilitySearch.dataset.size,'sm');
    assert.equal(homeHeader.querySelector('.website-sidebar-search-handoff'),null,'closing the sidebar removes the handoff');
    assert.equal(element(utilitySearch, '.website-search-label').textContent, 'Search', 'standalone header Search shows the short label');
    assert.equal(element(utilitySearch, 'kbd').dataset.size, 'sm', 'header Search shortcut is one size down');
    const utilityOrder = actions.querySelectorAll(':scope > .website-header-search-slot > .website-header-search, :scope > :is(.website-theme, .website-github)');
    assert.deepEqual([...utilityOrder].map(node=>node.classList.contains('website-header-search')?'search':node.classList.contains('website-theme')?'theme':'github'),['search','github','theme']);
    utilitySearch.focus();
    await React.act(async()=>{utilitySearch.click();await new Promise(resolve=>setTimeout(resolve,40));});
    const utilityInput=element(document, 'input[aria-label="Search docs and components"]');
    await React.act(async()=>{utilityInput.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));await new Promise(resolve=>setTimeout(resolve,80));});
    assert.equal(document.activeElement,utilitySearch);
    await click('Toggle sidebar');
    assert.ok(sidebarToggle.querySelector(".lucide-x"));
    assert.ok(sidebarSearch());
    assert.ok(homeHeader.querySelector('.website-header-search'), 'reopening the sidebar preserves mounted header Search while CSS hides its desktop copy');
    let navigation: Promise<void> | undefined;
    await React.act(async () => {
      navigation = router.navigate({to: "/components/$slug", params: {slug: "accordion"}});
      await new Promise(resolve => setTimeout(resolve, 40));
    });
    assert.equal(router.state.location.pathname, "/components/accordion");
    assert.equal(element(document, ".site-v2").dataset.page, "home", "pending navigation preserves the rendered gallery chrome");
    assert.equal(element(document, ".site-v2").dataset.sidebarOpen, "true", "the gallery cannot lose its sidebar while the destination loads");
    await React.act(async () => { assert.ok(finishLoader && navigation); finishLoader(); await navigation; });
    assert.equal(element(document, ".site-v2").dataset.page, "component");
    assert.equal(element(document, ".site-v2").dataset.sidebarOpen, "false");
    await scrollHome();
    assert.equal(sidebarSearch(), null, "home scroll listener is removed after navigation");
    await React.act(async () => mountedRoot().render(withRouter(React.createElement(WebsiteShell, null, React.createElement(WebsiteHeader)))));
    const logo = element(document, 'a[aria-label="Ghost UI home"]');
    const pressedLogoPart = logo.querySelector('[data-brand-part="left-eye"]');
    assert.ok(pressedLogoPart);
    await React.act(async () => {
      pressedLogoPart.dispatchEvent(new MouseEvent('mousedown', {bubbles:true, button:0}));
      logo.focus();
    });
    assert.ok(pressedLogoPart.isConnected, 'focus must preserve the pressed SVG target until click');
    await React.act(async () => {
      pressedLogoPart.dispatchEvent(new MouseEvent('mouseup', {bubbles:true, button:0}));
      pressedLogoPart.dispatchEvent(new MouseEvent('click', {bubbles:true, cancelable:true, button:0, detail:1}));
      await new Promise(resolve => setTimeout(resolve, 40));
    });
    assert.equal(router.state.location.pathname, '/', 'one click on the mascot returns home');
    await React.act(async () => {await router.navigate({to:"/docs/$", params:{_splat:"installation"}});});
    const keyboardLogo = element(document, 'a[aria-label="Ghost UI home"]');
    await React.act(async () => {
      keyboardLogo.focus();
      keyboardLogo.click();
      await new Promise(resolve => setTimeout(resolve, 40));
    });
    assert.equal(router.state.location.pathname, '/', 'keyboard activation still returns home');
    await React.act(async () => mountedRoot().render(withRouter(React.createElement(WebsiteShell, null, 'Fixture'))));
    await React.act(async () => {await router.navigate({to:"/docs/$", params:{_splat:"installation"}});});
    let titleBottom = 125, copyBottom = 200;
    const headingOffsets: Record<string, number> = {setup:300, usage:900, nested:1100, reference:1800};
    const rect = (top: number, height = 24) => new dom.window.DOMRect(0, top, 720, height);
    const getRect = dom.window.HTMLElement.prototype.getBoundingClientRect;
    dom.window.HTMLElement.prototype.getBoundingClientRect = function () {
      if (this.classList.contains("website-header")) return rect(0,64);
      if (this.matches(".website-guide-intro h1")) return rect(titleBottom-40,40);
      if (this.matches(".website-guide-intro .website-guide-actions")) return rect(copyBottom-32,32);
      if (this.classList.contains("website-guide-article")) return rect(100-window.scrollY,2400);
      if (this.id in headingOffsets) return rect(headingOffsets[this.id]-window.scrollY);
      return getRect.call(this);
    };
    dom.window.HTMLElement.prototype.scrollIntoView = function () {
      if (this.id in headingOffsets) {
        window.scrollY = headingOffsets[this.id]-88;
        window.dispatchEvent(new Event("scroll"));
      }
    };
    const toc = [{id:"setup",label:"Setup",depth:2},{id:"usage",label:"Usage",depth:2},{id:"nested",label:"Nested usage",depth:3},{id:"reference",label:"Reference",depth:2}];
    const guideActions = {
      pageUrl: "/docs/installation",
      markdown: "# Installation",
      markdownUrl: "/docs/installation.md",
      title: "Installation",
      previous: {label: "Introduction", href: "/docs/introduction"},
      next: {label: "UI components", href: "/components/overview"},
    };
    await React.act(async () => mountedRoot().render(withRouter(React.createElement(WebsiteShell, null, React.createElement(GuidePage, {slug:"installation",title:"Installation guide",description:"Install the source.",toc,actions:guideActions}, ...toc.map(item => React.createElement(item.depth===3?"h3":"h2",{key:item.id,id:item.id,style:{scrollMarginTop:"88px"}},item.label)))))));
    const settle = () => React.act(async () => {await new Promise(resolve=>setTimeout(resolve,70));});
    await settle();
    const guide = () => element(document, ".website-guide");
    assert.equal(guide().dataset.compact, "false");
    assert.equal(guide().querySelector(".website-header .web-copy-page-actions"), null);
    assert.equal(guide().querySelector('.website-header nav[aria-label="Page navigation"]'), null);
    assert.equal(guide().querySelectorAll('.website-guide-actions nav[aria-label="Page navigation"] a').length, 2);
    await React.act(async () => {titleBottom=65; window.dispatchEvent(new Event("scroll"));});
    assert.equal(guide().dataset.compact, "false", "a partially visible title remains inline");
    await React.act(async () => {titleBottom=64; window.dispatchEvent(new Event("scroll"));});
    assert.equal(guide().dataset.compact, "true");
    assert.equal(element(guide(), ".website-header .website-component-label").textContent, "Installation guide");
    assert.equal(element(guide(), ".website-header").dataset.docked, "true");
    assert.equal(guide().querySelector(".website-header .web-copy-page-actions"), null, "the copy action has its own reading edge");
    await React.act(async () => {copyBottom=64; window.dispatchEvent(new Event("scroll"));});
    assert.ok(guide().querySelector(".website-header .web-copy-page-actions--compact"), "docked copy joins the desktop reader controls");
    assert.equal(guide().querySelectorAll('.website-header nav[aria-label="Page navigation"] a').length, 2);
    assert.ok(guide().querySelector(".website-guide-actions[inert]"));
    await click("On this page, current Setup");
    assert.equal(element(document, ".ui-table-of-contents__panel .ui-table-of-contents__panel-title").textContent, "On this page");
    assert.equal(document.querySelectorAll(".ui-table-of-contents__panel [role=tab]").length, 0);
    assert.ok(document.querySelector('.ui-table-of-contents__panel a[href="#setup"][aria-current]'));
    const searchToggle=element(document, 'button[aria-label="Search contents"]');
    assert.equal(html(searchToggle.nextElementSibling).getAttribute('aria-label'),'Close On this page');
    await React.act(async()=>searchToggle.click());
    const filterInput=element(document, 'input[aria-label="Filter contents"]');
    assert.equal(document.activeElement,filterInput);
    assert.equal(filterInput.closest('.ui-popover-header'),searchToggle.closest('.ui-popover-header'),'tabs and search share one padded region');
    const setInput=Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype,'value')?.set;
    assert.ok(setInput);
    const filterContents=async (value: string)=>React.act(async()=>{setInput.call(filterInput,value);filterInput.dispatchEvent(new Event('input',{bubbles:true}));});
    await filterContents('  NESTED  ');
    assert.ok(document.querySelector('.ui-table-of-contents__panel a[href="#usage"]'),'matching children keep their parent');
    assert.ok(document.querySelector('.ui-table-of-contents__panel a[href="#nested"]'));
    assert.equal(document.querySelector('.ui-table-of-contents__panel a[href="#setup"]'),null);
    await filterContents('nothing-matches');
    assert.match(element(document, '.ui-table-of-contents__panel [role="status"]').textContent,/No results/);
    await React.act(async()=>searchToggle.click());
    assert.equal(document.querySelector('input[aria-label="Filter contents"]'),null);
    assert.ok(document.querySelector('.ui-table-of-contents__panel a[href="#setup"]'),'hiding search clears its filter');

    await click("Close On this page");
    for (const [scrollY,label] of [[840,"Usage"],[1040,"Nested usage"],[220,"Setup"]] as const) {
      await React.act(async () => {window.scrollY=scrollY; window.dispatchEvent(new Event("scroll"));});
      await settle();
      assert.ok(document.querySelector(`.website-header button[aria-label="On this page, current ${label}"]`), `guide header follows ordinary scroll to ${label}`);
    }
    await click("On this page, current Setup");
    await React.act(async () => element(document, '.ui-table-of-contents__panel a[href="#usage"]').click());
    await settle();
    assert.equal(router.state.location.hash,"usage");
    assert.equal(document.activeElement.id,"usage");
    assert.equal(html(document.getElementById("usage")).getBoundingClientRect().top,88);
    assert.ok(document.querySelector('.website-header button[aria-label="On this page, current Usage"]'));
    await React.act(async () => {window.dispatchEvent(new dom.window.WheelEvent("wheel",{deltaY:200}));window.scrollY=1040; window.dispatchEvent(new Event("scroll"));});
    await settle();
    await click("On this page, current Nested usage");
    assert.ok(document.querySelector('.ui-table-of-contents__panel a[href="#nested"][aria-current]'));
    await click("Close On this page");
    await React.act(async () => {titleBottom=65; copyBottom=140; window.dispatchEvent(new Event("scroll"));});
    assert.equal(guide().dataset.compact, "false", "scrolling back restores the full hero header");
    assert.equal(element(guide(), ".website-header").dataset.docked, undefined);
    await React.act(async () => {mobile=true;for(const listener of mediaListeners.values()) listener();});
    const mobilePageTrigger = () => element(guide(), 'button[aria-label="Browse documentation, current Installation guide"]');
    assert.equal(mobilePageTrigger().textContent, "Installation guide");
    assert.ok(guide().querySelector(".website-header .ui-table-of-contents__trigger"), "mobile readers can open the contents before scrolling");
    const documentMark = guide().querySelector(".website-document-mark");
    assert.ok(documentMark?.querySelector(".gosh-svg"));
    assert.ok(mobilePageTrigger().querySelector('.website-document-mark-slot'));
    await click("Search documentation");
    assert.ok(document.querySelector(".website-command-discovery.ui-command-drawer"), "the guide search opens the shared mobile drawer");
    await closeSearch();
    await React.act(async () => {titleBottom=64;copyBottom=64;window.dispatchEvent(new Event("scroll"));});
    assert.equal(guide().querySelector(".website-header-actions button[aria-label='Open navigation']"), null, "the docked guide uses the Gosh and title trigger");
    assert.ok(guide().querySelector(".website-document-mark") === documentMark, "Gosh stays mounted when the guide docks");
    assert.ok(guide().querySelector('button[aria-label="Browse documentation, current Installation guide"] .website-document-mark-slot'));
    assert.equal(guide().querySelectorAll(".website-header .website-component-label").length, 1);
    assert.equal(element(guide(), ".website-header .website-component-label").textContent, "Installation guide");
    const mobileActions = element(guide(), '.website-header-actions [aria-label="Search and document actions"]');
    assert.ok(mobileActions.querySelector('svg.lucide-ellipsis-vertical'), 'the sticky guide uses the split Search control with an ellipsis');
    assert.equal(mobileActions.querySelector('[aria-label="Copy page"]'),null,'mobile guide Copy is an action in the menu');
    assert.ok(guide().querySelector('.website-guide-intro .web-copy-page-actions'),'guide Copy remains in the introduction');
    assert.equal(element(guide(), '.website-guide-intro [aria-label="Copy page"]').textContent,'Copy');
    await click("On this page, current Nested usage");
    const contentsPanel = document.querySelector('.ui-table-of-contents__panel');
    assert.ok(contentsPanel, "the mobile contents use Drawer");
    const contentsBackdrop = html(contentsPanel.closest('.ui-drawer-portal')).querySelector('.ui-backdrop[data-open]');
    assert.ok(contentsBackdrop, "the mobile contents Drawer has a rendered scrim");
    const sectionTrigger = element(guide(), ".ui-table-of-contents__trigger");
    assert.equal(sectionTrigger.dataset.variant, "text");
    assert.equal(sectionTrigger.getAttribute("aria-expanded"), "true");
    const surfaceStyles = document.createElement("style");
    surfaceStyles.textContent = ["src/components/ui/button.css", "src/components/ui/drawer.css", "src/components/ui/overlay-regions.css", "src/components/ui/table-of-contents.css"]
      .map(path => readFileSync(path, "utf8")).join("\n");
    document.head.append(surfaceStyles);
    const drawerStyle = getComputedStyle(contentsPanel);
    assert.equal(drawerStyle.boxShadow, "var(--shadow)");
    assert.ok(["", "none"].includes(drawerStyle.borderTopStyle), "the contents drawer uses the edge in its shadow");
    const toolbar = element(contentsPanel, ".ui-table-of-contents__toolbar");
    assert.equal(getComputedStyle(toolbar).display, "flex", "the title and contents controls use a single row");
    assert.equal(Number.parseFloat(getComputedStyle(sectionTrigger).paddingLeft), 0);
    assert.equal(Number.parseFloat(getComputedStyle(sectionTrigger).paddingRight), 0);
    assert.equal(getComputedStyle(sectionTrigger).textDecorationLine, "underline");
    await click("Close On this page");
    assert.equal(sectionTrigger.getAttribute("aria-expanded"), "false");
    await click("Browse documentation, current Installation guide");
    const pageTrigger = element(guide(), 'button[aria-label="Browse documentation, current Installation guide"]');
    assert.equal(pageTrigger.dataset.variant, "text");
    assert.equal(pageTrigger.getAttribute("aria-expanded"), "true");
    assert.equal(getComputedStyle(pageTrigger).textDecorationLine, "underline");
    surfaceStyles.remove();
    const guideDrawerSearch = element(document, '.website-sidebar--mobile .website-sidebar-search');
    assert.equal(element(html(guideDrawerSearch.nextElementSibling), 'a[href="/"]').textContent, 'Home');
    await click("Close navigation");
    await React.act(async () => {titleBottom=65;window.dispatchEvent(new Event("scroll"));});
    assert.ok(guide().querySelector(".website-document-mark") === documentMark, "Gosh stays mounted when the guide undocks");
    assert.ok(mobilePageTrigger().querySelector('.website-document-mark-slot'));
    await React.act(async () => mountedRoot().render(withRouter(React.createElement(WebsiteShell, null, React.createElement(MobileGallery)))));
    for (const slug of ["date-input", "date-picker"]) {
      const tile = element(document, `[data-component="${slug}"]`);
      assert.ok(element(tile, ".website-tile-demo").hasAttribute("inert"), "date thumbnails cannot open overlays while the page scrolls");
      assert.equal(element(tile, ".website-tile-link").closest("[inert]"), null, "the component page link stays available");
    }
    await settle();
    const calendar = element(document, '[data-component="calendar"] .ui-calendar');
    assert.equal(calendar.dataset.view, "agenda");
    assert.equal(calendar.querySelectorAll(".ui-calendar__event").length, 2);
    assert.equal(calendar.querySelector(".ui-calendar__timeline-scroll"), null);
    const postcard = element(document, '[data-component="postcard"] .ui-postcard-root');
    await React.act(async () => element(postcard, ".ui-postcard-front").click());
    assert.equal(postcard.dataset.face, "back");
    const readMore = element(postcard, ".ui-postcard-toggle");
    await React.act(async () => readMore.click());
    assert.equal(readMore.getAttribute("aria-expanded"), "true");
    const letter = element(postcard, ".ui-postcard-message");
    assert.equal(readMore.getAttribute("aria-controls"), letter.id);
    assert.equal(letter.tabIndex, 0);
    await React.act(async () => letter.click());
    assert.equal(postcard.dataset.face, "back", "interaction with the expanded letter keeps the back visible");
    await React.act(async () => {mobile=false; for(const listener of mediaListeners.values()) listener();});
    assert.equal(document.querySelectorAll(".website-tile-demo[inert]").length, 0, "desktop thumbnails remain interactive");
    dom.window.HTMLElement.prototype.getBoundingClientRect = getRect;
    await React.act(async () => mountedRoot().render(withRouter(React.createElement(NotFoundPage))));
    assert.equal(element(document, '.website-not-found h1').textContent, '404');
    assert.equal(document.querySelectorAll('.website-not-found .brand-mascot[data-character="gosh"]').length, 1);
    assert.equal(element(document, '.website-not-found .ui-empty-state-title').textContent, 'A little lost?');
    const home = element(document, '.website-not-found a');
    assert.equal(home.getAttribute('href'), '/');
    const recoverySearch = [...document.querySelectorAll('.website-not-found button')].find(button => button.textContent === 'Search Ghost UI');
    assert.ok(recoverySearch instanceof HTMLElement);
    await React.act(async () => recoverySearch.click());
    assert.ok(document.querySelector('input[aria-label="Search docs and components"]'), '404 recovery opens the real search command');
    assert.match(element(document, '[aria-label="Search results"]').textContent, /Button/);
    await React.act(async () => mountedRoot().unmount());
    root = undefined;
  } finally {
    if (root) root.unmount();
    dom.window.close();
    for (const [key, descriptor] of prior) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    }
    rmSync(directory, { recursive: true, force: true });
    if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousNodeEnv;
  }
});
