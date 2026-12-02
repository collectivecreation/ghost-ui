import test, { after } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/", pretendToBeVisual: true });
for (const key of ["window", "document", "HTMLElement", "Element", "Node", "MutationObserver", "navigator", "URL", "requestAnimationFrame", "cancelAnimationFrame", "getComputedStyle"]) {
  Object.defineProperty(globalThis, key, { value: (dom.window as any)[key], configurable: true, writable: true });
}
const React = require("react") as typeof import("react");
Object.defineProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT", { value: true, configurable: true, writable: true });
const { act } = React;
const { createRoot } = require("react-dom/client") as typeof import("react-dom/client");
const { renderToStaticMarkup } = require("react-dom/server") as typeof import("react-dom/server");
const { MessageParts } = require("../src/components/ui/message-parts") as typeof import("../src/components/ui/message-parts");
const { Message, MessageBody } = require("../src/components/ui/message") as typeof import("../src/components/ui/message");
import type { ChatPart, InputRequestPart } from "../src/components/ui/chat-model";

after(() => dom.window.close());

function render(node: React.ReactElement): HTMLElement {
  const root = document.createElement("div");
  root.innerHTML = renderToStaticMarkup(node);
  return root;
}

async function mount(node: React.ReactNode) {
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  await act(async () => root.render(node));
  return { host, render: async (next: React.ReactNode) => act(async () => root.render(next)), close: async () => { await act(async () => root.unmount()); host.remove(); } };
}

test("MessageParts preserves interleaved order and stable keyed identities", () => {
  const parts: ChatPart[] = [
    { type: "text", id: "intro", text: "Before" },
    { type: "tool", id: "lookup", name: "Lookup", state: "running" },
    { type: "text", id: "middle", text: "Between" },
    { type: "file", id: "receipt", name: "receipt.pdf" },
    { type: "text", id: "end", text: "After" },
  ];
  const root = render(<MessageParts parts={parts} />);
  assert.deepEqual([...root.querySelectorAll(".ui-message-part")].map((part) => part.getAttribute("data-part-type")), ["text", "tool", "text", "file", "text"]);
  assert.equal(root.textContent?.includes("Before"), true);
  assert.equal(root.textContent?.includes("Between"), true);
  assert.equal(root.textContent?.includes("After"), true);
});

test("classified summary disclosure survives native replacement and reorder under its stable ID", async () => {
  const { createAiSdkAdapter } = require("../src/lib/chat-adapters/ai-sdk") as typeof import("../src/lib/chat-adapters/ai-sdk");
  const { Activity, ActivityTrigger, ActivityContent, ActivityExplanation } = require("../src/components/ui/activity") as typeof import("../src/components/ui/activity");
  const adapter = createAiSdkAdapter({ classifyReasoning: part => part.id === "private" ? "drop" : "provider-summary" });
  const first = { type: "reasoning", id: "summary-a", text: "Checking compatibility" };
  const second = { type: "reasoning", id: "summary-b", text: "Checking exports" };
  const renderers = { "reasoning-summary": (part: ChatPart) => part.type === "reasoning-summary" ? (
    <Activity data-summary-id={part.id}>
      <ActivityTrigger>Review summary</ActivityTrigger>
      <ActivityContent><ActivityExplanation kind="reasoning-summary" source={part.source}>{part.text}</ActivityExplanation></ActivityContent>
    </Activity>
  ) : null };
  const snapshot = (parts: unknown[]) => <MessageParts parts={adapter.normalizeMessage({ id: "response", role: "assistant", parts }).parts} renderers={renderers} />;
  const view = await mount(snapshot([first, second]));
  try {
    const trigger = view.host.querySelector<HTMLButtonElement>('[data-summary-id="summary-a"] button')!;
    await act(async () => trigger.click());
    assert.equal(trigger.getAttribute("aria-expanded"), "true");
    await view.render(snapshot([second, { ...first, text: "Compatibility verified against the declared peers" }, { type: "reasoning", id: "private", text: "Private trace" }]));
    assert.equal(view.host.querySelector('[data-summary-id="summary-a"] button'), trigger, "the keyed disclosure is not remounted");
    assert.equal(trigger.getAttribute("aria-expanded"), "true");
    assert.equal(view.host.querySelector('[data-summary-id="summary-b"] button')?.getAttribute("aria-expanded"), "false");
    assert.match(view.host.textContent ?? "", /Compatibility verified/);
    assert.doesNotMatch(view.host.textContent ?? "", /Private trace/);
    await act(async () => trigger.click());
    await view.render(snapshot([{ ...first, text: "Compatibility and exports verified" }, second]));
    assert.equal(view.host.querySelector('[data-summary-id="summary-a"] button'), trigger);
    assert.equal(trigger.getAttribute("aria-expanded"), "false", "a later summary update cannot reopen the user's disclosure");
  } finally { await view.close(); }
});

