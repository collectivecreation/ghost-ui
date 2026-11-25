import { test, after } from "node:test";
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/", pretendToBeVisual: true });
for (const key of ["window", "document", "HTMLElement", "Element", "Node", "Event", "MouseEvent", "KeyboardEvent", "MutationObserver", "navigator", "getComputedStyle"]) {
  Object.defineProperty(globalThis, key, { value: (dom.window as any)[key], configurable: true, writable: true });
}
class ResizeObserverStub { observe() {} unobserve() {} disconnect() {} }
(globalThis as any).ResizeObserver = ResizeObserverStub;
(dom.window.HTMLElement.prototype as any).getAnimations = () => [];
(globalThis as any).requestAnimationFrame = (callback: FrameRequestCallback) => setTimeout(callback, 0);
(globalThis as any).cancelAnimationFrame = (id: number) => clearTimeout(id);
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

const React = require("react") as typeof import("react");
const { act } = React;
const { createRoot } = require("react-dom/client") as typeof import("react-dom/client");
const { renderToStaticMarkup } = require("react-dom/server") as typeof import("react-dom/server");
const { Snippet } = require("../src/components/ui/snippet") as typeof import("../src/components/ui/snippet");

test("Snippet distinguishes contextual defaults from an explicit appearance", () => {
  assert.doesNotMatch(renderToStaticMarkup(<Snippet value="default" />), /data-appearance=/);
  for (const appearance of ["subtle", "outline"] as const) {
    assert.match(renderToStaticMarkup(<Snippet value={appearance} appearance={appearance} />), new RegExp(`data-appearance="${appearance}"`));
  }
});
const { logicalLineCount } = require("../src/components/ui/syntax-code") as typeof import("../src/components/ui/syntax-code");
const selectRecipes = require("../apps/web/src/demos/ui-code/generated/select.json") as Record<string, {code:string;css?:string;filename:string;cssFilename?:string}>;

after(() => dom.window.close());

function clipboard(writeText: (value: string) => Promise<void>) {
  Object.defineProperty(dom.window.navigator, "clipboard", { configurable: true, value: { writeText } });
}

function flush() {
  return new Promise<void>((resolve) => setTimeout(resolve, 0));
}

