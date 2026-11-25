import test, { after } from "node:test";
import assert from "node:assert/strict";
import React, { act, useState } from "react";
import { JSDOM } from "jsdom";
import { readFileSync } from "node:fs";
import postcss from "postcss";

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/", pretendToBeVisual: true });
for (const key of ["window", "document", "HTMLElement", "HTMLInputElement", "Element", "Node", "Event", "MouseEvent", "KeyboardEvent", "MutationObserver", "getComputedStyle", "navigator"]) {
  Object.defineProperty(globalThis, key, { value: (dom.window as any)[key], configurable: true, writable: true });
}
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const { renderToStaticMarkup } = require("react-dom/server") as typeof import("react-dom/server");
const { createRoot } = require("react-dom/client") as typeof import("react-dom/client");
const { getPaginationRange, Pagination } = require("../src/components/ui/pagination") as typeof import("../src/components/ui/pagination");
after(() => dom.window.close());

function renderMarkup(node: React.ReactElement): HTMLElement {
  const root = document.createElement("div");
  root.innerHTML = renderToStaticMarkup(node);
  return root;
}

test("range stays bounded, safe, unique, ordered, and keeps the current page", () => {
  const output = getPaginationRange(500_000_000, 1_000_000_000, Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER);
  const numbers = output.filter((item): item is number => typeof item === "number");
  assert.ok(output.length <= 403, "window cap keeps a billion-page range finite");
  assert.deepEqual(numbers, [...new Set(numbers)].sort((a, b) => a - b));
  assert.ok(numbers.includes(500_000_000));
  const upperBoundary = getPaginationRange(Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER, 100, 100);
  assert.ok(upperBoundary.includes(Number.MAX_SAFE_INTEGER));
  assert.deepEqual(getPaginationRange(9, 1, 0, 0), [1]);
  assert.deepEqual(getPaginationRange(3, Number.MAX_SAFE_INTEGER + 1), []);
});

test("ellipsis represents at least two omitted pages", () => {
  assert.deepEqual(getPaginationRange(3, 5, 0, 2), [1, 2, 3, 4, 5]);
  assert.deepEqual(getPaginationRange(2, 4, 0, 1), [1, 2, 3, 4]);
  assert.deepEqual(getPaginationRange(50, 100, 1, 1).filter((item) => typeof item === "string"), ["ellipsis-start", "ellipsis-end"]);
});

test("SSR renders canonical controls and truthful boundaries", () => {
  const root = renderMarkup(<Pagination page={2} pageCount={8} onPageChange={() => undefined} />);
  const current = root.querySelector('button[aria-current="page"]');
  assert.ok(current);
  assert.equal(current?.getAttribute("data-size"), "base");
  assert.equal(current?.getAttribute("data-shape"), "square");
  assert.equal(root.querySelector('button[aria-label="Previous page"]')?.getAttribute("data-size"), "icon");
  assert.equal(root.querySelector('button[aria-label="Next page"]')?.getAttribute("data-size"), "icon");
  assert.ok(root.querySelector('button[aria-label="Previous page"]')?.classList.contains("ui-button--ghost"));
  assert.equal(current?.querySelector(".ui-pagination__number")?.textContent, "2");
  assert.equal(root.querySelectorAll('button[aria-current="page"]').length, 1);

  const empty = renderMarkup(<Pagination page={9} pageCount={0} />);
  assert.ok(empty.querySelector(".ui-pagination--empty"));
  assert.equal(empty.querySelectorAll("button").length, 0);

  const onePage = renderMarkup(<Pagination page={9} pageCount={1} onPageChange={() => undefined} />);
  assert.equal(onePage.querySelector('button[aria-label="Page 1"]')?.hasAttribute("disabled"), true);
});

test("missing callback and loading state block real controls", () => {
  const readOnly = renderMarkup(<Pagination page={3} pageCount={8} />);
  assert.equal([...readOnly.querySelectorAll("button")].every((button) => button.hasAttribute("disabled")), true);
  const loading = renderMarkup(<Pagination page={3} pageCount={8} loading onPageChange={() => undefined} />);
  assert.equal(loading.querySelector("nav")?.getAttribute("aria-busy"), "true");
  assert.equal([...loading.querySelectorAll("button")].every((button) => button.hasAttribute("disabled")), true);
});

async function mount(node: React.ReactElement) {
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  await act(async () => { root.render(node); });
  return { host, root };
}

