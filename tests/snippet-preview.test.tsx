import test, { after } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/", pretendToBeVisual: true });
for (const key of ["window", "document", "HTMLElement", "Element", "Node", "Event", "MouseEvent", "KeyboardEvent", "MutationObserver", "getComputedStyle", "navigator"]) {
  Object.defineProperty(globalThis, key, { value: (dom.window as any)[key], configurable: true, writable: true });
}
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
(globalThis as any).requestAnimationFrame = dom.window.requestAnimationFrame.bind(dom.window);
(globalThis as any).cancelAnimationFrame = dom.window.cancelAnimationFrame.bind(dom.window);
dom.window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} }) as any;
after(() => dom.window.close());
const React = require("react") as typeof import("react");
const { act } = React;
const { createRoot } = require("react-dom/client") as typeof import("react-dom/client");
const { SnippetPreview } = require("../src/components/ui/snippet-preview") as typeof import("../src/components/ui/snippet-preview");
const { Accordion } = require("../src/components/ui/accordion") as typeof import("../src/components/ui/accordion");
async function mount(node: React.ReactNode) {
  const host = document.createElement("div"); document.body.append(host);
  const root = createRoot(host);
  await act(async () => root.render(node));
  return { host, async update(node: React.ReactNode) { await act(async () => root.render(node)); }, async close() { await act(async () => root.unmount()); host.remove(); } };
}
function button(host: HTMLElement, label: string) {
  return [...host.querySelectorAll("button")].find(b => b.textContent === label || b.getAttribute("aria-label") === label) as HTMLButtonElement;
}
async function click(node: HTMLElement) { await act(async () => node.click()); }
function clipboard(writeText: (text: string) => Promise<void>) {
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
}

test("switching a nested recipe source preserves the open accordion item", async () => {
  const view = await mount(<Accordion.Root defaultValue={["loading"]}>
    <Accordion.Item value="loading"><Accordion.Header><Accordion.Trigger>Application loading</Accordion.Trigger></Accordion.Header><Accordion.Panel>
      <SnippetPreview code={'export default () => <p>Opening</p>;'} language="jsx" filename="loading.jsx" cssCode="p { margin: 0; }"><p>Opening</p></SnippetPreview>
    </Accordion.Panel></Accordion.Item>
    <Accordion.Item value="report"><Accordion.Header><Accordion.Trigger>Research report</Accordion.Trigger></Accordion.Header><Accordion.Panel><p>Report</p></Accordion.Panel></Accordion.Item>
  </Accordion.Root>);
  try {
    await click(button(view.host, "View Code"));
    const css = view.host.querySelector('[role="tab"][aria-label="CSS source, Component.css"]') as HTMLElement;
    await act(async () => css.focus());
    await click(css);
    assert.equal(css.getAttribute("aria-selected"), "true");
    assert.equal(button(view.host, "Application loading").getAttribute("aria-expanded"), "true");
    assert.equal(button(view.host, "Research report").getAttribute("aria-expanded"), "false");
    assert.match(view.host.textContent ?? "", /margin/);
    assert.ok(button(view.host, "Collapse"));
  } finally { await view.close(); }
});

test("source labels, fallback filename and clipboard follow the declared language", async () => {
  const code = 'export default () => <p>Ready</p>;';
  const copied: string[] = []; clipboard(async text => { copied.push(text); });
  const view = await mount(<SnippetPreview code={code} language="jsx"><p>Ready</p></SnippetPreview>);
  try {
    assert.ok(view.host.querySelector('[role="tab"][aria-label="JSX source, Component.jsx"]'));
    await click(button(view.host, "View Code"));
    await click(button(view.host, "Copy code"));
    assert.deepEqual(copied, [code]);
    assert.equal(view.host.querySelector('.ui-snippet-preview')?.getAttribute('data-source-language'), 'jsx');
  } finally { await view.close(); }
});

test("SnippetPreview composes LayerCard and headed Snippet source, with shared syntax and metadata", async () => {
  const code = "const ready = true;\nconsole.log(ready);";
  const view = await mount(<SnippetPreview code={code} filename="Ready.tsx"><span>Review ready</span></SnippetPreview>);
  try {
    const card = view.host.querySelector(".ui-snippet-preview[data-ui-layer-card]") as HTMLElement;
    assert.equal(card.getAttribute("data-secondary-placement"), "bottom");
    assert.equal(card.querySelector(".ui-layer-card__primary .ui-snippet-preview-stage")?.textContent, "Review ready");
    const snippet = card.querySelector(".ui-layer-card__secondary .ui-snippet") as HTMLElement;
    assert.ok(snippet);
    assert.equal(snippet.querySelector(".ui-snippet-heading"), null);
    assert.equal(snippet.querySelector(".ui-snippet-header")?.nextElementSibling?.hasAttribute("hidden"), true);
    assert.equal(snippet.getAttribute("data-source-filename"), "Ready.tsx");
    assert.equal(card.getAttribute("data-source-filename"), "Ready.tsx");
    assert.equal(snippet.querySelector('[role="tab"][aria-label="TSX source, Ready.tsx"]')?.textContent, "TSX");
    await click(button(view.host, "View Code"));
    const source = snippet.querySelector(".ui-syntax-code")!;
    assert.ok(source.querySelector(".ui-syntax-code__numbers"));
    await click(button(view.host, "Collapse"));
    assert.equal(snippet.querySelector('[id][hidden]')?.childElementCount, 0);
  } finally { await view.close(); }
});

