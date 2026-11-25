import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { generateGhostTokenSource } from "../scripts/ui-token-source.mts";
import { pinRegistryDependency } from "../scripts/registry-dependency.mts";
import { generateGhostThemeVars, THEME_OVERRIDE_KEYS } from "../scripts/ui-theme-source.mts";
import { assertGeneratedTokenFresh } from "../scripts/build-ghost-release.mts";

type RegistryFile = { path: string; target?: string; content?: string };
type RegistryItem = {
  name: string;
  type?: string;
  files: RegistryFile[];
  registryDependencies?: string[];
  dependencies?: string[];
  cssVars?: unknown;
};
type RegistryIndex = { items: RegistryItem[] };
type RegistryPayload = { files: RegistryFile[]; cssVars?: unknown };
type PackageLock = { packages: Record<string, { version?: string }> };

const ROOT = join(import.meta.dirname, "..");
const GHOST_REGISTRY = join(ROOT, "design/ghost-ui/public/r/registry.json");
const ROOT_REGISTRY = join(ROOT, "public/registry.json");
const PACKAGE_DIST = join(ROOT, "packages/ghost-ui/dist");

test("generated Ghost registry has one shared token item and clean dependency closures", async () => {
  const index: RegistryIndex = JSON.parse(await readFile(GHOST_REGISTRY, "utf8"));
  const shared = index.items.filter((item) => item.name === "ghost-tokens");
  assert.equal(shared.length, 1);
  assert.deepEqual(shared[0].files.map((file) => file.path), ["src/components/ui/tokens.css"]);
  assert.equal(shared[0].type, "registry:file");

  for (const item of index.items.filter((entry) => entry.name !== "ghost-tokens")) {
    if (item.files.some(file => file.path.endsWith(".css"))) assert.ok(item.registryDependencies?.includes("ghost-tokens"), `${item.name} styled item must depend on ghost-tokens`);
    assert.equal(
      item.files.filter((file) => file.path === "src/components/ui/tokens.css").length,
      0,
      `${item.name} must not repeat the shared token file`,
    );
  }

  const source = await readFile(join(ROOT, "scripts/ui-token-source.mts"), "utf8");
  assert.ok(source.includes("generateGhostTokenSource"));
  assert.equal(shared[0].files[0].content, generateGhostTokenSource(ROOT));
});

test("standard registry builder emits the same shared token payload", async () => {
  const index: RegistryIndex = JSON.parse(await readFile(ROOT_REGISTRY, "utf8"));
  const shared = index.items.find((item) => item.name === "ghost-tokens");
  assert.equal(shared?.files[0]?.target, "@ui/tokens.css");
  const payload: RegistryPayload = JSON.parse(await readFile(join(ROOT, "public/ghost-tokens.json"), "utf8"));
  assert.equal(payload.files[0].content, generateGhostTokenSource(ROOT));
  for (const item of index.items.filter((entry) => entry.name !== "ghost-tokens")) {
    const hasGhostSource = item.files?.some((file) => file.path?.startsWith("src/components/ui/"));
    if (!hasGhostSource) continue;
    if (item.files.some(file => file.path.endsWith(".css"))) assert.ok(item.registryDependencies?.includes("ghost-tokens"), `${item.name} styled item must depend on ghost-tokens`);
    assert.equal(item.files.some((file) => file.path === "src/components/ui/tokens.css"), false);
  }
});

test("shared generated token freshness is exact and fail-closed", async () => {
  const expected = generateGhostTokenSource(ROOT);
  assert.equal(assertGeneratedTokenFresh(expected, ROOT), true);
  assert.throws(
    () => assertGeneratedTokenFresh(`${expected}/* stale */\n`, ROOT),
    /Stale generated content.*ui-token-source\.cjs output/,
  );
});

test("generated token source contains no legacy alias vocabulary", async () => {
  const source = generateGhostTokenSource(ROOT);
  assert.doesNotMatch(source, /--g-|--ghost-/);
});

