import test, { after } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/", pretendToBeVisual: true });
for (const key of ["window", "document", "HTMLElement", "HTMLTextAreaElement", "Element", "Node", "MutationObserver", "Event", "KeyboardEvent", "navigator", "URL", "getComputedStyle"]) {
  Object.defineProperty(globalThis, key, { value: (dom.window as any)[key], configurable: true, writable: true });
}
(globalThis as any).requestAnimationFrame = (callback: FrameRequestCallback) => dom.window.setTimeout(() => callback(Date.now()), 0);
(globalThis as any).cancelAnimationFrame = (id: number) => dom.window.clearTimeout(id);
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const React = require("react") as typeof import("react");
const { act } = React;
const { createRoot } = require("react-dom/client") as typeof import("react-dom/client");
const { Composer, ComposerAttachments, ComposerInput, ComposerSubmit, ComposerToolbar } = require("../src/components/ui/composer") as typeof import("../src/components/ui/composer");
const { ChatComposer } = require("../apps/web/src/demos/library/chat-composer") as typeof import("../apps/web/src/demos/library/chat-composer");
const { TaskProgressComposerDemo, ModelAttachmentComposerDemo } = require("../apps/web/src/demos/library/composer") as typeof import("../apps/web/src/demos/library/composer");
import type { AttachmentFile, ComposerSubmission } from "../src/components/ui/chat-model";

after(() => dom.window.close());

async function mount(node: React.ReactNode) {
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  await act(async () => root.render(node));
  return { host, close: async () => { await act(async () => root.unmount()); host.remove(); } };
}

const focusFile: AttachmentFile = { id: "focus-file", name: "focus.txt", status: "ready" };
const remainingFile: AttachmentFile = { id: "remaining-file", name: "remaining.txt", status: "ready" };

function FocusRemovalFixture({ onRemove }: { onRemove: (file: AttachmentFile, remove: () => void) => void | Promise<void> }) {
  const [files, setFiles] = React.useState<readonly AttachmentFile[]>([focusFile]);
  return <Composer defaultValue="Keep this draft" attachments={files} onSubmit={() => undefined} attachmentContent={<ComposerAttachments onRemove={(file) => onRemove(file, () => setFiles([]))} />}>
    <ComposerInput />
    <ComposerToolbar><ComposerSubmit /></ComposerToolbar>
  </Composer>;
}

test("ChatComposer releases a removed submitted file after acknowledgement", async () => {
  const urlApi = dom.window.URL as typeof URL & { createObjectURL?: (file: File) => string; revokeObjectURL?: (url: string) => void };
  const previousCreate = urlApi.createObjectURL;
  const previousRevoke = urlApi.revokeObjectURL;
  const revoked: string[] = [];
  let resolve!: () => void;
  urlApi.createObjectURL = () => "blob:http://localhost/pending-receipt";
  urlApi.revokeObjectURL = (url) => revoked.push(url);
  try {
    const view = await mount(<ChatComposer onSubmit={() => new Promise<void>((done) => { resolve = done; })} />);
    try {
      const input = view.host.querySelector("input[type=file]") as HTMLInputElement;
      Object.defineProperty(input, "files", { configurable: true, value: [new dom.window.File(["receipt"], "receipt.pdf", { type: "application/pdf" })] });
      await act(async () => { input.dispatchEvent(new dom.window.Event("change", { bubbles: true })); await Promise.resolve(); });
      await act(async () => { (view.host.querySelector("button[aria-label='Send']") as HTMLButtonElement).click(); await Promise.resolve(); });
      await act(async () => { (view.host.querySelector("button[aria-label^='Remove']") as HTMLButtonElement).click(); await Promise.resolve(); });
      assert.deepEqual(revoked, []);
      await act(async () => { resolve(); await Promise.resolve(); });
      assert.deepEqual(revoked, ["blob:http://localhost/pending-receipt"]);
    } finally {
      await view.close();
    }
  } finally {
    if (previousCreate) urlApi.createObjectURL = previousCreate;
    else Reflect.deleteProperty(urlApi, "createObjectURL");
    if (previousRevoke) urlApi.revokeObjectURL = previousRevoke;
    else Reflect.deleteProperty(urlApi, "revokeObjectURL");
  }
});

