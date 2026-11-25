import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
import { checkComponentCssIntegrity, extractCssRules, exampleSelectors } from "../scripts/check-component-css-integrity.mts";

test('example stages stay out of reusable CSS without rejecting public preview slots', () => {
  assert.deepEqual(exampleSelectors('.ui-demo {} .ui-snippet-preview-demo {} /* .ui-card-demo {} */'), []);
  assert.deepEqual(exampleSelectors('@media (width < 500px) { .ui-card-thumbnail { width: 10rem; } } .web-example {} .ui-card-demo {}'), ['.ui-card-thumbnail', '.web-example', '.ui-card-demo']);
});

const root = resolve(import.meta.dirname, "..");
type FixtureComponent = { name: string; styles?: Array<string | { path: string; source?: string; owner?: string }>; source?: string };
type FixtureOptions = {
  manifest: FixtureComponent[]; styles?: Record<string, string>; aggregate?: string; theme?: string; typeset?: string;
};

test("library token prefixes and demo names cannot bypass ownership checks", async () => {
  const fixture = await makeFixture({
    manifest: [{ name: "card", styles: ["src/components/ui/card.css"] }],
    styles: { "src/components/ui/card.css": '.ui-card-demo { color: var(--ui-misspelled-role); border-color: var(--calendar-misspelled-role); }' },
  });
  try {
    const errors = await check(fixture);
    assert.ok(errors.some(error => error.includes("example CSS in reusable stylesheet")));
    assert.ok(errors.some(error => error.includes("undeclared token --ui-misspelled-role")));
    assert.ok(errors.some(error => error.includes("undeclared token --calendar-misspelled-role")));
  } finally { await rm(fixture, { recursive: true, force: true }); }
});

async function writeFixture(fixture: string, path: string, content: string): Promise<void> {
  const file = join(fixture, path);
  await mkdir(resolve(file, ".."), { recursive: true });
  await writeFile(file, content);
}

async function makeFixture({ manifest, styles = {}, aggregate = ".ui-safe {}\n", theme = ":root { --foreground: #111; }\n", typeset = ".typeset { --typeset-size: 1rem; --typeset-leading: 1.5; --typeset-flow: 1em; }\n" }: FixtureOptions): Promise<string> {
  const fixture = await mkdtemp(join(tmpdir(), "ghost-component-css-integrity-"));
  await writeFixture(fixture, "src/components/ui/component-manifest.json", JSON.stringify({ version: 1, components: manifest }));
  await writeFixture(fixture, "src/components/ui/components.css", aggregate);
  await writeFixture(fixture, "design-system/tokens.css", theme);
  await writeFixture(fixture, "design-system/typeset.css", typeset);
  for (const [path, content] of Object.entries(styles)) await writeFixture(fixture, path, content);
  return fixture;
}

async function check(fixture: string, options: Partial<Parameters<typeof checkComponentCssIntegrity>[0]> = {}): Promise<string[]> {
  return checkComponentCssIntegrity({
    root: fixture,
    sharedRootSelectors: new Set(),
    ...options,
  });
}

test("CSS rule extraction keeps selectors after imports and nested media rules", () => {
  const rules = extractCssRules('@import "./tokens.css";\n@media (hover: hover) { .ui-card { color: red; } }');
  assert.deepEqual(rules.map((rule) => rule.selector), [".ui-card"]);
});

test("utility SVG stroke follows the theme and local numeric overrides fail", async () => {
  for (const [stroke, rejected] of [["1px", true], ["var(--icon-stroke, 1.5)", true], ["var(--icon-stroke)", false]] as Array<[string, boolean]>) {
    const fixture = await makeFixture({
      manifest: [{ name: "toggle", styles: ["src/components/ui/toggle.css"] }],
      theme: ":root { --icon-stroke: 1.5; }",
      styles: { "src/components/ui/toggle.css": `.ui-toggle-content svg { stroke-width: ${stroke}; } .ui-loader__arc { stroke-width: 2; }` },
    });
    try {
      const errors = await check(fixture);
      assert.equal(errors.some(error => error.includes("theme icon drift")), rejected, stroke);
    } finally { await rm(fixture, { recursive: true, force: true }); }
  }
});

