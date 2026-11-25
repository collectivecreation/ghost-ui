import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { build } from "esbuild";
import { spawnSync } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { JSDOM } from "jsdom";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { act } from "react";
import type { DatePickerValue } from "../src/components/ui/date-picker";

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/", pretendToBeVisual: true });
for (const key of ["window", "document", "HTMLElement", "HTMLButtonElement", "Element", "Node", "Event", "MouseEvent", "KeyboardEvent", "FocusEvent", "MutationObserver", "getComputedStyle", "navigator"]) Object.defineProperty(globalThis, key, { value: dom.window[key], configurable: true, writable: true });
Object.defineProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT", { configurable: true, value: true });
globalThis.requestAnimationFrame = dom.window.requestAnimationFrame.bind(dom.window);
globalThis.cancelAnimationFrame = dom.window.cancelAnimationFrame.bind(dom.window);
dom.window.matchMedia = query => ({
  matches: false, media: query, onchange: null,
  addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {},
  dispatchEvent: () => true,
});
let picker: typeof import("../src/components/ui/date-picker");
let createRoot: typeof import("react-dom/client").createRoot;
before(async () => {
  // Client modules read browser globals during initialization.
  const client: unknown = createRequire(resolve("package.json"))("react-dom/client");
  assert.ok(client && typeof client === "object" && "createRoot" in client && typeof client.createRoot === "function");
  createRoot = client.createRoot as typeof createRoot;
  picker = await import("../src/components/ui/date-picker");
});

function required<T>(value: T | null | undefined): T {
  assert.ok(value != null);
  return value;
}


test("locale formatting follows Gregorian year-first and dotted date orders", () => {
  for (const [locale, text] of [["en-US", "10/21/2026"], ["en-GB", "21/10/2026"], ["ja-JP", "2026/10/21"], ["de-DE", "21.10.2026"]]) {
    assert.equal(picker.formatDisplayDate("2026-10-21", { locale }), text);
    assert.equal(picker.parseDisplayDate(text, { locale }), "2026-10-21");
  }
  assert.equal(picker.parseDisplayDate("20261021", { locale: "ja-JP" }), "2026-10-21");
  assert.equal(picker.parseDisplayDate("31.02.2026", { locale: "de-DE" }), null);
});

after(() => dom.window.close());

function findHtml(parent: ParentNode, selector: string): HTMLElement {
  const element = parent.querySelector(selector);
  assert.ok(element instanceof HTMLElement, selector);
  return element;
}

async function mount(node: React.ReactNode) {
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  await act(async () => root.render(node));
  return { host, async close() { await act(async () => root.unmount()); host.remove(); } };
}

test("explicit single selection waits for Apply and duplicate month endpoints stay unselected", async () => {
  const changes: DatePickerValue[] = [];
  const view = await mount(React.createElement(picker.DatePicker, { defaultValue: "2026-10-21", commitMode: "explicit", onValueChange: value => changes.push(value) }));
  try {
    await act(async () => findHtml(document.body, '[data-date="2026-10-22"]').click());
    assert.deepEqual(changes, []);
    await act(async () => required([...document.body.querySelectorAll<HTMLButtonElement>(".ui-date-picker-footer button")].find(button => button.textContent === "Apply")).click());
    assert.equal(changes.at(-1), "2026-10-22");
  } finally { await view.close(); }
  const html = renderToStaticMarkup(React.createElement(picker.DatePicker, { mode: "range", defaultValue: { start: "2026-10-21", end: "2026-11-05" } }));
  const host = document.createElement("div"); host.innerHTML = html;
  assert.equal(host.querySelectorAll('[data-date="2026-11-05"][data-selected="true"]').length, 1);
});