test("single activity parts show their label once and expand only additional detail", async () => {
  const plain = render(<MessageParts parts={[{ type: "activity", id: "plain-part", event: { id: "plain", kind: "search", state: "complete", label: "Checked the release status" } }]} />);
  assert.equal(plain.textContent?.match(/Checked the release status/g)?.length, 1);
  assert.equal(plain.querySelector(".ui-activity-trigger"), null, "a static fact has no expand affordance");

  const detailed = await mount(<MessageParts parts={[{ type: "activity", id: "detail-part", event: { id: "detail", kind: "search", state: "complete", label: "Checked the release status", description: "The retry fix is still pending." } }]} />);
  try {
    const trigger = detailed.host.querySelector<HTMLButtonElement>(".ui-activity-trigger")!;
    await act(async () => trigger.click());
    assert.equal(detailed.host.textContent?.match(/Checked the release status/g)?.length, 1);
    assert.match(detailed.host.textContent ?? "", /The retry fix is still pending/);
  } finally { await detailed.close(); }
});

test("Conversation identity stays inline while the Activity remark uses its secondary role", () => {
  const { MessageHeader } = require("../src/components/ui/message") as typeof import("../src/components/ui/message");
  const { ActivityTitle } = require("../src/components/ui/activity") as typeof import("../src/components/ui/activity");
  const root = render(<Message actor="assistant"><MessageBody><MessageParts parts={[{ type: "activity", id: "identity-part", event: { id: "identity-event", kind: "lookup", state: "complete", label: "Checked carrier updates", description: "The estimate remains before 8 PM." } }]} activityLabel={<MessageHeader render={<ActivityTitle />}>Support agent<span aria-hidden="true"> · </span></MessageHeader>} /></MessageBody></Message>);
  const header = root.querySelector(".ui-message-header");
  assert.equal(header?.tagName, "SPAN");
  assert.equal(header?.parentElement?.closest("button"), root.querySelector(".ui-activity-trigger"));
  assert.equal(root.querySelector(".ui-activity__summary-state")?.textContent, "checked carrier updates");
  assert.equal(root.querySelectorAll(".ui-message-header").length, 1);
  assert.equal(root.querySelectorAll(".ui-activity-trigger .ui-message-header").length, 1);
});

test("invalid progress and whitespace descriptions do not create empty Activity disclosure", () => {
  const parts = [
    { type: "activity", id: "invalid-progress", event: { id: "invalid-progress-event", kind: "tool", state: "cancelled", label: "Cancelled lookup", progress: { max: Number.NaN, value: 4 } } },
    { type: "activity", id: "missing-progress", event: { id: "missing-progress-event", kind: "tool", state: "pending", label: "Queued lookup", progress: { max: 100 } } },
    { type: "activity", id: "blank-detail", event: { id: "blank-detail-event", kind: "tool", state: "unknown", label: "Unknown operation", description: "   " } },
  ] as unknown as ChatPart[];
  const root = render(<MessageParts parts={parts} />);
  assert.equal(root.querySelectorAll(".ui-activity-trigger").length, 0);
  assert.equal(root.querySelectorAll("[role=progressbar]").length, 0);
  assert.deepEqual([...root.querySelectorAll("[data-activity-id]")].map((node) => node.getAttribute("data-activity-id")), ["invalid-progress-event", "missing-progress-event", "blank-detail-event"]);
});

