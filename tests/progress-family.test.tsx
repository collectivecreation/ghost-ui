import test, { after } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { JSDOM } from "jsdom";
import React from "react";
import { readFileSync } from "node:fs";
import postcss from "postcss";

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/", pretendToBeVisual: true });
for (const key of ["window", "document", "HTMLElement", "HTMLInputElement", "HTMLButtonElement", "HTMLDivElement", "DOMRect", "Element", "Node", "NodeFilter", "DocumentFragment", "Document", "ShadowRoot", "MouseEvent", "FocusEvent", "KeyboardEvent", "MutationObserver", "Event", "navigator", "getComputedStyle"]) {
  Object.defineProperty(globalThis, key, { value: (dom.window as any)[key], configurable: true, writable: true });
}
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
(globalThis as any).requestAnimationFrame = dom.window.requestAnimationFrame.bind(dom.window);
(globalThis as any).cancelAnimationFrame = dom.window.cancelAnimationFrame.bind(dom.window);
(globalThis as any).ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
const { act } = React;
const { createRoot } = require("react-dom/client") as typeof import("react-dom/client");
const { Progress } = require("../src/components/ui/progress") as typeof import("../src/components/ui/progress");
const { Checkbox } = require("../src/components/ui/checkbox") as typeof import("../src/components/ui/checkbox");

after(() => dom.window.close());

function mediaQueryList(matches: boolean): MediaQueryList {
  return {
    matches,
    media: "(prefers-reduced-motion: reduce)",
    onchange: null,
    addListener() {},
    removeListener() {},
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent() { return false; },
  };
}

test("Progress keeps the Base UI compound bar parts callable", () => {
  const html = renderToStaticMarkup(
    <Progress.Root value={2} max={5}>
      <Progress.Label>Upload files</Progress.Label>
      <Progress.Value />
      <Progress.Track><Progress.Indicator /></Progress.Track>
    </Progress.Root>,
  );
  assert.match(html, /role="progressbar"/);
  assert.match(html, /aria-valuenow="2"/);
  assert.match(html, /ui-progress-root/);
  assert.match(html, /ui-progress-track/);
  assert.match(html, /ui-progress-indicator/);
  assert.match(html, /ui-progress-label ui-form-label/);
  assert.match(html, /data-value-placement="label"/);
});

test("bar inline values preserve native render, refs, direct parts and formatted tooltip text", async () => {
  const host = document.createElement("div"); document.body.append(host);
  const root = createRoot(host), ref = React.createRef<HTMLDivElement>();
  let clicked = 0;
  try {
    await act(async () => root.render(<Progress.Root id="draft-progress" ref={ref} render={<section data-custom="true" />} value={3} max={8} valuePlacement="inline" format={{ style: "decimal" }} getAriaValueText={text => `${text} sections drafted`} onClick={() => clicked++}>
      <Progress.Label>Draft sections</Progress.Label><Progress.Value /><Progress.Track><Progress.Indicator /></Progress.Track>
    </Progress.Root>));
    const progress = host.querySelector<HTMLElement>('[role="progressbar"]')!;
    assert.equal(ref.current, progress);
    assert.equal(progress.tagName, "SECTION");
    assert.equal(progress.id, "draft-progress");
    assert.equal(progress.classList.contains("ui-stack"), false);
    assert.equal(progress.dataset.valuePlacement, "inline");
    assert.ok(progress.querySelector(":scope > .ui-progress-label.ui-form-label"));
    assert.ok(progress.querySelector(":scope > .ui-progress-value"));
    assert.ok(progress.querySelector(":scope > .ui-progress-track"));
    await act(async () => progress.click());
    assert.equal(clicked, 1);
    assert.equal(document.querySelector('[role="tooltip"]')?.textContent, "3 sections drafted");
  } finally { await act(async () => root.unmount()); host.remove(); }
});