test("date-only utility boundaries are strict and timezone neutral", () => {
  assert.equal(picker.isValidDateOnly("2024-02-29"), true);
  assert.equal(picker.isValidDateOnly("2023-02-29"), false);
  assert.equal(picker.isValidDateOnly("2024-2-09"), false);
  assert.equal(picker.parseDisplayDate("29/02/2024"), "2024-02-29");
  assert.equal(picker.parseDisplayDate("02/29/2024", { locale: "en-US" }), "2024-02-29");
  assert.equal(picker.parseDisplayDate("20240229", { dateFormat: "YYYY-MM-DD" }), "2024-02-29");
  assert.equal(picker.formatDisplayDate("2024-02-29", { locale: "en-US" }), "02/29/2024");
  assert.equal(picker.formatDisplayDate("2024-02-29"), "29/02/2024");
  assert.equal(picker.parseDisplayDate("31/04/2024"), null);
  assert.equal(picker.getCalendarDates("2026-10-01").length, 42);
  assert.equal(picker.isValidDateOnly("0000-01-01"), false);
  assert.equal(picker.isValidDateOnly("10000-01-01"), false);
});

test("date arithmetic clamps supported year boundaries and preserves month ends", () => {
  assert.equal(picker.addDateDays("0001-01-01", -1), "0001-01-01");
  assert.equal(picker.addDateDays("9999-12-31", 1), "9999-12-31");
  assert.equal(picker.addDateMonths("2024-01-31", 1), "2024-02-29");
  assert.equal(picker.addDateMonths("2023-12-31", 1), "2024-01-31");
});


test("opening and selecting a day calls the controlled value callback", async () => {
  let selected: DatePickerValue = null;
  const view = await mount(React.createElement(picker.DatePicker, { defaultValue: "2026-10-09", onValueChange: (value) => { selected = value; } }));
  try {
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 30)); });
    const day = findHtml(document.body, '[data-date="2026-10-12"]');
    assert.ok(day);
    await act(async () => day.click());
    assert.equal(selected, "2026-10-12");
    assert.equal(view.host.querySelector('[data-open="true"]'), null);
  } finally { await view.close(); }
});

test("range selection keeps a private draft until Apply", async () => {
  let selected: DatePickerValue = null;
  const view = await mount(React.createElement(picker.DatePicker, { mode: "range", defaultValue: { start: "2026-10-09", end: null }, onValueChange: (value) => { selected = value; } }));
  try {
    assert.match(findHtml(view.host, '[role="status"]').textContent ?? "", /Select an end date/);
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 30)); });
    await act(async () => findHtml(document.body, '[data-date="2026-10-16"]').click());
    assert.equal(selected, null);
    assert.match(findHtml(view.host, '[role="status"]').textContent ?? "", /8 days/);
    assert.equal(view.host.querySelector('button:not(:disabled)') !== null, true);
    await act(async () => required([...document.body.querySelectorAll("button")].find(button => button.textContent === "Apply")).click());
    assert.deepEqual(selected, { start: "2026-10-09", end: "2026-10-16" });
  } finally { await view.close(); }
});

test("Escape cancels a private explicit draft and partial ranges are pending without an alert", async () => {
  const view = await mount(React.createElement(picker.DatePicker, { defaultValue: "2026-10-09", commitMode: "explicit" }));
  try {
    await act(async () => findHtml(view.host, '[data-date="2026-10-16"]').click());
    assert.equal(findHtml(view.host, '[data-date="2026-10-16"]').getAttribute("data-selected"), "true");
    await act(async () => findHtml(view.host, ".ui-date-picker").dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
    assert.equal(findHtml(view.host, '[data-date="2026-10-09"]').getAttribute("data-selected"), "true");
    assert.equal(view.host.querySelector('[role="alert"]'), null);
  } finally { await view.close(); }
  const partial = renderToStaticMarkup(React.createElement(picker.DatePicker, { mode: "range", defaultValue: { start: "2026-10-09", end: null } }));
  const host = document.createElement("div"); host.innerHTML = partial;
  assert.equal(host.querySelector('[role="alert"]'), null);
  assert.match(findHtml(host, '[role="status"]').textContent ?? "", /Select an end date/);
});


test("immediate range mode preserves the former partial and completed commit path", async () => {
  const changes: DatePickerValue[] = [];
  // Keep the tested month available independently of the current date.
  const view = await mount(React.createElement(picker.DatePicker, { mode: "range", commitMode: "immediate", min: "2026-10-01", max: "2026-10-31", onValueChange: value => changes.push(value) }));
  try {
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 30)); });
    await act(async () => findHtml(document.body, '[data-date="2026-10-09"]').click());
    assert.deepEqual(changes.at(-1), { start: "2026-10-09", end: null });
    await act(async () => findHtml(document.body, '[data-date="2026-10-16"]').click());
    assert.deepEqual(changes.at(-1), { start: "2026-10-09", end: "2026-10-16" });
  } finally { await view.close(); }
});


