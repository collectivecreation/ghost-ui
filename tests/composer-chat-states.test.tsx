import test, { after } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/", pretendToBeVisual: true });
for (const key of ["window", "document", "HTMLElement", "HTMLTextAreaElement", "Element", "Node", "MutationObserver", "Event", "KeyboardEvent", "navigator", "URL", "requestAnimationFrame", "cancelAnimationFrame", "getComputedStyle"]) {
  Object.defineProperty(globalThis, key, { value: (dom.window as any)[key], configurable: true, writable: true });
}
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const React = require("react") as typeof import("react");
const { act } = React;
const { createRoot } = require("react-dom/client") as typeof import("react-dom/client");
const { ComposerChatStateDemo } = require("../apps/web/src/demos/library/composer-chat-states") as typeof import("../apps/web/src/demos/library/composer-chat-states");
const { StreamingDemo } = require("../apps/web/src/demos/library/markdown") as typeof import("../apps/web/src/demos/library/markdown");


after(() => dom.window.close());

async function mount(node: React.ReactNode) {
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  await act(async () => root.render(node));
  return { host, close: async () => { await act(async () => root.unmount()); host.remove(); } };
}

test("Markdown receives real chunks; Stop preserves partial text, completion enables actions, and unmount cancels timers", async () => {
  const timers = new Map<number, () => void>();
  let sequence = 0;
  const originalSet = window.setInterval, originalClear = window.clearInterval;
  window.setInterval = ((callback: () => void) => { const id = --sequence; timers.set(id, callback); return id; }) as typeof window.setInterval;
  window.clearInterval = ((id: number) => { if (id < 0) timers.delete(id); else originalClear.call(window, id); }) as typeof window.clearInterval;
  const view = await mount(<StreamingDemo />);
  const tick = () => act(async () => { for (const fn of [...timers.values()]) fn(); });
  const submit = () => act(async () => view.host.querySelector("form")!.dispatchEvent(new dom.window.Event("submit", { bubbles: true, cancelable: true })));
  const setDraft = async () => act(async () => {
    const input = view.host.querySelector("textarea")!;
    Object.getOwnPropertyDescriptor(dom.window.HTMLTextAreaElement.prototype, "value")!.set!.call(input, "Draft the experiment");
    input.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
  });
  let closed = false;
  try {
    await submit();
    const assistant = view.host.querySelector('[data-actor="assistant"]')!;
    assert.equal(assistant.getAttribute("aria-busy"), "true");
    await tick(); const first = assistant.querySelector(".ui-markdown")!.textContent!;
    await tick(); assert.ok(assistant.querySelector(".ui-markdown")!.textContent!.length > first.length);
    await act(async () => (view.host.querySelector('button[aria-label="Stop"]') as HTMLButtonElement).click());
    assert.equal(assistant.getAttribute("data-status"), "stopped");
    const partial = assistant.textContent;
    await tick(); assert.equal(assistant.textContent, partial); assert.equal(timers.size, 0);
    await setDraft(); await submit();
    for (let n = 0; timers.size && n < 100; n++) await tick();
    assert.equal(assistant, view.host.querySelector('[data-actor="assistant"]'), "Stable response identity across chunks");
    assert.equal(assistant.getAttribute("data-status"), "complete");
    assert.ok(assistant.querySelector('a[href$="mobile-rollout-plan.html"]'));
    assert.equal((assistant.querySelector('button[aria-label="Copy"]') as HTMLButtonElement).disabled, false);
    assert.equal(timers.size, 0);
    await setDraft(); await submit(); assert.equal(timers.size, 1);
    await view.close(); closed = true; assert.equal(timers.size, 0);
  } finally {
    if (!closed) await view.close();
    window.setInterval = originalSet; window.clearInterval = originalClear;
  }
});

test("Markdown completed preview resolves its source link after hydration", async () => {
  const { renderToString } = require("react-dom/server") as typeof import("react-dom/server");
  const { hydrateRoot } = require("react-dom/client") as typeof import("react-dom/client");
  const host = document.createElement("div");
  host.innerHTML = renderToString(<StreamingDemo initialComplete />);
  document.body.append(host);
  let root: ReturnType<typeof hydrateRoot>;
  await act(async () => { root = hydrateRoot(host, <StreamingDemo initialComplete />); });
  try {
    assert.equal(host.querySelector('.ui-markdown a')?.getAttribute("href"), "http://localhost/examples/mobile-rollout-plan.html");
    assert.equal(host.querySelector('.ui-markdown .ui-markdown__link-disabled'), null);
  } finally {
    await act(async () => root!.unmount()); host.remove();
  }
});