test("indeterminate bars expose an honest tooltip without a numeric claim", async () => {
  const host = document.createElement("div"); document.body.append(host);
  const root = createRoot(host);
  try {
    await act(async () => root.render(<Progress.Root value={null} aria-label="Draft sections"><Progress.Track><Progress.Indicator /></Progress.Track></Progress.Root>));
    await act(async () => host.querySelector<HTMLElement>('[role="progressbar"]')!.click());
    assert.equal(document.querySelector('[role="tooltip"]')?.textContent, "In progress");
    assert.equal(host.querySelector('[role="progressbar"]')?.getAttribute("aria-valuenow"), null);
  } finally { await act(async () => root.unmount()); host.remove(); }
});

test("bar CSS matches emitted states and keeps finite progress visible with reduced motion", () => {
  const css = postcss.parse(readFileSync("src/components/ui/progress.css", "utf8"));
  for (const value of [null, 25, 100]) {
    const host = document.createElement("div");
    host.innerHTML = renderToStaticMarkup(<Progress.Root value={value}><Progress.Track><Progress.Indicator /></Progress.Track></Progress.Root>);
    const indicator = host.querySelector(".ui-progress-indicator")!;
    const normal: postcss.Rule[] = [], reduced: postcss.Rule[] = [];
    css.walkRules(rule => {
      if (!indicator.matches(rule.selector)) return;
      if (rule.parent?.type === "root") normal.push(rule);
      else if (rule.parent?.type === "atrule" && (rule.parent as postcss.AtRule).params === "(prefers-reduced-motion: reduce)") reduced.push(rule);
    });
    const has = (rules: postcss.Rule[], prop: string, text: string) => rules.some(rule => rule.nodes.some(node => node.type === "decl" && node.prop === prop && node.value.includes(text)));
    if (value === null) {
      assert.ok(has(normal, "width", "100%"), "the actual Base UI unknown state hosts a clipped shimmer");
      assert.ok(has(normal, "overflow", "hidden"));
      assert.equal(has(normal, "animation", "alternate"), false);
    } else {
      assert.equal(has(normal, "width", "35%"), false);
      assert.equal(has(reduced, "transform", "scaleX(0)"), false, "reduced motion must not hide finite progress");
    }
  }
});

