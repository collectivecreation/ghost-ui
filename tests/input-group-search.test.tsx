import test, { after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import postcss from "postcss";
import { JSDOM } from "jsdom";

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/", pretendToBeVisual: true });
for (const key of ["window", "document", "HTMLElement", "HTMLInputElement", "HTMLButtonElement", "Element", "Node", "NodeFilter", "Event", "FocusEvent", "KeyboardEvent", "MouseEvent", "navigator", "MutationObserver", "getComputedStyle", "DOMRect", "DocumentFragment"]) {
  Object.defineProperty(globalThis, key, { value: (dom.window as any)[key], configurable: true });
}
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
(globalThis as any).requestAnimationFrame = dom.window.requestAnimationFrame.bind(dom.window);
(globalThis as any).cancelAnimationFrame = dom.window.cancelAnimationFrame.bind(dom.window);
dom.window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} }) as any;
const React = require("react") as typeof import("react");
const { createRoot } = require("react-dom/client") as typeof import("react-dom/client");
const { InputGroup } = require("../src/components/ui/input-group") as typeof import("../src/components/ui/input-group");
const { Command } = require("../src/components/ui/command") as typeof import("../src/components/ui/command");
after(() => dom.window.close());

test("search feedback shares the result text column with no results, pending results and leading icons", () => {
  const command = postcss.parse(readFileSync("src/components/ui/command.css", "utf8"));
  const foundation = postcss.parse(readFileSync("src/components/ui/foundation.css", "utf8"));
  const gutter = (css: postcss.Root, prefix: string) => {
    let selector = "";
    css.walkRules(rule => { if (rule.selector.startsWith(prefix) && rule.nodes.some(node => node.type === "decl" && node.prop === "padding-inline-start")) selector = rule.selector; });
    assert.ok(selector, "a shared leading-column rule exists");
    return selector;
  };
  const commandGutter = gutter(command, ".ui-command-surface:has(");
  const popupGutter = gutter(foundation, ".ui-popup:has(");
  const emptyList = command.nodes.find(node => node.type === "rule" && node.selector === ".ui-command-list:empty") as postcss.Rule | undefined;
  assert.ok(emptyList?.nodes.some(node => node.type === "decl" && node.prop === "padding-block" && node.value === "0"), "an empty result list leaves no phantom space above loading or empty feedback");
  const beforeStatus = ".ui-command-list:has(+ .ui-command-status > .ui-list-feedback-content:not(:empty))";
  const pendingList = command.nodes.find(node => node.type === "rule" && node.selector === beforeStatus) as postcss.Rule | undefined;
  assert.ok(pendingList?.nodes.some(node => node.type === "decl" && node.prop === "padding-block-end" && node.value === "0"), "visible status owns its own top inset after populated results too");
  const search = '<div class="ui-command-search"><span class="ui-text-input-group-addon"><svg></svg></span><input /></div>';
  for (const family of ["command", "autocomplete", "combobox"]) {
    for (const count of [0, 1]) {
      for (const icon of [false, true]) {
        const isCommand = family === "command";
        const feedbackClass = isCommand ? "ui-command-status ui-list-status" : "ui-list-status";
        const itemClass = isCommand ? "ui-command-item" : "ui-menu-item";
        const page = new JSDOM(`<div class="${isCommand ? "ui-command-surface" : "ui-popup"}">${isCommand ? search : ""}<div class="ui-command-content"><div class="ui-command-list">${count ? `<div class="${itemClass}"><svg></svg><span>Page</span></div>` : ""}</div><div class="${feedbackClass}"><div class="ui-list-feedback-content">${icon ? "<svg></svg>" : ""}<span>Searching pages…</span></div></div></div></div>`);
        try {
          const status = page.window.document.querySelector(".ui-list-status")!;
          assert.equal(status.matches(isCommand ? commandGutter : popupGutter), !icon && (isCommand || count > 0), `${family}: ${count} results, leading icon ${icon}`);
          if (isCommand) {
            assert.equal(page.window.document.querySelector(".ui-command-list")!.matches(".ui-command-list:empty"), count === 0, "only an empty list loses its block insets");
            const list = page.window.document.querySelector(".ui-command-list")!;
            assert.ok(list.matches(beforeStatus), "pending feedback needs no additional list bottom inset");
            status.firstElementChild!.replaceChildren();
            assert.equal(list.matches(beforeStatus), false, "an idle live region retains normal list bottom spacing");
            status.firstElementChild!.innerHTML = `${icon ? "<svg></svg>" : ""}<span>No results found.</span>`;
            assert.ok(status.matches(".ui-command-content > :is(.ui-command-empty, .ui-command-status)"));
            status.className = "ui-command-empty";
            assert.equal(status.matches(commandGutter), !icon, "empty feedback retains the search column after the last item disappears");
          }
        } finally { page.window.close(); }
      }
    }
  }
  foundation.walkRules(".ui-list-feedback-content", rule => {
    assert.ok(rule.nodes.some(node => node.type === "decl" && node.prop === "align-items" && node.value === "flex-start"), "wrapped feedback keeps its icon on line one");
  });
});