test("custom file renderers keep original order and indices for every sender", () => {
  const parts: ChatPart[] = [
    { type: "text", id: "intro", text: "Please check these files." },
    { type: "file", id: "one", name: "one.pdf", mediaType: "application/pdf", status: "ready" },
    { type: "text", id: "tail", text: "Compare the totals." },
    { type: "file", id: "two", name: "two.txt", status: "ready" },
  ];
  const indices: number[] = [];
  const root = render(<Message actor="user"><MessageBody><MessageParts parts={parts} renderers={{ file: (part, context) => {
    indices.push(context.index);
    assert.equal(context.parts.length, 4);
    return part.type === "file" ? <span>{part.name}</span> : null;
  } }} /></MessageBody></Message>);
  assert.deepEqual(indices, [1, 3]);
  const body = root.querySelector(".ui-message-parts")!;
  assert.deepEqual([...body.querySelectorAll("[data-part-type]")].map(node => node.getAttribute("data-part-type")), ["text", "file", "text", "file"], root.innerHTML);
  const ordinary = render(<Message actor="user"><MessageBody><MessageParts parts={parts} /></MessageBody></Message>);
  assert.equal(ordinary.querySelector("button[aria-label^='Remove']"), null);
  const assistant = render(<Message actor="assistant"><MessageBody><MessageParts parts={parts} /></MessageBody></Message>);
  assert.deepEqual([...assistant.querySelectorAll("[data-part-type]")].map(node => node.getAttribute("data-part-type")), ["text", "file", "text", "file"]);
});

test("custom file renderers stay visible in source order and preserve indices", () => {
  const parts: ChatPart[] = [
    { type: "file", id: "a", name: "a.pdf", status: "ready" },
    { type: "text", id: "body", text: "Pack" },
    { type: "file", id: "b", name: "b.pdf", status: "ready" },
    { type: "file", id: "c", name: "c.pdf", status: "ready" },
    { type: "file", id: "d", name: "d.pdf", status: "ready" },
    { type: "file", id: "failed", name: "failed.pdf", status: "error", error: "Upload failed" },
    { type: "file", id: "cancelled", name: "cancelled.pdf", status: "cancelled" },
  ];
  const indexes: number[] = [];
  const view = <Message actor="user"><MessageBody><MessageParts parts={parts} renderers={{ file: (part, context) => {
    indexes.push(context.index);
    return part.type === "file" ? <span>{part.name}</span> : null;
  } }} /></MessageBody></Message>;
  const mounted = render(view);
  assert.equal(mounted.querySelector(".ui-message-sent-file-overflow"), null, "custom output is never hidden behind default disclosure");
  assert.deepEqual(indexes, [0, 2, 3, 4, 5, 6]);
  assert.deepEqual([...mounted.querySelectorAll(".ui-message-part[data-part-type=file]")].map(node => node.textContent), ["a.pdf", "b.pdf", "c.pdf", "d.pdf", "failed.pdf", "cancelled.pdf"]);
  const statuses = render(<Message actor="user"><MessageBody><MessageParts parts={parts} /></MessageBody></Message>);
  assert.equal(statuses.querySelector('[role="alert"]')?.textContent, "Upload failed");
  assert.match(statuses.textContent ?? "", /Upload cancelled/);
  assert.deepEqual([...statuses.querySelectorAll('.ui-message-sent-files [data-part-type="file"]')].map(node => node.textContent?.match(/(?:a|b|c|d|failed|cancelled)\.pdf/)?.[0]), ["a.pdf", "b.pdf", "c.pdf", "d.pdf", "failed.pdf", "cancelled.pdf"], "mixed states stay actionable in their original order");
});

test("ready sent files follow count policy and open every overflow file in order", async () => {
  const parts: ChatPart[] = ["a", "b", "c", "d"].map((name, index) => ({ type: "file", id: `file-${index}`, name, status: "ready" }));
  const mounted = await mount(<Message actor="user"><MessageBody><MessageParts parts={parts} /></MessageBody></Message>);
  const trigger = mounted.host.querySelector<HTMLButtonElement>('button[aria-label="Show all 4 attachments"]');
  assert.ok(trigger);
  const row = trigger.closest(".ui-message-sent-file-grid")!;
  assert.equal(row.querySelectorAll(":scope > .ui-message-part").length, 2);
  assert.equal(row.lastElementChild, trigger);
  await act(async () => trigger.click());
  const popup = document.body.querySelector(".ui-message-file-popover")!;
  assert.ok(popup);
  assert.deepEqual([...popup.querySelectorAll(".ui-message-file-row .ui-attachment__name")].map(node => node.textContent), ["a", "b", "c", "d"]);
  await act(async () => popup.querySelector<HTMLButtonElement>('button[aria-label="Close attachments"]')!.click());
  assert.equal(document.activeElement, trigger);
  await mounted.close();
});