test("Snippet SSR keeps full copyable code without running syntax grammars", () => {
  const source = "const first = 1;\nconst second = 2;\nconst third = 3;";
  const markup = renderToStaticMarkup(<Snippet value={source} collapsible initialLines={1} maxExpandedLines={1} language="typescript" />);
  assert.match(markup, /const/);
  assert.match(markup, /third/);
  assert.doesNotMatch(markup, /class="token/);
  assert.match(markup, /ui-syntax-code__numbers/);
  assert.match(markup, /ui-button--glass/);
  const inline = renderToStaticMarkup(<p>Run <Snippet variant="inline" value="npm run typecheck" language="bash" /> now.</p>);
  assert.doesNotMatch(inline, /<div|<pre/);
  assert.match(inline, /<code[^>]*class="ui-syntax-code__code"/);
  assert.match(inline, /npm run typecheck/);
  assert.match(inline, /ui-button--text/);
  assert.doesNotMatch(inline, /ui-button--glass/);
  const headed = renderToStaticMarkup(<Snippet variant="block" title="Example" value={source} />);
  assert.match(headed, /ui-snippet-actions/);
  assert.match(headed, /ui-button--ghost/);
  assert.doesNotMatch(headed, /ui-button--glass/);
  const text = renderToStaticMarkup(<Snippet variant="inline" contentType="text" value="<plain>" />);
  assert.doesNotMatch(text, /<div|<pre|ui-syntax-code/);
  assert.match(text, /&lt;plain&gt;/);
});

test("SyntaxCode line policy ignores terminal delimiters but counts interior blanks", () => {
  assert.equal(logicalLineCount(""), 0);
  assert.equal(logicalLineCount("  \t"), 1);
  assert.equal(logicalLineCount("line\n"), 1);
  assert.equal(logicalLineCount("line\r\n\r\nnext\r\n"), 3);
  assert.equal(logicalLineCount("line\n\n"), 1);
  const terminal = renderToStaticMarkup(<Snippet value={"line\r\n"} language="typescript" />);
  assert.doesNotMatch(terminal, /ui-syntax-code__numbers/);
  const interior = renderToStaticMarkup(<Snippet value={"line\r\n\r\nnext"} language="typescript" />);
  assert.match(interior, /line/);
  const interiorLf = renderToStaticMarkup(<Snippet value={"line\n\nnext"} language="typescript" />);
  assert.equal((interiorLf.match(/ui-syntax-code__numbers/g) ?? []).length, 1);
  const unknown = renderToStaticMarkup(<Snippet value="<script>&" language="not-registered" />);
  assert.match(unknown, /&lt;script&gt;&amp;/);
  assert.doesNotMatch(unknown, /class="token"/);
});

test("collapsed multiline snippets retain visible line numbers and source identity", async () => {
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  const value = "first\r\n\r\nthird\r\n";
  const numbers = () => [...host.querySelectorAll(".ui-syntax-code__numbers > span")].map(node => node.textContent);
  await act(async () => root.render(<Snippet value={value} collapsible initialLines={1} />));
  assert.deepEqual(numbers(), ["1"]);
  assert.doesNotMatch(host.textContent ?? "", /third/);
  await act(async () => (host.querySelector("button[aria-expanded]") as HTMLButtonElement).click());
  assert.deepEqual(numbers(), ["1", "2", "3"]);
  await act(async () => (host.querySelector("button[aria-expanded]") as HTMLButtonElement).click());
  assert.deepEqual(numbers(), ["1"]);
  await act(async () => root.render(<Snippet value="single\n" collapsible initialLines={1} />));
  assert.deepEqual(numbers(), []);
  for (const [source, initialLines] of [["\nnext", 1], ["first\n\nthird", 2]] as const) {
    await act(async () => root.render(<Snippet value={source} collapsible initialLines={initialLines} />));
    assert.deepEqual(numbers(), Array.from({ length: initialLines }, (_,index) => String(index + 1)));
  }
  await act(async () => root.unmount());
  host.remove();
});

test("Snippet copies the full active value and resets feedback on source changes", async () => {
  const writes: string[] = [];
  clipboard(async (value) => { writes.push(value); });
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  const sources = [
    { id: "one", label: "One", value: "line one\nline two\nline three", language: "text" },
    { id: "two", label: "Two", value: "replacement", language: "text" },
  ];
  await act(async () => root.render(<Snippet value="line one\nline two\nline three" sources={sources} activeSource="one" collapsible initialLines={1} maxExpandedLines={3} />));
  assert.ok(host.querySelector('.ui-snippet[data-collapsed] .ui-snippet-content'));
  assert.doesNotMatch(host.textContent ?? "", /line three/, "collapsed source does not mount invisible code lines");
  assert.ok(host.querySelector('button[aria-label="Copy"]'));
  const copy = host.querySelector('button[aria-label="Copy"]') as HTMLButtonElement;
  await act(async () => { copy.click(); await flush(); });
  assert.deepEqual(writes, ["line one\nline two\nline three"]);
  assert.match(host.textContent ?? "", /Copied\./);
  const showMore = host.querySelector('button[aria-expanded="false"]') as HTMLButtonElement;
  await act(async () => showMore.click());
  assert.equal(host.querySelector('.ui-snippet[data-collapsed]'), null);
  assert.equal(host.querySelector(".ui-snippet")?.getAttribute("style")?.includes("--snippet-scroll-lines: 3"), true);
  // Expanding may outlast the transient feedback timer on a busy test host.
  const expandedCopy = host.querySelector('button[aria-label="Copied"], button[aria-label="Copy"]') as HTMLButtonElement;
  await act(async () => { expandedCopy.click(); await flush(); });
  assert.deepEqual(writes, ["line one\nline two\nline three", "line one\nline two\nline three"]);
  await act(async () => root.render(<Snippet value="line one\nline two\nline three" sources={sources} activeSource="two" collapsible maxExpandedLines={3} />));
  assert.doesNotMatch(host.textContent ?? "", /Copied\./);
  assert.match(host.textContent ?? "", /replacement/);
  assert.equal(host.querySelector('button[aria-expanded]'), null);
  await act(async () => root.unmount());
  host.remove();
});

test("Snippet reports real clipboard rejection and keeps copy disabled for empty values", async () => {
  clipboard(async () => { throw new Error("denied"); });
  Object.defineProperty(document, "execCommand", { configurable: true, value: () => false });
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  await act(async () => root.render(<Snippet value="cannot copy" />));
  const copy = host.querySelector('button[aria-label="Copy"]') as HTMLButtonElement;
  await act(async () => { copy.click(); await flush(); });
  assert.match(host.textContent ?? "", /Copy failed\. Select and copy the text manually\./);
  await act(async () => root.render(<Snippet value="" />));
  assert.equal((host.querySelector('button[aria-label="Copy"]') as HTMLButtonElement).disabled, true);
  assert.match(host.textContent ?? "", /No source\./);
  await act(async () => root.unmount());
  host.remove();
});

test("Snippet clipboard fallback restores focus to the copy control", async () => {
  Object.defineProperty(dom.window.navigator, "clipboard", { configurable: true, value: undefined });
  Object.defineProperty(document, "execCommand", { configurable: true, value: () => true });
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  await act(async () => root.render(<Snippet value="fallback copy" />));
  const copy = host.querySelector('button[aria-label="Copy"]') as HTMLButtonElement;
  copy.focus();
  await act(async () => { copy.click(); await flush(); });
  assert.equal(document.activeElement, copy);
  await act(async () => root.unmount());
  host.remove();
});

test("Snippet keeps controlled source and expanded callbacks controlled", async () => {
  clipboard(async () => undefined);
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  const sourceChanges: string[] = [];
  const expandedChanges: boolean[] = [];
  const sources = [{ id: "one", label: "One", value: "a\nb" }, { id: "two", label: "Two", value: "c\nd" }];
  await act(async () => root.render(<Snippet value="a\nb" sources={sources} activeSource="one" expanded={false} collapsible initialLines={1} onSourceChange={(id) => sourceChanges.push(id)} onExpandedChange={(next) => expandedChanges.push(next)} />));
  const disclosure = host.querySelector('button[aria-expanded="false"]') as HTMLButtonElement;
  await act(async () => disclosure.click());
  assert.deepEqual(expandedChanges, [true]);
  assert.equal(host.querySelector(".ui-syntax-code__code")?.textContent, "a", "controlled collapse keeps only its first source line mounted");
  const tab = [...host.querySelectorAll("button")].find((button) => button.textContent?.includes("Two")) as HTMLButtonElement;
  await act(async () => tab.click());
  assert.deepEqual(sourceChanges, ["two"]);
  assert.match(host.textContent ?? "", /a/);
  await act(async () => root.unmount());
  host.remove();
});

test("Snippet controlled callbacks drive source tabs and copy from the rendered source", async () => {
  const copied: string[] = [];
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  const sources = [{ id: "npm", label: "npm", value: "npm install @base-ui/react" }, { id: "pnpm", label: "pnpm", value: "pnpm add @base-ui/react" }];
  function Harness() {
    const [activeSource, setActiveSource] = React.useState("npm");
    return <Snippet variant="block" sources={sources} value="" activeSource={activeSource} onSourceChange={setActiveSource} onCopy={(value) => { copied.push(value); }} />;
  }
  await act(async () => root.render(<Harness />));
  const pnpm = [...host.querySelectorAll('[role="tab"]')].find((tab) => tab.textContent?.trim() === "pnpm") as HTMLButtonElement;
  await act(async () => pnpm.click());
  assert.equal(host.querySelector('[role="tab"][aria-selected="true"]')?.textContent?.trim(), "pnpm");
  const copy = host.querySelector('button[aria-label="Copy"]') as HTMLButtonElement;
  await act(async () => { copy.click(); await flush(); });
  assert.deepEqual(copied, ["pnpm add @base-ui/react"]);
  assert.match(host.textContent ?? "", /Copied\./);
  await act(async () => root.unmount());
  host.remove();
});

test("Snippet demos use truthful package install commands", () => {
  const source = readFileSync("apps/web/src/demos/ui/snippet.tsx", "utf8");
  assert.doesNotMatch(source, /ghost-ui\.dev/);
  for (const manager of ["npm", "pnpm", "bun", "yarn"]) assert.match(source, new RegExp(`${manager} (?:install|add) @base-ui/react`));
});

test("Snippet sanitizes zero and non-finite line limits without losing source", () => {
  const markup = renderToStaticMarkup(<Snippet value="one\ntwo" collapsible initialLines={0} maxExpandedLines={Number.NaN} />);
  assert.match(markup, /one/);
  assert.match(markup, /two/);
});

test("Snippet hides a no-op disclosure when the expanded cap cannot exceed the initial cap", async () => {
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  const value = "one\ntwo\nthree";
  await act(async () => root.render(<Snippet value={value} collapsible initialLines={2} maxExpandedLines={2} />));
  assert.equal(host.querySelector('button[aria-expanded]'), null);
  await act(async () => root.render(<Snippet value={value} collapsible initialLines={2} maxExpandedLines={1} />));
  assert.equal(host.querySelector('button[aria-expanded]'), null);
  await act(async () => root.unmount());
  host.remove();
});

test("hide collapse mode discloses short, long, and empty sources and hides header copy while closed", async () => {
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  for (const value of ["short", "one\ntwo\nthree\nfour\nfive", ""]) {
    await act(async () => root.render(<Snippet value={value} collapseMode="hide" collapsible defaultExpanded={false} />));
    const disclosure = host.querySelector('button[aria-expanded="false"]') as HTMLButtonElement;
    assert.ok(disclosure);
    assert.ok(disclosure.getAttribute("aria-controls"));
    const panel = document.getElementById(disclosure.getAttribute("aria-controls")!) as HTMLElement;
    assert.equal(panel.hidden, true);
    assert.equal(panel.childElementCount, 0);
    assert.equal(host.querySelector('button[aria-label="Copy"]'), null);
    await act(async () => disclosure.click());
    assert.equal((host.querySelector('button[aria-expanded]') as HTMLButtonElement).getAttribute("aria-expanded"), "true");
    assert.equal(panel.hidden, false);
    assert.match(panel.textContent ?? "", value ? /short|one|five/ : /No source\./);
    assert.ok(host.querySelector('button[aria-label="Copy"]'));
    await act(async () => (host.querySelector('button[aria-expanded="true"]') as HTMLButtonElement).click());
    assert.equal(panel.hidden, true);
    assert.equal(panel.childElementCount, 0);
    assert.equal(host.querySelector('button[aria-label="Copy"]'), null);
  }
  await act(async () => root.unmount());
  host.remove();
});

test("hide collapse mode invalidates a pending copy result and retains controlled callbacks", async () => {
  const pending: Array<() => void> = [];
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  const expandedChanges: boolean[] = [];
  const sourceChanges: string[] = [];
  const sources = [
    { id: "tsx", label: "TSX", filename: "View.tsx", value: "export const View = () => null;" },
    { id: "css", label: "CSS", filename: "View.css", value: ".view { color: red; }" },
  ];
  const onCopy = () => new Promise<void>((resolve) => pending.push(resolve));
  await act(async () => root.render(<Snippet value="" sources={sources} activeSource="tsx" expanded={true} collapseMode="hide" collapsible onCopy={onCopy} onSourceChange={(id) => sourceChanges.push(id)} onExpandedChange={(next) => expandedChanges.push(next)} />));
  const copy = host.querySelector('button[aria-label="Copy"]') as HTMLButtonElement;
  await act(async () => { copy.click(); await flush(); });
  const disclosure = host.querySelector('button[aria-expanded="true"]') as HTMLButtonElement;
  await act(async () => disclosure.click());
  assert.deepEqual(expandedChanges, [false]);
  assert.equal((host.querySelector('button[aria-expanded]') as HTMLButtonElement).getAttribute("aria-expanded"), "true", "controlled disclosure stays controlled");
  await act(async () => root.render(<Snippet value="" sources={sources} activeSource="tsx" expanded={false} collapseMode="hide" collapsible onCopy={onCopy} onSourceChange={(id) => sourceChanges.push(id)} onExpandedChange={(next) => expandedChanges.push(next)} />));
  await act(async () => pending[0]?.());
  assert.doesNotMatch(host.textContent ?? "", /Copied\./);
  const panel = host.querySelector('[hidden]') as HTMLElement;
  assert.ok(panel);
  assert.equal(panel.childElementCount, 0);
  const css = [...host.querySelectorAll('[role="tab"]')].find((tab) => tab.textContent?.trim() === "CSS") as HTMLButtonElement;
  await act(async () => css.click());
  assert.deepEqual(sourceChanges, ["css"]);
  assert.equal(host.querySelector('[role="tab"][aria-selected="true"]')?.textContent?.trim(), "TSX", "controlled source stays controlled");
  await act(async () => root.unmount());
  host.remove();
});

test("Snippet preserves non-collapsible caps and never shrinks controlled expansion below the initial cap", async () => {
  const value = "one\ntwo\nthree\nfour";
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  await act(async () => root.render(<Snippet value={value} maxExpandedLines={2} />));
  assert.equal(host.querySelector(".ui-snippet")?.getAttribute("style")?.includes("--snippet-scroll-lines: 2"), true);
  await act(async () => root.render(<Snippet value={value} collapsible expanded initialLines={3} maxExpandedLines={1} />));
  assert.equal(host.querySelector(".ui-snippet")?.getAttribute("style")?.includes("--snippet-scroll-lines: 3"), true);
  await act(async () => root.unmount());
  host.remove();
});

test("Snippet uses an owned viewport selector and semantic token CSS", () => {
  const css = readFileSync("src/components/ui/snippet.css", "utf8");
  assert.match(css, /ui-snippet-viewport/);
  assert.match(css, /\.ui-snippet-empty[^}]*line-height/);
  assert.doesNotMatch(css, /\.ui-scroll-viewport/);
  assert.match(css, /\.ui-snippet-scroll\s*>\s*\.ui-snippet-viewport\s*\{\s*overscroll-behavior-y:\s*auto;/);
  const syntaxCss = readFileSync("src/components/ui/syntax-code.css", "utf8");
  assert.match(syntaxCss, /ui-syntax-code/);
  assert.match(syntaxCss, /font-size-mono-caption/);
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}/i);
});

