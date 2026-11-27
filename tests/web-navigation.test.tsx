import test, { after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/", pretendToBeVisual: true });
for (const key of ["window", "document", "HTMLElement", "Element", "Node", "Event", "MouseEvent", "KeyboardEvent", "MutationObserver", "getComputedStyle", "navigator"]) {
  Object.defineProperty(globalThis, key, { value: (dom.window as any)[key], configurable: true, writable: true });
}
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
after(() => dom.window.close());
import type * as React from "react";
const { renderToStaticMarkup } = require("react-dom/server") as typeof import("react-dom/server");
const { PageHeader } = require("../apps/web/src/docs/PageHeader") as typeof import("../apps/web/src/docs/PageHeader");
const inventory = require("../apps/web/src/inventory") as typeof import("../apps/web/src/inventory");

function render(node: React.ReactElement): HTMLElement {
  const root = document.createElement("div");
  root.innerHTML = renderToStaticMarkup(node);
  return root;
}

function readWeb(path: string): string {
  return readFileSync(`apps/web/src/${path}`, "utf8");
}

test("navigation preserves every route across general, design and library sections", () => {
  const grouped = inventory.DOC_GROUPS.flatMap(group => group.entries.map(entry => entry.slug));
  assert.equal(new Set(grouped).size, grouped.length, "documentation groups contain no duplicate routes");
  const guides = inventory.LIBRARIES.flatMap(library => library.guides.map(guide => guide.slug));
  const all = [...new Set(["libraries", ...grouped, ...guides, ...inventory.LIBRARIES.map(library => library.overview)])];
  assert.equal(new Set(inventory.DOCS.map(entry => entry.slug)).size, inventory.DOCS.length, "canonical docs have unique routes");
  assert.deepEqual(all.sort(), inventory.DOCS.map(entry => entry.slug).sort(), "every docs route appears in a current group or library");
  for (const library of inventory.LIBRARIES) {
    assert.equal(new Set(library.guides.map(guide => guide.slug)).size, library.guides.length, "each library contains no duplicate guides");
    assert.ok(inventory.DOC_BY_SLUG[library.overview]);
    for (const slug of library.components) assert.ok(inventory.COMPONENT_BY_SLUG[slug], slug);
  }
  const visible = inventory.SIDEBAR_COMPONENT_SECTIONS.flatMap(section => section.entries.map(entry => entry.slug));
  assert.equal(new Set(visible).size, visible.length, "component appears once in navigation");
  assert.deepEqual([...visible].sort(), Object.keys(inventory.COMPONENT_BY_SLUG).sort(), "all components remain discoverable");
});

test("component taxonomy keeps unique groups and all canonical component routes", () => {
  const sections = inventory.SIDEBAR_COMPONENT_SECTIONS;
  assert.equal(new Set(sections.map((section) => section.id)).size, sections.length);
  const entries = sections.flatMap((section) => section.entries.map((entry) => entry.slug));
  assert.equal(new Set(entries).size, entries.length);
  assert.deepEqual(entries.sort(), Object.keys(inventory.COMPONENT_BY_SLUG).sort());
  assert.ok(!inventory.COMPONENT_BY_SLUG["typeset"], "Typeset stays a docs page, not a component tile");
  assert.equal(inventory.COMPONENT_BY_SLUG["link"]?.label, "Link", "Link has its own semantic component entry");
  assert.ok(!inventory.COMPONENT_BY_SLUG["primitives"], "The mixed component entry is retired; the separate theme guide stays in Docs");
  assert.ok(!inventory.COMPONENT_BY_SLUG["blocks"], "Blocks stays a docs page, not a component tile");
});

test("PageHeader renders one breadcrumb landmark, one h1, one description", () => {
  const root = render(
    <PageHeader
      crumbs={[
        <a href="/">Gallery</a>,
        <span>Docs</span>,
        <span aria-current="page">Typeset</span>,
      ]}
      title="Typeset"
      description="Type roles for the website."
      actions={<button type="button">Act</button>}
    />,
  );
  const navs = root.querySelectorAll('nav[aria-label="Breadcrumb"]');
  assert.equal(navs.length, 1, "exactly one breadcrumb landmark");
  assert.equal(navs[0].querySelectorAll("ol").length, 1);
  assert.equal(navs[0].querySelectorAll("li").length, 3);
  assert.equal(root.querySelectorAll("h1").length, 1, "exactly one h1");
  assert.equal(root.querySelector("h1")?.textContent, "Typeset");
  assert.equal(root.querySelectorAll(".web-pagehead-desc").length, 1, "exactly one description");
  assert.equal(root.querySelector('[aria-current="page"]')?.textContent, "Typeset");
  assert.ok(!root.textContent?.includes("Library source"), "source provenance stays out of public copy");
  assert.ok(root.querySelector("button"), "actions slot renders");
});

test("PageHeader omits empty description and keeps crumb order", () => {
  const root = render(
    <PageHeader crumbs={[<a href="/">Gallery</a>, <span aria-current="page">Button</span>]} title="Button" />,
  );
  assert.equal(root.querySelector(".web-pagehead-desc"), null, "no empty description element");
  const items = [...root.querySelectorAll("nav ol li")].map((li) => li.textContent);
  assert.deepEqual(items, ["Gallery", "Button"]);
});

test("DocsSearch derives current groups and exposes active route leaves", () => {
  const tsx = readWeb("docs/DocsSearch.tsx");
  assert.match(tsx, /DOC_GROUPS/, "docs groups come from the inventory");
  assert.match(tsx, /COMPONENT_SECTIONS/, "component groups come from the inventory");
  assert.match(tsx, /label="Libraries"/);
  assert.match(tsx, /label="AI Elements"/);
  assert.match(tsx, /label="UI Components"/);
  assert.ok(
    (tsx.match(/activeProps=\{\{\s*"aria-current"\s*:\s*"page"\s*\}\}/g) ?? []).length >= 4,
    "exact route leaves expose aria-current",
  );
  assert.match(tsx, /useRouterState/, "active route is read from the router");
  assert.match(tsx, /active \|\| defaultOpen/, "active ancestors open from the current route");
});

test("DocsSearch navigation contract: canonical groups, active leaves, no retired search state", () => {
  const tsx = readWeb("docs/DocsSearch.tsx");
  assert.match(tsx, /DOC_GROUPS/, "docs groups come from the inventory");
  assert.match(tsx, /COMPONENT_SECTIONS/, "component groups come from the inventory");
  assert.match(tsx, /activeProps=\{\{\s*"aria-current"\s*:\s*"page"\s*\}\}/, "leaves expose the current route");
  assert.match(tsx, /\{entry\.label\}/, "component labels come from the canonical inventory");
  assert.match(tsx, /COMPONENT_BY_SLUG\[a\]\?\.label/, "library component labels use the same inventory");
  assert.doesNotMatch(tsx, /SEARCH_DEBOUNCE_MS|setApiHits|handleOpenChange/, "search-query state remains outside the sidebar tree");
});

test("docs and component routes render through their shared page owners", () => {
  const docs = readWeb("routes/docs.$.tsx");
  assert.match(docs, /GuidePage/, "docs route uses the shared guide page");
  assert.doesNotMatch(docs, /<h1>/, "docs route keeps no route-specific page heading");
  const components = readWeb("routes/components.$slug.tsx");
  assert.match(components, /ComponentWorkspace/, "component route uses its shared workspace");
  assert.doesNotMatch(components, /<h1>/, "component route keeps no route-specific page heading");
  assert.match(readWeb("website/GuidePage.tsx"), /WebsiteHeader|DocHeading/, "the guide page uses shared website heading owners");
  assert.match(readWeb("website/ComponentWorkspace.tsx"), /WebsiteHeader|DocHeading/, "the component workspace owns its shared page chrome");
});

test("no public /design/system alias; sitemap stays canonical flat; unknown routes 404", () => {
  for (const path of [
    "inventory.ts",
    "docs/DocsSearch.tsx",
    "docs/PageHeader.tsx",
    "routes/docs.$.tsx",
    "routes/components.$slug.tsx",
    "routes/sitemap[.]xml.ts",
  ]) {
    if (path !== "routes/docs.$.tsx") assert.doesNotMatch(readWeb(path), /\/design\/system/, `${path} adds no docs alias`);
  }
  assert.match(readWeb("routes/design.system.tsx"), /name: "robots"[\s\S]*content: "noindex, nofollow"/, "the internal token view is not a public docs alias");
  const sitemap = readWeb("routes/sitemap[.]xml.ts");
  assert.match(sitemap, /publicPages\.map\(page => page\.path\)/, "sitemap derives canonical public URLs");
  assert.doesNotMatch(sitemap, /design\/system/, "sitemap excludes the noindex token view");
  const splat = readWeb("routes/$.tsx");
  assert.match(splat, /throw notFound\(\)/, "non-legacy unknown paths still 404");
  const docsRoute = readWeb("routes/docs.$.tsx");
  assert.match(docsRoute, /if \(!Object\.hasOwn\(DOC_BY_SLUG, slug\)\)/, "unknown doc slugs still 404");
  const compRoute = readWeb("routes/components.$slug.tsx");
  assert.match(compRoute, /if \(!Object\.hasOwn\(COMPONENT_BY_SLUG, params\.slug\)\)/, "unknown component slugs still 404");
});

test("web.css B1 slice: disclosure, aria-current, header; token-only styles", () => {
  const css = readWeb("web.css");
  const slice = css.slice(css.indexOf("B1 navigation"));
  assert.ok(slice.length > 0, "B1 slice marker exists");
  assert.match(slice, /\.web-pagehead/, "header styles exist");
  assert.match(slice, /\.web-pagehead-crumb/, "breadcrumb styles exist");
  assert.match(slice, /\.web-group-nested/, "nested disclosure styles exist");
  assert.match(slice, /a\[aria-current="page"\]/, "active-leaf state is styled");
  const activeStyle = slice.match(/\.web-sidebar nav a\[aria-current="page"\],[\s\S]*?\{([^}]+)\}/)?.[1] ?? "";
  assert.match(activeStyle, /font-weight: 400/, "active labels keep regular weight");
  assert.match(activeStyle, /text-decoration: underline/, "active state has a persistent non-color cue");
  assert.match(slice, /:focus-visible/, "keyboard focus stays visible");
  assert.match(slice, /pointer: coarse/, "coarse-pointer targets covered");
  assert.match(slice, /min-height: 44px/, "44px coarse targets");
  assert.doesNotMatch(slice, /#(?:[0-9a-f]{3,8})\b|rgba?\(|oklch\(/i, "B1 styles are token-only (no literal colors)");
  assert.doesNotMatch(slice, /font-bold|font-weight:\s*(bold|[7-9]\d\d)/, "no bold weight jumps");
});