test("overflow retains its open surface through resize, then uses Drawer and restores focus", async () => {
  let narrow = false;
  const listeners = new Set<EventListenerOrEventListenerObject>();
  const legacyListeners = new Set<NonNullable<MediaQueryList["onchange"]>>();
  const previousMatchMedia = window.matchMedia;
  window.matchMedia = (media) => {
    const query: MediaQueryList = {
      media,
      get matches() { return media.includes("max-width: 639px") && narrow; },
      onchange: null,
      addEventListener(_type: string, listener: EventListenerOrEventListenerObject, _options?: boolean | AddEventListenerOptions) { listeners.add(listener); },
      removeEventListener(_type: string, listener: EventListenerOrEventListenerObject, _options?: boolean | EventListenerOptions) { listeners.delete(listener); },
      addListener(listener: NonNullable<MediaQueryList["onchange"]> | null) { if (listener) legacyListeners.add(listener); },
      removeListener(listener: NonNullable<MediaQueryList["onchange"]> | null) { if (listener) legacyListeners.delete(listener); },
      dispatchEvent(event: Event) {
        const change = event as MediaQueryListEvent;
        Object.defineProperty(change, "matches", { configurable: true, value: query.matches });
        for (const listener of listeners) {
          if (typeof listener === "function") listener.call(query, change);
          else listener.handleEvent(change);
        }
        legacyListeners.forEach(listener => listener.call(query, change));
        query.onchange?.call(query, change);
        return true;
      },
    };
    return query;
  };
  const parts: ChatPart[] = ["a", "b", "c", "d"].map((name, index) => ({ type: "file", id: `responsive-${index}`, name, status: "ready" }));
  const mounted = await mount(<Message actor="user"><MessageBody><MessageParts parts={parts} /></MessageBody></Message>);
  try {
    await act(async () => { await Promise.resolve(); });
    const trigger = mounted.host.querySelector<HTMLButtonElement>(".ui-message-sent-file-overflow")!;
    await act(async () => trigger.click());
    assert.ok(document.body.querySelector(".ui-message-file-popover"));
    await act(async () => { narrow = true; window.matchMedia("(max-width: 639px)").dispatchEvent(new dom.window.Event("change")); });
    assert.ok(document.body.querySelector(".ui-message-file-popover"), "an open overlay keeps its surface while the viewport changes");
    assert.equal(document.body.querySelector(".ui-drawer"), null);
    await act(async () => document.body.querySelector<HTMLButtonElement>('button[aria-label="Close attachments"]')!.click());
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 20)); });
    const drawerTrigger = mounted.host.querySelector<HTMLButtonElement>(".ui-message-sent-file-overflow")!;
    await act(async () => drawerTrigger.click());
    const drawer = document.body.querySelector(".ui-drawer")!;
    assert.ok(drawer);
    assert.match(drawer.textContent ?? "", /Attachments · 4/);
    assert.equal(drawer.querySelectorAll(".ui-message-file-row").length, 4);
    await act(async () => drawer.querySelector<HTMLButtonElement>('button[aria-label="Close attachments"]')!.click());
    assert.equal(document.activeElement, drawerTrigger);
  } finally {
    await mounted.close();
    window.matchMedia = previousMatchMedia;
  }
});

test("a single sent file gets the larger Attachment owner and full filename", () => {
  const root = render(<Message actor="user"><MessageBody><MessageParts parts={[{ type: "file", id: "only", name: "release-evidence-full-name.pdf", status: "ready" }]} /></MessageBody></Message>);
  assert.ok(root.querySelector('.ui-attachment[data-size="preview"][data-orientation="vertical"]'));
  assert.equal(root.querySelector(".ui-message-sent-file-overflow"), null);
  assert.equal(root.querySelector(".ui-attachment__name")?.textContent, "release-evidence-full-name");
});