test("inline display defaults to no input and accepts an explicit one month range", () => {
  const html = renderToStaticMarkup(React.createElement(picker.DatePicker, { mode: "range", numberOfMonths: 1 }));
  const host = document.createElement("div"); host.innerHTML = html;
  assert.equal(host.querySelectorAll("[data-date-picker-input]").length, 0);
  assert.equal(host.querySelectorAll(".ui-date-picker-calendar").length, 1);
  assert.match(html, /Cancel/);
  assert.match(html, /Apply/);
});





test("invalid bounds fail safely and inline display renders the same calendar owner", async () => {
  const view = await mount(React.createElement(picker.DatePicker, { defaultValue: "2026-10-09", min: "2026-11-01", max: "2026-10-01" }));
  try {
    assert.equal(view.host.querySelector('[data-display="inline"] [role="grid"]') !== null, true);
    assert.equal(view.host.querySelector('[role="alert"]')?.textContent, "The date range is not available.");
  } finally { await view.close(); }
});

test("each calendar exposes composed month and year ghost triggers with independent month navigation", async () => {
  const view = await mount(React.createElement(picker.DatePicker, { mode: "range", defaultValue: { start: "2026-10-09", end: null } }));
  try {
    assert.equal(view.host.querySelectorAll(".ui-date-picker-calendar").length, 2);
    assert.equal(view.host.querySelectorAll(".ui-date-picker-month-trigger[data-variant=ghost]").length, 2);
    assert.equal(view.host.querySelectorAll(".ui-date-picker-year-trigger[data-variant=ghost]").length, 2);
    assert.equal(view.host.querySelectorAll('[aria-label^="Previous month"]').length, 2);
    assert.equal(view.host.querySelector('[aria-label="Choose month, October"]') !== null, true);
    assert.equal(view.host.querySelector('[aria-label="Choose year, 2026"]') !== null, true);
    assert.equal(view.host.querySelector('[aria-label^="Choose decade"]'), null);
    assert.equal(view.host.querySelectorAll(".ui-date-picker-level-grid").length, 0);
  } finally { await view.close(); }
});


test("extreme month grids keep42 unique chronological cells and valid roving semantics",()=>{
  for(const month of ["0001-01-01","9999-12-01"]){const dates=picker.getCalendarDates(month);assert.equal(dates.length,42);assert.equal(new Set(dates).size,42);const html=renderToStaticMarkup(React.createElement(picker.DatePicker,{defaultValue:month}));const host=document.createElement("div");host.innerHTML=html;assert.equal(host.querySelectorAll('.ui-date-picker-grid > [role="row"]').length,6);assert.equal(host.querySelectorAll('.ui-date-picker-day[tabindex="0"]').length,1);}
  assert.equal(picker.addDateDays("2026-10-09",Number.MAX_VALUE),"2026-10-09");
});
test("all-disabled availability bounds its focus search and exposes a usable status",()=>{let checks=0;const html=renderToStaticMarkup(React.createElement(picker.DatePicker,{isDateDisabled:()=>{checks++;return true}}));assert.ok(checks<4000,`Search called predicate ${checks} times`);assert.match(html,/No available dates this month/);assert.doesNotMatch(html,/tabindex="0"[^>]*data-date/);});

test("disabled inline calendars block every date, navigation and choice action",async()=>{const changes: DatePickerValue[]=[];const view=await mount(React.createElement(picker.DatePicker,{disabled:true,defaultValue:"2026-10-09",onValueChange:v=>changes.push(v)}));try{const buttons=[...view.host.querySelectorAll('button')];assert.ok(buttons.length>42);assert.ok(buttons.every(button=>button.disabled));await act(async()=>buttons.forEach(button=>button.click()));assert.deepEqual(changes,[]);}finally{await view.close()}});

test("extreme safe-integer day arithmetic clamps before Date overflow", () => { assert.equal(picker.addDateDays("2026-10-09", Number.MAX_SAFE_INTEGER), "9999-12-31"); assert.equal(picker.addDateDays("2026-10-09", -Number.MAX_SAFE_INTEGER), "0001-01-01"); });