test("failed send has one user retry footer and separate system message; retry deduplicates without clearing newer draft", async () => {
  const view = await mount(<ComposerChatStateDemo mode="failed" />);
  try {
    const user = view.host.querySelector('[data-message-id="failed-request"]')!;
    assert.equal(user.getAttribute("data-actor"), "user");
    assert.match(view.host.querySelector('[data-actor="system"]')?.textContent ?? "", /could not be sent/);
    const retry = user.querySelector('[data-slot="message-footer"] button') as HTMLButtonElement;
    assert.ok(retry);
    await act(async () => { retry.click(); retry.click(); });
    assert.equal(view.host.querySelectorAll('[data-message-id="failed-request"]').length, 1);
    assert.equal(user.getAttribute("data-status"), "queued");
    const input = view.host.querySelector("textarea")!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(dom.window.HTMLTextAreaElement.prototype, "value")!.set!.call(input, "Newer draft");
      input.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
    });
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 700)); });
    assert.equal(view.host.querySelectorAll('[data-message-id="failed-request"]').length, 1);
    assert.equal(view.host.querySelectorAll('[data-actor="assistant"].ui-message').length, 1);
    assert.equal(view.host.querySelector('[data-actor="system"].ui-message'), null);
    assert.equal(input.value, "Newer draft");
  } finally { await view.close(); }
});

test("generation belongs to assistant and Stop retains its partial response", async () => {
  const view = await mount(<ComposerChatStateDemo mode="generating" />);
  try {
    const assistant = view.host.querySelector('[data-message-id="response"]')!;
    assert.equal(assistant.getAttribute("data-actor"), "assistant");
    assert.doesNotMatch(assistant.textContent ?? "", /Generating/);
    assert.match(assistant.querySelector('.ui-sr-only[role="status"]')?.textContent ?? "", /response is in progress/);
    assert.doesNotMatch(view.host.querySelector("form")?.textContent ?? "", /Generating/);
    await act(async () => (view.host.querySelector('button[aria-label="Stop"]') as HTMLButtonElement).click());
    assert.equal(view.host.querySelector('[data-message-id="response"]')?.getAttribute("data-status"), "stopped");
    assert.match(assistant.textContent ?? "", /checking the delivery details/);
    assert.equal(assistant.querySelector('[role="status"]'), null);
    const partial = assistant.textContent;
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 1700)); });
    assert.equal(assistant.textContent, partial, "Stopped generation ignores later chunks");
  } finally { await view.close(); }
});

test("sending acknowledges the submitted message without clearing an edited draft", async () => {
  const view = await mount(<ComposerChatStateDemo mode="sending" />);
  try {
    const form = view.host.querySelector("form")!;
    await act(async () => form.dispatchEvent(new dom.window.Event("submit", { bubbles: true, cancelable: true })));
    const sent = view.host.querySelector('[data-actor="user"].ui-message')!;
    assert.equal(sent.getAttribute("data-status"), "queued");
    assert.match(sent.textContent ?? "", /Sending/);
    assert.doesNotMatch(form.textContent ?? "", /Sending/);
    const input = view.host.querySelector("textarea")!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(dom.window.HTMLTextAreaElement.prototype, "value")!.set!.call(input, "Follow-up draft");
      input.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
    });
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 700)); });
    assert.equal(sent.getAttribute("data-status"), "complete");
    assert.equal(view.host.querySelectorAll('[data-actor="user"].ui-message').length, 1);
    assert.equal(view.host.querySelectorAll('[data-actor="assistant"].ui-message').length, 1);
    assert.equal(input.value, "Follow-up draft");
  } finally { await view.close(); }
});

test("completion of a keyboard retry restores focus without stealing focus from another control", async () => {
  const view = await mount(<ComposerChatStateDemo mode="failed" />);
  try {
    const retry = view.host.querySelector('[data-slot="message-footer"] button') as HTMLButtonElement;
    await act(async () => { retry.focus(); retry.click(); });
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 700)); });
    assert.equal(document.activeElement, view.host.querySelector("textarea"));
  } finally { await view.close(); }
});