test("Snippet invalidates late copy results after same-id source mutation and latest attempts", async () => {
  const deferred: Array<{ resolve: () => void; reject: () => void }> = [];
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  const onCopy = () => new Promise<void>((resolve, reject) => deferred.push({ resolve, reject }));
  await act(async () => root.render(<Snippet value="old" onCopy={onCopy} />));
  const copy = () => (host.querySelector('button[aria-label="Copy"]') as HTMLButtonElement).click();
  await act(async () => { copy(); await flush(); });
  await act(async () => root.render(<Snippet value="new" onCopy={onCopy} />));
  await act(async () => { deferred[0]?.resolve(); await flush(); });
  assert.doesNotMatch(host.textContent ?? "", /Copied\./);

  await act(async () => { copy(); copy(); await flush(); });
  await act(async () => { deferred[1]?.resolve(); await flush(); });
  assert.doesNotMatch(host.textContent ?? "", /Copied\./);
  await act(async () => { deferred[2]?.reject(); await flush(); });
  assert.match(host.textContent ?? "", /Copy failed/);
  await act(async () => root.unmount());
  host.remove();
});

 test("Snippet hide mode preserves non-collapsible content and uses one set of Basic header actions", async () => {
 const host = document.createElement("div"); document.body.append(host); const root = createRoot(host);
 try {
  await act(async () => root.render(<Snippet value="Review the release checklist" collapseMode="hide" />));
  assert.match(host.textContent ?? "", /Review the release checklist/);
  assert.equal(host.querySelector('[hidden]'), null);
  await act(async () => root.render(<Snippet value="Review the release checklist" collapseMode="hide" collapsible />));
  assert.equal(host.querySelectorAll('button[aria-expanded]').length, 1);
  const toggle = host.querySelector('button[aria-expanded]') as HTMLButtonElement;
  await act(async () => toggle.click());
  assert.equal(host.querySelectorAll('button[aria-label="Copy"]').length, 1);
  assert.match(host.textContent ?? "", /Review the release checklist/);
 } finally { await act(async () => root.unmount()); host.remove(); }
 });


