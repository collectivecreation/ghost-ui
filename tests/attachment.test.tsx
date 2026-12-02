import test, { after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/", pretendToBeVisual: true });
const { window } = dom;
for (const [key, value] of Object.entries({ window, document: window.document, HTMLElement: window.HTMLElement, Element: window.Element, Node: window.Node, NodeFilter: window.NodeFilter, DocumentFragment: window.DocumentFragment, Document: window.Document, ShadowRoot: window.ShadowRoot, Event: window.Event, MouseEvent: window.MouseEvent, MutationObserver: window.MutationObserver, getComputedStyle: window.getComputedStyle.bind(window), navigator: window.navigator, URL: window.URL, requestAnimationFrame: window.requestAnimationFrame.bind(window), cancelAnimationFrame: window.cancelAnimationFrame.bind(window), IS_REACT_ACT_ENVIRONMENT: true })) Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
import React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
const { Attachment, AttachmentGroup, AttachmentList } = require("../src/components/ui/attachment") as typeof import("../src/components/ui/attachment");
import type { AttachmentFile } from "../packages/ghost-ui/dist/types/ui/attachment.d.ts";
const { Attachment: EmittedAttachment } = require("../packages/ghost-ui/dist/ui/attachment.js") as typeof import("../packages/ghost-ui/dist/types/ui/attachment.d.ts");
const { TooltipProvider } = require("../src/components/ui/tooltip") as typeof import("../src/components/ui/tooltip");

after(() => dom.window.close());
const file = (overrides: Record<string, unknown> = {}) => ({ id: "receipt", name: "receipt.pdf", mediaType: "application/pdf", size: 0, status: "ready" as const, ...overrides });
async function mount(node: React.ReactNode) {
  const host = document.createElement("div"); document.body.append(host); const root = createRoot(host);
  await act(async () => root.render(<TooltipProvider delay={0}>{node}</TooltipProvider>));
  return { host, render: async (next: React.ReactNode) => act(async () => root.render(<TooltipProvider delay={0}>{next}</TooltipProvider>)), close: async () => { await act(async () => root.unmount()); host.remove(); } };
}
function button(host: HTMLElement, label: string) { const result = [...host.querySelectorAll("button")].find((item) => item.getAttribute("aria-label") === label); assert.ok(result, label); return result; }
async function hover(node: Element) {
  await act(async () => { node.dispatchEvent(new MouseEvent("mouseenter")); node.dispatchEvent(new MouseEvent("mouseover", { bubbles: true })); });
  await act(async () => { await new Promise(resolve => setTimeout(resolve, 20)); });
}

test("renders truthful metadata, zero bytes, safe URL, named actions, and list semantics", async () => {
  const calls: string[] = []; const view = await mount(<AttachmentList aria-label="Files"><li><Attachment file={file({ url: "https://example.com/receipt.pdf" })} onRemove={() => { calls.push("remove"); }} /></li></AttachmentList>);
  try {
    assert.equal(view.host.querySelector("ul")?.getAttribute("aria-label"), "Files"); assert.equal(view.host.querySelector("li") !== null, true); assert.match(view.host.textContent!, /0 B/);
    const open = view.host.querySelector<HTMLAnchorElement>("a.ui-attachment__primary");
    assert.equal(open?.getAttribute("href"), "https://example.com/receipt.pdf");
    assert.equal(open?.getAttribute("target"), "_blank");
    assert.equal(open?.parentElement, view.host.querySelector(".ui-attachment"));
    assert.equal(open?.closest(".ui-attachment__actions"), null);
    assert.equal(view.host.querySelector(".ui-attachment__name")?.closest("a"), null);
    assert.equal(view.host.querySelector(".ui-attachment__open-indicator"), null);
    assert.equal(button(view.host, "Remove receipt.pdf").getAttribute("data-variant"), "glass");
    await act(async () => button(view.host, "Remove receipt.pdf").click()); assert.deepEqual(calls, ["remove"]);
  } finally { await view.close(); }
});

test("uses human metadata without completion ceremony or a dead open action", async () => {
  const view = await mount(<Attachment file={file({ mediaType: "application/pdf", size: 245_760 })} onRemove={() => undefined} />);
  try {
    assert.match(view.host.textContent!, /PDF · 240 KB/);
    assert.doesNotMatch(view.host.textContent!, /application\/pdf|Ready/);
    assert.equal(view.host.querySelector(".ui-attachment__ready"), null);
    assert.equal(view.host.querySelectorAll("a, [aria-label^=\"Open\"]").length, 0);
  } finally { await view.close(); }
});

test("uses a caller-owned media slot and keeps unknown metadata honest", async () => {
  const view = await mount(<Attachment file={file({ name: "export.bin", mediaType: "application/octet-stream", size: undefined })} media={<img src="/local.png" alt="" />} />);
  try {
    assert.equal(view.host.querySelector("img")?.getAttribute("src"), "/local.png");
    assert.doesNotMatch(view.host.textContent!, /application\/octet-stream|undefined|NaN/);
  } finally { await view.close(); }
});

test("supports one-line compact rows and keeps vertical previews at default size", async () => {
  const compact = await mount(<Attachment size="sm" file={file({ name: "briefing-notes.pdf", mediaType: "application/pdf", size: 245_760 })} onRemove={() => undefined} />);
  try {
    const row = compact.host.querySelector(".ui-attachment");
    assert.equal(row?.getAttribute("data-size"), "sm");
    assert.equal(row?.querySelector(".ui-attachment__metadata")?.textContent, "PDF · 240 KB");
    assert.ok(row?.querySelector("button[aria-label=\"Remove briefing-notes.pdf\"]"));
  } finally { await compact.close(); }
  const vertical = await mount(<Attachment size="sm" orientation="vertical" file={file({ name: "photo.jpg", mediaType: "image/jpeg", url: "https://example.com/photo.jpg" })} onRemove={() => undefined} />);
  try {
    assert.equal(vertical.host.querySelector(".ui-attachment")?.getAttribute("data-size"), "default");
    assert.equal(vertical.host.querySelector(".ui-attachment__open-indicator"), null);
    assert.equal(button(vertical.host, "Remove photo.jpg").getAttribute("data-variant"), "glass");
  }
  finally { await vertical.close(); }
});

test("tile size renders safe loaded image media directly and falls back without inventing previews", async () => {
  const image = await mount(<Attachment size="tile" file={file({ name: "workspace.jpg", mediaType: "image/jpeg", url: "https://example.com/workspace.jpg" })} />);
  try {
    const tile = image.host.querySelector('.ui-attachment[data-size="tile"][data-media-tile]')!;
    assert.equal(tile.querySelector(".ui-attachment__media img")?.getAttribute("src"), "https://example.com/workspace.jpg");
    assert.equal(tile.querySelector(".ui-attachment__name")?.textContent, "workspace");
    await act(async () => tile.querySelector(".ui-attachment__media img")?.dispatchEvent(new Event("error")));
    assert.equal(tile.getAttribute("data-media-tile"), null);
    assert.equal(tile.querySelector(".ui-attachment__media img"), null);
  } finally { await image.close(); }
  const documentTile = await mount(<Attachment size="tile" file={file({ name: "plan.pdf", mediaType: "application/pdf", size: 245760 })} />);
  try {
    const tile = documentTile.host.querySelector('.ui-attachment[data-size="tile"]')!;
    assert.equal(tile.querySelector(".ui-attachment__metadata")?.textContent, "PDF · 240 KB");
    assert.equal(tile.querySelector(".ui-attachment__name")?.textContent, "plan");
    assert.ok(tile.querySelector(".ui-attachment__metadata")!.compareDocumentPosition(tile.querySelector(".ui-attachment__name")!) & Node.DOCUMENT_POSITION_FOLLOWING, "document type and size precede the filename");
    assert.equal(tile.querySelector("img, video"), null);
  } finally { await documentTile.close(); }
  const unsafe = await mount(<Attachment size="tile" file={file({ name: "workspace.jpg", mediaType: "image/jpeg", url: "/workspace.jpg" })} />);
  try { assert.equal(unsafe.host.querySelector("img, video"), null); } finally { await unsafe.close(); }
  const custom = await mount(<Attachment size="tile" file={file({ name: "team-photo.jpg", mediaType: "image/jpeg" })} media={<img src="/team-photo.jpg" alt="" />} />);
  try { assert.equal(custom.host.querySelector('.ui-attachment[data-media-tile] .ui-attachment__media img')?.getAttribute("src"), "/team-photo.jpg"); } finally { await custom.close(); }
});

test("compact modes fall back to readable rows whenever status, children, or actions need space", async () => {
  const uploading = await mount(<Attachment size="tile" file={file({ status: "uploading", progress: 25 })} onCancel={() => undefined} />);
  try {
    const root = uploading.host.querySelector(".ui-attachment")!;
    assert.equal(root.getAttribute("data-requested-size"), "tile");
    assert.equal(root.getAttribute("data-size"), "default");
    assert.equal(root.querySelector('[aria-label="Upload progress for receipt.pdf"]') !== null, true);
    assert.ok(button(uploading.host, "Cancel upload for receipt.pdf"));
  } finally { await uploading.close(); }
  const failed = await mount(<Attachment size="preview" file={file({ status: "error", error: "Upload failed" })} onRetry={() => undefined} onRemove={() => undefined} />);
  try {
    const root = failed.host.querySelector(".ui-attachment")!;
    assert.equal(root.getAttribute("data-size"), "default");
    assert.ok(root.querySelector('[role="alert"]'));
    assert.ok(button(failed.host, "Retry upload for receipt.pdf"));
    assert.ok(button(failed.host, "Remove receipt.pdf"));
  } finally { await failed.close(); }
  const removable = await mount(<Attachment size="tile" file={file()} onRemove={() => undefined} />);
  try {
    assert.equal(removable.host.querySelector(".ui-attachment")?.getAttribute("data-size"), "default");
    assert.ok(button(removable.host, "Remove receipt.pdf"));
  } finally { await removable.close(); }
  const child = await mount(<Attachment size="tile" file={file()}><button type="button">Retry</button></Attachment>);
  try {
    assert.equal(child.host.querySelector(".ui-attachment")?.getAttribute("data-size"), "default");
    assert.equal(child.host.querySelector("button")?.textContent, "Retry");
  } finally { await child.close(); }
  const rejectedOpen = await mount(<Attachment size="tile" file={file()} onOpen={async () => { throw new Error("Cannot open file"); }} />);
  try {
    const root = rejectedOpen.host.querySelector(".ui-attachment")!;
    assert.equal(root.getAttribute("data-size"), "default");
    await act(async () => root.querySelector<HTMLButtonElement>(".ui-attachment__primary")!.click());
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 0)); });
    assert.equal(root.querySelector(".ui-attachment__action-error")?.textContent, "Cannot open file");
  } finally { await rejectedOpen.close(); }
});