test("SnippetPreview copies the full active source and keeps disclosure open across source changes", async () => {
  const value = "npm run build\r\n";
  const copied: string[] = []; clipboard(async text => { copied.push(text); });
  const view = await mount(<SnippetPreview code={value} language="bash" cssCode="p { color: red; }" cssFilename="Build.css"><span>Build project</span></SnippetPreview>);
  try {
    await click(button(view.host, "View Code"));
    assert.equal(view.host.querySelector(".ui-syntax-code__numbers"), null);
    await click(button(view.host, "Copy code"));
    assert.deepEqual(copied, [value]);
    assert.match(view.host.querySelector('[role="status"]')?.textContent ?? "", /Code copied/);
    await click([...view.host.querySelectorAll('[role="tab"]')].find(tab => tab.textContent === "CSS") as HTMLElement);
    assert.equal(view.host.querySelector(".ui-snippet-preview")?.getAttribute("data-source-filename"), "Build.css");
    assert.equal(view.host.querySelector('button[aria-expanded="true"]')?.textContent, "Collapse");
    await click(button(view.host, "Copy CSS"));
    assert.deepEqual(copied, [value, "p { color: red; }"]);
  } finally { await view.close(); }
});

test("missing, empty and whitespace CSS hide the CSS tab while preserving code copy", async () => {
  for (const cssCode of [undefined, "", "  \n\t"]) {
    const copied: string[] = []; clipboard(async text => { copied.push(text); });
    const view = await mount(<SnippetPreview code="const ready = true;" cssCode={cssCode}><span>Review</span></SnippetPreview>);
    try {
      assert.equal(view.host.querySelectorAll('[role="tab"]').length, 1);
      assert.equal(view.host.querySelector('[role="tab"][aria-label^="CSS"]'), null);
      await click(button(view.host, "View Code"));
      await click(button(view.host, "Copy code"));
      assert.deepEqual(copied, ["const ready = true;"]);
    } finally { await view.close(); }
  }
});

test("source and supporting asset links share the existing action row without requiring disclosure", async () => {
  const view = await mount(<SnippetPreview code={'<img src="/sample.png" />'} assetsHref="/example-source/assets/images.zip" sourceHref="https://github.com/example/library/blob/main/example.tsx"><span>Review</span></SnippetPreview>);
  try {
    const assets = view.host.querySelector('a[aria-label="Download example assets"]')!;
    assert.equal(assets.getAttribute("href"), "/example-source/assets/images.zip");
    assert.ok(assets.hasAttribute("download"));
    assert.ok(assets.closest(".ui-snippet-actions"));
    assert.equal(view.host.querySelector('a[aria-label="View example on GitHub"]')?.getAttribute("href"), "https://github.com/example/library/blob/main/example.tsx");
    assert.equal(button(view.host, "Copy code"), undefined);
    assert.ok(button(view.host, "View Code"));
  } finally { await view.close(); }
});

test("SnippetPreview shows copy only while expanded and clears feedback on collapse", async () => {
  const copied: string[] = []; clipboard(async text => { copied.push(text); });
  const view = await mount(<SnippetPreview code="const ready = true;"><span>Review</span></SnippetPreview>);
  try {
    assert.equal(button(view.host, "Copy code"), undefined);
    await click(button(view.host, "View Code"));
    const copy = button(view.host, "Copy code");
    assert.ok(copy.querySelector("svg"), "expanded header copy has an icon");
    assert.ok(copy.closest(".ui-snippet-header"), "copy is in the header");
    await click(copy);
    assert.deepEqual(copied, ["const ready = true;"]);
    assert.ok(button(view.host, "Code copied"));
    await click(button(view.host, "Collapse"));
    assert.equal(button(view.host, "Copy code"), undefined);
    assert.equal(view.host.querySelector('[role="status"]')?.textContent, "");
    await click(button(view.host, "View Code"));
    assert.ok(button(view.host, "Copy code"));
  } finally { await view.close(); }
});


test("changing from CSS to a CSS-free example resets displayed and copied source metadata", async () => {
  const copied: string[] = []; clipboard(async text => { copied.push(text); });
  const view = await mount(<SnippetPreview code="<p>Styled</p>" cssCode="p { color: red; }"><p>Styled</p></SnippetPreview>);
  try {
    await click(button(view.host, "View Code"));
    await click(view.host.querySelector('[role="tab"][aria-label^="CSS"]') as HTMLElement);
    await view.update(<SnippetPreview code="<p>Plain</p>" filename="plain.jsx" language="jsx"><p>Plain</p></SnippetPreview>);
    assert.equal(view.host.querySelector('[role="tab"][aria-label^="CSS"]'), null);
    assert.equal(view.host.querySelector('.ui-snippet-preview')?.getAttribute('data-source-filename'), 'plain.jsx');
    await click(button(view.host, "Copy code"));
    assert.deepEqual(copied, ['<p>Plain</p>']);
  } finally { await view.close(); }
});
