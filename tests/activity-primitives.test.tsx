import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { Activity, ActivityContent, ActivityTrigger, ActivityIcon, ActivityLine, ActivityTitle, ActivityActor, ActivityGroup, ActivityList } from "../src/components/ui/activity";
import { Collapsible } from "../src/components/ui/collapsible";
import { Shimmer } from "../src/components/ui/shimmer";

test("ActivityLine remains an inline span and status labels stay truthful", () => {
  const html = renderToStaticMarkup(<Activity><ActivityLine state="active"><ActivityIcon /><ActivityTitle>Review a long release title that must wrap</ActivityTitle></ActivityLine></Activity>);
  assert.match(html, /<span data-state="active" class="ui-shimmer ui-activity-line" data-active="true"[^>]*>/);
  assert.match(html, /in progress/);
  assert.match(html, /ui-loader/);
  assert.match(html, /ui-shimmer/);
  assert.doesNotMatch(html, /tabindex=/);
});

test("ActivityLine does not invent a glyph or interactive semantics", () => {
  const html = renderToStaticMarkup(<ActivityLine>Completed step</ActivityLine>);
  assert.match(html, /<span class="ui-shimmer ui-activity-line"[^>]*>Completed step<\/span>/);
  assert.doesNotMatch(html, /<svg|button|tabindex|aria-live/);
});

test("active rows default to the dots loader", () => {
  const html = renderToStaticMarkup(<Activity><ActivityLine state="active"><ActivityIcon /><ActivityTitle>Searching</ActivityTitle></ActivityLine></Activity>);
  assert.match(html, /data-type="dots"/);
  assert.doesNotMatch(html, /data-type="spinner"/);
});

test("actor avatars move run state onto the compact status dot", () => {
  const active = renderToStaticMarkup(<ActivityActor name="Research agent" seed="research" state="active" />);
  assert.match(active, /ui-avatar--xs/);
  assert.match(active, /ui-avatar-status--success/);
  assert.match(active, /data-pulse="true"/);
  const failed = renderToStaticMarkup(<ActivityActor name="Research agent" seed="research" state="error" />);
  assert.match(failed, /ui-avatar-status--danger/);
  assert.match(failed, /data-pulse="true"/);
  const complete = renderToStaticMarkup(<ActivityActor name="Research agent" seed="research" state="complete" />);
  assert.match(complete, /ui-avatar-status--neutral/);
  assert.doesNotMatch(complete, /data-pulse=/);
});

test("plain Collapsible keeps a distinct surface variant and controlled state", () => {
  const html = renderToStaticMarkup(<Collapsible.Root variant="plain" open={false}><Collapsible.Trigger>Details</Collapsible.Trigger><Collapsible.Panel /></Collapsible.Root>);
  assert.match(html, /data-variant="plain"/);
  assert.match(html, /data-closed/);
});

test("Activity disclosure defaults closed and retains keepMounted through to Collapsible", () => {
  const html = renderToStaticMarkup(<Activity><ActivityTrigger>Details</ActivityTrigger><ActivityContent keepMounted><ActivityLine>Nested work</ActivityLine></ActivityContent></Activity>);
  assert.match(html, /data-variant="plain"/);
  assert.match(html, /Details/);
  assert.match(html, /Nested work/);
  assert.match(html, /data-closed/);
});

test("Shimmer exposes static mode and motion CSS provides reduced-motion fallback", () => {
  const html = renderToStaticMarkup(<Shimmer active={false}>Ready</Shimmer>);
  assert.match(html, /data-active="false"/);
  assert.match(html, /Ready/);
  const css = readFileSync("src/components/ui/shimmer.css", "utf8");
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.match(css, /forced-colors: active/);
  assert.match(css, /color: currentColor/);
  assert.match(css, /animation: none/);
});

test("parent, sibling and disclosed activity rows use normal shimmer", () => {
  const html = renderToStaticMarkup(<Activity open><ActivityGroup><ActivityLine state="active">First</ActivityLine><ActivityLine state="active">Second</ActivityLine><ActivityGroup><ActivityLine state="active">Child</ActivityLine></ActivityGroup></ActivityGroup><ActivityContent><ActivityLine state="active">Detail</ActivityLine><Activity><ActivityLine state="active">Nested root</ActivityLine></Activity></ActivityContent></Activity>);
  for (const text of ["First", "Second", "Child", "Detail", "Nested root"]) assert.match(html, new RegExp(`data-variant="default">${text}`));
  const list = renderToStaticMarkup(<ActivityList events={[{ id: "parent", kind: "tool", label: "Parent", state: "active", children: [{ id: "child", kind: "tool", label: "Child", state: "active" }] }]} />);
  assert.equal((list.match(/data-variant="default"/g) ?? []).length, 2);
});

test("TypingDots bounce in turn and Ellipsis reveals one period at a time", async () => {
  const { Ellipsis, TypingDots } = await import("../src/components/ui/loader");
  const angled = renderToStaticMarkup(<Shimmer angle={20}>Backfilling</Shimmer>);
  assert.match(angled, /--shimmer-angle:20deg/);
  const dots = renderToStaticMarkup(<p>Saving<TypingDots /></p>);
  assert.match(dots, /class="ui-typing-dots"/);
  assert.equal((dots.match(/<span><\/span>/g) ?? []).length, 3);
  const thinking = renderToStaticMarkup(<p>Thinking<Ellipsis /></p>);
  assert.match(thinking, /class="ui-ellipsis"/);
  assert.equal((thinking.match(/<span>\.<\/span>/g) ?? []).length, 3);
  const css = readFileSync("src/components/ui/loader.css", "utf8");
  assert.match(css, /ui-typing-bounce/);
  assert.match(css, /ui-ellipsis-steps-3/);
  assert.match(css, /prefers-reduced-motion:reduce/);
});

test("plain Collapsible preserves shared keyboard focus feedback", () => {
  const css = readFileSync("src/components/ui/foundation.css", "utf8");
  assert.match(css, /\.ui-disclosure:focus-visible[\s\S]*?outline: [^;\n]+solid var\(--ring\)/);
  assert.doesNotMatch(readFileSync("src/components/ui/collapsible.css", "utf8"), /\[data-variant="plain"\][^}]*outline:\s*none/);
});

test("caller icons override status and explicit null removes the leading slot", () => {
  const render = (icon: React.ReactNode) => renderToStaticMarkup(<ActivityLine state="active" icon={icon}><ActivityIcon /><ActivityTitle>Read notes</ActivityTitle></ActivityLine>);
  assert.match(render(<span data-custom-icon="">Document</span>), /data-custom-icon/);
  assert.doesNotMatch(render(<span>Document</span>), /ui-loader/);
  assert.doesNotMatch(render(null), /ui-activity-icon|ui-loader|<svg/);
});
