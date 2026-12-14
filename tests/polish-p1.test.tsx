import test, { after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/", pretendToBeVisual: true });
for (const key of ["window", "document", "HTMLElement", "Element", "Node", "Event", "MouseEvent", "KeyboardEvent", "MutationObserver", "getComputedStyle", "navigator", "requestAnimationFrame", "cancelAnimationFrame"]) {
  Object.defineProperty(globalThis, key, { value: (dom.window as any)[key], configurable: true, writable: true });
}
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
Object.defineProperty(dom.window, "matchMedia", { value: (media: string) => ({ media, matches: false, addEventListener() {}, removeEventListener() {} }) });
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

test("postcard swipes flip once and preserve scrolling, controls and controlled state", async () => {
  const { createRoot } = require("react-dom/client") as typeof import("react-dom/client");
  const { Postcard } = await import("../src/components/ui/postcard");
  const host = document.body.appendChild(document.createElement("div"));
  const root = createRoot(host);
  const changes: string[] = [];
  let preventMove = false;
  const render = async (props: Partial<React.ComponentProps<typeof Postcard.Root>> = {}) => {
    await React.act(async () => root.render(<Postcard.Root onFaceChange={face => changes.push(face)}
      onPointerMove={event => { if (preventMove) event.preventDefault(); }} {...props}>
      <Postcard.Front><span>Cover</span><button>Action</button></Postcard.Front>
      <Postcard.Back><span>Letter</span><div className="ui-postcard-message" tabIndex={0}>Scrollable letter</div></Postcard.Back>
    </Postcard.Root>));
    const card = host.querySelector<HTMLElement>(".ui-postcard-root")!;
    card.setPointerCapture = () => {};
    return card;
  };
  const pointer = async (target: Element, type: string, x: number, y = 0, extra = {}, time = 100) => {
    const event = Object.assign(new dom.window.Event(type, { bubbles: true, cancelable: true }), {
      pointerId: 1, pointerType: "touch", isPrimary: true, button: 0, clientX: x, clientY: y, ...extra,
    });
    Object.defineProperty(event, "timeStamp", { value: time });
    await React.act(async () => target.dispatchEvent(event));
  };
  const swipe = async (target: Element, dx: number, dy = 0) => {
    await pointer(target, "pointerdown", 100, 100);
    await pointer(target, "pointermove", 100 + dx, 100 + dy);
    await pointer(target, "pointerup", 100 + dx, 100 + dy);
  };
  try {
    const card = await render();
    const front = card.querySelector(".ui-postcard-front")!;
    const back = card.querySelector(".ui-postcard-back")!;
    await pointer(front, "pointerdown", 100, 100);
    assert.equal(card.dataset.paused, "true", "playback pauses while a gesture is active");
    await pointer(front, "pointermove", 20, 100);
    await pointer(front, "pointerup", 20, 100);
    assert.equal(card.dataset.face, "back");
    assert.equal(card.hasAttribute("data-paused"), false);
    await React.act(async () => front.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 })));
    assert.equal(card.dataset.face, "back", "the swipe's compatibility click cannot flip again");
    await swipe(back, 80);
    assert.equal(card.dataset.face, "front");
    await pointer(front, "pointerdown", 100, 100, {}, 100);
    await pointer(front, "pointermove", 80, 100, {}, 120);
    await pointer(front, "pointerup", 80, 100, {}, 125);
    assert.equal(card.dataset.face, "back", "a short fast flick flips");
    await swipe(back, 80);
    await pointer(front, "pointerdown", 100, 100, {}, 100);
    await pointer(front, "pointermove", 80, 100, {}, 400);
    await pointer(front, "pointerup", 80, 100, {}, 500);
    assert.equal(card.dataset.face, "front", "a short slow drag does not flip");
    const baseline = changes.length;
    await swipe(front, 5);
    await swipe(front, 15, 80);
    await swipe(front.querySelector("button")!, -80);
    await pointer(front, "pointerdown", 100);
    await pointer(front, "pointermove", 0);
    await pointer(front, "pointercancel", 0);
    await pointer(front, "pointerup", 0);
    await pointer(front, "pointerdown", 100);
    await pointer(front, "pointermove", 0);
    await pointer(front, "lostpointercapture", 0);
    await pointer(front, "pointerup", 0);
    await pointer(front, "pointerdown", 100);
    await pointer(front, "pointerout", 100);
    assert.equal(card.hasAttribute("data-paused"), false, "leaving before capture releases playback");
    await pointer(front, "pointerdown", 100);
    await pointer(front, "pointerdown", 100, 0, { pointerId: 2, isPrimary: false });
    await pointer(front, "pointermove", 0);
    await pointer(front, "pointerup", 0);
    preventMove = true;
    await swipe(front, -80);
    preventMove = false;
    assert.equal(changes.length, baseline, "small, vertical, nested, cancelled, multitouch and prevented gestures do not flip");
    await render({ activeFace: "back" });
    await swipe(back.querySelector(".ui-postcard-message")!, -80);
    assert.equal(changes.length, baseline, "expanded letter keeps its gestures");
    await swipe(back, -80);
    assert.equal(changes.at(-1), "front");
    assert.equal(card.dataset.face, "back", "controlled face remains caller-owned");
    await render();
    await React.act(async () => card.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })));
    assert.equal(card.dataset.face, "back", "keyboard flipping still works");
    await render({ interactive: false });
    const beforeDisabled = changes.length;
    await swipe(front, -80);
    assert.equal(changes.length, beforeDisabled);
    await React.act(async () => root.render(<Postcard.Root><Postcard.Front>Only face</Postcard.Front></Postcard.Root>));
    assert.equal(host.querySelector("[data-swipe]"), null, "single face does not claim swipes");
  } finally {
    await React.act(async () => root.unmount());
    host.remove();
  }
});

