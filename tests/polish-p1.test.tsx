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

import * as React from "react";
const { renderToStaticMarkup } = require("react-dom/server") as typeof import("react-dom/server");
const { CodeBlock } = require("../apps/web/src/docs/CodeBlock") as typeof import("../apps/web/src/docs/CodeBlock");
const { Snippet } = require("../apps/web/src/docs/Snippet") as typeof import("../apps/web/src/docs/Snippet");
const { Structure } = require("../apps/web/src/docs/Structure") as typeof import("../apps/web/src/docs/Structure");

test("canonical buttons clear touch press feedback on release or scroll cancellation", async () => {
  const { createRoot } = require("react-dom/client") as typeof import("react-dom/client");
  const { Button, IconButton } = await import("../src/components/ui/button");
  const host = document.body.appendChild(document.createElement("div"));
  const root = createRoot(host);
  const pointer = (target: EventTarget, type: string, pointerId = 1) => target.dispatchEvent(
    Object.assign(new dom.window.Event(type, { bubbles: true, cancelable: true }), {
      pointerType: "touch", isPrimary: pointerId === 1, pointerId,
    }),
  );

  try {
    let receivedPress = false;
    await React.act(async () => root.render(<>
      <Button onPointerDown={() => { receivedPress = true; }}>Press</Button>
      <IconButton aria-label="Star" icon={<span>★</span>} />
    </>));
    const [button, iconButton] = host.querySelectorAll("button");
    pointer(button, "pointerdown");
    assert.equal(receivedPress, true, "callers keep their pointer handler");
    assert.ok(button.hasAttribute("data-touch-pressed"));
    pointer(document.body, "pointerup", 2);
    assert.ok(button.hasAttribute("data-touch-pressed"), "another pointer cannot end the press");
    pointer(document.body, "pointercancel");
    assert.equal(button.hasAttribute("data-touch-pressed"), false);

    pointer(iconButton, "pointerdown");
    assert.ok(iconButton.hasAttribute("data-touch-pressed"));
    pointer(document.body, "pointerup");
    assert.equal(iconButton.hasAttribute("data-touch-pressed"), false);
  } finally {
    await React.act(async () => root.unmount());
    host.remove();
  }
});

function ssr(node: React.ReactElement): HTMLElement {
  const root = document.createElement("div");
  root.innerHTML = renderToStaticMarkup(node);
  return root;
}

const css = readFileSync("apps/web/src/web.css", "utf8");

function gateBlock(): string {
  const at = css.indexOf("@media (hover: hover) and (pointer: fine)");
  assert.ok(at > 0, "hover gate exists");
  return css.slice(at);
}

function coarseBlock(): string {
  const at = css.lastIndexOf("@media (pointer: coarse)");
  assert.ok(at > 0, "coarse block exists");
  return css.slice(at);
}

// --- HIGH 3: hover gating ---

test("p1: hover-only treatments live inside the hover gate", () => {
  const gate = gateBlock();
  for (const hook of [
    ".web-sidebar nav a:hover",
    ".web-home-link:hover",
    ".web-group > summary:hover",
    ".web-pagehead-crumb a:hover",
    ".web-card:hover .web-card-link svg",
  ]) {
    assert.ok(gate.includes(hook), `${hook} is hover-gated`);
  }
  const head = css.slice(0, css.indexOf("@media (hover: hover) and (pointer: fine)"));
  for (const hook of [
    ".web-sidebar nav a:hover",
    ".web-home-link:hover",
    ".web-group > summary:hover",
    ".web-pagehead-crumb a:hover",
    ".web-card:hover",
  ]) {
    assert.ok(!head.includes(hook), `${hook} has no raw hover rule outside the gate`);
  }
});

// --- HIGH 2: coarse 44px targets ---

test("p1: site navigation keeps its touch layout without resizing library controls", () => {
  const coarse = coarseBlock();
  for (const hook of [
    ".web-mobile-menu a",
    ".web-mobile-menu summary",
    ".web-search-field",
    '.web-search-field input[type="search"]',
  ]) {
    assert.ok(coarse.includes(hook), `coarse covers ${hook}`);
  }
  assert.match(coarse, /min-height:\s*44px/, "coarse minimum is 44px");
  assert.doesNotMatch(coarse, /\.ui-(?:icon-button|button|tabs-tab)/);
});

// --- HIGH 4: theme suppression ---

test("p1: theme toggle suppresses transitions around the flip", () => {
  const tsx = readFileSync("apps/web/src/routes/__root.tsx", "utf8");
  assert.match(tsx, /data-web-theme-flip/, "toggle sets a no-transition flag");
  assert.match(tsx, /requestAnimationFrame/, "flag drops on the next frame");
  assert.match(tsx, /offsetWidth|offsetHeight/, "a reflow is forced between set and release");
  assert.match(css, /\[data-web-theme-flip\]/, "css kills transitions under the flag");
  assert.match(css, /transition:\s*none !important/, "suppression wins over component transitions");
});

// --- HIGH 1: focus-visible ---

test("p1: navigation summaries keep a focus-visible ring; prose outline is mouse-only", () => {
  assert.match(css, /\.web-group > summary[\s\S]{0,200}:focus-visible/, "group summary keeps the ring");
  assert.match(css, /\.web-prose > section:focus:not\(:focus-visible\)/, "prose outline:none applies to mouse only");
  assert.match(css, /outline:\s*2px solid var\(--ring\)/, "ring treatment stays the shared 2px token ring");
  assert.match(readFileSync("apps/web/src/routes/__root.tsx", "utf8"), /aria-label="Search docs and components"/, "shell search remains a named IconButton");
});

