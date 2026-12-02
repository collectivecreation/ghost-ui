import test, { after } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/", pretendToBeVisual: true });
for (const key of ["window", "document", "HTMLElement", "HTMLTextAreaElement", "Element", "Node", "MutationObserver", "Event", "KeyboardEvent", "navigator", "URL", "requestAnimationFrame", "cancelAnimationFrame", "getComputedStyle"] as const satisfies readonly (keyof typeof dom.window)[]) {
  Object.defineProperty(globalThis, key, { value: dom.window[key], configurable: true, writable: true });
}
Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);
const React = require("react") as typeof import("react");
const { act } = React;
const { createRoot } = require("react-dom/client") as typeof import("react-dom/client");
const { QuestionnaireChatDemo } = require("../apps/web/src/demos/library/questionnaire-chat") as typeof import("../apps/web/src/demos/library/questionnaire-chat");
const { ChatComposer } = require("../apps/web/src/demos/library/chat-composer") as typeof import("../apps/web/src/demos/library/chat-composer");
const { AssistantStreamChatDemo, Thumbnail } = require("../apps/web/src/demos/library/chat") as typeof import("../apps/web/src/demos/library/chat");

after(() => dom.window.close());

async function mount(node: React.ReactNode) {
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  await act(async () => root.render(node));
  return { host, close: async () => { await act(async () => root.unmount()); host.remove(); } };
}

async function answerQuestions(host: HTMLElement) {
  const radio = host.querySelector("[role=radio]") as HTMLElement;
  await act(async () => radio.click());
  await act(async () => (host.querySelector("button[aria-label='Next question']") as HTMLButtonElement).click());
  await act(async () => (host.querySelector("[role=radio]") as HTMLElement).click());
  await act(async () => (host.querySelector("button[aria-label='Next question']") as HTMLButtonElement).click());
  const checkbox = host.querySelector("[role=checkbox]") as HTMLElement;
  await act(async () => checkbox.click());
  await act(async () => (host.querySelector("button[aria-label='Submit answers']") as HTMLButtonElement).click());
  await act(async () => Promise.resolve());
}

test("Chat thumbnail shows the conversation and puts the model beside Send", async () => {
  const view = await mount(<Thumbnail />);
  try {
    assert.match(view.host.textContent ?? "", /Summarize\./);
    assert.equal(view.host.querySelector(".ui-chat, .ui-chat-header"), null);
    const attach = view.host.querySelector('button[aria-label="Attach files"]');
    assert.ok(attach?.parentElement?.matches(".ui-composer-toolbar-start"));
    const controls = view.host.querySelectorAll(".ui-composer-toolbar-end button");
    assert.deepEqual(Array.from(controls, (button) => button.getAttribute("aria-label")), ["Model", "Send"]);
  } finally {
    await view.close();
  }
});