test("ChatComposer opens the native picker and submits the selected model, retaining rejected drafts and clearing only captured files", async () => {
  const rejectedFile: AttachmentFile = { id: "rejected-file", name: "rejected.txt", status: "ready" };
  const capturedFile: AttachmentFile = { id: "captured-file", name: "captured.txt", status: "ready" };
  const laterFile: AttachmentFile = { id: "later-file", name: "later.txt", status: "ready" };
  const calls: Array<{ submission: ComposerSubmission; context: { model: string } }> = [];
  let reject!: (reason: Error) => void;
  let resolve!: () => void;

  const view = await mount(<ChatComposer defaultValue="Keep this request" defaultAttachments={[rejectedFile]} onSubmit={(submission, context) => {
    calls.push({ submission, context });
    if (calls.length === 1) return new Promise<void>((_, done) => { reject = done; });
    return new Promise<void>((done) => { resolve = done; });
  }} />);
  try {
    const model = view.host.querySelector("button[aria-label='Model']") as HTMLButtonElement;
    await act(async () => { model.click(); await Promise.resolve(); });
    const modelOption = [...document.querySelectorAll<HTMLElement>("[role='option']")].find((item) => item.textContent?.includes("Luna 6"));
    assert.ok(modelOption, "The model menu must expose the selected model option");
    await act(async () => { modelOption!.click(); await Promise.resolve(); });

    const removeRejected = view.host.querySelector("button[aria-label='Remove rejected.txt']") as HTMLButtonElement;
    await act(async () => { removeRejected.click(); await Promise.resolve(); });
    const input = view.host.querySelector("input[type='file']") as HTMLInputElement;
    let pickerOpens = 0;
    input.addEventListener("click", () => { pickerOpens += 1; });
    const attach = view.host.querySelector("button[aria-label='Attach files']") as HTMLButtonElement;
    await act(async () => attach.click());
    assert.equal(pickerOpens, 1);
    assert.equal(document.querySelector("[role='menu']"), null);
    const setFiles = async (...files: AttachmentFile[]) => {
      Object.defineProperty(input, "files", { configurable: true, value: files.map((file) => new dom.window.File([file.name], file.name, { type: "text/plain" })) });
      await act(async () => { input.dispatchEvent(new dom.window.Event("change", { bubbles: true })); await Promise.resolve(); });
    };
    await setFiles(capturedFile);

    await act(async () => { (view.host.querySelector("button[aria-label='Send']") as HTMLButtonElement).click(); await Promise.resolve(); });
    await act(async () => { reject(new Error("offline")); await Promise.resolve(); });
    assert.deepEqual(calls[0]?.context, { model: "chatgpt-luna-6" });
    assert.equal(view.host.querySelector("textarea")?.value, "Keep this request");
    assert.ok(view.host.querySelector("button[aria-label='Remove captured.txt']"), "A rejected acknowledgement must retain the submitted file");
    assert.match(view.host.textContent ?? "", /offline/);

    await act(async () => { (view.host.querySelector("button[aria-label='Send']") as HTMLButtonElement).click(); await Promise.resolve(); });
    await setFiles(laterFile);
    await act(async () => { resolve(); await Promise.resolve(); });
    assert.deepEqual(calls[1]?.context, { model: "chatgpt-luna-6" });
    assert.equal(view.host.querySelector("textarea")?.value, "Keep this request", "A newer attachment invalidates the captured draft snapshot");
    assert.equal(view.host.querySelector("button[aria-label='Remove captured.txt']"), null);
    assert.ok(view.host.querySelector("button[aria-label='Remove later.txt']"), "A successful acknowledgement must preserve a file added after capture");
  } finally {
    await view.close();
  }
});

test("Composer task plan stays attached, reflects caller status, and preserves draft across disclosure", async () => {
  const view = await mount(<TaskProgressComposerDemo />);
  try {
    const card = view.host.querySelector("[data-ui-layer-card]")!;
    const progress = card.querySelector("[role=progressbar]")!;
    assert.equal(progress.getAttribute("aria-valuenow"), "1");
    assert.equal(card.querySelector("textarea")?.value, "Draft a concise weekly update from the latest team changes.");
    assert.equal(card.querySelectorAll("[role=checkbox]").length, 0);
    const toggle = card.querySelector<HTMLButtonElement>(".ui-todo-list > .ui-activity-trigger");
    assert.ok(toggle);
    await act(async () => toggle.click());
    const rows = [...card.querySelectorAll(".ui-todo-list .ui-activity__item")];
    assert.equal(rows.length, 3);
    assert.deepEqual(rows.map(row => row.getAttribute("data-state")), ["complete", "active", "pending"]);
    assert.equal(card.querySelectorAll("[role=checkbox]").length, 0);
    await act(async () => toggle.click());
    assert.equal(card.querySelectorAll("[role=checkbox]").length, 0);
    assert.equal(toggle.getAttribute("aria-expanded"), "false");
    assert.equal(card.querySelector("textarea")?.value, "Draft a concise weekly update from the latest team changes.");
  } finally {
    await view.close();
  }
});