async function mount(node: React.ReactNode) {
  const host = document.createElement("div"); document.body.append(host); const root = createRoot(host);
  await React.act(async () => root.render(node));
  return { host, close: async () => { await React.act(async () => root.unmount()); host.remove(); } };
}

test("Search preserves native refs, controlled input events and caller actions", async () => {
  const group = React.createRef<HTMLDivElement>(); const input = React.createRef<HTMLElement>(); const changes: string[] = [];
  function Example() {
    const [value, setValue] = React.useState("Research");
    return <InputGroup.Search ref={group} role="search" aria-label="Find pages" data-owner="caller">
      <InputGroup.Control ref={input} aria-label="Page query" name="query" value={value} onValueChange={next => { changes.push(next); setValue(next); }} />
      <InputGroup.Addon><button onClick={() => setValue("")}>Clear query</button></InputGroup.Addon>
    </InputGroup.Search>;
  }
  const app = await mount(<Example />);
  try {
    assert.equal(group.current, app.host.firstElementChild);
    assert.equal(group.current?.dataset.owner, "caller");
    assert.equal(group.current?.getAttribute("role"), "search");
    assert.ok(group.current?.classList.contains("ui-text-input-group-search"));
    const field = app.host.querySelector("input")!;
    assert.equal(input.current, field); assert.equal(field.dataset.controlSize, "base");
    await React.act(async () => {
      Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, "value")!.set!.call(field, "Launch");
      field.dispatchEvent(new dom.window.InputEvent("input", { bubbles: true, data: "Launch" }));
    });
    assert.deepEqual(changes, ["Launch"]); assert.equal(field.value, "Launch");
    await React.act(async () => app.host.querySelector("button")!.click());
    assert.equal(field.value, "");
  } finally { await app.close(); }
});

test("Command Search composes the canonical part and retains custom-render styling hooks", async () => {
  const normal = await mount(<Command.Root items={["Research"]}><Command.Inline><Command.Search><Command.Input aria-label="Command query" /></Command.Search><Command.List>{item => <Command.Item key={item} value={item}>{item}</Command.Item>}</Command.List></Command.Inline></Command.Root>);
  try { assert.ok(normal.host.querySelector(".ui-command-search.ui-text-input-group-search")); }
  finally { await normal.close(); }
  const custom = await mount(<Command.Root items={[]}><Command.Search render={<section data-custom="true" />}><Command.Input aria-label="Custom query" /></Command.Search></Command.Root>);
  try { assert.equal(custom.host.querySelector("section.ui-command-search.ui-search-header")?.getAttribute("data-custom"), "true"); }
  finally { await custom.close(); }
});