test("a single plain agent file uses the larger media composition without inventing an unsafe open target", () => {
  const root = render(<Message actor="assistant"><MessageBody><MessageParts parts={[{ type: "file", id: "agent-file", name: "release-notes.md", mediaType: "text/plain", status: "ready", url: "/unsafe-relative.md" }]} /></MessageBody></Message>);
  const attachment = root.querySelector('.ui-attachment[data-size="preview"][data-orientation="vertical"]')!;
  assert.ok(attachment);
  assert.equal(attachment.getAttribute("data-openable"), null);
  assert.equal(attachment.querySelector(".ui-attachment__primary"), null);
  assert.equal(root.querySelector(".ui-attachment__name")?.textContent, "release-notes");
});

test("a single sent image keeps the larger vertical Attachment media view", () => {
  const root = render(<Message actor="user"><MessageBody><MessageParts parts={[{ type: "file", id: "image", name: "workspace.jpg", mediaType: "image/jpeg", url: "https://example.com/workspace.jpg", status: "ready" }]} /></MessageBody></Message>);
  assert.ok(root.querySelector('.ui-attachment[data-size="preview"][data-orientation="vertical"] .ui-attachment__media img'));
});

test("file count zero and two use empty and two-tile compositions", () => {
  const empty = render(<Message actor="assistant"><MessageBody><MessageParts parts={[]} /></MessageBody></Message>);
  assert.equal(empty.querySelector(".ui-message-sent-files"), null);
  const two = render(<Message actor="assistant"><MessageBody><MessageParts parts={[
    { type: "file", id: "photo", name: "workspace.jpg", mediaType: "image/jpeg", url: "https://example.com/workspace.jpg" },
    { type: "file", id: "plan", name: "plan.pdf", mediaType: "application/pdf", size: 245760 },
  ]} /></MessageBody></Message>);
  assert.equal(two.querySelectorAll('.ui-message-sent-files .ui-attachment[data-size="tile"]').length, 2);
  assert.equal(two.querySelector('.ui-attachment[data-size="tile"][data-media-tile] img')?.getAttribute("src"), "https://example.com/workspace.jpg");
  const documentTile = [...two.querySelectorAll('.ui-attachment[data-size="tile"]')].find(tile => tile.querySelector(".ui-attachment__name")?.textContent === "plan")!;
  assert.equal(documentTile.querySelector(".ui-attachment__metadata")?.textContent, "PDF · 240 KB");
  assert.equal(documentTile.querySelector(".ui-attachment__name")?.textContent, "plan");
  assert.equal(two.querySelector(".ui-message-sent-file-overflow"), null);
});

test("three files stay visible; four and large runs keep two tiles and expose the remainder", () => {
  for (const count of [3, 4, 24]) {
    const parts: ChatPart[] = Array.from({ length: count }, (_, index) => ({ type: "file", id: `f-${index}`, name: `file-${index}.pdf`, mediaType: "application/pdf", status: "ready" }));
    const root = render(<Message actor="user"><MessageBody><MessageParts parts={parts} /></MessageBody></Message>);
    assert.equal(root.querySelectorAll('.ui-message-sent-files > .ui-message-sent-file-grid > .ui-message-part .ui-attachment[data-size="tile"]').length, count < 4 ? count : 2);
    const overflow = root.querySelector<HTMLButtonElement>(".ui-message-sent-file-overflow");
    if (count < 4) assert.equal(overflow, null);
    else {
      assert.equal(overflow?.textContent, `+${count - 2}`);
      assert.equal(overflow?.getAttribute("aria-label"), `Show all ${count} attachments`);
    }
  }
});

test("consecutive files form separate in-place runs around text and tools for each sender", () => {
  const parts: ChatPart[] = [
    { type: "text", id: "before", text: "Before" },
    { type: "file", id: "a", name: "a.pdf" },
    { type: "file", id: "b", name: "b.pdf" },
    { type: "tool", id: "tool", name: "Check", state: "output-ready" },
    { type: "file", id: "c", name: "c.pdf" },
    { type: "text", id: "after", text: "After" },
  ];
  const root = render(<Message actor="assistant"><MessageBody><MessageParts parts={parts} /></MessageBody></Message>);
  const children = [...root.querySelectorAll(".ui-message-parts > *")].map(node => node.getAttribute("data-part-type") ?? node.getAttribute("aria-label") ?? node.className);
  assert.match(String(children[0]), /text/);
  assert.equal(children[1], "Attachments");
  assert.match(String(children[2]), /tool/);
  assert.equal(children[3], "Attachments");
  assert.match(String(children[4]), /text/);
});

