import test, { after } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/", pretendToBeVisual: true });
for (const key of ["window", "document", "HTMLElement", "HTMLInputElement", "Element", "Node", "Event", "MouseEvent", "KeyboardEvent", "MutationObserver", "getComputedStyle", "navigator"]) {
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
const { Accordion } = require("../src/components/ui/accordion") as typeof import("../src/components/ui/accordion");
const { Collapsible } = require("../src/components/ui/collapsible") as typeof import("../src/components/ui/collapsible");
const { HeadingDemo } = require("../apps/web/src/demos/library/collapsible") as typeof import("../apps/web/src/demos/library/collapsible");

async function mount(node: React.ReactNode) {
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  await act(async () => root.render(<React.StrictMode>{node}</React.StrictMode>));
  return {
    host,
    async render(next: React.ReactNode) { await act(async () => root.render(<React.StrictMode>{next}</React.StrictMode>)); },
    async close() { await act(async () => root.unmount()); host.remove(); },
  };
}

async function click(button: Element) {
  await act(async () => (button as HTMLButtonElement).click());
}

test("the heading demo reveals the description with its panel", async () => {
  const view = await mount(<HeadingDemo />);
  try {
    const trigger = view.host.querySelector("h3 button")!;
    const descriptionVisible = () => {
      const description = view.host.querySelector(".collapsible-heading-description");
      return Boolean(description && !description.closest("[hidden]"));
    };
    assert.equal(trigger.textContent, "Supporting sources");
    assert.equal(descriptionVisible(), false);
    await click(trigger);
    assert.equal(descriptionVisible(), true);
    await click(trigger);
    assert.equal(trigger.getAttribute("aria-expanded"), "false");
  } finally { await view.close(); }
});

test("optional hover backgrounds keep disclosure controls active and restore defaults", async () => {
  const specimen = (hoverBackground?: boolean) => <>
    <Collapsible.Root hoverBackground={hoverBackground} defaultOpen><Collapsible.Trigger>Keys</Collapsible.Trigger><Collapsible.Panel>Recovery keys</Collapsible.Panel></Collapsible.Root>
    <Accordion.Root hoverBackground={hoverBackground} defaultValue={["a"]}><Accordion.Item value="a"><Accordion.Trigger>Workspace</Accordion.Trigger><Accordion.Panel>Workspace details</Accordion.Panel></Accordion.Item></Accordion.Root>
  </>;
  const view = await mount(specimen(false));
  try {
    const roots = () => [...view.host.querySelectorAll(".ui-collapsible, .ui-accordion")];
    assert.ok(roots().every(root => root.getAttribute("data-hover-background") === "false"));
    assert.equal(view.host.querySelector("[hoverBackground]"), null);
    for (const trigger of view.host.querySelectorAll(".ui-disclosure")) {
      assert.equal(trigger.getAttribute("aria-expanded"), "true");
      await click(trigger);
      assert.equal(trigger.getAttribute("aria-expanded"), "false");
    }
    await view.render(specimen(true));
    assert.ok(roots().every(root => !root.hasAttribute("data-hover-background")));
    for (const trigger of view.host.querySelectorAll(".ui-disclosure")) { await click(trigger); assert.equal(trigger.getAttribute("aria-expanded"), "true"); }
    await view.render(specimen());
    assert.ok(roots().every(root => !root.hasAttribute("data-hover-background")));
  } finally { await view.close(); }
});

test("default and inline Collapsible rows toggle and keep the same wrapper while the variant changes", async () => {
  const view = await mount(<Collapsible.Root variant="default" defaultOpen>
    <Collapsible.Trigger>Recovery options</Collapsible.Trigger>
    <Collapsible.Panel><p>Choose a recovery key.</p></Collapsible.Panel>
  </Collapsible.Root>);
  try {
    const root = () => view.host.querySelector(".ui-collapsible")!;
    const item = () => view.host.querySelector(".ui-disclosure-item")!;
    const trigger = () => view.host.querySelector("button")!;
    const originalItem = item();
    assert.equal(root().getAttribute("data-variant"), "default");
    assert.equal(trigger().getAttribute("aria-expanded"), "true");
    assert.equal(view.host.querySelectorAll("button").length, 1);
    assert.equal(view.host.querySelector(".ui-disclosure-indicator")?.getAttribute("aria-hidden"), "true");

    await view.render(<Collapsible.Root variant="inline" defaultOpen>
      <Collapsible.Trigger>Recovery options</Collapsible.Trigger>
      <Collapsible.Panel><p>Choose a recovery key.</p></Collapsible.Panel>
    </Collapsible.Root>);
    assert.equal(root().getAttribute("data-variant"), "inline");
    assert.equal(item(), originalItem);
    assert.equal(trigger().getAttribute("aria-expanded"), "true");
    await click(trigger());
    assert.equal(trigger().getAttribute("aria-expanded"), "false");
    await click(trigger());
    assert.equal(trigger().getAttribute("aria-expanded"), "true");
  } finally { await view.close(); }
});

test("Accordion single and multiple modes preserve interaction and compose the canonical indicator", async () => {
  const view = await mount(<Accordion.Root defaultValue={["a"]}>
    <Accordion.Item value="a"><Accordion.Trigger>Question A</Accordion.Trigger><Accordion.Panel>Answer A</Accordion.Panel></Accordion.Item>
    <Accordion.Item value="b"><Accordion.Trigger>Question B</Accordion.Trigger><Accordion.Panel>Answer B</Accordion.Panel></Accordion.Item>
  </Accordion.Root>);
  try {
    const [a, b] = [...view.host.querySelectorAll("button")];
    assert.equal(view.host.querySelectorAll(".ui-disclosure-indicator").length, 2);
    assert.equal(view.host.querySelectorAll("[data-ui-shared-background-row]").length, 2);
    assert.equal(a.getAttribute("aria-expanded"), "true");
    await click(b);
    assert.equal(a.getAttribute("aria-expanded"), "false");
    assert.equal(b.getAttribute("aria-expanded"), "true");
    await click(b);
    assert.equal(b.getAttribute("aria-expanded"), "false");
  } finally { await view.close(); }

  const multiple = await mount(<Accordion.Root multiple defaultValue={["a"]}>
    <Accordion.Item value="a"><Accordion.Trigger>Question A</Accordion.Trigger><Accordion.Panel>Answer A</Accordion.Panel></Accordion.Item>
    <Accordion.Item value="b"><Accordion.Trigger>Question B</Accordion.Trigger><Accordion.Panel>Answer B</Accordion.Panel></Accordion.Item>
  </Accordion.Root>);
  try {
    const [a, b] = [...multiple.host.querySelectorAll("button")];
    await click(b);
    assert.equal(a.getAttribute("aria-expanded"), "true");
    assert.equal(b.getAttribute("aria-expanded"), "true");
  } finally { await multiple.close(); }
});

test("disabled roots and items stay disabled and cannot be opened", async () => {
  const view = await mount(<>
    <Collapsible.Root disabled><Collapsible.Trigger>Unavailable section</Collapsible.Trigger><Collapsible.Panel>Hidden</Collapsible.Panel></Collapsible.Root>
    <Accordion.Root>
      <Accordion.Item value="blocked" disabled><Accordion.Trigger>Unavailable question</Accordion.Trigger><Accordion.Panel>Hidden answer</Accordion.Panel></Accordion.Item>
    </Accordion.Root>
  </>);
  try {
    const [collapsible, accordion] = [...view.host.querySelectorAll("button")];
    assert.equal(view.host.querySelector(".ui-disclosure-item")?.hasAttribute("data-disabled"), true);
    assert.ok(collapsible.hasAttribute("disabled") || collapsible.getAttribute("aria-disabled") === "true");
    assert.ok(accordion.hasAttribute("disabled") || accordion.getAttribute("aria-disabled") === "true");
    await click(collapsible);
    await click(accordion);
    assert.equal(collapsible.getAttribute("aria-expanded"), "false");
    assert.equal(accordion.getAttribute("aria-expanded"), "false");
  } finally { await view.close(); }
});

test("inline layout keeps long labels and focusable panel controls without adding a second control", async () => {
  const label = "Review recovery settings before saving changes to this account";
  const view = await mount(<Collapsible.Root variant="inline" defaultOpen>
    <Collapsible.Trigger>{label}</Collapsible.Trigger>
    <Collapsible.Panel><label>Recovery key <input aria-label="Recovery key" /></label></Collapsible.Panel>
  </Collapsible.Root>);
  try {
    const button = view.host.querySelector("button")!;
    const input = view.host.querySelector("input")!;
    assert.equal(view.host.querySelectorAll("button").length, 1);
    assert.equal(button.textContent?.includes(label), true);
    assert.equal(view.host.querySelectorAll(".ui-disclosure-label").length, 1);
    assert.equal(input.getAttribute("aria-label"), "Recovery key");
    await act(async () => input.focus());
    assert.equal(document.activeElement, input);
  } finally { await view.close(); }
});

test("plain Collapsible keeps direct children, allows the Base UI trigger, and has no automatic row or indicator", async () => {
  // Match the source module's import condition so the bundle shares one Base UI context.
  const { Collapsible: BaseCollapsible } = await import("@base-ui/react/collapsible");
  const view = await mount(<Collapsible.Root variant="plain" defaultOpen>
    <BaseCollapsible.Trigger>Plain consumer trigger</BaseCollapsible.Trigger>
    <Collapsible.Panel>Plain panel</Collapsible.Panel>
  </Collapsible.Root>);
  try {
    assert.equal(view.host.querySelector(".ui-disclosure-item"), null);
    assert.equal(view.host.querySelector(".ui-shared-background"), null);
    assert.equal(view.host.querySelector(".ui-disclosure-indicator"), null);
    const button = view.host.querySelector("button")!;
    assert.equal(button.textContent, "Plain consumer trigger");
    await click(button);
    assert.equal(button.getAttribute("aria-expanded"), "false");
  } finally { await view.close(); }
});

test("plain Collapsible forwards render composition, refs, native props, and className callbacks", async () => {
  const rootRef = React.createRef<HTMLDivElement>();
  const triggerRef = React.createRef<HTMLButtonElement>();
  const view = await mount(<Collapsible.Root ref={rootRef} variant="plain" className={(state) => state.open ? "root-open" : "root-closed"}>
    <Collapsible.Trigger
      ref={triggerRef}
      aria-label="Open saved response"
      data-native="kept"
      render={<button data-rendered="yes" />}
      className={(state) => state.open ? "trigger-open" : "trigger-closed"}
    >Saved response</Collapsible.Trigger>
    <Collapsible.Panel>Saved content</Collapsible.Panel>
  </Collapsible.Root>);
  try {
    const button = view.host.querySelector("button")!;
    assert.equal(rootRef.current, view.host.querySelector(".ui-collapsible"));
    assert.equal(triggerRef.current, button);
    assert.equal(button.getAttribute("aria-label"), "Open saved response");
    assert.equal(button.getAttribute("data-native"), "kept");
    assert.equal(button.getAttribute("data-rendered"), "yes");
    assert.ok(button.classList.contains("trigger-closed"));
    assert.ok(view.host.querySelector(".ui-collapsible")?.classList.contains("root-closed"));
    await click(button);
    assert.ok(button.classList.contains("trigger-open"));
    assert.ok(view.host.querySelector(".ui-collapsible")?.classList.contains("root-open"));
  } finally { await view.close(); }
});

test("plain trigger indicator can be explicitly supplied or omitted", async () => {
  const view = await mount(<>
    <Collapsible.Root variant="plain"><Collapsible.Trigger indicator={<span aria-hidden="true">custom mark</span>}>With mark</Collapsible.Trigger></Collapsible.Root>
    <Collapsible.Root variant="default"><Collapsible.Trigger indicator={null}>Without mark</Collapsible.Trigger></Collapsible.Root>
  </>);
  try {
    assert.equal(view.host.querySelectorAll("button").length, 2);
    assert.equal(view.host.querySelectorAll(".ui-disclosure-indicator").length, 0);
    assert.equal(view.host.querySelector("button")?.textContent, "With markcustom mark");
    assert.equal(view.host.querySelectorAll("button")[1].textContent, "Without mark");
  } finally { await view.close(); }
});

test("controlled Collapsible and inline Accordion keep caller state authoritative", async () => {
  const changes: string[] = [];
  function Subject() {
    const [open, setOpen] = React.useState(false);
    const [value, setValue] = React.useState<string[]>([]);
    return <>
      <Collapsible.Root open={open} onOpenChange={next => { changes.push(`collapsible:${next}`); setOpen(next); }}>
        <Collapsible.Trigger>Details</Collapsible.Trigger><Collapsible.Panel>Details content</Collapsible.Panel>
      </Collapsible.Root>
      <Accordion.Root variant="inline" value={value} onValueChange={next => { changes.push(`accordion:${next.join()}`); setValue(next); }}>
        <Accordion.Item value="answer"><Accordion.Header><Accordion.Trigger>Answer</Accordion.Trigger></Accordion.Header><Accordion.Panel>Answer content</Accordion.Panel></Accordion.Item>
      </Accordion.Root>
    </>;
  }
  const view = await mount(<Subject />);
  try {
    const [details, answer] = [...view.host.querySelectorAll("button")];
    await click(details); await click(answer);
    assert.equal(details.getAttribute("aria-expanded"), "true");
    assert.equal(answer.getAttribute("aria-expanded"), "true");
    await click(details); await click(answer);
    assert.deepEqual(changes, ["collapsible:true", "accordion:answer", "collapsible:false", "accordion:"]);
  } finally { await view.close(); }
});

test("the shared decorative Indicator preserves a caller icon and ref without a second focus stop", async () => {
  const ref = React.createRef<HTMLSpanElement>();
  const view = await mount(<Accordion.Root variant="inline">
    <Accordion.Item value="a"><Accordion.Trigger indicator={<Accordion.Indicator ref={ref}><svg data-caller-icon="yes" aria-hidden="true" /></Accordion.Indicator>}>Custom indicator</Accordion.Trigger><Accordion.Panel>Answer</Accordion.Panel></Accordion.Item>
  </Accordion.Root>);
  try {
    assert.equal(Accordion.Indicator, Collapsible.Indicator);
    assert.equal(view.host.querySelectorAll("button").length, 1);
    assert.equal(view.host.querySelectorAll(".ui-disclosure-indicator svg").length, 1);
    assert.equal(ref.current?.querySelector("svg")?.getAttribute("data-caller-icon"), "yes");
    assert.equal(ref.current?.getAttribute("aria-hidden"), "true");
    assert.equal(ref.current?.hasAttribute("tabindex"), false);
    await click(view.host.querySelector("button")!);
    assert.equal(view.host.querySelector("button")?.getAttribute("aria-expanded"), "true");
  } finally { await view.close(); }
});
