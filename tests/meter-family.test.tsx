import test from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";

import { Meter } from "../src/components/ui/meter";

function meterMarkup(value: number, max: number, valueText?: string) {
  return renderToStaticMarkup(
    <Meter.Root value={value} max={max} aria-valuetext={valueText}>
      <Meter.Label>Trip photos</Meter.Label>
      <Meter.Value />
      <Meter.Track><Meter.Indicator /></Meter.Track>
    </Meter.Root>,
  );
}

test("Meter keeps the callable root and compound parts", () => {
  const html = renderToStaticMarkup(
    <Meter value={24} max={100} aria-label="Trip photos storage">
      <Meter.Label>Trip photos</Meter.Label>
      <Meter.Value />
      <Meter.Track><Meter.Indicator /></Meter.Track>
    </Meter>,
  );
  assert.match(html, /ui-meter-root/);
  assert.match(html, /role="meter"/);
  assert.match(html, /aria-valuenow="24"/);
  assert.match(html, /ui-meter-indicator/);
});

test("Meter Root clamps an overflow scalar while preserving caller value text", () => {
  const html = meterMarkup(125, 100, "125 GB of 100 GB used");
  assert.match(html, /aria-valuenow="100"/);
  assert.match(html, /aria-valuetext="125 GB of 100 GB used"/);
  assert.doesNotMatch(html, /NaN|Infinity/);
});

test("Meter.Background clamps fill and aria-valuenow but keeps overflow copy", () => {
  const html = renderToStaticMarkup(
    <Meter.Background value={125} max={100} label="Storage" aria-valuetext="125 GB of 100 GB used">
      <strong>125 GB used</strong>
    </Meter.Background>,
  );
  assert.match(html, /ui-meter-background/);
  assert.match(html, /data-overflow="true"/);
  assert.match(html, /aria-valuenow="100"/);
  assert.match(html, /aria-valuetext="125 GB of 100 GB used"/);
  assert.match(html, /125 GB used/);
});

test("Meter.Background reports a missing positive target as unavailable", () => {
  const html = renderToStaticMarkup(
    <Meter.Background value={4} max={0} label="Monthly budget">
      <span>Budget is unavailable</span>
    </Meter.Background>,
  );
  assert.match(html, /data-unavailable="true"/);
  assert.match(html, /aria-valuetext="Monthly budget: unavailable; no positive capacity target"/);
  assert.doesNotMatch(html, /aria-valuenow=/);
  assert.doesNotMatch(html, /aria-valuemax=/);
  assert.doesNotMatch(html, /complete/);
});

for (const [value, max] of [[Number.NaN, 100], [Number.POSITIVE_INFINITY, 100], [24, Number.NaN]]) {
  test(`Meter stays finite for ${String(value)}/${String(max)}`, () => {
    const html = renderToStaticMarkup(
      <Meter.Background value={value} max={max} label="Storage" />,
    );
    assert.doesNotMatch(html, /NaN|Infinity/);
  });
}

test("Meter and Meter.Background forward refs", () => {
  const forwardRefType = Symbol.for("react.forward_ref");
  assert.equal((Meter as unknown as { $$typeof: symbol }).$$typeof, forwardRefType);
  assert.equal((Meter.Background as unknown as { $$typeof: symbol }).$$typeof, forwardRefType);
  assert.equal(Meter.Background.displayName, "Meter.Background");
});

 test("capacity fill composes the canonical LayerCard primary surface", async () => {
 const {LayerCard}=await import("../src/components/ui/layer-card");
 const html=renderToStaticMarkup(<LayerCard.Primary render={<Meter.Background value={186} max={300} label="Groceries" />}><span>$114 left</span></LayerCard.Primary>);
 assert.match(html,/ui-layer-card__primary/);assert.match(html,/ui-meter-background/);assert.match(html,/\$114 left/);assert.match(html,/aria-valuenow="186"/);
 });

test("reminder parts split measured paint and keep one accessible scalar", () => {
  const render = (value: number, marker: number) => renderToStaticMarkup(
    <Meter.Root value={value} min={20} max={120} marker={marker} aria-label="Credits">
      <Meter.Track><Meter.Indicator /></Meter.Track>
      <Meter.Circle /><Meter.Clock />
    </Meter.Root>,
  );
  const before = render(50, 80);
  assert.match(before, /--ui-meter-marker:60%/);
  assert.doesNotMatch(before, /ui-meter-(ring|clock)-warning/);
  const after = render(100, 80);
  assert.match(after, /--ui-meter-neutral-fill:75%/);
  assert.match(after, /ui-meter-ring-warning/);
  assert.match(after, /ui-meter-clock-warning/);
  assert.equal(after.match(/role="meter"/g)?.length, 1);
  assert.doesNotMatch(render(100, 120), /data-marker|ui-meter-clock-warning/);
  const unavailable = render(Infinity, 80);
  assert.match(unavailable, /role="status"/);
  assert.doesNotMatch(unavailable, /<svg|Infinity|aria-valuenow/);
});

test("Item.Header opts into edge coverage without changing plain headers", async () => {
  const { Item } = await import("../src/components/ui/item");
  const html = renderToStaticMarkup(
    <Item.Root dir="rtl"><Item.Header>Plain</Item.Header><Item.Header cover="leading">Painting</Item.Header></Item.Root>,
  );
  assert.match(html, /class="ui-item__header">Plain/);
  assert.match(html, /data-cover="leading" class="ui-item__header">Painting/);
});