test("headed Snippet keeps its separator by default and permits a flush header", () => {
  const basic = renderToStaticMarkup(<Snippet title="Install" value="npm install ghost-ui" />);
  const flush = renderToStaticMarkup(<Snippet title="Install" value="npm install ghost-ui" headerSeparator={false} />);
  assert.match(basic, /data-header-separator="true"/);
  assert.match(flush, /data-header-separator="false"/);
  assert.match(flush, /Install/);
  assert.match(flush, /aria-label="Copy"/);
});

test("promised clipboard content starts its write before the asynchronous value resolves", async () => {
  const {copySnippetValue} = require("../src/components/ui/snippet-copy") as typeof import("../src/components/ui/snippet-copy");
  const priorItem = Object.getOwnPropertyDescriptor(globalThis, "ClipboardItem");
  let resolve!: (value: string) => void;
  let writeStarted = false;
  let copied = "";
  class DeferredItem { constructor(public values: Record<string, Promise<Blob>>) {} }
  Object.defineProperty(globalThis, "ClipboardItem", {configurable:true,value:DeferredItem});
  Object.defineProperty(navigator, "clipboard", {configurable:true,value:{async write(items: DeferredItem[]) { writeStarted = true; copied = await (await items[0].values["text/plain"]).text(); }}});
  try {
    const pending = copySnippetValue(new Promise<string>(finish => { resolve = finish; }));
    assert.equal(writeStarted, true, "write belongs to the initiating gesture");
    assert.equal(copied, "");
    resolve("complete source");
    await pending;
    assert.equal(copied, "complete source");
  } finally { if(priorItem) Object.defineProperty(globalThis,"ClipboardItem",priorItem); else delete (globalThis as any).ClipboardItem; }
});