test("theme tokens drive one header recipe for all supported search compositions", () => {
  const theme = postcss.parse(readFileSync("design-system/tokens.css", "utf8"));
  const expected = { "--search-control-height": "var(--space-8)", "--search-padding-block": "var(--space-1)", "--search-padding-inline": "var(--space-4)", "--search-gap": "var(--space-2)" };
  for (const [prop, value] of Object.entries(expected)) {
    const matches: string[] = []; theme.walkDecls(prop, decl => { matches.push(decl.value); });
    assert.deepEqual(matches, [value], prop);
  }
  const css = postcss.parse(readFileSync("src/components/ui/input-group.css", "utf8"));
  const headers: postcss.Rule[] = []; css.walkRules(rule => { if (rule.nodes.some(node => node.type === "decl" && node.prop === "--ui-input-group-height" && node.value === "var(--search-control-height)")) headers.push(rule); });
  assert.equal(headers.length, 1, "one master header rule");
  for (const selector of [".ui-text-input-group-search", ".ui-search-header", ".ui-search-popup", ".ui-search-group"]) assert.ok(headers[0].selector.includes(selector), selector);
  const values = headers[0].nodes.filter(node => node.type === "decl").map(node => node.value).join(" ");
  for (const token of Object.keys(expected)) assert.ok(values.includes(`var(${token})`), token);
  const foundation = postcss.parse(readFileSync("src/components/ui/foundation.css", "utf8"));
  let padding: string | undefined; foundation.walkRules(".ui-popup", rule => { rule.walkDecls("padding", decl => { padding = decl.value; }); });
  assert.equal(padding, "var(--popup-padding)");
  const select = postcss.parse(readFileSync("src/components/ui/select.css", "utf8"));
  const layout = new Map<string, string>();
  select.walkRules(".ui-popup.ui-select-popup", rule => { rule.walkDecls(decl => { layout.set(decl.prop, decl.value); }); });
  assert.equal(layout.get("--ui-popup-padding"), "var(--space-1)");
  assert.equal(layout.get("padding"), "var(--ui-popup-padding)");
  assert.equal(layout.get("--ui-popup-item-padding-inline"), "var(--space-2)");
  let itemPadding: string | undefined;
  let indicatorPadding: string | undefined;
  select.walkRules(".ui-menu-item.ui-select-item", rule => {
    rule.walkDecls("padding-inline", decl => { itemPadding = decl.value; });
    rule.walkDecls("padding-inline-end", decl => { indicatorPadding = decl.value; });
  });
  assert.equal(itemPadding, "var(--ui-popup-item-padding-inline, var(--space-2))");
  assert.equal(indicatorPadding, "calc(var(--space-2) * 2 + var(--icon-size))", "reserve a separate trailing indicator lane");
  const popupHeader = css.nodes.filter(node => node.type === "rule").find(rule => rule.selector.includes(".ui-popup > .ui-text-input-group-search"))!;
  const inheritedLayout = popupHeader.nodes.filter(node => node.type === "decl").map(node => node.value).join(" ");
  assert.ok(inheritedLayout.includes("var(--ui-popup-padding, var(--popup-padding))"));
  assert.ok(inheritedLayout.includes("var(--ui-popup-item-padding-inline, var(--menu-item-padding-inline))"));
});

test("consumer CSS cannot reintroduce independent search geometry or boundaries", () => {
  const prohibited = new Set(["height", "min-height", "padding", "padding-block", "padding-top", "padding-bottom", "border", "border-top", "border-bottom", "border-radius", "background", "font", "font-size", "gap"]);
  const header = /(?:\.ui-command-search|\.ui-emoji-icon-picker__search)(?:\s*>?\s*\.ui-input)?(?::[a-z-]+)?$/;
  for (const file of ["combobox", "command", "emoji-icon-picker"]) {
    const css = postcss.parse(readFileSync(`src/components/ui/${file}.css`, "utf8"));
    css.walkRules(rule => {
      const targetsHeader = rule.selectors.some(selector => header.test(selector.trim()) || /\.ui-(?:combobox|autocomplete)-popup\s*>.*(?:input-group|\.ui-input)/.test(selector));
      if (!targetsHeader) return;
      rule.walkDecls(decl => assert.ok(!prohibited.has(decl.prop), `${file}: ${rule.selector} must use the shared search recipe, not ${decl.prop}`));
    });
  }
  assert.match(readFileSync("src/components/ui/emoji-icon-picker.tsx", "utf8"), /render=\{<InputGroup\.Search\s*\/>\}/);
});