test("all four progress shapes show the current value on hover and click, and close with Escape", async () => {
  for (const shape of ["bar", "circle", "clock", "square"] as const) {
    const host = document.createElement("div"); document.body.append(host);
    const root = createRoot(host);
    const subject = (value: number) => shape === "bar"
      ? <Progress.Root value={value} max={8} aria-label="Draft sections"><Progress.Track><Progress.Indicator /></Progress.Track></Progress.Root>
      : shape === "circle" ? <Progress.Circle value={value} max={8} label="Draft sections" showValue={false} />
      : <Progress.Clock value={value} max={8} label="Draft sections" shape={shape === "square" ? "rounded-square" : "circle"} showCount={false} />;
    try {
      await act(async () => root.render(subject(3)));
      const trigger = host.firstElementChild as HTMLElement;
      assert.equal(host.querySelector("button"), null);
      await act(async () => { trigger.dispatchEvent(new MouseEvent("mouseenter")); trigger.dispatchEvent(new MouseEvent("mouseover", { bubbles: true })); });
      await act(async () => { await new Promise(resolve => setTimeout(resolve, 20)); });
      const popup = document.querySelector('[role="tooltip"]');
      assert.ok(popup, `${shape} hover opens its tooltip`);
      assert.match(popup.textContent!, shape === "bar" ? /38%/ : /3 of 8/);
      assert.ok(popup.querySelector(".ui-tooltip-arrow"));
      await act(async () => document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
      assert.equal(trigger.hasAttribute("data-popup-open"), false);
      await act(async () => trigger.click());
      assert.equal(trigger.hasAttribute("data-popup-open"), true, `${shape} click reopens its tooltip`);
      await act(async () => root.render(subject(8)));
      assert.match(document.querySelector('[role="tooltip"]')!.textContent!, shape === "bar" ? /100%/ : /8 of 8/);
    } finally { await act(async () => root.unmount()); host.remove(); }
  }
});

test("Clock uses honest finite bounds, optional counter, and only checks a positive target", () => {
  const partial = renderToStaticMarkup(<Progress.Clock value={3} max={8} label="Trip tasks" />);
  assert.match(partial, /3 \/ 8/);
  assert.doesNotMatch(partial, /ui-progress-clock__check/);

  const complete = renderToStaticMarkup(<Progress.Clock value={9} max={8} label="Trip tasks" />);
  assert.match(complete, /ui-progress-clock__check/);
  assert.match(complete, /<circle class="ui-progress-clock__circle-fill"[^>]+r="6"/);
  assert.doesNotMatch(complete, /ui-progress-clock__circle-fill[^>]+d=/);
  assert.match(complete, /aria-valuenow="8"/);

  const square = renderToStaticMarkup(<Progress.Clock value={9} max={8} label="Trip tasks" shape="rounded-square" />);
  assert.match(square, /data-shape="rounded-square"/);
  assert.match(square, /<rect class="ui-progress-clock__square-fill"/);
  assert.match(square, /ui-progress-clock__check/);
  assert.match(square, /aria-valuenow="8"/);
  assert.doesNotMatch(square, /ui-progress-clock__square-fill[^>]+d=/);

  const empty = renderToStaticMarkup(<Progress.Clock value={Infinity} max={0} label="Trip tasks" showCount={false} />);
  assert.match(empty, /no target, 0 of 0/);
  assert.doesNotMatch(empty, /ui-progress-clock__check|NaN|Infinity|0 \/ 0/);
});

test("completed clocks scale the canonical check to the smaller fill in both shapes", () => {
  const host = document.createElement("div");
  host.innerHTML = renderToStaticMarkup(<Checkbox.Root defaultChecked><Checkbox.Indicator /></Checkbox.Root>);
  const canonical = host.querySelector("svg")!;
  for (const shape of ["circle", "rounded-square"] as const) {
    for (const value of [8, 12]) {
      host.innerHTML = renderToStaticMarkup(<Progress.Clock value={value} max={8} label="Trip tasks" shape={shape} />);
      const check = host.querySelector(".ui-progress-clock__check")!;
      assert.equal(check.tagName, "svg", "completion uses the icon owner, not a custom path or text glyph");
      assert.equal(check.getAttribute("viewBox"), canonical.getAttribute("viewBox"));
      assert.equal(check.parentElement?.getAttribute("viewBox"), "0 0 18 18", "check shares the progress coordinate system at every rendered size");
      assert.equal(check.getAttribute("x"), "4");
      assert.equal(check.getAttribute("y"), "4");
      assert.equal(check.getAttribute("width"), "10");
      assert.equal(check.getAttribute("height"), "10");
      assert.equal(check.getAttribute("stroke-width"), "2");
      assert.equal(check.innerHTML, canonical.innerHTML);
    }
  }
});

test("Circle clamps numerical boundaries without emitting non-finite SVG geometry", () => {
  for (const [value, max] of [[-3, 8], [13, 8], [NaN, 8], [Infinity, 8], [4, 0]]) {
    const html = renderToStaticMarkup(<Progress.Circle value={value} max={max} label="Trip tasks" />);
    assert.match(html, /role="progressbar"/);
    assert.doesNotMatch(html, /NaN|Infinity/);
  }
  const html = renderToStaticMarkup(<Progress.Circle value={4} max={8} label="Trip tasks" />);
  assert.match(html, />50%<\/span>/);
});

test("Circle is a compact inline indicator with its value beside the ring", () => {
  const host = document.createElement("div");
  host.innerHTML = renderToStaticMarkup(<Progress.Circle value={4} max={8} label="Trip tasks" />);
  const circle = host.querySelector<HTMLElement>(".ui-progress-circle")!;
  const meter = circle.querySelector(".ui-progress-circle__meter")!;
  const graphic = meter.querySelector("svg")!;
  assert.equal(graphic.getAttribute("viewBox"), "0 0 24 24");
  assert.equal(graphic.querySelector(".ui-progress-circle__track")?.getAttribute("r"), "8");
  assert.equal(graphic.querySelector(".ui-progress-circle__indicator")?.getAttribute("stroke-dashoffset"), "50");
  assert.ok(circle.querySelector(":scope > .ui-progress-circle__value"));
  assert.equal(meter.querySelector(".ui-progress-circle__value"), null);
  assert.match(circle.querySelector(".ui-progress-circle__value")!.textContent!, /^50%$/);
});

test("Progress and Meter share the same subdued bar geometry", () => {
  const declarations = (file: string, selector: string) => {
    const css = postcss.parse(readFileSync(file, "utf8"));
    const rule = css.nodes.find((node): node is postcss.Rule => node.type === "rule" && node.selector === selector);
    assert.ok(rule, `${selector} exists in ${file}`);
    return Object.fromEntries(rule.nodes.filter((node): node is postcss.Declaration => node.type === "decl").map(node => [node.prop, node.value]));
  };
  const progress = declarations("src/components/ui/progress.css", ".ui-progress-track");
  const meter = declarations("src/components/ui/meter.css", ".ui-meter-track");
  for (const property of ["height", "border-radius", "background"]) assert.equal(meter[property], progress[property]);
  assert.equal(progress["border-radius"], "calc(var(--radius-sm) / 2)");
  assert.equal(progress["background"], "var(--secondary)");
});

test("Both Clock sectors round their joins inside a unique shape clip", () => {
  const html = renderToStaticMarkup(<><Progress.Clock value={1} max={3} label="Draft" /><Progress.Clock value={1} max={3} label="Review" shape="rounded-square" /></>);
  const view = new JSDOM(html);
  const clips = [...view.window.document.querySelectorAll("clipPath")];
  assert.equal(new Set(clips.map(clip => clip.id)).size, 2);
  for (const clock of view.window.document.querySelectorAll(".ui-progress-clock")) {
    const sector = clock.querySelector(".ui-progress-clock__sector")!;
    assert.equal(sector.getAttribute("clip-path"), `url(#${clock.querySelector("clipPath")!.id})`);
    assert.equal(clock.querySelector(".ui-progress-clock__meter")?.getAttribute("aria-valuenow"), "1");
  }
  view.window.close();
});

test("Preview shows four collapsed progress appearances that advance with their todos", async () => {
  const { ProgressVariantsDemo } = await import("../apps/web/src/demos/library/progress");
  const host = document.createElement("div"); document.body.append(host);
  const root = createRoot(host);
  try {
    await act(async () => root.render(<ProgressVariantsDemo />));
    const rows = [...host.querySelectorAll<HTMLElement>(".web-progress-demo__project")];
    assert.equal(rows.length, 4);
    assert.ok(rows[0].querySelector(".ui-progress-clock"));
    assert.ok(rows[1].querySelector(".ui-progress-circle"));
    assert.ok(rows[2].querySelector(".ui-progress-root[role=progressbar]"));
    assert.ok(rows[3].querySelector(".ui-progress-background"));
    for (const row of rows) assert.equal(row.querySelector<HTMLElement>(".ui-disclosure")?.getAttribute("aria-expanded"), "false");
    assert.deepEqual(rows.map(row => row.querySelector(".web-progress-demo__count")?.textContent), ["1 / 3", "2 / 3", "0 / 3", "1 / 3"]);
    const shortBar = rows[2].querySelector<HTMLElement>(".ui-progress-root")!;
    assert.match(shortBar.className, /web-progress-demo__bar--short/);

    const clockTrigger = rows[0].querySelector<HTMLElement>(".ui-disclosure")!;
    await act(async () => clockTrigger.click());
    assert.deepEqual([...rows[0].querySelectorAll(".web-progress-demo__task-label")].map(node => node.textContent), ["Todo A1", "Todo A2", "Todo A3"]);
    const firstTodo = rows[0].querySelector<HTMLElement>('[role="checkbox"]')!;
    await act(async () => firstTodo.click());
    assert.equal(rows[0].querySelector(".web-progress-demo__count")?.textContent, "0 / 3");

    const background = rows[3].querySelector<HTMLElement>(".ui-progress-background")!;
    const fill = () => parseFloat(background.style.getPropertyValue("--ui-progress-background-scale"));
    assert.ok(fill() > 0.3 && fill() < 0.4);
    const backgroundTrigger = rows[3].querySelector<HTMLElement>(".ui-disclosure")!;
    await act(async () => backgroundTrigger.click());
    assert.equal(backgroundTrigger.getAttribute("aria-expanded"), "true");
    assert.equal(clockTrigger.getAttribute("aria-expanded"), "false");
    assert.equal(rows[3].querySelector(".web-progress-demo__count"), null);
    assert.deepEqual([...rows[3].querySelectorAll(".web-progress-demo__task-label")].map(node => node.textContent), ["Todo D3", "Todo D4", "Todo D5"]);
    await act(async () => rows[3].querySelectorAll<HTMLElement>('[role="checkbox"]')[1].click());
    assert.ok(fill() > 0.6 && fill() < 0.7);
  } finally { await act(async () => root.unmount()); host.remove(); }
});

test("Background preserves caller content and exposes clamped progress state", () => {
  const html = renderToStaticMarkup(
    <Progress.Background value={125} max={100} label="Trip tasks">
      <button type="button">Open budget</button>
    </Progress.Background>,
  );
  assert.match(html, /Open budget/);
  assert.match(html, /role="progressbar"/);
  assert.match(html, /data-overflow="true"/);
  assert.match(html, /over target/);
  assert.doesNotMatch(html, /NaN|Infinity/);
  const overlay = renderToStaticMarkup(<Progress.Background value={2} max={5} label="Draft sections" />);
  assert.match(overlay, /data-overlay="true"/);
  assert.match(overlay, /role="progressbar"/);
  assert.doesNotMatch(html, /data-overlay/);
});

test("unknown Background exposes no numeric or completion claim", () => {
  for (const max of [100, 0]) {
    const host = document.createElement("div");
    host.innerHTML = renderToStaticMarkup(<Progress.Background value={null} max={max} label="Uploading notes" />);
    const meter = host.querySelector('[role="progressbar"]')!;
    assert.equal(meter.getAttribute("aria-valuenow"), null);
    assert.match(meter.getAttribute("aria-valuetext")!, /in progress/);
    assert.doesNotMatch(meter.getAttribute("aria-valuetext")!, /%|0 of 0|complete/);
    assert.ok(host.querySelector('[data-indeterminate="true"][data-overlay="true"]'));
    assert.equal(host.querySelector('[data-zero="true"], [data-empty="true"], [data-complete="true"]'), null);
  }
});

test("processing follows each shape with linear directional cycles and a visible still fallback", () => {
  const ast = postcss.parse(readFileSync("src/components/ui/progress.css", "utf8"));
  const targets = [".ui-progress-root[data-indeterminate] .ui-progress-indicator::after", '.ui-progress-background[data-variant="card"][data-indeterminate] .ui-progress-background__fill::after'];
  const motion = new Set<string>(), still = new Set<string>();
  let steps: Record<string, string> = {};
  ast.walkAtRules("keyframes", rule => {
    if (rule.params !== "ui-progress-processing") return;
    rule.walkRules(step => step.walkDecls("transform", decl => { steps[step.selector] = decl.value; }));
  });
  assert.deepEqual(steps, { from: "translateX(-100%)", to: "translateX(100%)" });
  const rotation: Record<string, string> = {};
  let rotor = false, stillRotor = false;
  ast.walkAtRules("keyframes", rule => {
    if (rule.params === "ui-progress-processing-rotate") rule.walkRules(step => step.walkDecls("transform", decl => { rotation[step.selector] = decl.value; }));
  });
  assert.deepEqual(rotation, { from: "rotate(0deg)", to: "rotate(360deg)" });
  ast.walkRules(rule => {
    if (!rule.selectors.includes(".ui-progress-processing__rotor")) return;
    const declarations = Object.fromEntries(rule.nodes.filter(node => node.type === "decl").map(node => [(node as any).prop, (node as any).value]));
    if (rule.parent?.type === "root") {
      assert.equal(declarations["transform-origin"], "center");
      assert.equal(declarations["transform-box"], "view-box");
      rotor = declarations.animation === "ui-progress-processing-rotate var(--ui-progress-processing-duration, 1.8s) linear infinite";
    } else if (rule.parent?.type === "atrule" && (rule.parent as any).params.includes("prefers-reduced-motion")) {
      stillRotor = declarations.animation === "none" && declarations.transform === "none";
    }
  });
  assert.equal(rotor, true);
  assert.equal(stillRotor, true);
  ast.walkRules(rule => {
    const selectors = rule.selectors.filter(selector => targets.includes(selector));
    if (!selectors.length) return;
    const declarations = Object.fromEntries(rule.nodes.filter(node => node.type === "decl").map(node => [(node as any).prop, (node as any).value]));
    if (rule.parent?.type === "root" && declarations.animation) {
      assert.equal(declarations.animation, "ui-progress-processing var(--ui-progress-processing-duration, 1.8s) linear infinite");
      selectors.forEach(selector => motion.add(selector));
    }
    if (rule.parent?.type === "atrule" && (rule.parent as any).params.includes("prefers-reduced-motion") && declarations.animation === "none") {
      assert.equal(declarations.transform, "none");
      assert.notEqual(declarations.display, "none");
      selectors.forEach(selector => still.add(selector));
    }
  });
  assert.deepEqual([...motion].sort(), [...targets].sort());
  assert.deepEqual([...still].sort(), [...targets].sort());
});

test("all shapes process without fabricated values and retain unique SVG clipping references", () => {
  const host = document.createElement("div");
  host.innerHTML = renderToStaticMarkup(<>
    <Progress.Root value={null} aria-label="Drafting"><Progress.Track><Progress.Indicator /></Progress.Track></Progress.Root>
    {[0, 8].map(max => <React.Fragment key={max}>
      <Progress.Circle value={null} max={max} label="Reviewing" />
      <Progress.Clock value={null} max={max} label="Checking" />
      <Progress.Clock value={null} max={max} label="Checking" shape="rounded-square" />
      <Progress.Background value={null} max={max} label="Preparing" />
    </React.Fragment>)}
  </>);
  assert.equal(host.querySelectorAll('[role="progressbar"]').length, 9);
  for (const meter of host.querySelectorAll('[role="progressbar"]')) assert.equal(meter.getAttribute("aria-valuenow"), null);
  for (const meter of host.querySelectorAll('.ui-progress-clock__meter, .ui-progress-circle__meter')) assert.match(meter.getAttribute("aria-valuetext")!, /in progress/);
  assert.equal(host.querySelector('.ui-progress-clock__count, .ui-progress-circle__value, .ui-progress-clock__check, [data-complete="true"], [data-empty="true"]'), null);
  const ids = [...host.querySelectorAll('[id]')].map(node => node.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const node of host.querySelectorAll('[mask], [clip-path], rect[fill^="url"]')) {
    const reference = node.getAttribute("mask") ?? node.getAttribute("clip-path") ?? node.getAttribute("fill")!;
    assert.ok(ids.includes(reference.slice(5, -1)), reference);
  }
});

test("Circle and Clock can enter and leave processing without stale values", async () => {
  const host = document.createElement("div"); document.body.append(host);
  const root = createRoot(host);
  try {
    for (const value of [null, 3, null, 8]) {
      await act(async () => root.render(<><Progress.Circle value={value} max={8} label="Reviewing" /><Progress.Clock value={value} max={8} label="Checking" /></>));
      for (const meter of host.querySelectorAll('[role="progressbar"]')) assert.equal(meter.getAttribute("aria-valuenow"), value === null ? null : String(value));
      assert.equal(host.querySelectorAll('.ui-progress-processing__rotor').length, value === null ? 2 : 0);
      assert.equal(host.querySelectorAll('.ui-progress-clock__check').length, value === 8 ? 1 : 0);
    }
  } finally { await act(async () => root.unmount()); host.remove(); }
});

test("a processing shimmer never calls task completion from its cycle", async context => {
  context.mock.timers.enable({ apis: ["setTimeout", "Date"], now: 1000 });
  const host = document.createElement("div"); document.body.append(host);
  const root = createRoot(host); let completed = 0;
  try {
    await act(async () => root.render(<Progress.Background value={null} active duration={100} onComplete={() => completed++} />));
    await act(async () => context.mock.timers.tick(1000));
    assert.equal(completed, 0);
  } finally { await act(async () => root.unmount()); host.remove(); context.mock.timers.reset(); }
});

test("autoplay Background advances Card content and supports pause and manual next", async (context) => {
  context.mock.timers.enable({ apis: ["setTimeout", "Date"], now: 1000 });
  const previousMedia = window.matchMedia;
  window.matchMedia = () => mediaQueryList(false);
  const { AutoplayBackgroundDemo } = await import("../apps/web/src/demos/library/progress");
  const host = document.createElement("div"); document.body.append(host);
  const root = createRoot(host);
  const title = () => host.querySelector(".web-progress-demo__summary > span:first-child")?.textContent;
  try {
    await act(async () => root.render(<AutoplayBackgroundDemo />));
    assert.equal(title(), "Onboarding brief");
    assert.ok(host.querySelector('.ui-card > .ui-progress-background[data-overlay="true"]'));
    assert.equal(host.querySelector('[role="tab"]'), null);
    assert.equal(host.querySelector('.ui-card__header, .ui-card__footer, strong'), null);
    assert.equal(host.querySelector('.web-progress-demo__counter')?.textContent, "1 / 3");
    await act(async () => context.mock.timers.tick(6000));
    assert.equal(title(), "Research notes");
    const pause = [...host.querySelectorAll<HTMLButtonElement>("button")].find(button => button.getAttribute("aria-label") === "Pause autoplay")!;
    await act(async () => pause.click());
    await act(async () => context.mock.timers.tick(6000));
    assert.equal(title(), "Research notes");
    const resume = host.querySelector<HTMLButtonElement>('[aria-label="Resume autoplay"]')!;
    await act(async () => { resume.focus(); resume.click(); });
    await act(async () => context.mock.timers.tick(6000));
    assert.equal(title(), "First-run prototype", "Resume works while the control keeps keyboard focus");
    const next = [...host.querySelectorAll<HTMLButtonElement>("button")].find(button => button.getAttribute("aria-label") === "Next document")!;
    await act(async () => next.click());
    assert.equal(title(), "Onboarding brief");
  } finally { await act(async () => root.unmount()); host.remove(); window.matchMedia = previousMedia; context.mock.timers.reset(); }
});

test("Background tooltips cover the host while Next remains an active caller action", async () => {
  const previousMedia = window.matchMedia;
  window.matchMedia = () => mediaQueryList(true);
  const { StaticBackgroundDemo, AutoplayBackgroundDemo } = await import("../apps/web/src/demos/library/progress");
  const host = document.createElement("div"); document.body.append(host);
  const root = createRoot(host);
  try {
    await act(async () => root.render(<StaticBackgroundDemo />));
    await act(async () => (host.querySelector(".web-progress-demo__summary > span:first-child") as HTMLElement).click());
    assert.match(document.querySelector('[role="tooltip"]')?.textContent ?? "", /38%/);
    await act(async () => root.render(<AutoplayBackgroundDemo />));
    const card = host.querySelector(".ui-card")!;
    assert.equal(card.querySelector("button button"), null);
    const next = [...host.querySelectorAll<HTMLButtonElement>("button")].find(button => button.getAttribute("aria-label") === "Next document")!;
    await act(async () => next.click());
    assert.equal(host.querySelector(".web-progress-demo__summary > span:first-child")?.textContent, "Research notes");
    assert.match(document.querySelector('[role="tooltip"]')?.textContent ?? "", /Research notes.*0%/);
  } finally { await act(async () => root.unmount()); host.remove(); window.matchMedia = previousMedia; }
});

test("active Background calls onComplete from its timer even when its fill is paused", async () => {
  let completed = 0;
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  await act(async () => root.render(<Progress.Background variant="tab" active duration={12} onComplete={() => { completed += 1; }} />));
  await act(async () => { await new Promise(resolve => setTimeout(resolve, 30)); });
  assert.equal(completed, 1);
  await act(async () => root.render(<Progress.Background variant="tab" active paused duration={12} onComplete={() => { completed += 1; }} />));
  await act(async () => { await new Promise(resolve => setTimeout(resolve, 25)); });
  assert.equal(completed, 1);
  await act(async () => root.unmount());
  host.remove();
});

test("Timed background preserves remaining time while paused and restarts on duration change", async (context) => {
  context.mock.timers.enable({apis:["setTimeout","Date"],now:1000});
  const host=document.createElement("div"); document.body.append(host);
  const root=createRoot(host); let completed=0;
  const render=(paused=false,duration=100)=>act(async()=>root.render(<Progress.Background variant="tab" active paused={paused} duration={duration} onComplete={()=>completed++}/>));
  try {
    await render();await act(async()=>context.mock.timers.tick(40));
    await render(true);await act(async()=>context.mock.timers.tick(1000));assert.equal(completed,0);
    await render();await act(async()=>context.mock.timers.tick(59));assert.equal(completed,0);
    await act(async()=>context.mock.timers.tick(1));assert.equal(completed,1);
    await render(false,200);await act(async()=>context.mock.timers.tick(199));assert.equal(completed,1);
    await act(async()=>context.mock.timers.tick(1));assert.equal(completed,2);
  } finally {await act(async()=>root.unmount());host.remove();context.mock.timers.reset();}
});

test("autoplay preserves remaining time across hidden pages and respects reduced motion", async context => {
  context.mock.timers.enable({ apis: ["setTimeout", "Date"], now: 1000 });
  const previousMedia = window.matchMedia;
  const hiddenDescriptor = Object.getOwnPropertyDescriptor(document, "hidden");
  window.matchMedia = () => mediaQueryList(false);
  const { AutoplayBackgroundDemo } = await import("../apps/web/src/demos/library/progress");
  const host = document.createElement("div"); document.body.append(host);
  const root = createRoot(host);
  const title = () => host.querySelector(".web-progress-demo__summary > span:first-child")?.textContent;
  const hide = async (hidden: boolean) => act(async () => { Object.defineProperty(document, "hidden", { value: hidden, configurable: true }); document.dispatchEvent(new Event("visibilitychange")); });
  try {
    await hide(false);
    await act(async () => root.render(<AutoplayBackgroundDemo />));
    await act(async () => context.mock.timers.tick(2000));
    await hide(true);
    await act(async () => context.mock.timers.tick(10000));
    assert.equal(title(), "Onboarding brief");
    await hide(false);
    await act(async () => context.mock.timers.tick(3999));
    assert.equal(title(), "Onboarding brief");
    await act(async () => context.mock.timers.tick(1));
    assert.equal(title(), "Research notes");
    await act(async () => root.render(null));
    window.matchMedia = () => mediaQueryList(true);
    await act(async () => root.render(<AutoplayBackgroundDemo />));
    await act(async () => context.mock.timers.tick(12000));
    assert.equal(title(), "Onboarding brief");
    assert.ok(host.querySelector<HTMLButtonElement>('[aria-label="Pause autoplay"]')?.disabled);
    await act(async () => host.querySelector<HTMLButtonElement>('[aria-label="Next document"]')!.click());
    assert.equal(title(), "Research notes");
  } finally {
    await act(async () => root.unmount()); host.remove(); window.matchMedia = previousMedia;
    if (hiddenDescriptor) Object.defineProperty(document, "hidden", hiddenDescriptor); else delete (document as any).hidden;
    context.mock.timers.reset();
  }
});
