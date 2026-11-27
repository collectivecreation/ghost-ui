import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { Skeleton } from "../src/components/ui/skeleton";

test("grid cells own their lines and keep the header inside the grid", () => {
  const html = renderToStaticMarkup(<Skeleton.Grid rows={4} columns={3} cell="pill" header frame />);
  assert.equal((html.match(/class="ui-skeleton__cell"/g) ?? []).length, 12);
  assert.match(html, /data-header="true"/);
  assert.match(html, /data-frame="true"/);
  assert.equal((html.match(/data-variant="text"/g) ?? []).length, 3);
  assert.equal((html.match(/data-variant="pill"/g) ?? []).length, 9);
});

test("tip exposes shape and placement and the CSS draws a point", () => {
  const html = renderToStaticMarkup(<Skeleton.Tip shape="popover" placement="right" />);
  assert.match(html, /data-shape="popover"/);
  assert.match(html, /data-placement="right"/);
  const css = readFileSync("src/components/ui/skeleton.css", "utf8");
  assert.match(css, /\.ui-skeleton__tip\[data-placement=right\]::after/);
});

test("circle bars render one indexed bar per height", () => {
  const heights = [70, 62, 78, 58, 84, 64, 74, 56, 80, 60, 72, 66, 88, 58, 76, 62, 68];
  const html = renderToStaticMarkup(<Skeleton.Bars shape="circle" count={17} heights={heights} />);
  assert.match(html, /data-shape="circle"/);
  assert.equal((html.match(/class="ui-skeleton ui-skeleton__bar"/g) ?? []).length, 17);
  assert.equal((html.match(/--ui-skeleton-index:/g) ?? []).length, 17);
});

test("base skeleton forwards the named arrow end", () => {
  const html = renderToStaticMarkup(<Skeleton arrow="end" />);
  assert.match(html, /data-arrow="end"/);
});