// Distinguish the actual demo callback from browser pointer delivery through its local scroller.
test("actual normal multi-file Composer removes each file and retains the remaining draft", async () => {
  const view = await mount(<ModelAttachmentComposerDemo />);
  try {
    const remove = (name: string) => view.host.querySelector<HTMLButtonElement>(`button[aria-label='Remove ${name}']`);
    assert.ok(remove("invoice.csv")); assert.ok(remove("receipt.pdf"));
    const draft = view.host.querySelector("textarea")!.value;
    await act(async () => remove("invoice.csv")!.click());
    assert.equal(remove("invoice.csv"), null); assert.ok(remove("receipt.pdf"));
    assert.equal(view.host.querySelector("textarea")!.value, draft);
    await act(async () => remove("receipt.pdf")!.click());
    assert.equal(view.host.querySelector(".ui-attachment"), null);
    assert.ok(view.host.querySelector("textarea"));
  } finally { await view.close(); }
});

test("final focused file removal returns focus to ComposerInput after acknowledgement", async () => {
  const view = await mount(<FocusRemovalFixture onRemove={(_, remove) => { remove(); }} />);
  try {
    const remove = view.host.querySelector("button[aria-label='Remove focus.txt']") as HTMLButtonElement;
    const input = view.host.querySelector("textarea") as HTMLTextAreaElement;
    remove.focus();
    assert.equal(document.activeElement, remove);
    await act(async () => { remove.click(); await Promise.resolve(); });
    assert.equal(view.host.querySelector("button[aria-label='Remove focus.txt']"), null);
    assert.equal(input.value, "Keep this draft");
    assert.equal((view.host.querySelector("button[aria-label='Send']") as HTMLButtonElement).disabled, false);
    assert.equal(document.activeElement, input);
  } finally { await view.close(); }
});

test("focused intermediate removal returns focus while retaining the remaining file and draft", async () => {
  function TwoFileFocusRemovalFixture() {
    const [files, setFiles] = React.useState<readonly AttachmentFile[]>([focusFile, remainingFile]);
    return <Composer defaultValue="Keep this draft" attachments={files} onSubmit={() => undefined} attachmentContent={<ComposerAttachments onRemove={(file) => {
      setFiles((current) => current.filter((candidate) => candidate.id !== file.id));
    }} />}>
      <ComposerInput />
      <ComposerToolbar><ComposerSubmit /></ComposerToolbar>
    </Composer>;
  }

  const view = await mount(<TwoFileFocusRemovalFixture />);
  try {
    const remove = view.host.querySelector("button[aria-label='Remove focus.txt']") as HTMLButtonElement;
    const input = view.host.querySelector("textarea") as HTMLTextAreaElement;
    remove.focus();
    assert.equal(document.activeElement, remove);
    await act(async () => { remove.click(); await Promise.resolve(); });
    assert.equal(view.host.querySelector("button[aria-label='Remove focus.txt']"), null);
    assert.ok(view.host.querySelector("button[aria-label='Remove remaining.txt']"));
    assert.equal(input.value, "Keep this draft");
    const activeElement: Element | null = document.activeElement;
    assert.ok(activeElement === input, "Acknowledged intermediate removal must return focus to Message");
  } finally { await view.close(); }
});

test("retained or rejected final-file removal does not steal focus", async () => {
  const retained = await mount(<FocusRemovalFixture onRemove={() => undefined} />);
  try {
    const remove = retained.host.querySelector("button[aria-label='Remove focus.txt']") as HTMLButtonElement;
    remove.focus();
    await act(async () => { remove.click(); await Promise.resolve(); });
    assert.ok(retained.host.querySelector("button[aria-label='Remove focus.txt']"));
    assert.equal(document.activeElement, remove);
  } finally { await retained.close(); }

  const rejected = await mount(<FocusRemovalFixture onRemove={() => Promise.reject(new Error("Upload still required"))} />);
  try {
    const remove = rejected.host.querySelector("button[aria-label='Remove focus.txt']") as HTMLButtonElement;
    remove.focus();
    await act(async () => { remove.click(); await Promise.resolve(); });
    assert.ok(rejected.host.querySelector("button[aria-label='Remove focus.txt']"));
    assert.equal(document.activeElement, remove);
    assert.match(rejected.host.textContent ?? "", /Upload still required/);
  } finally { await rejected.close(); }
});