test("successive streaming turns retain their questions and stopped response without reusing IDs", async () => {
  const pending = new Map<number, () => void>();
  const originalSet = window.setTimeout, originalClear = window.clearTimeout;
  let sequence = 0;
  window.setTimeout = ((callback: () => void, delay?: number) => {
    if (delay !== 55) return originalSet.call(window, callback, delay);
    const id = --sequence; pending.set(id, callback); return id;
  }) as typeof window.setTimeout;
  window.clearTimeout = ((id: number) => { if (id < 0) pending.delete(id); else originalClear.call(window, id); }) as typeof window.clearTimeout;
  const view = await mount(<AssistantStreamChatDemo />);
  let closed = false;
  const send = async (text: string) => {
    await act(async () => {
      const input = view.host.querySelector("textarea")!;
      Object.getOwnPropertyDescriptor(dom.window.HTMLTextAreaElement.prototype, "value")!.set!.call(input, text);
      input.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
    });
    await act(async () => { view.host.querySelector("form")!.dispatchEvent(new dom.window.Event("submit", { bubbles: true, cancelable: true })); });
  };
  const tick = () => act(async () => { const [id, callback] = pending.entries().next().value!; pending.delete(id); callback(); });
  const streamingResponse = () => view.host.querySelector('.ui-message[data-actor="assistant"][data-status="streaming"]') as HTMLElement | null;
  const renderedParts = (message: HTMLElement) => message.querySelector(".ui-message-parts")?.textContent;
  try {
    await send("Check the total.");
    await tick();
    const first = streamingResponse()!;
    assert.ok(first, "the active streaming response is rendered");
    const partial = renderedParts(first);
    const stale = [...pending.values()][0];
    await act(async () => (view.host.querySelector('button[aria-label="Stop"]') as HTMLButtonElement).click());
    assert.equal(first.getAttribute("data-status"), "stopped");
    await send("Now check delivery.");
    const second = streamingResponse()!;
    assert.ok(second, "the next turn exposes its own streaming response");
    await act(async () => stale());
    assert.equal(renderedParts(first), partial);
    assert.equal(first.getAttribute("data-status"), "stopped");
    for (let n = 0; n < 30 && pending.size; n++) await tick();
    assert.equal(pending.size, 0, "incremental response reaches completion within its word count");
    const answers = [...view.host.querySelectorAll('.ui-message[data-actor="assistant"]')];
    assert.equal(answers.length, 3, "the existing assistant seed message remains alongside both streamed responses");
    assert.equal(renderedParts(first), partial);
    assert.equal(answers[1], first);
    assert.equal(answers[2], second);
    assert.equal(answers[2].getAttribute("data-status"), "complete");
    const questions = [...view.host.querySelectorAll('.ui-message[data-actor="user"]')].map(node => node.textContent);
    assert.deepEqual(questions.slice(-2), ["Check the total.", "Now check delivery."]);
    const ids = [...view.host.querySelectorAll('[data-conversation-item-id]')].map(node => node.getAttribute("data-conversation-item-id"));
    assert.equal(new Set(ids).size, ids.length);
    await send("One more check.");
    assert.equal(pending.size, 1);
    await view.close(); closed = true;
    assert.equal(pending.size, 0);
  } finally {
    if (!closed) await view.close();
    window.setTimeout = originalSet; window.clearTimeout = originalClear;
  }
});

test("questionnaire chat acknowledges one immutable answer and restores the focused draft composer", async () => {
  const view = await mount(<QuestionnaireChatDemo />);
  try {
    assert.match(view.host.textContent!, /tailor the product design/);
    await answerQuestions(view.host);
    assert.equal(view.host.querySelectorAll(".ui-questionnaire").length, 0);
    assert.equal(view.host.querySelectorAll(".ui-questionnaire__record").length, 1);
    assert.equal(view.host.querySelectorAll("textarea").length, 1);
    const input = view.host.querySelector("textarea") as HTMLTextAreaElement;
    assert.equal(input.value, "Start with a UX audit and keep our current design system.");
    assert.equal(document.activeElement, input);
    assert.equal(view.host.querySelectorAll(".ui-questionnaire__record").length, 1);
  } finally { await view.close(); }
});

test("controlled questionnaire status acknowledges one response without a receipt button", async () => {
  const view = await mount(<QuestionnaireChatDemo controlledAck />);
  try {
    await answerQuestions(view.host);
    assert.equal(view.host.querySelectorAll(".ui-questionnaire").length, 0);
    assert.equal(view.host.querySelectorAll(".ui-questionnaire__record").length, 1);
    assert.equal(view.host.querySelectorAll('[data-conversation-item-id="answer-1"]').length, 1);
    assert.equal([...view.host.querySelectorAll("button")].some(button => button.textContent?.includes("Confirm received response")), false);
  } finally { await view.close(); }
});

test("failed questionnaire acknowledgement keeps the editor and retry creates no duplicate record", async () => {
  const view = await mount(<QuestionnaireChatDemo failFirst />);
  try {
    const radio = view.host.querySelector("[role=radio]") as HTMLElement;
    await act(async () => radio.click());
    await act(async () => (view.host.querySelector("button[aria-label='Next question']") as HTMLButtonElement).click());
    await act(async () => (view.host.querySelector("[role=radio]") as HTMLElement).click());
    await act(async () => (view.host.querySelector("button[aria-label='Next question']") as HTMLButtonElement).click());
    await act(async () => (view.host.querySelector("[role=checkbox]") as HTMLElement).click());
    await act(async () => (view.host.querySelector("button[aria-label='Submit answers']") as HTMLButtonElement).click());
    assert.match(view.host.textContent!, /could not be saved/);
    assert.equal(view.host.querySelectorAll(".ui-questionnaire").length, 1);
    await act(async () => (view.host.querySelector("button[aria-label='Submit answers']") as HTMLButtonElement).click());
    await act(async () => Promise.resolve());
    assert.equal(view.host.querySelectorAll(".ui-questionnaire__record").length, 1);
    assert.equal(view.host.querySelectorAll("[data-question-id]").length, 0);
  } finally { await view.close(); }
});