test("installation tabs share lowercase labels", async () => {
  const { installSources } = await import("../apps/web/src/docs/install-sources");
  assert.deepEqual(installSources("https://ghost-ui.com").map(source => source.label), ["ai prompt", "npm", "pnpm", "bun", "yarn"]);
});

test("canonical carousel swipes navigate on both axes without taking cross-axis scrolling", async () => {
  const { createRoot } = require("react-dom/client") as typeof import("react-dom/client");
  const { Carousel } = await import("../src/components/ui/carousel");
  const proto = dom.window.HTMLElement.prototype;
  const names = ["offsetWidth", "offsetHeight", "offsetLeft", "offsetTop", "offsetParent"] as const;
  const descriptors = names.map(name => Object.getOwnPropertyDescriptor(proto, name)!);
  let vertical = false;
  const index = (element: HTMLElement) => element.classList.contains("ui-carousel__item") ? Array.from(element.parentElement!.children).indexOf(element) : 0;
  Object.defineProperties(proto, {
    offsetWidth: { configurable: true, get() { return 400; } },
    offsetHeight: { configurable: true, get() { return 400; } },
    offsetLeft: { configurable: true, get(this: HTMLElement) { return vertical ? 0 : index(this) * 400; } },
    offsetTop: { configurable: true, get(this: HTMLElement) { return vertical ? index(this) * 400 : 0; } },
    offsetParent: { configurable: true, get() { return document.body; } },
  });
  const previousObserver = (globalThis as any).IntersectionObserver;
  (globalThis as any).IntersectionObserver = class { observe() {} disconnect() {} };
  const host = document.body.appendChild(document.createElement("div"));
  const root = createRoot(host);
  const touch = async (target: Element, type: string, x: number, y: number) => {
    await React.act(async () => target.dispatchEvent(Object.assign(new dom.window.Event(type, { bubbles: true, cancelable: true }), {
      touches: [{ clientX: x, clientY: y }], changedTouches: [{ clientX: x, clientY: y }],
    })));
  };
  try {
    for (const orientation of ["horizontal", "vertical"] as const) {
      vertical = orientation === "vertical";
      await React.act(async () => root.render(<Carousel.Root key={orientation} orientation={orientation} opts={{ watchResize: false, watchSlides: false, duration: 0 }}>
        <Carousel.Content>{[0, 1, 2].map(item => <Carousel.Item key={item} style={{ marginRight: 0, marginBottom: 0 }}>Slide {item}</Carousel.Item>)}</Carousel.Content>
        <Carousel.Count /><Carousel.Previous /><Carousel.Next />
      </Carousel.Root>));
      const viewport = host.querySelector(".ui-carousel__viewport")!;
      const count = () => host.querySelector(".ui-carousel__count")!.textContent;
      assert.equal(count(), "1 / 3");
      await touch(viewport, "touchstart", 300, 300);
      await touch(viewport, "touchmove", vertical ? 300 : 40, vertical ? 40 : 300);
      await touch(viewport, "touchend", vertical ? 300 : 40, vertical ? 40 : 300);
      assert.equal(count(), "2 / 3", orientation + " swipe advances a slide");
      await touch(viewport, "touchstart", 40, 40);
      await touch(viewport, "touchmove", vertical ? 40 : 300, vertical ? 300 : 40);
      await touch(viewport, "touchend", vertical ? 40 : 300, vertical ? 300 : 40);
      assert.equal(count(), "1 / 3", "reverse swipe returns to the previous slide");
      await touch(viewport, "touchstart", 300, 300);
      await touch(viewport, "touchmove", vertical ? 40 : 300, vertical ? 300 : 40);
      await touch(viewport, "touchend", vertical ? 40 : 300, vertical ? 300 : 40);
      assert.equal(count(), "1 / 3", "cross-axis movement stays with page scrolling");
    }
  } finally {
    await React.act(async () => root.unmount());
    host.remove();
    names.forEach((name, i) => Object.defineProperty(proto, name, descriptors[i]));
    (globalThis as any).IntersectionObserver = previousObserver;
  }
});