test("Citation order comes only from anchors and provided sources become a list", () => {
  const root = render(<MessageParts
    parts={[
      { type: "source", id: "source-a", source: { id: "source-a", type: "url", title: "A" } },
      { type: "text", id: "copy", text: "Claim" },
      { type: "citation-anchor", id: "anchor", sourceIds: ["source-a"] },
    ]}
  />);
  assert.equal(root.querySelector(".ui-message-parts-source .ui-citation"), null, "metadata does not create an anchor");
  assert.equal(root.querySelector(".ui-citation-trigger") !== null, true);
  const provided = render(<MessageParts parts={[]} providedSources={[{ id: "source-b", type: "document", title: "Provided" }]} />);
  assert.equal(provided.textContent?.includes("Sources provided"), true);
  assert.equal(provided.querySelector(".ui-citation-list-trigger")?.getAttribute("aria-label"), "Sources provided, 1 sources");
  const preview = render(<MessageParts parts={[]} providedSources={[{ id: "source-b", type: "document", title: "Provided" }]} sourceListVariant="preview" />);
  assert.equal(preview.textContent?.includes("Provided"), true);
});

test("a caller can move the grouped source footer without removing explicit citation anchors", () => {
  const parts: ChatPart[] = [
    { type: "source", id: "source-a", source: { id: "source-a", type: "url", title: "Launch report" } },
    { type: "text", text: "Staging is ready." },
    { type: "citation-anchor", sourceIds: ["source-a"] },
  ];
  const defaultView = render(<MessageParts parts={parts} />);
  assert.ok(defaultView.querySelector(".ui-citation-list-trigger"));
  const bodyOnly = render(<MessageParts parts={parts} sourceList={false} />);
  assert.equal(bodyOnly.querySelector(".ui-citation-list-trigger"), null);
  assert.match(bodyOnly.querySelector(".ui-citation-trigger")?.textContent ?? "", /Launch report/);
});

test("default renderers use safe markdown, named custom fallback, and do not dump payloads", () => {
  const root = render(<MessageParts parts={[
    { type: "text", id: "plain", text: "Plain text" },
    { type: "text", id: "markdown", text: "**Bold**" },
    { type: "data", id: "data", name: "Receipt", data: { secret: "do not show" } },
    { type: "unknown", id: "future", originalType: "future-part", value: { secret: "do not show" } },
  ]} />);
  assert.equal(root.textContent?.includes("Plain text"), true);
  assert.equal(root.querySelector("strong")?.textContent, "Bold");
  assert.equal(root.textContent?.includes("Receipt"), true);
  assert.equal(root.textContent?.includes("do not show"), false);
  assert.equal(root.textContent?.includes("future-part is not available here."), true);
});

test("malformed and future parts stay readable without exposing their payload", () => {
  const root = render(<MessageParts parts={[null as unknown as ChatPart, { type: "citation-anchor", sourceIds: null } as unknown as ChatPart, { type: "input-request", id: "bad-request", revision: -1, kind: "future-kind", questions: [] } as unknown as ChatPart, { type: "future-provider-part", secret: "do not show" } as unknown as ChatPart]} />);
  assert.equal(root.textContent?.includes("Unsupported content"), true);
  assert.equal(root.textContent?.includes("do not show"), false);
});

test("a failed custom renderer is isolated to its own part", async () => {
  const ssr = render(<MessageParts parts={[{ type: "data", id: "ssr-broken", name: "Broken", data: null }]} renderers={{ data: () => { throw new Error("broken"); } }} />);
  assert.equal(ssr.textContent?.includes("could not be displayed"), true);
  const view = await mount(<MessageParts parts={[{ type: "text", id: "safe", text: "Still readable" }, { type: "data", id: "broken", name: "Broken", data: null }]} renderers={{ data: () => { throw new Error("broken"); } }} />);
  try {
    assert.equal(view.host.textContent?.includes("Still readable"), true);
    assert.equal(view.host.textContent?.includes("could not be displayed"), true);
    assert.equal(view.host.querySelector("[data-part-id='broken']") !== null, true);
  } finally { await view.close(); }
});