test("model trigger keeps model identity in its compact text and the complete name in accessible detail", async () => {
  const { ModelSelect } = require("../apps/web/src/demos/library/model-select") as typeof import("../apps/web/src/demos/library/model-select");
  for (const [value, name] of [["chatgpt-sol-6-1", "Sol 6.1"], ["chatgpt-sol-6", "Sol 6"], ["chatgpt-luna-6", "Luna 6"]]) {
    const view = await mount(<ModelSelect value={value} />);
    try {
      const trigger = view.host.querySelector('button[aria-label="Model"]')!;
      assert.equal(trigger.textContent?.trim(), name);
      assert.equal(trigger.getAttribute("aria-description"), name);
      assert.equal(trigger.hasAttribute("title"), false, "TooltipHint supplies the hint without a duplicate native tooltip");
    } finally { await view.close(); }
  }
});


test("an offscreen generating specimen waits for visibility and cannot restart after Stop", async () => {
  let reveal: (() => void) | undefined;
  let disconnected = false;
  const previous = (globalThis as any).IntersectionObserver;
  (globalThis as any).IntersectionObserver = class {
    constructor(callback: (entries: { isIntersecting: boolean }[]) => void) { reveal = () => callback([{ isIntersecting: true }]); }
    observe() {}
    disconnect() { disconnected = true; }
  };
  const view = await mount(<ComposerChatStateDemo mode="generating" />);
  try {
    const assistant = view.host.querySelector('[data-message-id="response"]')!;
    const initial = assistant.textContent;
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 1700)); });
    assert.equal(assistant.textContent, initial, "Offscreen reading time must not consume the stream");
    await act(async () => (view.host.querySelector('button[aria-label="Stop"]') as HTMLButtonElement).click());
    await act(async () => reveal?.());
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 1700)); });
    assert.equal(assistant.getAttribute("data-status"), "stopped");
    assert.doesNotMatch(assistant.textContent ?? "", /item total matches/);
    assert.ok(disconnected);
  } finally { await view.close(); (globalThis as any).IntersectionObserver = previous; }
});


test("prepared receipt reuses the complete chat toolbar and retains its draft after final-file removal", async () => {
  const { PreparedRequestComposerDemo } = require("../apps/web/src/demos/library/composer") as typeof import("../apps/web/src/demos/library/composer");
  const view = await mount(<PreparedRequestComposerDemo />);
  try {
    const toolbar = view.host.querySelector('[data-slot="composer-toolbar"]') ?? view.host.querySelector('.ui-composer-toolbar');
    assert.ok(toolbar?.querySelector('button[aria-label="Attach files"]'));
    assert.ok(toolbar?.querySelector('button[aria-label="Model"]'));
    assert.ok(toolbar?.querySelector('button[aria-label="Send"]'));
    const textarea = view.host.querySelector("textarea")!;
    const draft = textarea.value;
    const remove = view.host.querySelector('button[aria-label="Remove april-receipt.pdf"]') as HTMLButtonElement;
    assert.ok(remove);
    await act(async () => remove.click());
    assert.equal(textarea.value, draft);
    assert.equal(view.host.querySelector('.ui-attachment'), null);
  } finally { await view.close(); }
});


test("disabled and archived chat drafts cannot add context, select models, or upload files", async () => {
  const { ChatComposer } = require("../apps/web/src/demos/library/chat-composer") as typeof import("../apps/web/src/demos/library/chat-composer");
  for (const state of [{ disabled: true }, { readOnly: true }]) {
    const view = await mount(<ChatComposer {...state} defaultValue="Archived receipt draft" onSubmit={() => assert.fail("Inert draft submitted")} />);
    try {
      for (const name of ["Attach files", "Model", "Send"]) assert.equal((view.host.querySelector(`button[aria-label="${name}"]`) as HTMLButtonElement).disabled, true);
      assert.equal((view.host.querySelector('input[type="file"]') as HTMLInputElement).disabled, true);
    } finally { await view.close(); }
  }
});


test("failed-send demo registers conversation rows for message scrolling", async () => {
  const view = await mount(<ComposerChatStateDemo mode="failed" />);
  try {
    const rows = [...view.host.querySelectorAll("[data-conversation-item-id]")];
    assert.deepEqual(rows.map(row => row.getAttribute("data-conversation-item-id")), ["failed-request", "failed-request-notice"]);
    assert.equal(rows[0].getAttribute("data-conversation-item-anchor"), "true");
    assert.equal(rows[0].querySelector(".ui-message")?.getAttribute("data-actor"), "user");
    assert.equal(rows[1].querySelector(".ui-message")?.getAttribute("data-actor"), "system");
  } finally { await view.close(); }
});