function chooseFile(host: HTMLElement, file: File) {
  const input = host.querySelector("input[type=file]") as HTMLInputElement;
  Object.defineProperty(input, "files", { configurable: true, value: [file] });
  input.dispatchEvent(new dom.window.Event("change", { bubbles: true }));
}

test("ChatComposer protects a pending captured URL from draft removal, then releases it after rejection", async () => {
  const created: string[] = [];
  const revoked: string[] = [];
  const urlApi = dom.window.URL as Omit<typeof URL, "createObjectURL" | "revokeObjectURL"> & Partial<Pick<typeof URL, "createObjectURL" | "revokeObjectURL">>;
  const previousCreate = urlApi.createObjectURL;
  const previousRevoke = urlApi.revokeObjectURL;
  let reject!: (reason: Error) => void;
  urlApi.createObjectURL = () => { const url = `blob:http://localhost/file-${created.length + 1}`; created.push(url); return url; };
  urlApi.revokeObjectURL = (url) => { revoked.push(url); };
  try {
    const view = await mount(<ChatComposer onSubmit={() => new Promise<void>((_, done) => { reject = done; })} />);
    try {
      const file = new dom.window.File(["receipt"], "receipt.pdf", { type: "application/pdf" });
      await act(async () => { chooseFile(view.host, file); await Promise.resolve(); });
      await act(async () => { (view.host.querySelector("button[aria-label='Send']") as HTMLButtonElement).click(); await Promise.resolve(); });
      await act(async () => { (view.host.querySelector("button[aria-label^='Remove']") as HTMLButtonElement).click(); await Promise.resolve(); });
      assert.deepEqual(revoked, []);
      await act(async () => { reject(new Error("offline")); await Promise.resolve(); });
      assert.deepEqual(revoked, created);
    } finally { await view.close(); }
  } finally {
    if (previousCreate) urlApi.createObjectURL = previousCreate;
    else delete urlApi.createObjectURL;
    if (previousRevoke) urlApi.revokeObjectURL = previousRevoke;
    else delete urlApi.revokeObjectURL;
  }
});

test("ChatComposer acknowledgement clears only captured files and retains their URLs until unmount", async () => {
  const revoked: string[] = [];
  const urlApi = dom.window.URL as Omit<typeof URL, "createObjectURL" | "revokeObjectURL"> & Partial<Pick<typeof URL, "createObjectURL" | "revokeObjectURL">>;
  const previousCreate = urlApi.createObjectURL;
  const previousRevoke = urlApi.revokeObjectURL;
  let resolve!: () => void;
  let sequence = 0;
  urlApi.createObjectURL = () => `blob:http://localhost/sent-${++sequence}`;
  urlApi.revokeObjectURL = (url) => { revoked.push(url); };
  try {
    const view = await mount(<ChatComposer onSubmit={() => new Promise<void>((done) => { resolve = done; })} />);
    try {
      await act(async () => { chooseFile(view.host, new dom.window.File(["one"], "one.txt", { type: "text/plain" })); await Promise.resolve(); });
      await act(async () => { (view.host.querySelector("button[aria-label='Send']") as HTMLButtonElement).click(); await Promise.resolve(); });
      await act(async () => { chooseFile(view.host, new dom.window.File(["two"], "two.txt", { type: "text/plain" })); await Promise.resolve(); });
      await act(async () => { resolve(); await Promise.resolve(); });
      assert.match(view.host.textContent ?? "", /two\.txt/);
      assert.deepEqual(revoked, []);
    } finally {
      await view.close();
      assert.equal(revoked.length, 2);
    }
  } finally {
    if (previousCreate) urlApi.createObjectURL = previousCreate;
    else delete urlApi.createObjectURL;
    if (previousRevoke) urlApi.revokeObjectURL = previousRevoke;
    else delete urlApi.revokeObjectURL;
  }
});