test("Search controls keep their theme height in either stylesheet import order", () => {
  let normalControl = "", searchControl = "";
  postcss.parse(readFileSync("src/components/ui/foundation.css", "utf8"))
    .walkRules(".ui-text-input-group > .ui-input.ui-text-input-group-control", rule => { normalControl = rule.toString(); });
  postcss.parse(readFileSync("src/components/ui/input-group.css", "utf8"))
    .walkRules(rule => {
      if (rule.selector.includes("> .ui-input") && rule.nodes.some(node => node.type === "decl" && node.prop === "height" && node.value === "var(--search-control-height)")) searchControl = rule.toString();
    });
  assert.ok(normalControl && searchControl);
  const compositions = [
    '<div class="ui-text-input-group ui-text-input-group-search ui-search-header"><input class="ui-input ui-text-input-group-control" /></div>',
    '<section class="ui-command-search ui-search-header"><input class="ui-input ui-text-input-group-control ui-command-input" /></section>',
    '<div class="ui-combobox-popup ui-search-popup"><div class="ui-text-input-group ui-combobox-input-group ui-search-group"><input class="ui-input ui-text-input-group-control" /></div></div>',
    '<div class="ui-autocomplete-popup ui-search-popup"><div class="ui-text-input-group ui-autocomplete-input-group ui-search-group"><input class="ui-input ui-text-input-group-control" /></div></div>',
  ];
  for (const markup of compositions) for (const rules of [[normalControl, searchControl], [searchControl, normalControl]]) {
    const page = new JSDOM(`<style>${rules.join("\n")}</style>${markup}`);
    try {
      const style = page.window.getComputedStyle(page.window.document.querySelector("input")!);
      assert.equal(style.height, "var(--search-control-height)", markup);
      assert.equal(style.minHeight, "var(--search-control-height)", markup);
    } finally { page.window.close(); }
  }
});

test("Search spacing and popup width keep the shared recipe in either stylesheet order", () => {
  let actionGap = "", header = "", popupLayout = "";
  postcss.parse(readFileSync("src/components/ui/foundation.css", "utf8")).walkRules(rule => {
    if (rule.selector.includes(":has(> .ui-text-input-group-addon :is(button, select))")) actionGap = rule.toString();
  });
  postcss.parse(readFileSync("src/components/ui/input-group.css", "utf8")).walkRules(rule => {
    if (rule.nodes.some(node => node.type === "decl" && node.prop === "--ui-input-group-height" && node.value === "var(--search-control-height)")) header = rule.toString();
    if (rule.selector.startsWith(".ui-popup > .ui-text-input-group-search")) popupLayout = rule.toString();
  });
  assert.ok(actionGap && header && popupLayout);
  const contexts = [
    ['ui-combobox-popup ui-search-popup', 'ui-text-input-group-search ui-combobox-input-group ui-search-group ui-search-header', 'data-control-size="base"'],
    ['ui-combobox-popup ui-search-popup', 'ui-combobox-input-group ui-search-group', ''],
    ['ui-autocomplete-popup ui-search-popup', 'ui-autocomplete-input-group ui-search-group', ''],
  ];
  for (const [popup, group, attributes] of contexts) for (const rules of [[actionGap, header, popupLayout], [popupLayout, header, actionGap]]) {
    const page = new JSDOM(`<style>${rules.join("\n")}</style><div class="ui-popup ${popup}"><div class="ui-text-input-group ${group}" ${attributes}><input class="ui-input" /><span class="ui-text-input-group-addon"><button>Clear</button></span></div></div>`);
    try {
      const style = page.window.getComputedStyle(page.window.document.querySelector(".ui-text-input-group")!);
      assert.equal(style.gap, "var(--search-gap)", "Action addons must respect the Search gap token");
      assert.equal(style.width, "var(--ui-search-width, 100%)", "The master must accept the popup's full-width context");
      assert.match(style.getPropertyValue("--ui-search-width"), /^calc\(100%\s*\+\s*2\s*\*/);
    } finally { page.window.close(); }
  }
});