test("Switch tracks keyboard input independently of focus-visible and preserves caller handlers", async () => {
  const { createRoot } = require("react-dom/client") as typeof import("react-dom/client");
  const { Switch } = await import("../src/components/ui/switch");
  const host = document.body.appendChild(document.createElement("div"));
  const root = createRoot(host);
  const ref = React.createRef<HTMLElement>();
  let keys = 0, pointers = 0;
  let prevent = false;
  try {
    await React.act(async () => root.render(<Switch.Root ref={ref} aria-label="Notifications"
      onKeyDownCapture={event => { keys++; if (prevent) event.preventDefault(); }}
      onPointerDownCapture={event => { pointers++; if (prevent) event.preventDefault(); }}><Switch.Thumb /></Switch.Root>));
    const toggle = host.querySelector<HTMLElement>('[role="switch"]')!;
    assert.equal(ref.current, toggle);
    await React.act(async () => toggle.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true })));
    assert.ok(toggle.hasAttribute("data-keyboard"));
    assert.equal(keys, 1);
    await React.act(async () => toggle.dispatchEvent(new dom.window.Event("pointerdown", { bubbles: true, cancelable: true })));
    assert.equal(toggle.hasAttribute("data-keyboard"), false);
    assert.equal(pointers, 1);
    prevent = true;
    await React.act(async () => toggle.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true })));
    assert.equal(toggle.hasAttribute("data-keyboard"), false, "caller prevention is respected");
    prevent = false;
    await React.act(async () => toggle.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true })));
    prevent = true;
    await React.act(async () => toggle.dispatchEvent(new dom.window.Event("pointerdown", { bubbles: true, cancelable: true })));
    assert.ok(toggle.hasAttribute("data-keyboard"), "prevented pointer handlers preserve modality");
  } finally {
    await React.act(async () => root.unmount());
    host.remove();
  }
});