test("inline calendar exposes date selection without an extra typed field and preserves ISO form data", () => {
  const html = renderToStaticMarkup(React.createElement(picker.DatePicker, { name: "appointment", defaultValue: "2026-10-09" }));
  assert.doesNotMatch(html, /data-date-picker-input/);
  assert.match(html, /role="grid"/);
  assert.match(html, /type="hidden" name="appointment" value="2026-10-09"/);
});

test("server markup stays stable across time zones and hydration resolves the local month", async (context) => {
  const scratch = await mkdtemp(join(tmpdir(), "ghost-date-picker-"));
  context.after(() => rm(scratch, { recursive: true, force: true }));
  const bundle = join(scratch, "date-picker.cjs");
  await build({
    entryPoints: [resolve("src/components/ui/date-picker.tsx")],
    outfile: bundle, bundle: true, platform: "node", format: "cjs", jsx: "automatic",
    packages: "external", loader: { ".css": "empty" }, alias: { "@": resolve("src") }, logLevel: "silent",
  });
  const script = `
    (async () => {
      const NativeDate = Date;
      global.Date = class extends NativeDate { constructor(...args) { super(...(args.length ? args : [1793484000000])); } static now() { return 1793484000000; } };
      const { JSDOM } = require('jsdom');
      const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', { url: 'http://localhost/', pretendToBeVisual: true });
      for (const key of ['window','document','HTMLElement','Element','Node','Event','MouseEvent','KeyboardEvent','MutationObserver','getComputedStyle','navigator']) Object.defineProperty(globalThis, key, { value: dom.window[key], configurable: true, writable: true });
      global.IS_REACT_ACT_ENVIRONMENT = true;
      global.requestAnimationFrame = dom.window.requestAnimationFrame.bind(dom.window); global.cancelAnimationFrame = dom.window.cancelAnimationFrame.bind(dom.window);
      dom.window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
      const React = require('react'), { renderToString } = require('react-dom/server'), { hydrateRoot } = require('react-dom/client');
      const { DatePicker } = require(${JSON.stringify(bundle)});
      const node = React.createElement(DatePicker), html = renderToString(node), host = document.getElementById('root');
      host.innerHTML = html;
      const errors = [], originalError = console.error; console.error = (...args) => errors.push(args.map(String).join(' '));
      let root; await React.act(async () => { root = hydrateRoot(host, node, { onRecoverableError: error => errors.push(error.message) }); });
      const result = { html, today: host.querySelector('[data-today="true"]')?.getAttribute('data-date'), active: host.querySelector('button.ui-date-picker-day[data-active="true"]')?.getAttribute('data-date'), errors };
      await React.act(async () => root.unmount()); dom.window.close(); console.error = originalError;
      process.stdout.write(JSON.stringify(result));
    })().catch(error => { console.error(error); process.exitCode = 1; });
  `;
  const render = (zone: string) => {
    const run = spawnSync(process.execPath, ['--input-type=commonjs', '-e', script], { cwd: process.cwd(), env: { ...process.env, TZ: zone, NODE_PATH: resolve('node_modules') }, encoding: 'utf8', timeout: 20000 });
    assert.equal(run.status, 0, run.stderr);
    const result: unknown = JSON.parse(run.stdout);
    assert.ok(result && typeof result === "object");
    assert.ok("html" in result && typeof result.html === "string");
    assert.ok("errors" in result && Array.isArray(result.errors) && result.errors.every(error => typeof error === "string"));
    const today = "today" in result ? result.today : undefined;
    const active = "active" in result ? result.active : undefined;
    assert.ok(today == null || typeof today === "string");
    assert.ok(active == null || typeof active === "string");
    return { html: result.html, errors: result.errors, today, active };
  };
  const server = render('UTC'), local = render('Asia/Jakarta');
  assert.equal(server.html, local.html);
  assert.doesNotMatch(server.html, /data-today=/);
  assert.equal(local.today, '2026-11-01'); assert.equal(local.active, '2026-11-01');
  assert.deepEqual(server.errors, []); assert.deepEqual(local.errors, []);
});
