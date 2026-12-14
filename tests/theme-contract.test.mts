import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const root = new URL("..", import.meta.url);
const read = (path: string) => readFile(new URL(path, root), "utf8");
const palettes = ["neutral", "stone", "zinc", "mauve", "olive", "mist", "taupe"];
const steps = ["50", "100", "200", "300", "400", "500", "600", "700", "800", "900", "950"];

function scale(source: string, family: string, prefix = "color") {
  const values: Record<string, string> = {};
  for (const step of steps) {
    const match = source.match(new RegExp(`--${prefix}-${family}-${step}:\\s*([^;]+);`));
    assert.ok(match, `${family} ${step} must be declared`);
    values[step] = match[1].trim();
  }
  return values;
}

test("neutral palette contract contains the seven Tailwind families", async () => {
  const [source, installed] = await Promise.all([
    read("design-system/tokens.css"),
    read("node_modules/tailwindcss/theme.css"),
  ]);
  for (const family of palettes) {
    assert.deepEqual(scale(source, family), scale(installed, family, "color"), `${family} must match Tailwind`);
    assert.match(source, new RegExp(`data-ui-palette=["']${family}["']`), `${family} must be selectable`);
  }
});

test("Neutral is the default and components resolve semantic roles", async () => {
  const source = await read("design-system/tokens.css");
  assert.match(source, /--palette-50:\s*var\(--color-neutral-50\);/);
  assert.match(source, /--palette-950:\s*var\(--color-neutral-950\);/);
  assert.match(source, /--background:\s*var\(--background-primary\);/);
  assert.match(source, /--foreground:\s*var\(--palette-950\);/);
  assert.match(source, /--border:\s*var\(--palette-200\);/);
  assert.match(source, /--primary:\s*var\(--palette-600\);/);
});

test("theme geometry exposes spacing and radius roles to shadcn utilities", async () => {
  const tokens = await read("design-system/tokens.css");
  const [styles, webStyles] = await Promise.all([read("src/styles.css"), read("apps/web/src/web.css")]);
  for (const token of ["--space-card-x", "--space-control-x", "--gap-heading-desc", "--gap-section-y", "--radius-md", "--radius-lg"]) {
    assert.match(tokens, new RegExp(`${token}:`), `${token} must be a shared role`);
  }
  for (const token of ["--spacing-1", "--spacing-2", "--spacing-3", "--spacing-4", "--spacing-6", "--spacing-8", "--radius-sm", "--radius-md", "--radius-lg", "--radius-xl"]) {
    assert.match(styles, new RegExp(`${token}:`), `${token} must bridge to shared tokens`);
  }
  for (const source of [styles, webStyles]) {
    const inlineBlocks = [...source.matchAll(/@theme\s+inline\s*\{([\s\S]*?)\}/g)].map((match) => match[1]).join("\n");
    assert.doesNotMatch(inlineBlocks, /--([a-z0-9-]+)\s*:\s*var\(\s*--\1\s*\)/, "inline theme bridges must not self-reference");
    const referenceBlock = source.match(/@theme\s+reference\s*\{([\s\S]*?)\}/)?.[1] ?? "";
    for (const radius of ["sm", "md", "lg", "xl"]) {
      assert.match(referenceBlock, new RegExp(`--radius-${radius}:\\s*var\\(--radius-${radius}\\)`));
    }
    for (const role of ["background", "foreground", "primary", "border", "ring"]) {
      assert.match(source, new RegExp(`--color-${role}:\\s*var\\(--${role}\\)`));
    }
    for (const step of ["1", "2", "3", "4", "6", "8"]) {
      assert.match(source, new RegExp(`--spacing-${step}:\\s*var\\(--space-${step}\\)`));
    }
  }
  assert.match(tokens, /--radius:\s*12px/);
  assert.match(tokens, /--radius-sm:\s*calc\(var\(--radius\) - 6px\)/);
  assert.match(tokens, /--radius-md:\s*calc\(var\(--radius\) - 4px\)/);
  assert.match(tokens, /--radius-lg:\s*var\(--radius\)/);
  assert.match(tokens, /--radius-xl:\s*calc\(var\(--radius\) \+ 4px\)/);
});

test("public theme helper exposes the same palette names", async () => {
  const source = await read("src/components/ui/theme.ts");
  for (const family of palettes) assert.match(source, new RegExp(`['\"]${family}['\"]`));
  assert.match(source, /dataset\.uiPalette/);
});

// Theme changes must preserve host overrides and opaque resting surfaces.
test("background roles and shadcn hover derive from the caller's semantic colors", async () => {
  const source = await read("design-system/tokens.css");
  assert.match(source, /--background-primary:\s*#fff;/);
  assert.match(source, /--background-primary-subtle:\s*var\(--palette-50\);/);
  assert.match(source, /--background-secondary:\s*var\(--palette-100\);/);
  assert.match(source, /--background-primary:\s*var\(--palette-950\);/);
  assert.match(source, /--background-primary-subtle:\s*var\(--palette-900\);/);
  assert.match(source, /--background-secondary:\s*var\(--palette-800\);/);
  assert.match(source, /--primary-hover:\s*color-mix\(in oklab, var\(--primary\) 90%, transparent\);/);
  assert.match(source, /--primary-active:\s*color-mix\(in oklab, var\(--primary\) 80%, transparent\);/);
  assert.match(source, /--background-secondary-hover:\s*color-mix\(in oklab, var\(--secondary\) 80%, transparent\);/);
  assert.match(source, /--secondary-hover:\s*var\(--background-secondary-hover\);/);
  for (const path of ["src/styles.css", "apps/web/src/web.css"]) {
    const bridge = await read(path);
    for (const role of ["background-primary", "background-primary-subtle", "background-secondary", "background-primary-hover", "background-primary-subtle-hover", "background-secondary-hover"]) {
      assert.ok(bridge.includes(`--color-${role}: var(--${role});`));
    }
  }
});


test("the shared spring reaches rest without overshoot", async () => {
  const source = await read("design-system/tokens.css");
  const curve = source.match(/--ease-spring-settle: linear\(([^)]+)\);/)?.[1];
  assert.ok(curve);
  const stops = curve.split(",").map(stop => Number.parseFloat(stop.trim()));
  assert.equal(stops[0], 0);
  assert.equal(stops.at(-1), 1);
  assert.ok(stops.every((stop, index) => index === 0 || stop >= stops[index - 1]));
});