test("inline snippets keep their complete phrasing content even with block disclosure options", () => {
  const markup = renderToStaticMarkup(<Snippet variant="inline" value={"first\nlast"} collapsible initialLines={1} maxExpandedLines={2} />);
  assert.match(markup, /first\nlast/);
  assert.doesNotMatch(markup, /<pre/);
});

test("inline copy modes use one native button for the full value without nesting controls", async () => {
  const writes: string[] = [];
  clipboard(async value => { writes.push(value); });
  const host = document.createElement("div"); document.body.append(host);
  const root = createRoot(host);
  for (const inlineCopy of ["value", "inline", "floating"] as const) {
    await act(async () => root.render(<p>Run <Snippet variant="inline" inlineCopy={inlineCopy} copyVisibility="hover" value="npm run typecheck" language="bash" /> now.</p>));
    const button = host.querySelector("button") as HTMLButtonElement;
    assert.equal(host.querySelectorAll("button").length, 1);
    assert.equal(button.getAttribute("data-variant"), "text");
    assert.equal(button.classList.contains("ui-button--ghost"), false);
    assert.equal(button.textContent, "npm run typecheck");
    assert.equal(button.querySelector("button"), null);
    assert.equal(Boolean(button.querySelector(".ui-snippet-inline-icon")), inlineCopy !== "value");
    await act(async () => button.click());
    assert.equal(writes.at(-1), "npm run typecheck");
    assert.match(host.textContent ?? "", /Copied\./);
  }
  await act(async () => root.render(<Snippet variant="inline" value="disabled" disabled />));
  assert.equal((host.querySelector("button") as HTMLButtonElement).disabled, true);
  await act(async () => root.unmount()); host.remove();
});