test("jump editor reports invalid input, confirms valid input, and restores Escape focus", async () => {
  const changes: number[] = [];
  function Harness() {
    const [page, setPage] = useState(50);
    return <Pagination page={page} pageCount={100} onPageChange={(next) => { changes.push(next); setPage(next) }} />;
  }
  const { host, root } = await mount(<Harness />);
  const trigger = host.querySelector('button[aria-label="Jump to a later page"]') as HTMLButtonElement;
  await act(async () => { trigger.click(); });
  const input = host.querySelector('input[aria-label="Jump to page"]') as HTMLInputElement;
  assert.ok(input);
  const valueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")?.set;
  valueSetter?.call(input, "101");
  await act(async () => { input.dispatchEvent(new window.Event("input", { bubbles: true })); });
  await act(async () => { input.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Enter", bubbles: true })); });
  assert.equal(host.querySelector('[role="alert"]')?.textContent, "Enter a page from 1 to 100.");
  assert.equal(input.getAttribute("aria-invalid"), "true");

  await act(async () => { input.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Escape", bubbles: true })); });
  await act(async () => { await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve())); });
  const restoredTrigger = host.querySelector('button[aria-label="Jump to a later page"]') as HTMLButtonElement;
  assert.equal(document.activeElement === restoredTrigger, true, "Escape focuses the recreated ellipsis trigger");
  assert.equal(host.querySelector('input[aria-label="Jump to page"]'), null);

  await act(async () => { restoredTrigger.click(); });
  const validInput = host.querySelector('input[aria-label="Jump to page"]') as HTMLInputElement;
  valueSetter?.call(validInput, "75");
  await act(async () => { validInput.dispatchEvent(new window.Event("input", { bubbles: true })); });
  await act(async () => { validInput.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Enter", bubbles: true })); });
  assert.deepEqual(changes, [75]);
  assert.equal(host.querySelector('button[aria-current="page"]')?.textContent, "75");
  root.unmount();
  host.remove();
});

test("jump errors sit below all controls for either ellipsis and clear on editing", async () => {
  for (const page of [1, 8]) {
    const { host, root } = await mount(<Pagination page={page} pageCount={8} onPageChange={() => undefined} />);
    try {
      const trigger = host.querySelector('button[aria-label^="Jump to"]') as HTMLButtonElement;
      await act(async () => { trigger.click(); });
      const input = host.querySelector('input[aria-label="Jump to page"]') as HTMLInputElement;
      const items = host.querySelector(".ui-pagination__items")!;
      const controls = [...items.querySelectorAll("button, input")];
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")!.set!;
      setter.call(input, "40");
      await act(async () => { input.dispatchEvent(new window.Event("input", { bubbles: true })); });
      await act(async () => { input.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Enter", bubbles: true })); });
      const error = host.querySelector('[role="alert"]')!;
      assert.equal(error.textContent, "Enter a page from 1 to 8.");
      assert.equal(error.parentElement, host.querySelector("nav"), "feedback belongs to the whole pagination");
      assert.equal(error.previousElementSibling, items, "feedback follows every control");
      assert.deepEqual([...items.querySelectorAll("button, input")], controls, "invalid submission preserves the controls");
      assert.ok(items.querySelector('button[aria-label="Next page"]'));
      assert.equal(input.getAttribute("aria-describedby"), error.id);
      assert.equal(input.getAttribute("aria-invalid"), "true");
      setter.call(input, "4");
      await act(async () => { input.dispatchEvent(new window.Event("input", { bubbles: true })); });
      assert.equal(host.querySelector('[role="alert"]'), null);
      assert.equal(input.hasAttribute("aria-describedby"), false);
      assert.equal(input.hasAttribute("aria-invalid"), false);
    } finally {
      await act(async () => { root.unmount(); });
      host.remove();
    }
  }
});

test("controlled page and count changes cancel a stale jump editor", async () => {
  const { host, root } = await mount(<Pagination page={50} pageCount={100} onPageChange={() => undefined} />);
  const trigger = host.querySelector('button[aria-label="Jump to a later page"]') as HTMLButtonElement;
  await act(async () => { trigger.click(); });
  assert.ok(host.querySelector('input[aria-label="Jump to page"]'));
  await act(async () => { root.render(<Pagination page={20} pageCount={40} onPageChange={() => undefined} />); });
  assert.equal(host.querySelector('input[aria-label="Jump to page"]'), null);
  root.unmount();
  host.remove();
});

test("jump editor rejects decimals, signs, text and invalid paste without changing the page", async () => {
  const changes: number[] = [];
  const { host, root } = await mount(<Pagination page={2} pageCount={48} onPageChange={page => changes.push(page)} />);
  await act(async () => { (host.querySelector('button[aria-label="Jump to a later page"]') as HTMLButtonElement).click(); });
  const input = host.querySelector('input[aria-label="Jump to page"]') as HTMLInputElement;
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")!.set!;
  assert.equal(input.getAttribute("inputmode"), "numeric");
  assert.equal(input.getAttribute("pattern"), "[0-9]*");
  for (const value of ["12.5", "-2", "+2", "2e1", "abc", "3 4"]) {
    setter.call(input, value);
    await act(async () => { input.dispatchEvent(new window.Event("input", { bubbles: true })); });
    assert.equal(input.value, "", value);
  }
  const paste = new window.Event("paste", { bubbles: true, cancelable: true });
  Object.defineProperty(paste, "clipboardData", { value: { getData: () => "12.5" } });
  await act(async () => { input.dispatchEvent(paste); });
  assert.equal(paste.defaultPrevented, true);
  setter.call(input, "12");
  await act(async () => { input.dispatchEvent(new window.Event("input", { bubbles: true })); });
  assert.equal(input.value, "12");
  await act(async () => { input.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Enter", bubbles: true })); });
  assert.deepEqual(changes, [12]);
  await act(async () => { root.unmount(); });
  host.remove();
});

test("losing the page callback closes the editor", async () => {
  const { host, root } = await mount(<Pagination page={2} pageCount={48} onPageChange={() => undefined} />);
  await act(async () => { (host.querySelector('button[aria-label="Jump to a later page"]') as HTMLButtonElement).click(); });
  await act(async () => { root.render(<Pagination page={2} pageCount={48} />); });
  assert.equal(host.querySelector("input"), null);
  await act(async () => { root.unmount(); });
  host.remove();
});


test("adjacent Pagination uses real labeled links and handles first/last boundaries", () => {
 const full=renderToStaticMarkup(<Pagination.Navigation previous={{href:"/components/tabs",label:"Tabs"}} next={{href:"/components/tree-view",label:"Tree View"}} />);
 assert.match(full,/href="\/components\/tabs"/);
 assert.match(full,/aria-label="Previous: Tabs"/);
 assert.match(full,/href="\/components\/tree-view"/);
 assert.match(full,/aria-label="Next: Tree View"/);
 assert.doesNotMatch(full,/<button/);
 const fragment=JSDOM.fragment(full);
 for(const link of fragment.querySelectorAll("a")) assert.equal(link.getAttribute("role"),null,"adjacent destinations retain native link semantics");
 assert.match(full, /aria-label="Previous: Tabs"[^>]*>[\s\S]*?lucide-chevron-left[\s\S]*?Tabs<\/a>/);
 assert.match(full, /aria-label="Next: Tree View"[^>]*>Tree View[\s\S]*?lucide-chevron-right[\s\S]*?<\/a>/);
 const first=renderToStaticMarkup(<Pagination.Navigation next={{href:"/next",label:"Next component"}} />);
 assert.doesNotMatch(first,/Previous:/);
 assert.equal(renderToStaticMarkup(<Pagination.Navigation />),"");
});

test("adjacent Pagination composes a client link without losing native semantics or icon order", () => {
  function ClientLink({to, ...props}: React.ComponentPropsWithoutRef<"a"> & {to:string}) {
    return <a {...props} href={to} data-client-link="true" />;
  }
  const html = renderToStaticMarkup(<Pagination.Navigation next={{href:"/docs/styling",label:"Styling",render:<ClientLink to="/docs/styling"/>}} />);
  const anchor = JSDOM.fragment(html).querySelector("a")!;
  assert.equal(anchor.getAttribute("href"), "/docs/styling");
  assert.equal(anchor.getAttribute("data-client-link"), "true");
  assert.equal(anchor.getAttribute("role"), null);
  assert.equal(anchor.getAttribute("aria-label"), "Next: Styling");
  assert.equal(anchor.firstChild!.textContent, "Styling");
  assert.equal(anchor.lastElementChild!.classList.contains("lucide-chevron-right"), true);
});

test("documentation footer aligns a previous-only destination to the start", () => {
  const sheet = postcss.parse(readFileSync("apps/web/src/web.css", "utf8"));
  const styles = sheet.nodes.filter(node => node.type === "rule" && node.selector.includes(".web-docs-footer")).map(node => node.toString()).join("\n");
  for (const links of [{previous:{href:"/previous",label:"Previous"}}, {next:{href:"/next",label:"Next"}}, {previous:{href:"/previous",label:"Previous"},next:{href:"/next",label:"Next"}}]) {
    const markup = renderToStaticMarkup(<Pagination.Navigation {...links} className="web-docs-footer" />);
    const page = new JSDOM(`<style>${styles}</style>${markup}`);
    try {
      const previous = page.window.document.querySelector('a[aria-label^="Previous:"]');
      const next = page.window.document.querySelector('a[aria-label^="Next:"]');
      if (previous) assert.notEqual(page.window.getComputedStyle(previous).marginLeft, "auto", "previous stays at start when no next destination exists");
      if (next) assert.equal(page.window.getComputedStyle(next).marginLeft, "auto", "next stays at the trailing edge");
    } finally { page.window.close(); }
  }
});