test("ghost-theme preset ships in both indexes with generated brand+radius cssVars only", async () => {
  const expected = generateGhostThemeVars(ROOT);
  assert.deepEqual(Object.keys(expected.light).sort(), [...THEME_OVERRIDE_KEYS].sort());
  assert.deepEqual(Object.keys(expected.dark).sort(), [...THEME_OVERRIDE_KEYS].sort());
  for (const indexPath of [GHOST_REGISTRY, ROOT_REGISTRY]) {
    const index: RegistryIndex = JSON.parse(await readFile(indexPath, "utf8"));
    const themes = index.items.filter((item) => item.name === "ghost-theme");
    assert.equal(themes.length, 1, `${indexPath} must carry exactly one ghost-theme`);
    assert.equal(themes[0].type, "registry:theme");
    assert.deepEqual(themes[0].files, [], "ghost-theme is metadata-only: no files");
    assert.ok(
      themes[0].registryDependencies?.includes("ghost-tokens"),
      "ghost-theme must depend on ghost-tokens",
    );
    assert.deepEqual(themes[0].cssVars, expected);
  }
  // The root registry emits one installable file per item; the studio
  // Ghost registry carries shared items inside its index (per-item files
  // exist only for kit/AI/workflow entries by existing builder contract).
  const rootItem: RegistryPayload = JSON.parse(await readFile(join(ROOT, "public/ghost-theme.json"), "utf8"));
  assert.deepEqual(rootItem.cssVars, expected, "public/ghost-theme.json cssVars must equal the generated preset");
  // The preset is an override, not a third defaults source: its brand
  // value must not already exist in the canonical source.
  const canonical = await readFile(join(ROOT, "design-system/tokens.css"), "utf8");
  assert.ok(!canonical.includes(expected.light["--primary"]));
  assert.ok(!canonical.includes(expected.dark["--primary"]));
});

test("button, progress-background and postcard install structure with shared tokens exactly once", async () => {
  const index: RegistryIndex = JSON.parse(await readFile(ROOT_REGISTRY, "utf8"));
  const byName = new Map<string, RegistryItem>(index.items.map((item) => [item.name, item]));
  const button = byName.get("button")!;
  assert.ok(
    button.files.some((file) => file.path === "src/components/ui/button.css" && file.target === "@ui/button.css"),
    "button must carry portable structural CSS",
  );
  assert.ok(
    button.registryDependencies?.includes("utils"),
    "button must declare its local util closure",
  );
  const lock: PackageLock = JSON.parse(await readFile(join(ROOT, "package-lock.json"), "utf8"));
  assert.ok(button.dependencies?.includes(pinRegistryDependency("class-variance-authority", lock)), "button must declare its locked cva closure");
  const card = byName.get("progress")!;
  assert.ok(
    card.files.some((file) => file.path === "src/components/ui/progress.css" && file.target === "@ui/progress.css"),
    "progress-background must carry portable structural CSS",
  );
  assert.ok(
    card.registryDependencies?.includes("utils"),
    "progress-background must declare its local util closure",
  );
  assert.ok(!card.registryDependencies?.includes("button"), "progress-background has no button dependency");
  assert.ok(card.registryDependencies?.includes("ghost-tokens"), "progress-background must depend on ghost-tokens");
  const postcard = byName.get("postcard")!;
  assert.ok(postcard.registryDependencies?.includes("ghost-tokens"), "postcard must depend on ghost-tokens");
  assert.ok(postcard.registryDependencies?.includes("button"), "postcard keeps its button closure");
  for (const name of ["button", "progress", "postcard", "tabs"]) {
    const item = byName.get(name)!;
    assert.equal(
      item.files.filter((file) => file.path === "src/components/ui/tokens.css").length,
      0,
      `${name} must not repeat the shared token file`,
    );
  }
  // Emitted payloads carry installable content, not bare declarations.
  const buttonPayload: RegistryPayload = JSON.parse(await readFile(join(ROOT, "public/button.json"), "utf8"));
  const buttonCss = buttonPayload.files.find((file) => file.path === "src/components/ui/button.css");
  assert.ok(buttonCss?.content?.includes(".ui-button--solid"), "emitted button.css must carry variant rules");
  const cardPayload: RegistryPayload = JSON.parse(await readFile(join(ROOT, "public/progress.json"), "utf8"));
  const cardCss = cardPayload.files.find((file) => file.path === "src/components/ui/progress.css");
  assert.ok(cardCss?.content?.includes(".ui-progress-background"), "emitted progress.css must carry card rules");
  assert.equal(cardCss?.content, await readFile(join(ROOT, "src/components/ui/progress.css"), "utf8"), "progress payload must preserve its current canonical styling");
});

test("package styles.css owns the single token prelude used by full.css", async () => {
  const prelude = generateGhostTokenSource(ROOT);
  const styles = await readFile(join(PACKAGE_DIST, "styles.css"), "utf8");
  const full = await readFile(join(PACKAGE_DIST, "full.css"), "utf8");
  assert.ok(styles.startsWith(prelude), "styles.css must begin with the shared token prelude");
  assert.ok(full.startsWith(`${prelude}\n`), "full.css must begin with the shared token prelude");
  assert.equal(full.split(prelude).length - 1, 1, "full.css must contain one token prelude");
  for (const name of ["components.css", "postcard.css", "charts.css", "conversation.css", "full.css"]) {
    const content = await readFile(join(PACKAGE_DIST, name), "utf8");
    assert.doesNotMatch(content, /@import\s+["']\.\/tokens\.css["']/);
  }
});