test("floating Copy can reveal on tap and hide when the mouse leaves", async () => {
  const host = document.createElement("div"); document.body.append(host);
  const root = createRoot(host);
  await act(async () => root.render(<Snippet value="command" copyVisibility="hover" />));
  const snippet = host.querySelector(".ui-snippet") as HTMLElement;
  assert.equal(snippet.dataset.copyVisibility, "hover");
  assert.equal(snippet.dataset.copyRevealed, undefined);
  await act(async () => snippet.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true })));
  assert.equal(snippet.dataset.copyRevealed, "true");
  const leave = new MouseEvent("pointerout", { bubbles: true });
  Object.defineProperty(leave, "pointerType", { value: "mouse" });
  await act(async () => snippet.dispatchEvent(leave));
  assert.equal(snippet.dataset.copyRevealed, undefined);
  await act(async () => root.render(<Snippet variant="block" title="Hidden" collapseMode="hide" collapsible value="content" />));
  assert.equal(host.querySelector(".ui-snippet")?.getAttribute("data-content-hidden"), "true");
  await act(async () => (host.querySelector("button[aria-expanded]") as HTMLButtonElement).click());
  assert.equal(host.querySelector(".ui-snippet")?.hasAttribute("data-content-hidden"), false);
  await act(async () => root.unmount()); host.remove();
});