test("tile and preview sizes own their orientation while default and sm retain caller orientation", async () => {
  const tile = await mount(<Attachment size="tile" orientation="vertical" file={file({ name: "plan.pdf", mediaType: "application/pdf" })} />);
  const preview = await mount(<Attachment size="preview" orientation="horizontal" file={file({ name: "plan.pdf", mediaType: "application/pdf" })} />);
  const small = await mount(<Attachment size="sm" orientation="vertical" file={file({ name: "plan.pdf", mediaType: "application/pdf" })} />);
  try {
    assert.equal(tile.host.querySelector('.ui-attachment[data-requested-size="tile"]')?.getAttribute("data-orientation"), "horizontal");
    const previewCard = preview.host.querySelector('.ui-attachment[data-requested-size="preview"]')!;
    assert.equal(previewCard.getAttribute("data-orientation"), "vertical");
    assert.ok(previewCard.classList.contains("ui-radius-container"), "preview gets the radius container class from its normalized orientation");
    assert.equal(small.host.querySelector('.ui-attachment[data-requested-size="sm"]')?.getAttribute("data-size"), "default");
  } finally { await tile.close(); await preview.close(); await small.close(); }
});

test("shows both ends of a long tile name and exposes the full filename through one Tooltip", async () => {
  const name = "receipt-details-from-the-invoice-export-with-the-original-customer-reference.bin";
  const view = await mount(<Attachment size="tile" file={file({ name, mediaType: "application/octet-stream", size: undefined })} />);
  try {
    const card = view.host.querySelector(".ui-attachment")!;
    const nameNode = view.host.querySelector(".ui-attachment__name");
    assert.equal(card.getAttribute("data-size"), "tile");
    assert.equal(nameNode?.textContent, name.slice(0, -4));
    assert.equal(nameNode?.nextElementSibling?.textContent, name);
    assert.match(nameNode?.firstElementChild?.textContent ?? "", /^receipt-details/);
    assert.match(nameNode?.lastElementChild?.textContent ?? "", /customer-reference$/);
    await hover(card);
    const description = document.getElementById(card.getAttribute("aria-describedby")!);
    assert.equal(description?.getAttribute("role"), "tooltip");
    assert.equal(description?.textContent, name);
    assert.equal(document.querySelectorAll('[role="tooltip"]').length, 1, "the card uses one filename hint");
    assert.doesNotMatch(view.host.textContent!, /application\/octet-stream|undefined|NaN/);
    assert.equal(view.host.querySelectorAll("button").length, 0);
  } finally { await view.close(); }
});