test("fails closed for duplicate canonical roots and aggregate collisions", async () => {
  const fixture = await makeFixture({
    manifest: [
      { name: "card", styles: ["src/components/ui/card.css"] },
      { name: "panel", styles: ["src/components/ui/panel.css"] },
    ],
    styles: {
      "src/components/ui/card.css": ".ui-surface { color: var(--foreground); }\n",
      "src/components/ui/panel.css": ".ui-surface { background: var(--foreground); }\n",
    },
    aggregate: ".ui-surface { border: 0; }\n",
  });
  try {
    const errors = await check(fixture);
    assert.ok(errors.some((error) => error.includes("canonical CSS root selector collision: .ui-surface")));
    assert.ok(errors.some((error) => error.includes("aggregate CSS root selector collision") && error.includes(".ui-surface")));
  } finally {
    await rm(fixture, { recursive: true, force: true });
  }
});

test("allows an explicitly intentional shared root style", async () => {
  const fixture = await makeFixture({
    manifest: [
      { name: "card", styles: ["src/components/ui/card.css"] },
      { name: "panel", styles: ["src/components/ui/panel.css"] },
    ],
    styles: {
      "src/components/ui/card.css": ".ui-shared-surface { color: var(--foreground); }\n",
      "src/components/ui/panel.css": ".ui-shared-surface { background: var(--foreground); }\n",
    },
    aggregate: ".ui-shared-surface { border: 0; }\n",
  });
  try {
    assert.deepEqual(await check(fixture, { sharedRootSelectors: new Set([".ui-shared-surface"]) }), []);
  } finally {
    await rm(fixture, { recursive: true, force: true });
  }
});

test("fails closed when a canonical style has no manifest owner", async () => {
  const fixture = await makeFixture({
    manifest: [{ name: "card", styles: ["src/components/ui/card.css"] }],
    styles: {
      "src/components/ui/card.css": ".ui-card { color: var(--foreground); }\n",
      "src/components/ui/orphan.css": ".ui-orphan { color: var(--foreground); }\n",
    },
  });
  try {
    const errors = await check(fixture, { canonicalStyles: ["src/components/ui/card.css", "src/components/ui/orphan.css"] });
    assert.ok(errors.some((error) => error === "missing owner for canonical style src/components/ui/orphan.css"));
  } finally {
    await rm(fixture, { recursive: true, force: true });
  }
});

test("reports theme token drift for undeclared and legacy aliases", async () => {
  const fixture = await makeFixture({
    manifest: [{ name: "card", styles: ["src/components/ui/card.css"] }],
    styles: {
      "src/components/ui/card.css": ".ui-card { color: var(--missing-foreground); background: var(--ghost-card); }\n",
    },
  });
  try {
    const errors = await check(fixture);
    assert.ok(errors.some((error) => error.includes("undeclared token --missing-foreground")));
    assert.ok(errors.some((error) => error.includes("legacy token --ghost-card")));
  } finally {
    await rm(fixture, { recursive: true, force: true });
  }
});

test("reports Typeset alias drift while preserving the current contract", async () => {
  const fixture = await makeFixture({
    manifest: [{ name: "card", styles: ["src/components/ui/card.css"] }],
    styles: { "src/components/ui/card.css": ".ui-card { color: var(--foreground); }\n" },
    typeset: ".typeset { --typeset-size: 1rem; --typeset-leading: 1.5; --typeset-flow: 1em; color: var(--g-foreground); }\n",
  });
  try {
    const errors = await check(fixture);
    assert.ok(errors.some((error) => error.includes("Typeset alias drift")));
  } finally {
    await rm(fixture, { recursive: true, force: true });
  }
});

test("the repository CSS ownership command is green after the postcard repair", async () => {
  const errors = await checkComponentCssIntegrity({ root });
  assert.deepEqual(errors, []);
});

test("push preflight rejects CSS ownership and icon-token drift before upload", async () => {
  const { scripts } = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
  assert.ok(scripts["verify:preflight"].includes("npm run styles:check"));
  assert.ok(scripts["styles:check"].split(" && ").includes("node scripts/check-component-css-integrity.mts"));
});

test('optional CSS inputs need fallbacks at every unprovided use', async () => {
  const fixture=await makeFixture({manifest:[{name:'card',styles:['src/components/ui/card.css']}],styles:{
    'src/components/ui/card.css':'.ui-card { --hover: var(--external-hover); background: var(--hover, var(--foreground)); padding: var(--host-padding, 4px); }',
  }});
  try {
    assert.deepEqual(await check(fixture),[]);
    const file=join(fixture,'src/components/ui/card.css');
    await writeFile(file,(await readFile(file,'utf8'))+'\n.ui-card { color: var(--external-hover); }');
    assert.ok((await check(fixture)).some(e=>e.includes('undeclared token --external-hover')));
  } finally {await rm(fixture,{recursive:true,force:true});}
});