test("changing examples updates displayed and copied JSX/CSS while retaining the selected source tab", async () => {
  const recipes = [selectRecipes['preview-5'], selectRecipes['preview-6']];
  assert.notEqual(recipes[0].code, recipes[1].code);
  assert.notEqual(recipes[0].css, recipes[1].css);
  const writes: string[] = []; clipboard(async value => { writes.push(value); });
  const host = document.createElement('div'); document.body.append(host); const root = createRoot(host);
  async function show(recipe: typeof recipes[number], source: string) {
    await act(async () => root.render(<Snippet variant="block" value={recipe.code} activeSource={source} sources={[
      {id:'jsx',label:'JSX',value:recipe.code,language:'jsx',filename:recipe.filename},
      {id:'css',label:'CSS',value:recipe.css ?? '',language:'css',filename:recipe.cssFilename},
    ]}/>));
    const expected = source === 'jsx' ? recipe.code : recipe.css;
    assert.equal(host.querySelector('.ui-syntax-code__code')?.textContent, expected);
    await act(async () => (host.querySelector('button[aria-label="Copy"]') as HTMLButtonElement).click());
    assert.equal(writes.at(-1), expected);
  }
  try {
    for (const source of ['jsx','css']) for (const recipe of recipes) await show(recipe,source);
    assert.equal(writes.length,4);
  } finally {await act(async () => root.unmount()); host.remove();}
});

test("Snippet places the neutral download link between disclosure and copy", () => {
  const host = document.createElement("div");
  host.innerHTML = renderToStaticMarkup(<Snippet value={'one\ntwo'} variant="block" collapsible initialLines={1} assetsHref="/example.zip" expandLabel="Show code" />);
  const actions = host.querySelector(".ui-snippet-actions")!;
  const download = actions.querySelector('a[download]')!;
  assert.equal(download.previousElementSibling?.textContent, "Show code");
  assert.equal(download.nextElementSibling?.getAttribute("aria-label"), "Copy");
  assert.match(download.className, /ui-button--ghost/);
});