test("delayed final-file acknowledgement preserves focus moved to another live control", async () => {
  let finish!: () => void;
  const view = await mount(<FocusRemovalFixture onRemove={(_, remove) => new Promise<void>((resolve) => {
    finish = () => { remove(); resolve(); };
  })} />);
  try {
    const remove = view.host.querySelector("button[aria-label='Remove focus.txt']") as HTMLButtonElement;
    const send = view.host.querySelector("button[aria-label='Send']") as HTMLButtonElement;
    remove.focus();
    await act(async () => { remove.click(); await Promise.resolve(); });
    send.focus();
    await act(async () => { finish(); await Promise.resolve(); });
    assert.equal(view.host.querySelector("button[aria-label='Remove focus.txt']"), null);
    assert.equal(document.activeElement, send);
  } finally { await view.close(); }
});

test("ComposerAttachments does not invent a remove action without caller ownership", async () => {
  const view = await mount(<Composer attachments={[focusFile]} onSubmit={() => undefined} />);
  try {
    assert.equal(view.host.querySelector("button[aria-label='Remove focus.txt']"), null);
  } finally { await view.close(); }
});

test("acknowledged final-file removal waits for the controlled file update", async () => {
  let removeLater!: () => void;
  const view = await mount(<FocusRemovalFixture onRemove={(_, remove) => { removeLater = remove; return Promise.resolve(); }} />);
  try {
    const remove = view.host.querySelector("button[aria-label='Remove focus.txt']") as HTMLButtonElement;
    const input = view.host.querySelector("textarea") as HTMLTextAreaElement;
    remove.focus();
    await act(async () => { remove.click(); await Promise.resolve(); });
    assert.equal(document.activeElement, remove);
    await act(async () => { removeLater(); });
    const activeElement: Element | null = document.activeElement;
    assert.ok(activeElement === input, "Delayed controlled removal must return focus to input");
  } finally { await view.close(); }
});

test("a removal cannot borrow the focused action from another Composer", async () => {
  let finish!: () => void;
  function TwoComposers() {
    const [files, setFiles] = React.useState<readonly AttachmentFile[]>([focusFile]);
    return <>
      <Composer defaultValue="First draft" attachments={files} onSubmit={() => undefined} attachmentContent={<ComposerAttachments onRemove={() => new Promise<void>((resolve) => { finish = () => { setFiles([]); resolve(); }; })} />}><ComposerInput /></Composer>
      <Composer defaultValue="Other draft" attachments={[focusFile]} onSubmit={() => undefined} attachmentContent={<ComposerAttachments onRemove={() => undefined} />}><ComposerInput /></Composer>
    </>;
  }
  const view = await mount(<TwoComposers />);
  try {
    const buttons = view.host.querySelectorAll<HTMLButtonElement>("button[aria-label='Remove focus.txt']");
    buttons[1].focus();
    await act(async () => { buttons[0].click(); await Promise.resolve(); });
    buttons[1].blur();
    await act(async () => { finish(); await Promise.resolve(); });
    assert.equal(view.host.querySelectorAll("button[aria-label='Remove focus.txt']").length, 1);
    assert.ok(document.activeElement === document.body, "Another Composer must not borrow focus");
  } finally { await view.close(); }
});

test("empty Composer Enter stays inert and exposes validation instead of inserting a newline", async () => {
  let submits = 0;
  const view = await mount(<ChatComposer onSubmit={() => { submits += 1; }} />);
  try {
    const input = view.host.querySelector("textarea") as HTMLTextAreaElement;
    const event = new dom.window.KeyboardEvent("keydown", { bubbles: true, cancelable: true, key: "Enter" });
    await act(async () => { input.dispatchEvent(event); await Promise.resolve(); });
    assert.equal(event.defaultPrevented, true);
    assert.equal(input.value, "");
    assert.equal(submits, 0);
    assert.match(view.host.textContent ?? "", /Add a message or a ready attachment/);
  } finally { await view.close(); }
});