// --- HIGH 5: Toc keyboard scroll ---

test("p1: toc keyboard activation jumps instantly, pointer keeps smooth", () => {
  const tsx = readFileSync("apps/web/src/docs/TableOfContents.tsx", "utf8");
  assert.match(tsx, /event\.detail === 0/, "keyboard activation is detected");
  assert.match(tsx, /behavior:\s*keyboard \|\| reduceMotion \? "auto" : "smooth"/, "keyboard jumps, pointer glides");
});

// --- Global hygiene: no transition:all, no scale(0) ---

test("p1: no transition-all and no scale(0) anywhere in the app css", () => {
  assert.doesNotMatch(css, /transition:\s*all\b/, "no transition: all");
  assert.doesNotMatch(css, /scale\(0\)/, "no scale(0)");
});

// --- Item 10: card images ---

test("p1: card images carry a hairline; cards keep one structural treatment", () => {
  assert.match(css, /\.web-card-body img/, "card-image rule exists");
  assert.match(css, /outline:\s*1px solid oklch\(0 0 0 \/ 0\.1\)/, "image hairline uses the exact overlay");
  assert.match(css, /outline-offset:\s*-1px/, "hairline sits inside the image");
  assert.doesNotMatch(css, /\.web-card-body:hover/, "dead card-body hover rule is deleted");
});

// --- Items 7+8: copy crossfade markup + press ---

test("p1: docs masters use canonical Snippet copy and TreeView structure controls", () => {
  for (const [name, node] of [
    ["codeblock", <CodeBlock code={"a\nb"} />],
    ["snippet", <Snippet value="npm i ghost" />],
  ] as const) {
    const root = ssr(node);
    const copy = root.querySelector('button[aria-label="Copy"]');
    assert.ok(copy, `${name} renders the canonical Snippet copy control`);
    assert.equal(copy?.getAttribute("data-slot"), "icon-button", `${name} copy uses the canonical IconButton owner`);
  }
  const structure = ssr(<Structure value="a\nb" />);
  assert.ok(structure.querySelector(".ui-tree-view"), "structure uses the canonical TreeView owner");
  assert.equal(structure.querySelector('button[aria-label="Copy"]'), null, "structure does not duplicate Snippet copy UI");
  assert.match(readFileSync("src/components/ui/snippet.tsx", "utf8"), /copyControl/);
  assert.match(readFileSync("src/components/ui/snippet.css", "utf8"), /\.ui-snippet-copy/);
});

// --- Item 6: motion demo on transform ---

test("p1: current theme example inherits canonical Button motion", () => {
  const mdx = readFileSync("apps/web/content/docs/primitives.mdx", "utf8");
  const ThemeExample = require("../apps/web/src/docs/theme-example").default;
  const example = ssr(<ThemeExample />);
  assert.match(mdx, /<ThemeExample\s*\/>/, "documentation renders the current example");
  const actions = [...example.querySelectorAll("button.theme-reference__action")];
  assert.equal(actions.length, 1, "the theme card has one primary action");
  assert.equal(actions[0].textContent, "Action");
  assert.ok(actions[0].classList.contains("ui-button"), "the primary action uses the canonical Button owner");
  const buttonCss = readFileSync("src/components/ui/button.css", "utf8");
  const transition = buttonCss.match(/\.ui-button\s*\{[^}]*transition:\s*([^;]+);/s)?.[1];
  assert.ok(transition?.includes("var(--motion-standard)"));
  assert.doesNotMatch(transition!, /(?:^|,)\s*(?:width|height|all)\b/, "shared motion does not animate layout dimensions");
});

// --- Item 14: icon strokes and crumb nudge ---

test("p1: shell search, shared glyph strokes and crumb details stay canonical", () => {
  const search = readFileSync("apps/web/src/routes/__root.tsx", "utf8");
  assert.match(search, /<IconButton[^>]*aria-label="Search docs and components"/, "shell search uses the canonical IconButton");
  assert.match(search, /<Search size=\{16\}/, "shell search keeps the compact icon size");
  const buttons = readFileSync("src/components/ui/button.css", "utf8");
  assert.match(buttons, /stroke-width:\s*var\(--icon-stroke\)/, "button glyphs use the shared stroke owner");
  assert.match(readFileSync("design-system/tokens.css", "utf8"), /--icon-stroke:\s*1\.5;/);
  assert.match(css, /\.web-pagehead-crumb li \+ li::before[\s\S]{0,160}translateY\(-0\.5px\)/, "separator nudges optically");
  assert.match(css, /\.web-mark path[\s\S]{0,80}stroke-width:\s*1\.5/, "brand mark resolves to one optical stroke");
});

// --- KEPT: long token + chevron ---

test("p1 kept: staged long motion and chevron rotation stay pinned", () => {
  const tokens = readFileSync("design-system/tokens.css", "utf8");
  assert.match(tokens, /--motion-long:\s*320ms;/, "long 320ms stays spec-pinned");
  assert.match(css, /\.web-group > summary::after[\s\S]{0,200}transition:\s*transform 0\.15s/, "chevron keeps its 150ms rotation");
});