test("missing input binding is inert and exact current revision gates response", async () => {
  const request: InputRequestPart = { type: "input-request", id: "request", revision: 2, kind: "clarification", state: "pending", title: "Confirm", questions: [{ id: "choice", title: "Choose", kind: "single", required: true, options: [{ value: "yes", label: "Yes" }] }] };
  const missing = render(<MessageParts parts={[request]} />);
  assert.equal(missing.textContent?.includes("unavailable"), true);
  let current = request;
  let calls = 0;
  const controller = { getCurrent: () => current, respond: async () => { calls += 1; current = { ...current, revision: 3 }; } };
  const view = await mount(<MessageParts parts={[request]} inputRequests={controller} />);
  try {
    const submit = view.host.querySelector("button[type='submit']") as HTMLButtonElement;
    assert.ok(submit);
    await act(async () => submit.click());
    assert.equal(calls, 0, "empty questionnaire does not route");
    const radio = view.host.querySelector("input[type='radio']") as HTMLInputElement;
    await act(async () => { radio.click(); submit.click(); await Promise.resolve(); });
    assert.equal(calls, 1);
  } finally { await view.close(); }
});

test("SSR does not require a provider or network and keeps focused sibling DOM stable", () => {
  const markup = renderToStaticMarkup(<MessageParts parts={[{ type: "text", id: "one", text: "One" }, { type: "text", id: "two", text: "Two" }]} />);
  assert.equal(markup.includes("One"), true);
  assert.equal(markup.includes("Two"), true);
  assert.equal(markup.includes("http"), false);
});

test('server rendering isolates a throwing custom child and preserves neighboring parts', () => {
  function BrokenChild(): React.ReactNode { throw new Error('failed renderer'); }
  const root=render(<MessageParts parts={[{type:'text',id:'before',text:'Before'},{type:'data',id:'broken-server',name:'Custom',data:null},{type:'text',id:'after',text:'After'}]} renderers={{data:()=> <BrokenChild/>}} />);
  assert.equal(root.textContent?.includes('Before'),true);
  assert.equal(root.textContent?.includes('After'),true);
  assert.equal(root.querySelector('[data-part-id="broken-server"]')!==null,true);
});

test('stream updates preserve the same focused custom control', async () => {
  const renderer=()=> <input aria-label="Custom answer" defaultValue="saved" />;
  const parts=(text:string):ChatPart[]=>[{type:'text',id:'stream',text,state:'streaming'},{type:'data',id:'stable-control',name:'Answer',data:null}];
  const view=await mount(<MessageParts parts={parts('First')} renderers={{data:renderer}} />);
  try {
    const input=view.host.querySelector('input')!;input.focus();
    await view.render(<MessageParts parts={[...parts('First and second'),{type:'text',id:'tail',text:'Tail'}]} renderers={{data:renderer}} />);
    assert.equal(view.host.querySelector('input'),input);
    assert.equal(document.activeElement,input);
    assert.equal(input.value,'saved');
  }finally{await view.close();}
});

test('missing response capability uses canonical questionnaire records and choice labels', () => {
  const request:InputRequestPart={type:'input-request',id:'terminal-request',revision:1,kind:'clarification',state:'resolved',questions:[{id:'delivery',title:'Delivery',kind:'single',options:[{value:'express',label:'Express delivery'}]}],response:{answers:{delivery:'express'},skipped:[]}};
  const root=render(<MessageParts parts={[request]} />);
  assert.equal(root.querySelector('.ui-questionnaire__record')?.textContent?.includes('Express delivery'),true);
  assert.equal(root.querySelector('button, input, textarea'),null);
  const unavailable=render(<MessageParts parts={[{...request,state:'pending',response:undefined}]} />);
  assert.equal(unavailable.querySelector('.ui-questionnaire__record')?.getAttribute('data-status'),'unavailable');
  assert.equal(unavailable.textContent?.includes('Delivery'),true);
  assert.equal(unavailable.textContent?.includes('Submitted answers'),false);
});