test("attachment filename wrapping and media geometry cover row, preview, tile, and group owners", () => {
  const css = readFileSync("src/components/ui/attachment.css", "utf8");
  assert.match(css, /\.ui-attachment__name-start \{[^}]*text-overflow: ellipsis/);
  assert.match(css, /\.ui-attachment__name-end \{[^}]*direction: rtl/);
  assert.match(css, /\.ui-attachment__name:dir\(rtl\)[^{]*\{[^}]*direction: ltr/);
  assert.match(css, /\.ui-attachment\[data-size="tile"\]\[data-media-tile\] \.ui-attachment__media \{[^}]*inset: 0;/s);
  assert.match(css, /grid-template-rows: 76px minmax\(0, 1fr\)/);
  assert.doesNotMatch(css, /--ui-radius-inner\s*:/, "Attachment uses the shared nested-radius recipe instead of a local calculation");
});

test("filename hint covers caller media, openable cards, and disabled cards", async () => {
  const name = "team-photo-reference.jpg";
  for (const props of [
    { media: <img src="/team.jpg" alt="" />, onOpen: () => undefined },
    { disabled: true },
  ]) {
    const view = await mount(<Attachment file={file({ name, mediaType: "image/jpeg" })} {...props} />);
    try {
      const card = view.host.querySelector(".ui-attachment")!;
      await hover(card);
      assert.equal(document.getElementById(card.getAttribute("aria-describedby")!)?.textContent, name);
      assert.equal(document.querySelectorAll('[role="tooltip"]').length, 1);
    } finally { await view.close(); }
  }
});

test("renders same-origin blob image URLs and falls back to a file glyph after image failure", async () => {
  const local = await mount(<Attachment file={file({ name: "photo.jpg", mediaType: "image/jpeg", url: "blob:http://localhost/local-image" })} />);
  try {
    const image = local.host.querySelector(".ui-attachment__media img");
    assert.equal(image?.getAttribute("src"), "blob:http://localhost/local-image");
    await act(async () => image?.dispatchEvent(new Event("error")));
    assert.equal(local.host.querySelector(".ui-attachment__media img"), null);
    assert.ok(local.host.querySelector(".ui-attachment__media svg"));
  } finally { await local.close(); }
  const foreign = await mount(<Attachment file={file({ name: "photo.jpg", mediaType: "image/jpeg", url: "blob:https://other.example/foreign-image" })} />);
  try { assert.equal(foreign.host.querySelector(".ui-attachment__media img"), null); }
  finally { await foreign.close(); }
});

test("clamps finite progress and makes invalid progress indeterminate", async () => {
  const high = await mount(<Attachment file={file({ status: "uploading", progress: 150 })} />); try { assert.equal(high.host.querySelector('[role="progressbar"]')?.getAttribute("aria-valuenow"), "100"); assert.equal(high.host.querySelector<HTMLElement>(".ui-progress-background")?.style.getPropertyValue("--ui-progress-background-duration"), "100ms"); assert.equal(high.host.querySelector(".ui-attachment__media-progress")?.textContent, "100%"); assert.equal(high.host.querySelector(".ui-attachment__status"), null); assert.equal(high.host.querySelector(".ui-attachment__media svg"), null); } finally { await high.close(); }
  const bad = await mount(<Attachment file={file({ status: "uploading", progress: Number.NaN })} />); try { assert.equal(bad.host.querySelector('[role="progressbar"]')?.getAttribute("aria-valuenow"), null); assert.equal(bad.host.querySelector(".ui-attachment__media-progress")?.textContent, "…"); } finally { await bad.close(); }
});

test("keeps the full long filename available in readable rows with a separate file type label", async () => {
  const filename = "receipt-details-from-the-invoice-export-with-the-📎-original-customer-reference.csv";
  const view = await mount(<Attachment file={file({ name: filename, mediaType: "text/csv", size: 1024 })} />);
  try {
    const name = view.host.querySelector(".ui-attachment__name");
    assert.equal(name?.textContent, filename.slice(0, -4));
    assert.equal(name?.nextElementSibling?.textContent, filename);
    assert.match(view.host.querySelector(".ui-attachment__metadata")?.textContent ?? "", /CSV/);
  } finally { await view.close(); }
});

test("retains dotfiles and grapheme clusters while separating file extensions", async () => {
  for (const [filename, stem, format] of [[".env", ".env", undefined], ["archive.tar.gz", "archive", "TAR.GZ"], ["a👩🏾‍💻b.pdf", "a👩🏾‍💻b", "PDF"]]) {
    const view = await mount(<Attachment file={file({ name: filename, mediaType: undefined, size: undefined })} />);
    try {
      const name = view.host.querySelector(".ui-attachment__name");
      assert.equal(name?.textContent, stem);
      assert.equal(name?.nextElementSibling?.textContent, filename);
      assert.equal(view.host.querySelector(".ui-attachment__metadata")?.textContent, format);
      if (filename === "a👩🏾‍💻b.pdf") assert.equal(name?.firstElementChild?.textContent, "a👩🏾‍💻");
    } finally { await view.close(); }
  }
});

test("only exposes state-appropriate controls and keeps missing callbacks inert", async () => {
  const view = await mount(<Attachment file={file({ status: "uploading" })} />); try { assert.equal(view.host.querySelectorAll("button").length, 0); } finally { await view.close(); }
  const failed = await mount(<Attachment file={file({ status: "error", error: "No room" })} onRetry={() => undefined} onRemove={() => undefined} />); try { assert.ok(button(failed.host, "Retry upload for receipt.pdf")); assert.ok(button(failed.host, "Remove receipt.pdf")); } finally { await failed.close(); }
});

test("failed files use a single accessible error line without an alert glyph", async () => {
  const detail = "The receipt could not be uploaded because the workspace is full.";
  const calls: string[] = [];
  const view = await mount(<Attachment size="sm" file={file({ status: "error", error: detail })} onRetry={() => { calls.push("retry"); }} onRemove={() => { calls.push("remove"); }} />);
  try {
    const error = view.host.querySelector(".ui-attachment__status--error");
    assert.ok(error);
    assert.equal(error?.getAttribute("role"), "alert");
    const card = error!.closest(".ui-attachment")!;
    await hover(card);
    const description = document.getElementById(card.getAttribute("aria-describedby")!);
    assert.equal(description?.getAttribute("role"), "tooltip");
    assert.equal(description?.textContent, `receipt.pdf${detail}`);
    assert.equal(error?.getAttribute("aria-label"), detail);
    assert.equal(error?.querySelector("svg"), null);
    assert.equal(view.host.querySelector('[data-status="error"]') !== null, true);
    await act(async () => button(view.host, "Retry upload for receipt.pdf").click());
    await act(async () => button(view.host, "Remove receipt.pdf").click());
    assert.deepEqual(calls, ["retry", "remove"]);
  } finally { await view.close(); }
});

test("malformed error metadata falls back to a truthful failure label", async () => {
  const view = await mount(<Attachment file={file({ status: "error", error: 42 as unknown as string })} />);
  try {
    const error = view.host.querySelector(".ui-attachment__status--error");
    assert.equal(error?.textContent, "Upload failed");
    assert.equal(error?.getAttribute("aria-label"), "Upload failed");
  } finally { await view.close(); }
});

test("cancel, retry, and remove request callbacks without changing caller state", async () => {
  const calls: string[] = []; const view = await mount(<Attachment file={file({ status: "error" })} onRetry={() => { calls.push("retry"); }} onRemove={() => { calls.push("remove"); }} />);
  try { await act(async () => button(view.host, "Retry upload for receipt.pdf").click()); await act(async () => button(view.host, "Remove receipt.pdf").click()); assert.deepEqual(calls, ["retry", "remove"]); assert.match(view.host.textContent!, /Ready|Upload failed/); } finally { await view.close(); }
  const upload = await mount(<Attachment file={file({ status: "uploading" })} onCancel={() => { calls.push("cancel"); }} />); try { await act(async () => button(upload.host, "Cancel upload for receipt.pdf").click()); assert.equal(calls.at(-1), "cancel"); } finally { await upload.close(); }
  const ready = await mount(<Attachment file={file()} onOpen={() => { calls.push("open"); }} />); try { await act(async () => button(ready.host, "Open receipt.pdf").click()); assert.equal(calls.at(-1), "open"); } finally { await ready.close(); }
});

test("opens the whole card and keeps remove as a separate action", async () => {
  const calls: string[] = [];
  const view = await mount(<Attachment file={file()} onOpen={() => { calls.push("open"); }} onRemove={() => { calls.push("remove"); }} />);
  try {
    const name = view.host.querySelector(".ui-attachment__name");
    assert.equal(name?.textContent, "receipt");
    const open = button(view.host, "Open receipt.pdf");
    assert.equal(open.parentElement, view.host.querySelector(".ui-attachment"));
    assert.equal(name?.closest("button"), null);
    assert.equal(open.textContent, "");
    assert.equal(open.closest(".ui-attachment__actions"), null);
    assert.equal(view.host.querySelector(".ui-attachment__open-indicator"), null);
    await act(async () => open.click());
    await act(async () => button(view.host, "Remove receipt.pdf").click());
    assert.deepEqual(calls, ["open", "remove"]);
  } finally { await view.close(); }
});

test("safe URL blocks javascript and disabled controls remain available but disabled", async () => {
  const view = await mount(<Attachment file={file({ url: "javascript:alert(1)" })} onRemove={() => undefined} disabled />); try { assert.equal(view.host.querySelector("a"), null); assert.equal(button(view.host, "Remove receipt.pdf").disabled, true); } finally { await view.close(); }
});

test("native props and ref forward", async () => {
  const ref = React.createRef<HTMLDivElement>(); const view = await mount(<Attachment ref={ref} file={file()} data-test="attachment" aria-label="Receipt" />); try { assert.equal(ref.current, view.host.firstElementChild); assert.equal(view.host.firstElementChild?.getAttribute("data-test"), "attachment"); assert.equal(view.host.firstElementChild?.getAttribute("aria-label"), "Receipt"); } finally { await view.close(); }
});

test("rejected async actions report failure and do not imply removal or completion", async () => {
  const view = await mount(<Attachment file={file({ status: "error" })} onRetry={async () => { throw new Error("Retry unavailable"); }} />);
  try { await act(async () => button(view.host, "Retry upload for receipt.pdf").click()); await act(async () => Promise.resolve()); assert.match(view.host.textContent!, /Retry unavailable/); assert.match(view.host.textContent!, /Upload failed/); } finally { await view.close(); }
});

test("fractional bytes and invalid sizes never expose an undefined unit", async () => {
  for (const size of [0.5, -1, Infinity, Number.NaN]) {
    const view = await mount(<Attachment file={file({ size })} />);
    try { assert.doesNotMatch(view.host.textContent!, /undefined|NaN|Infinity/); }
    finally { await view.close(); }
  }
});

test("duplicate actions are guarded before a render and late file errors are ignored", async () => {
  let rejectAction!: (reason: Error) => void;
  let calls = 0;
  const view = await mount(<Attachment file={file()} onRemove={() => { calls++; return new Promise<void>((_, reject) => { rejectAction = reject; }); }} />);
  try {
    await act(async () => {
      const remove = button(view.host, "Remove receipt.pdf"); remove.click(); remove.click();
    });
    assert.equal(calls, 1);
    await view.render(<Attachment file={{ id: "details", name: "details.csv", status: "ready" }} />);
    await act(async () => { rejectAction(new Error("Old file failure")); await Promise.resolve(); });
    assert.doesNotMatch(view.host.textContent!, /Old file failure/);
  } finally { await view.close(); }
});

test("disabled and pending actions do not forward callbacks twice", async () => {
  const disabledCalls: string[] = [];
  const disabled = await mount(<Attachment file={file({ status: "error" })} disabled onRetry={() => { disabledCalls.push("retry"); }} onRemove={() => { disabledCalls.push("remove"); }} />);
  try {
    await act(async () => {
      button(disabled.host, "Retry upload for receipt.pdf").click();
      button(disabled.host, "Remove receipt.pdf").click();
    });
    assert.deepEqual(disabledCalls, []);
  } finally { await disabled.close(); }

  let resolveRemove!: () => void;
  const pendingCalls: string[] = [];
  const pending = await mount(<Attachment file={file({ status: "error" })} onRetry={() => { pendingCalls.push("retry"); }} onRemove={() => new Promise<void>((resolve) => { pendingCalls.push("remove"); resolveRemove = resolve; })} />);
  try {
    await act(async () => button(pending.host, "Remove receipt.pdf").click());
    assert.equal(button(pending.host, "Remove receipt.pdf").getAttribute("aria-disabled"), "true", "remove is disabled while pending");
    assert.equal(button(pending.host, "Retry upload for receipt.pdf").disabled, true, "retry is disabled while remove is pending");
    await act(async () => button(pending.host, "Retry upload for receipt.pdf").click());
    assert.deepEqual(pendingCalls, ["remove"]);
    resolveRemove();
  } finally { await pending.close(); }
});

test("late actions from a replaced file object with the same id cannot affect the newer file", async () => {
  let rejectAction!: (reason: Error) => void;
  const view = await mount(<Attachment file={file({ status: "error" })} onRetry={() => new Promise<void>((_, reject) => { rejectAction = reject; })} />);
  try {
    await act(async () => button(view.host, "Retry upload for receipt.pdf").click());
    await view.render(<Attachment file={file({ status: "uploading", progress: 20 })} />);
    await act(async () => { rejectAction(new Error("stale retry")); await Promise.resolve(); });
    assert.doesNotMatch(view.host.textContent!, /stale retry/);
    assert.equal(view.host.querySelector("[data-status='uploading']") !== null, true);
  } finally { await view.close(); }
});

test("late cancel completion cannot clear a newer ready file state", async () => {
  let resolveCancel!: () => void;
  const view = await mount(<Attachment file={file({ status: "uploading", progress: 80 })} onCancel={() => new Promise<void>((resolve) => { resolveCancel = resolve; })} onRemove={() => undefined} />);
  try {
    await act(async () => button(view.host, "Cancel upload for receipt.pdf").click());
    await view.render(<Attachment file={file({ status: "ready" })} onRemove={() => undefined} />);
    await act(async () => { resolveCancel(); await Promise.resolve(); });
    assert.equal(view.host.querySelector("[data-status='ready']") !== null, true);
    assert.equal(view.host.querySelector('[role="alert"]'), null);
    assert.ok(button(view.host, "Remove receipt.pdf"));
  } finally { await view.close(); }
});

test("equivalent file rerenders do not unlock a pending action or erase its error", async () => {
  let resolveAction!: () => void;
  let calls = 0;
  const view = await mount(<Attachment file={file()} onRemove={() => { calls += 1; return new Promise<void>((resolve) => { resolveAction = resolve; }); }} />);
  try {
    await act(async () => button(view.host, "Remove receipt.pdf").click());
    await view.render(<Attachment file={file()} onRemove={() => { calls += 1; }} />);
    await act(async () => button(view.host, "Remove receipt.pdf").click());
    assert.equal(calls, 1);
    resolveAction();
  } finally { await view.close(); }
});

test("announces completion only when caller changes uploading to ready", async () => {
  const view = await mount(<Attachment file={file({ status: "ready" })} />);
  try {
    assert.equal(view.host.querySelector('[aria-live="polite"]'), null);
    await view.render(<Attachment file={file({ status: "uploading", progress: 100 })} />);
    await view.render(<Attachment file={file({ status: "ready" })} />);
    assert.match(view.host.textContent!, /receipt\.pdf upload complete\./);
  } finally { await view.close(); }
});

test("AttachmentGroup owns horizontal group semantics and forwards native props/ref", async () => {
  const ref = React.createRef<HTMLDivElement>();
  const view = await mount(<AttachmentGroup ref={ref} aria-label="Selected files" data-test="group"><Attachment file={file()} /></AttachmentGroup>);
  try {
    assert.equal(ref.current, view.host.firstElementChild);
    assert.equal(view.host.querySelector('[aria-label="Selected files"]') !== null, true);
    assert.equal(view.host.querySelector(".ui-attachment-group__scroller")?.children.length, 1);
    assert.equal(view.host.querySelector(".ui-attachment-group[data-overflow-end]"), null);
  } finally { await view.close(); }
});


test("small draft demo removes its actual ready file", async () => {
  const { default: AttachmentDemo } = await import("../apps/web/src/demos/library/attachment");
  const view = await mount(<AttachmentDemo variant="small" />);
  try {
    assert.equal(view.host.querySelectorAll(".ui-attachment").length, 1);
    await act(async () => button(view.host, "Remove briefing-notes.pdf").click());
    assert.equal(view.host.querySelectorAll(".ui-attachment").length, 0);
    assert.match(view.host.textContent ?? "", /File removed/);
  } finally { await view.close(); }
});

test("default attachment preview removes each real file and returns to its empty state", async () => {
  const { default: AttachmentDemo } = await import("../apps/web/src/demos/library/attachment");
  const view = await mount(<AttachmentDemo />);
  try {
    for (const name of ["briefing-notes.pdf", "workspace.jpg", "message-renderer.tsx", "workspace-notes.csv"]) {
      await act(async () => button(view.host, `Remove ${name}`).click());
      assert.equal(view.host.querySelector(`button[aria-label="Remove ${name}"]`), null);
    }
    assert.equal(view.host.querySelectorAll(".ui-attachment").length, 0);
    assert.match(view.host.textContent!, /No files selected/);
  } finally { await view.close(); }
});

test("normal and compact groups remove their final file through the emitted owner", async () => {
  function GroupFixture({ compact = false }: { compact?: boolean }) {
    const [files, setFiles] = React.useState([file({ id: compact ? "compact" : "normal", name: compact ? "compact.pdf" : "normal.pdf" })]);
    return <AttachmentGroup aria-label={compact ? "Compact files" : "Files"}>{files.map((entry) => <EmittedAttachment key={entry.id} size={compact ? "sm" : "default"} file={entry} onRemove={(removed: AttachmentFile) => setFiles((current) => current.filter((item) => item.id !== removed.id))} />)}</AttachmentGroup>;
  }

  for (const compact of [false, true]) {
    const view = await mount(<GroupFixture compact={compact} />);
    try {
      assert.equal(view.host.querySelectorAll(".ui-attachment").length, 1);
      assert.equal(view.host.querySelector(".ui-attachment")?.getAttribute("data-size"), compact ? "sm" : "default");
      await act(async () => button(view.host, `Remove ${compact ? "compact" : "normal"}.pdf`).click());
      assert.equal(view.host.querySelectorAll(".ui-attachment").length, 0);
    } finally { await view.close(); }
  }
});
