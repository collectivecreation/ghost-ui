import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, readFile, stat, symlink, realpath } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import ts from "typescript";
import {
  normalizeOrigin,
  validateItemName,
  validateSourcePath,
  validateTarget,
  extractImports,
  findForbiddenImports,
  assertPureAdapterSource,
  validateDependencySpec,
  resolveRegistryDependencies,
  expectedArtifactFiles,
  findUnexpectedFiles,
  classifyContamination,
  assertContentFresh,
  validateRegistryIndex,
  validateThemeCssVars,
  buildRelease,
} from "../scripts/build-ghost-release.mts";
import {
  generateGhostThemeVars,
  assertGeneratedThemeFresh,
  THEME_OVERRIDE_KEYS,
} from "../scripts/ui-theme-source.mts";

const ALLOWED = new Set([
  "@base-ui/react",
  "@fontsource/ibm-plex-sans",
  "lucide-react",
  "motion",
  "clsx",
  "tailwind-merge",
  "react-syntax-highlighter",
  "d3-sankey",
  "react-markdown",
  "remark-gfm",
  "@tanstack/ai",
  "@tanstack/ai-client",
  "@tanstack/ai-react",
  "react",
]);

const TSX_OK = '"use client";\nimport { Button } from "@base-ui/react/button";\nimport "./widget.css";\n';
const CSS_OK = '.g{color:red}\n';

type RegistryIndex = Parameters<typeof validateRegistryIndex>[0] & { homepage: string };
type RegistryItem = RegistryIndex["items"][number];

function validIndex(): RegistryIndex {
  return {
    $schema: "https://ui.shadcn.com/schema/registry.json",
    name: "ghost-ui",
    homepage: "http://localhost:3100",
    items: [
      {
        $schema: "https://ui.shadcn.com/schema/registry-item.json",
        name: "ghost-a",
        type: "registry:ui",
        title: "Ghost A",
        description: "Fixture A.",
        dependencies: ["@base-ui/react@1.8.0"],
        files: [
          {
            path: "src/components/ui/widget.tsx",
            type: "registry:component",
            target: "@ui/widget.tsx",
            content: TSX_OK,
          },
          {
            path: "src/components/ui/widget.css",
            type: "registry:file",
            target: "@ui/widget.css",
            content: CSS_OK,
          },
        ],
      },
    ],
  };
}

// --- origin URL ---

test("origin accepts https and localhost http, normalizes trailing slash", () => {
  assert.equal(normalizeOrigin("https://example.com"), "https://example.com");
  assert.equal(normalizeOrigin("https://example.com/"), "https://example.com");
  assert.equal(normalizeOrigin("http://localhost:3100"), "http://localhost:3100");
  assert.equal(normalizeOrigin("http://127.0.0.1:3000/"), "http://127.0.0.1:3000");
  assert.equal(normalizeOrigin("http://[::1]:3100/"), "http://[::1]:3100");
});

test("origin rejects credentials, query, hash, path, and non-localhost http", () => {
  assert.throws(() => normalizeOrigin(""), /required/);
  assert.throws(() => normalizeOrigin(undefined), /required/);
  assert.throws(() => normalizeOrigin("not-a-url"), /Invalid --origin URL/);
  assert.throws(() => normalizeOrigin("ftp://example.com/"), /protocol/);
  assert.throws(() => normalizeOrigin("http://example.com/"), /only allowed for localhost/);
  assert.throws(() => normalizeOrigin("https://user:pass@example.com/"), /credentials/);
  assert.throws(() => normalizeOrigin("https://example.com/?x=1"), /query/);
  assert.throws(() => normalizeOrigin("https://example.com/#frag"), /hash/);
  assert.throws(() => normalizeOrigin("https://example.com/r"), /path/);
  assert.throws(() => normalizeOrigin("https://example.com/r/ghost-ai.json"), /path/);
});

// --- names / paths / targets ---

test("item names accept kebab-case and reject duplicates", () => {
  const seen = new Set<string>();
  assert.equal(validateItemName("ghost-ai", seen), "ghost-ai");
  assert.throws(() => validateItemName("ghost-ai", seen), /Duplicate/);
  for (const bad of ["", "Ghost", "ghost_ai", "ghost--ai", "-ghost", "ghost-", "a/b", "../x"]) {
    assert.throws(() => validateItemName(bad, new Set()), /Invalid registry item name/, bad);
  }
});

test("source paths accept canonical UI siblings and legacy foundation siblings", () => {
  assert.equal(validateSourcePath("src/components/ui/widget.tsx"), "widget.tsx");
  assert.equal(validateSourcePath("src/components/ui/tokens.css"), "tokens.css");
  assert.equal(validateSourcePath("src/components/ui/widget.tsx"), "widget.tsx");
  assert.throws(() => validateSourcePath("src/components/ui/../ui/widget.tsx"), /Unsafe|traversal/);
  assert.throws(() => validateSourcePath("src/components/ui/../../etc/passwd"), /Unsafe|traversal/);
  assert.throws(() => validateSourcePath("src/other/widget.tsx"), /Foreign local path/);
  assert.throws(() => validateSourcePath("design/ghost-ui/public/r/ghost-ai.json"), /Foreign local path/);
  assert.throws(() => validateSourcePath("/abs/widget.tsx"), /Foreign local path/);
  assert.throws(() => validateSourcePath("src\\components\\ghost\\widget.tsx"), /backslash/);
  assert.throws(() => validateSourcePath("src/components/ui/sub/widget.tsx"), /subdirectory/);
});

test("targets mirror the source basename under the matching UI namespace", () => {
  assert.equal(validateTarget("@ui/widget.tsx", "widget.tsx", "src/components/ui/widget.tsx"), "@ui/widget.tsx");
  assert.equal(validateTarget("@ui/widget.tsx", "widget.tsx"), "@ui/widget.tsx");
  assert.throws(
    () => validateTarget("src/components/ui/widget.tsx", "widget.tsx"),
    /Foreign target/,
  );
  assert.throws(
    () => validateTarget("@ui/other.tsx", "widget.tsx"),
    /Foreign target/,
  );
});

test("shared label helper keeps its exact internal source and install target", () => {
  const source = "src/components/ui/internal/label-presentation.ts";
  const relative = validateSourcePath(source);
  assert.equal(relative, "internal/label-presentation.ts");
  assert.equal(validateTarget("@ui/internal/label-presentation.ts", relative, source), "@ui/internal/label-presentation.ts");
  assert.deepEqual(findForbiddenImports(["./internal/label-presentation", "./internal/label-presentation.ts"]), []);
  assert.throws(() => validateSourcePath("src/components/ui/internal/other.ts"), /subdirectory/);
  assert.throws(() => validateTarget("@ui/label-presentation.ts", relative, source), /Foreign target/);
  for (const spec of ["./internal/other", "./internal/../label", "./internal/label-presentation/nested"]) {
    assert.equal(findForbiddenImports([spec])[0]?.reason, "foreign-local-path", spec);
  }
});

test("Input appearance dependency keeps its exact internal source and install target", () => {
  const source = "src/components/ui/internal/input-appearance.tsx";
  const relative = validateSourcePath(source);
  assert.equal(relative, "internal/input-appearance.tsx");
  assert.equal(validateTarget("@ui/internal/input-appearance.tsx", relative, source), "@ui/internal/input-appearance.tsx");
  assert.deepEqual(findForbiddenImports(["./internal/input-appearance", "./internal/input-appearance.js"]), []);
  assert.throws(() => validateSourcePath("src/components/ui/internal/input-other.tsx"), /subdirectory/);
  assert.throws(() => validateTarget("@ui/input-appearance.tsx", relative, source), /Foreign target/);
  for (const spec of ["./internal/input-other", "./internal/../input-appearance", "./internal/input-appearance/nested"]) {
    assert.equal(findForbiddenImports([spec])[0]?.reason, "foreign-local-path", spec);
  }
});

test("Meter and Progress install the shared sector helper at its internal path", () => {
  const source = "src/components/ui/internal/progress-sector.ts";
  const relative = validateSourcePath(source);
  assert.equal(relative, "internal/progress-sector.ts");
  assert.equal(validateTarget("@ui/internal/progress-sector.ts", relative, source), "@ui/internal/progress-sector.ts");
  assert.deepEqual(findForbiddenImports(["./internal/progress-sector"]), []);
  assert.equal(findForbiddenImports(["./internal/progress-sector/other"])[0]?.reason, "foreign-local-path");
});

test("Textarea control keeps its exact internal source and parent import closure", () => {
  const source = "src/components/ui/internal/textarea-control.tsx";
  const relative = validateSourcePath(source);
  assert.equal(relative, "internal/textarea-control.tsx");
  assert.equal(validateTarget("@ui/internal/textarea-control.tsx", relative, source), "@ui/internal/textarea-control.tsx");
  assert.deepEqual(findForbiddenImports([
    "../foundation.css", "../textarea.css", "../tooltip", "../validation-tooltip-internal",
  ], { sourcePath: source }), []);
  assert.deepEqual(findForbiddenImports(["./internal/textarea-control"], { sourcePath: "src/components/ui/textarea.tsx" }), []);
  assert.equal(findForbiddenImports(["../other.css"], { sourcePath: source })[0]?.reason, "foreign-local-path");
  assert.equal(findForbiddenImports(["../../secret.css"], { sourcePath: source })[0]?.reason, "foreign-local-path");
  for (const spec of ["./internal/textarea-control-evil", "./internal/../textarea-control", "./internal/textarea-control/nested"]) {
    assert.equal(findForbiddenImports([spec])[0]?.reason, "foreign-local-path", spec);
  }
  assert.throws(() => validateSourcePath("src/components/ui/internal/../textarea-control.tsx"), /Unsafe|traversal/);
  assert.throws(() => validateTarget("@ui/textarea-control.tsx", relative, source), /Foreign target/);
});

test("responsive overlay installs only its exact internal helper", () => {
  const source = "src/components/ui/internal/responsive-overlay.tsx";
  const relative = validateSourcePath(source);
  assert.equal(relative, "internal/responsive-overlay.tsx");
  assert.equal(validateTarget("@ui/internal/responsive-overlay.tsx", relative, source), "@ui/internal/responsive-overlay.tsx");
  assert.deepEqual(findForbiddenImports(["./internal/responsive-overlay", "./internal/responsive-overlay.js"]), []);
  for (const spec of ["./internal/responsive-overlay-other", "./internal/../responsive-overlay", "./internal/responsive-overlay/nested"]) {
    assert.equal(findForbiddenImports([spec])[0]?.reason, "foreign-local-path", spec);
  }
  assert.throws(() => validateSourcePath("src/components/ui/internal/responsive-overlay-other.tsx"), /subdirectory/);
});

// --- imports ---

test("shared picker libraries keep exact paths, targets and a complete install closure", () => {
  const source = "src/lib/emoji-icon-picker.ts";
  assert.equal(validateSourcePath(source), "emoji-icon-picker.ts");
  assert.equal(validateTarget("@lib/emoji-icon-picker.ts", "emoji-icon-picker.ts", source), "@lib/emoji-icon-picker.ts");
  assert.throws(() => validateSourcePath("src/lib/emoji-icon-picker-private.ts"), /Foreign local path/);
  assert.throws(() => validateTarget("@ui/emoji-icon-picker.ts", "emoji-icon-picker.ts", source), /Foreign target/);
  assert.deepEqual(findForbiddenImports(["@/lib/emoji-icon-picker"], { sourcePath: "src/components/ui/widget.tsx" }), []);
  assert.deepEqual(findForbiddenImports(["../../lib/emoji-icon-picker"], { sourcePath: "src/components/ui/widget.tsx" }), []);
  assert.equal(findForbiddenImports(["@/lib/emoji-icon-picker-private"])[0]?.reason, "foreign-local-path");
  const index = validIndex();
  index.items[0].files[0].content += 'import { catalog } from "@/lib/emoji-icon-picker";\n';
  assert.throws(() => validateRegistryIndex(index, { allowedDepNames: ALLOWED, ts }), /Missing local import/);
  index.items[0].files.push({ path: source, target: "@lib/emoji-icon-picker.ts", type: "registry:lib", content: "export const catalog = [];\n" });
  assert.doesNotThrow(() => validateRegistryIndex(index, { allowedDepNames: ALLOWED, ts }));
});

test("allowed imports pass (base-ui, sibling, fontsource, tanstack-ai)", () => {
  const specs = [
    "react",
    "@base-ui/react/button",
    "lucide-react",
    "d3-sankey",
    "@tanstack/ai-react/ui",
    "@tanstack/ai-client/ui",
    "react-markdown",
    "./ai-actions",
    "./tokens.css",
    "@fontsource/ibm-plex-sans/400.css",
  ];
  assert.deepEqual(findForbiddenImports(specs), []);
});

test("forbidden design/docs/routes/agentation/kumo/cloudflare imports fail", () => {
  const cases: [string, RegExp][] = [
    ["design/ghost-ui/docs", /design/],
    ["@/docs/guide", /foreign-local-path|docs/],
    ["@tanstack/react-router", /route/],
    ["../routes/home", /foreign-local-path/],
    ["agentation", /agentation/],
    ["agentation-mcp", /agentation/],
    ["@cloudflare/kumo", /kumo|@cloudflare\//],
    ["@cloudflare/vite-plugin", /@cloudflare\//],
    ["wrangler", /wrangler/],
    ["../design/tokens.css", /foreign-local-path/],
    ["/abs/file.tsx", /foreign-local-path/],
    ["https://example.com/x.js", /remote-import/],
  ];
  for (const [spec, pattern] of cases) {
    const hits = findForbiddenImports([spec]);
    assert.equal(hits.length, 1, spec);
    assert.match(hits[0].reason, pattern, spec);
  }
});

test("extractImports finds literal dynamic import() and require()", () => {
  const content = [
    'import { x } from "@base-ui/react/button";',
    'const mod = await import("@cloudflare/kumo");',
    'const legacy = require("agentation");',
    'import "./widget.css";',
  ].join("\n");
  const specs = extractImports(content, { filename: "widget.tsx" });
  assert.ok(specs.includes("@base-ui/react/button"));
  assert.ok(specs.includes("@cloudflare/kumo"), "literal dynamic import must be visible");
  assert.ok(specs.includes("agentation"), "literal require must be visible");
  const hits = findForbiddenImports(specs);
  assert.ok(hits.some((h) => h.specifier === "@cloudflare/kumo"));
  assert.ok(hits.some((h) => h.specifier === "agentation"));
});

test("computed import() expressions are out of scope and documented as such", () => {
  const specs = extractImports('const name = "./" + target;\nawait import(name);', {
    filename: "widget.tsx",
  });
  assert.deepEqual(specs, [], "non-literal specifiers cannot be resolved statically");
});

// --- production TypeScript-AST parser (the path buildRelease actually uses) ---

test("typescript AST ignores the ai-workbench Omit-union string \"from\" (phantom regression)", () => {
  const content = [
    'import * as React from "react";',
    'import { Button } from "@base-ui/react/button";',
    'export interface View extends Omit<Shape, "fromTaskId" | "from" | "to"> {',
    "  id: string;",
    "}",
  ].join("\n");
  const viaTs = extractImports(content, { filename: "ai-workbench.tsx", ts });
  assert.deepEqual(
    [...viaTs].sort(),
    ["@base-ui/react/button", "react"],
    "Omit union members are type positions, not module specifiers",
  );
  const viaFallback = extractImports(content, { filename: "ai-workbench.tsx" });
  assert.ok(
    viaFallback.includes(" | "),
    "documents the regex-fallback divergence: it over-captures a phantom, which can only reject (fail closed), never allow",
  );
});

test("typescript AST ignores comment and string-literal import decoys", () => {
  const content = [
    '// import unwanted from "agentation";',
    '/* export * from "@cloudflare/kumo"; */',
    'const label = "import helper from \\"./design/tokens\\"";',
    'import { ok } from "react";',
  ].join("\n");
  const viaTs = extractImports(content, { filename: "widget.tsx", ts });
  assert.deepEqual(viaTs, ["react"]);
  assert.deepEqual(findForbiddenImports(viaTs), []);
});

test("validateRegistryIndex honors the production parser for comment-only decoys", () => {
  const decoy = validIndex();
  decoy.items[0].files[0].content = '// import spy from "agentation";\nimport { Button } from "@base-ui/react/button";\n';
  assert.doesNotThrow(
    () => validateRegistryIndex(decoy, { allowedDepNames: ALLOWED, ts }),
    "comment text is not an import under the production parser",
  );
  assert.throws(
    () => validateRegistryIndex(decoy, { allowedDepNames: ALLOWED }),
    /Forbidden import/,
    "the regex fallback stays fail-closed on the same decoy",
  );
});

test("canonical studio registry validates under the production parser", async () => {
  const index = JSON.parse(
    await readFile(new URL("../design/ghost-ui/public/r/registry.json", import.meta.url), "utf8"),
  ) as RegistryIndex;
  const pkg = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));
  const allowed = new Set([...Object.keys(pkg.dependencies ?? {}), ...Object.keys(pkg.devDependencies ?? {})]);
  const result = validateRegistryIndex(index, { allowedDepNames: allowed, ts });
  const authored = JSON.parse(await readFile(new URL("../registry.json", import.meta.url), "utf8")) as { items: { name: string }[] };
  const manifest = JSON.parse(await readFile(new URL("../src/components/ui/component-manifest.json", import.meta.url), "utf8")) as { components: { name: string }[] };
  const kit = JSON.parse(await readFile(new URL("../design/ghost-ui/public/r/ghost-kit.json", import.meta.url), "utf8")) as RegistryItem;
  const indexedKit = index.items.find(item => item.name === "ghost-kit");
  assert.equal(kit.name, "ghost-kit", "the generator emits the complete kit as its canonical meta item");
  assert.equal(kit.type, "registry:ui");
  assert.deepEqual(indexedKit, kit, "the registry index preserves the generated meta item");
  const expected = new Set([...authored.items.map(item => item.name), ...manifest.components.map(item => item.name), kit.name]);
  assert.deepEqual([...result.itemNames].sort(), [...expected].sort(), "release contains every authored item and canonical component, without extras");
  let generatedFileCount = 0;
  for (const item of index.items) {
    const generated = JSON.parse(await readFile(new URL(`../design/ghost-ui/public/r/${item.name}.json`, import.meta.url), "utf8")) as RegistryItem;
    assert.deepEqual(item, generated, `${item.name}: index entry matches its generated item artifact`);
    generatedFileCount += generated.files.length;
  }
  assert.ok(result.itemNames.includes("scroll-spy"));
  assert.ok(result.itemNames.includes("ghost-tokens"));
  assert.ok(result.itemNames.includes("ghost-theme"));
  const snippetPreview = index.items.find(item => item.name === "snippet-preview");
  assert.ok(snippetPreview, "SnippetPreview is independently installable");
  assert.ok(snippetPreview.registryDependencies);
  for (const file of ["snippet-preview.tsx", "snippet-preview.css"]) {
    assert.ok(snippetPreview.files.some(entry => entry.path.endsWith(`/${file}`)), `SnippetPreview ships ${file}`);
  }
  assert.ok(snippetPreview.registryDependencies.includes("snippet"), "SnippetPreview installs the canonical syntax owner");
  const snippet = index.items.find(item => item.name === "snippet");
  assert.ok(snippet?.dependencies);
  for (const file of ["syntax-code.tsx", "syntax-code.css"]) assert.ok(snippet.files.some(entry => entry.path.endsWith(`/${file}`)), `Snippet ships ${file}`);
  assert.ok(snippet.dependencies.some(name => name.startsWith("react-syntax-highlighter@")), "Snippet installs its syntax runtime");
  const composer = index.items.find(item => item.name === "composer");
  const diagram = index.items.find(item => item.name === "diagram");
  assert.ok(composer?.registryDependencies);
  assert.ok(diagram?.registryDependencies);
  assert.ok(diagram);
  assert.ok(diagram.registryDependencies.includes("number-field"), "Diagram installs the graph editor's canonical Number Field owner");
  const missingNumberField = structuredClone(index);
  const brokenDiagram = missingNumberField.items.find(item => item.name === "diagram");
  assert.ok(brokenDiagram?.registryDependencies);
  brokenDiagram.registryDependencies = brokenDiagram.registryDependencies.filter(name => name !== "number-field");
  assert.throws(() => validateRegistryIndex(missingNumberField, { allowedDepNames: allowed, ts }), /Missing local import in diagram: \.\/number-field/);
  assert.ok(composer.registryDependencies.includes("layer-card"), "Composer installs its canonical surface owner");
  const layer = index.items.find(item => item.name === "layer-card");
  assert.ok(layer);
  const ghostKit = index.items.find(item => item.name === "ghost-kit");
  assert.ok(ghostKit);
  for (const file of ["layer-card.tsx", "layer-card.css"]) assert.ok(layer.files.some(entry => entry.path.endsWith(`/${file}`)), `LayerCard ships ${file}`);
  for (const name of ["message", "marker", "attachment", "composer", "textarea", "activity", "citation", "conversation", "questionnaire", "tool", "markdown", "chat", "message-parts", "chat-input-policy", "snippet-copy", "chat-adapter-tanstack", "chat-adapter-ai-sdk"]) assert.ok(result.itemNames.includes(name), `${name} leaf survives additive integration`);
  assert.ok(!ghostKit.files.some(file => file.path.endsWith("/markdown.tsx")), "Markdown source stays in its canonical registry leaf");
  assert.equal(result.fileCount, generatedFileCount, "release file count matches its generated item artifacts");
  const calendar = index.items.find(item => item.name === "calendar");
  assert.ok(calendar);
  assert.ok(calendar.files.some(file => file.path.endsWith("/internal/astroid.tsx")), "Calendar installs its shared Astroid indicator");
  assert.ok(ghostKit.files.some(file => file.path.endsWith("/syntax-highlight.tsx")), "the deferred syntax module ships with its canonical owner");
  assert.ok(ghostKit.files.some(file => file.path.endsWith("/link-part.tsx")), "Base UI Link consumers install their shared adapter");
  assert.ok(ghostKit.files.some(file => file.path.endsWith("/node-path.tsx")), "the legacy EdgePath alias installs its canonical NodePath owner");
  const files = index.items.flatMap(item => item.files.map(file => file.path));
  for (const retired of ["copy-page", "member-stack", "field-row", "global-quick-add", "section-header", "inline-input", "primitives"]) {
    assert.ok(!files.some(path => path.endsWith(`/${retired}.tsx`) || path.endsWith(`/${retired}.css`)), `${retired} stays outside public distribution`);
  }
  for (const owner of ["snippet", "tree-view", "table-of-contents", "link"]) {
    assert.ok(files.some(path => path.endsWith(`/${owner}.tsx`)), `${owner} source ships`);
    assert.ok(files.some(path => path.endsWith(`/${owner}.css`)), `${owner} styles ship`);
  }
});

test("regex fallback never misses a production-parser import on canonical sources", async () => {
  const index = JSON.parse(
    await readFile(new URL("../design/ghost-ui/public/r/registry.json", import.meta.url), "utf8"),
  ) as RegistryIndex;
  for (const item of index.items) {
    for (const file of item.files) {
      const basename = file.path.split("/").at(-1);
      const fallback = new Set(extractImports(file.content, { filename: basename }));
      const production = extractImports(file.content, { filename: basename, ts });
      for (const spec of production) {
        assert.ok(
          fallback.has(spec),
          `fallback must not miss production import ${JSON.stringify(spec)} in ${item.name}/${basename}`,
        );
      }
    }
  }
});

test("css @import extraction catches forbidden design pulls", () => {
  const specs = extractImports('@import "../design/tokens.css";\n@import "@fontsource/ibm-plex-sans/400.css";', {
    filename: "widget.css",
  });
  assert.ok(specs.includes("../design/tokens.css"));
  const hits = findForbiddenImports(specs);
  assert.ok(hits.some((h) => h.specifier === "../design/tokens.css"));
});

// --- dependencies ---

test("dependency specs require pinned versions of known packages", () => {
  assert.deepEqual(validateDependencySpec("@base-ui/react@1.8.0", ALLOWED), {
    name: "@base-ui/react",
    version: "1.8.0",
  });
  assert.deepEqual(validateDependencySpec("lucide-react@0.561.0", ALLOWED), {
    name: "lucide-react",
    version: "0.561.0",
  });
  assert.throws(() => validateDependencySpec("@base-ui/react", ALLOWED), /missing version/);
  assert.throws(() => validateDependencySpec("unknown-pkg@1.0.0", ALLOWED), /Unknown registry dependency/);
  assert.throws(() => validateDependencySpec("@cloudflare/kumo@2.13.2", ALLOWED), /Unknown registry dependency/);
  assert.throws(() => validateDependencySpec("", ALLOWED), /Invalid registry dependency/);
  assert.throws(() => validateDependencySpec("react-markdown@10.1.0 ", ALLOWED), /whitespace/);
});

test("registryDependencies resolve local names to absolute installer URLs", () => {
  const known = new Set(["ghost-a", "ghost-b"]);
  assert.deepEqual(resolveRegistryDependencies(["ghost-a"], "https://example.com", known), [
    "https://example.com/r/ghost-a.json",
  ]);
  assert.equal(resolveRegistryDependencies(undefined, "https://example.com", known), undefined);
  assert.throws(
    () => resolveRegistryDependencies(["ghost-missing"], "https://example.com", known),
    /Missing registryDependency reference/,
  );
  assert.throws(
    () => resolveRegistryDependencies(["ghost-a", "ghost-a"], "https://example.com", known),
    /Duplicate/,
  );
  assert.throws(
    () => resolveRegistryDependencies(["https://other.dev/r/ghost-a.json"], "https://example.com", known),
    /Foreign registryDependency URL/,
  );
});

// --- files / contamination ---

test("expected artifact set is exact; unexpected files are contamination", () => {
  const expected = expectedArtifactFiles(validIndex());
  assert.deepEqual(expected, ["r/ghost-a.json", "r/registry.json"]);
  assert.deepEqual(findUnexpectedFiles(["r/ghost-a.json"], expected), []);
  const unexpected = findUnexpectedFiles(
    ["r/ghost-a.json", "r/registry.json", "r/preview.html", "r/shot.png", "agent-notes.md"],
    expected,
  );
  assert.deepEqual(unexpected, ["agent-notes.md", "r/preview.html", "r/shot.png"]);
  assert.equal(classifyContamination("r/preview.html"), "design HTML");
  assert.equal(classifyContamination("r/shot.png"), "screenshot/media asset");
  assert.match(classifyContamination("agent-notes.md"), /Agentation|docs module|private note|unexpected/);
  assert.equal(classifyContamination("r/kumo-chart.json"), "legacy Kumo asset");
});

test("stale generated content fails closed", () => {
  assert.equal(assertContentFresh("a", "a", "x/y"), true);
  assert.throws(() => assertContentFresh("old", "new", "ghost-a/widget.tsx"), /Stale generated content/);
});

test("design-system source paths stay rejected: the only generated exception is token content", () => {
  assert.throws(() => validateSourcePath("design-system/tokens.css"), /Foreign local path/);
  const foreign = validIndex();
  foreign.items[0].files[0] = {
    ...foreign.items[0].files[0],
    path: "design-system/tokens.css",
    target: "@ui/tokens.css",
  };
  assert.throws(
    () => validateRegistryIndex(foreign, { allowedDepNames: ALLOWED }),
    /Foreign local path/,
  );
});

// --- registry:theme (narrow: ghost-theme only, metadata-only, cssVars shape) ---

function tokenItemFixture() {
  return {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name: "ghost-tokens",
    type: "registry:file",
    title: "Ghost UI tokens",
    description: "Shared token fixture.",
    dependencies: ["@fontsource/ibm-plex-sans@5.3.0"],
    files: [
      {
        path: "src/components/ui/tokens.css",
        type: "registry:file",
        target: "@ui/tokens.css",
        content: '@import "@fontsource/ibm-plex-sans/400.css";\n:root{--primary:#000}\n',
      },
    ],
  };
}

function themeItemFixture() {
  return {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name: "ghost-theme",
    type: "registry:theme",
    title: "Ghost Theme",
    description: "Theme fixture.",
    registryDependencies: ["ghost-tokens"],
    files: [],
    cssVars: {
      light: { "--primary": "#1e40af" },
      dark: { "--primary": "#93c5fd" },
    },
  } satisfies RegistryItem;
}

function themeIndexFixture(): RegistryIndex {
  return {
    $schema: "https://ui.shadcn.com/schema/registry.json",
    name: "ghost-ui",
    homepage: "http://localhost:3100",
    items: [tokenItemFixture(), themeItemFixture()],
  };
}

test("ghost-theme metadata item validates; unrelated theme names and cssVars elsewhere fail", () => {
  const options = { allowedDepNames: ALLOWED };
  assert.deepEqual(validateRegistryIndex(themeIndexFixture(), options).itemNames, ["ghost-tokens", "ghost-theme"]);

  const renamed = themeIndexFixture();
  renamed.items[1] = { ...renamed.items[1], name: "ghost-evil" };
  assert.throws(() => validateRegistryIndex(renamed, options), /Invalid item type for ghost-evil/);

  const wrongType = themeIndexFixture();
  wrongType.items[1] = { ...wrongType.items[1], type: "registry:ui" };
  assert.throws(() => validateRegistryIndex(wrongType, options), /Invalid item type for ghost-theme/);

  const withFiles = themeIndexFixture();
  withFiles.items[1] = {
    ...withFiles.items[1],
    files: [
      { path: "src/components/ui/widget.css", type: "registry:file", target: "@ui/widget.css", content: CSS_OK },
    ],
  };
  assert.throws(() => validateRegistryIndex(withFiles, options), /metadata-only.*no files/);

  const noDep = themeIndexFixture();
  noDep.items[1] = { ...noDep.items[1], registryDependencies: [] };
  assert.throws(() => validateRegistryIndex(noDep, options), /must depend on ghost-tokens/);

  const cssVarsElsewhere = validIndex();
  cssVarsElsewhere.items[0].cssVars = { light: { "--a": "1" }, dark: { "--a": "2" } };
  assert.throws(() => validateRegistryIndex(cssVarsElsewhere, options), /only allowed on ghost-theme/);
});

test("theme cssVars shape rejects empty, non-var, and non-light/dark payloads", () => {
  assert.equal(validateThemeCssVars(themeItemFixture().cssVars, "ghost-theme"), true);
  assert.throws(() => validateThemeCssVars(undefined, "ghost-theme"), /expected an object/);
  assert.throws(() => validateThemeCssVars({ light: { "--a": "1" } }, "ghost-theme"), /cssVars\.dark/);
  assert.throws(
    () => validateThemeCssVars({ light: {}, dark: { "--a": "1" } }, "ghost-theme"),
    /must not be empty/,
  );
  assert.throws(
    () => validateThemeCssVars({ light: { color: "red" }, dark: { "--a": "1" } }, "ghost-theme"),
    /expected --custom-property/,
  );
  assert.throws(
    () => validateThemeCssVars({ light: { "--a": "" }, dark: { "--a": "1" } }, "ghost-theme"),
    /non-empty string/,
  );
  assert.throws(
    () => validateThemeCssVars({ light: { "--a": "1" }, dark: { "--a": "1" }, night: {} }, "ghost-theme"),
    /unexpected scopes/,
  );
});

test("generated theme freshness is exact and fail-closed", () => {
  const expected = generateGhostThemeVars(join(import.meta.dirname, ".."));
  assert.deepEqual(Object.keys(expected.light).sort(), [...THEME_OVERRIDE_KEYS].sort());
  assert.equal(assertGeneratedThemeFresh(expected, join(import.meta.dirname, "..")), true);
  const stale = structuredClone(expected);
  stale.light["--primary"] = "#000000";
  assert.throws(
    () => assertGeneratedThemeFresh(stale, join(import.meta.dirname, "..")),
    /Stale generated content.*ui-theme-source\.mts output/,
  );
});

// --- index closure ---

test("valid index passes; duplicates and missing references fail", () => {
  assert.deepEqual(validateRegistryIndex(validIndex(), { allowedDepNames: ALLOWED }).itemNames, ["ghost-a"]);
  const dup = validIndex();
  dup.items.push({ ...dup.items[0] });
  assert.throws(() => validateRegistryIndex(dup, { allowedDepNames: ALLOWED }), /Duplicate/);

  const missing = validIndex();
  missing.items[0].registryDependencies = ["ghost-missing"];
  assert.throws(() => validateRegistryIndex(missing, { allowedDepNames: ALLOWED }), /Missing registryDependency/);

  const forbidden = validIndex();
  forbidden.items[0].files[0] = {
    ...forbidden.items[0].files[0],
    content: 'import x from "@cloudflare/kumo";\n',
  };
  assert.throws(() => validateRegistryIndex(forbidden, { allowedDepNames: ALLOWED }), /Forbidden import/);

  const foreign = validIndex();
  foreign.items[0].files[0] = {
    ...foreign.items[0].files[0],
    path: "design/ghost-ui/docs.tsx",
    target: "@ui/docs.tsx",
  };
  assert.throws(() => validateRegistryIndex(foreign, { allowedDepNames: ALLOWED }), /Foreign local path/);

  const unknownDep = validIndex();
  unknownDep.items[0].dependencies = ["evil-pkg@1.0.0"];
  assert.throws(() => validateRegistryIndex(unknownDep, { allowedDepNames: ALLOWED }), /Unknown registry dependency/);
});

test("approved conversation utilities keep type and path checks closed", () => {
  const pure = validIndex();
  pure.items[0] = {
    ...pure.items[0], name: "chat-model", type: "registry:lib", dependencies: [],
    files: [{ path: "src/components/ui/chat-model.ts", target: "@ui/chat-model.ts", type: "registry:component", content: "export type Actor = 'user' | 'assistant';" }],
  };
  assert.deepEqual(validateRegistryIndex(pure, { allowedDepNames: ALLOWED }).itemNames, ["chat-model"]);
  const unknown = structuredClone(pure); unknown.items[0].name = "unapproved-helper";
  assert.throws(() => validateRegistryIndex(unknown, { allowedDepNames: ALLOWED }), /Invalid item type/);
  const traversal = structuredClone(pure); traversal.items[0].files[0].path = "src/components/ui/../secret.ts";
  assert.throws(() => validateRegistryIndex(traversal, { allowedDepNames: ALLOWED }), /Unsafe source path/);
});

test("graph model is an approved registry library", () => {
  const model = validIndex();
  model.items[0] = {
    ...model.items[0], name: "graph-model", type: "registry:lib", dependencies: [],
    files: [{ path: "src/components/ui/graph-model.ts", target: "@ui/graph-model.ts", type: "registry:component", content: "export type GraphId = string;" }],
  };
  assert.deepEqual(validateRegistryIndex(model, { allowedDepNames: ALLOWED }).itemNames, ["graph-model"]);
});

// --- generation into a test-owned mkdtemp directory ---

async function makeTempRepo() {
  const tmp = await realpath(await mkdtemp(join(tmpdir(), "ghost-release-")));
  const repoRoot = join(tmp, "repo");
  const srcDir = join(repoRoot, "src/components/ui");
  const inputDir = join(repoRoot, "design/ghost-ui/public/r");
  const outDir = join(repoRoot, "dist/registry/r");
  await mkdir(srcDir, { recursive: true });
  await mkdir(inputDir, { recursive: true });
  return { tmp, repoRoot, srcDir, inputDir, outDir };
}

test("buildRelease emits a clean artifact with byte-for-byte content and resolved deps", async () => {
  const { repoRoot, srcDir, inputDir, outDir } = await makeTempRepo();
  const aTsx = '"use client";\nimport { Button } from "@base-ui/react/button";\n';
  const aCss = '.ga{}\n';
  const bTsx = '"use client";\nimport "./b.css";\n';
  const bCss = ".gb{}\n";
  await writeFile(join(srcDir, "a.tsx"), aTsx);
  await writeFile(join(srcDir, "a.css"), aCss);
  await writeFile(join(srcDir, "b.tsx"), bTsx);
  await writeFile(join(srcDir, "b.css"), bCss);
  const index = {
    $schema: "https://ui.shadcn.com/schema/registry.json",
    name: "ghost-ui",
    homepage: "http://localhost:3100",
    items: [
      {
        $schema: "https://ui.shadcn.com/schema/registry-item.json",
        name: "ghost-a",
        type: "registry:ui",
        title: "A",
        description: "A fixture.",
        dependencies: ["@base-ui/react@1.8.0"],
        files: [
          { path: "src/components/ui/a.tsx", type: "registry:component", target: "@ui/a.tsx", content: aTsx },
          { path: "src/components/ui/a.css", type: "registry:file", target: "@ui/a.css", content: aCss },
        ],
      },
      {
        $schema: "https://ui.shadcn.com/schema/registry-item.json",
        name: "ghost-b",
        type: "registry:block",
        title: "B",
        description: "B fixture.",
        dependencies: ["lucide-react@0.561.0"],
        registryDependencies: ["ghost-a"],
        files: [
          { path: "src/components/ui/b.tsx", type: "registry:component", target: "@ui/b.tsx", content: bTsx },
          { path: "src/components/ui/b.css", type: "registry:file", target: "@ui/b.css", content: bCss },
        ],
      },
    ],
  };
  const inputFile = join(inputDir, "registry.json");
  await writeFile(inputFile, `${JSON.stringify(index, null, 2)}\n`);

  const result = await buildRelease({
    origin: "https://example.com/",
    repoRoot,
    inputFile,
    outDir,
    allowedDepNames: ALLOWED,
  });
  assert.equal(result.origin, "https://example.com");
  assert.deepEqual(result.files, ["r/ghost-a.json", "r/ghost-b.json", "r/registry.json"]);

  const outIndex = JSON.parse(await readFile(join(outDir, "registry.json"), "utf8"));
  assert.equal(outIndex.homepage, "https://example.com");
  assert.equal(outIndex.items.length, 2);
  assert.deepEqual(outIndex.items[0].files, [
    { path: "src/components/ui/a.tsx", type: "registry:component", target: "@ui/a.tsx" },
    { path: "src/components/ui/a.css", type: "registry:file", target: "@ui/a.css" },
  ]);
  const outB = JSON.parse(await readFile(join(outDir, "ghost-b.json"), "utf8"));
  assert.deepEqual(outB.registryDependencies, ["https://example.com/r/ghost-a.json"]);
  const outA = JSON.parse(await readFile(join(outDir, "ghost-a.json"), "utf8"));
  assert.equal(outA.files[0].content, aTsx, "source content preserved byte-for-byte");
  assert.equal(outA.files[1].content, aCss);
});

test("release rejects broken import closure, cycles, and hosting dependencies", () => {
  const options = { allowedDepNames: ALLOWED };
  const missing = validIndex();
  missing.items[0].files[0].content = 'import "./missing.css";';
  assert.throws(() => validateRegistryIndex(missing, options), /Missing local import/);
  const undeclared = validIndex();
  undeclared.items[0].files[0].content = 'import "lucide-react";';
  assert.throws(() => validateRegistryIndex(undeclared, options), /Undeclared package/);
  const cycle = validIndex();
  cycle.items.push({ ...structuredClone(cycle.items[0]), name: "ghost-b", registryDependencies: ["ghost-a"] });
  cycle.items[0].registryDependencies = ["ghost-b"];
  assert.throws(() => validateRegistryIndex(cycle, options), /Cyclic/);
  assert.throws(() => validateDependencySpec("@cloudflare/kumo@2.13.2", new Set(["@cloudflare/kumo"])), /Forbidden dependency/);
});

test("release rejects expected output symlinks and linked output directories without writing their targets", async () => {
  for (const directoryLink of [false, true]) {
    const { repoRoot, srcDir, inputDir, outDir, tmp } = await makeTempRepo();
    const index = validIndex();
    for (const file of index.items[0].files) {
      const basename = file.path.split("/").at(-1);
      assert.ok(basename);
      await writeFile(join(srcDir, basename), file.content);
    }
    const inputFile = join(inputDir, "registry.json");
    await writeFile(inputFile, JSON.stringify(index));
    const protectedPath = join(tmp, "protected");
    if (directoryLink) {
      await mkdir(protectedPath);
      await mkdir(join(repoRoot, "dist/registry"), { recursive: true });
      await symlink(protectedPath, outDir);
    } else {
      await writeFile(protectedPath, "untouched");
      await mkdir(outDir, { recursive: true });
      await symlink(protectedPath, join(outDir, "ghost-a.json"));
    }
    await assert.rejects(buildRelease({ origin: "https://example.com", repoRoot, inputFile, outDir, allowedDepNames: ALLOWED }), /Symlink/);
    if (!directoryLink) assert.equal(await readFile(protectedPath, "utf8"), "untouched");
  }
});

test("buildRelease fails on stale content and on unexpected existing files without deleting", async () => {
  const { repoRoot, srcDir, inputDir, outDir } = await makeTempRepo();
  await writeFile(join(srcDir, "a.tsx"), "NEW");
  await writeFile(join(srcDir, "a.css"), ".ga{}\n");
  const index = {
    $schema: "https://ui.shadcn.com/schema/registry.json",
    name: "ghost-ui",
    homepage: "http://localhost:3100",
    items: [
      {
        $schema: "https://ui.shadcn.com/schema/registry-item.json",
        name: "ghost-a",
        type: "registry:ui",
        title: "A",
        description: "A fixture.",
        dependencies: ["@base-ui/react@1.8.0"],
        files: [
          { path: "src/components/ui/a.tsx", type: "registry:component", target: "@ui/a.tsx", content: "OLD" },
          { path: "src/components/ui/a.css", type: "registry:file", target: "@ui/a.css", content: ".ga{}\n" },
        ],
      },
    ],
  };
  const inputFile = join(inputDir, "registry.json");
  await writeFile(inputFile, `${JSON.stringify(index, null, 2)}\n`);
  await assert.rejects(
    buildRelease({ origin: "https://example.com", repoRoot, inputFile, outDir, allowedDepNames: ALLOWED }),
    /Stale generated content/,
  );

  await writeFile(join(srcDir, "a.tsx"), "OLD");
  await mkdir(outDir, { recursive: true });
  await writeFile(join(outDir, "preview.html"), "<html></html>");
  await assert.rejects(
    buildRelease({ origin: "https://example.com", repoRoot, inputFile, outDir, allowedDepNames: ALLOWED }),
    /unexpected existing files/,
  );
  const leftover = await stat(join(outDir, "preview.html"));
  assert.ok(leftover.isFile(), "release must never delete unexpected files");
});

test('adapter registry paths and model alias stay scoped to explicit pure utility owners', () => {
  const source = 'src/lib/chat-adapters/tanstack.ts';
  assert.equal(validateSourcePath(source), 'tanstack.ts');
  assert.equal(validateTarget('@lib/chat-adapters/tanstack.ts', 'tanstack.ts', source), '@lib/chat-adapters/tanstack.ts');
  assert.throws(() => validateSourcePath('src/lib/chat-adapters/private.ts'), /Foreign/);
  assert.throws(() => validateSourcePath('src/lib/chat-adapters/../tanstack.ts'), /Foreign/);
  assert.throws(() => validateTarget('@ui/tanstack.ts', 'tanstack.ts', source), /Foreign target/);
  assert.deepEqual(findForbiddenImports(['@/components/ui/chat-model'], {sourcePath: source}), []);
  assert.equal(findForbiddenImports(['@/components/ui/chat-model'], {sourcePath: 'src/components/ui/chat.tsx'}).length, 1);
  assert.equal(findForbiddenImports(['@/components/ui/private'], {sourcePath: source}).length, 1);
  assert.doesNotThrow(() => assertPureAdapterSource('import type { UIMessage } from "@tanstack/ai-client"; import { normalize } from "./shared";', source, ts));
  assert.doesNotThrow(() => assertPureAdapterSource('import { type UIMessage } from "@tanstack/ai-client";', source, ts));
  for (const content of ['import { Client } from "@tanstack/ai-client";', 'import "react";', 'export * from "@tanstack/ai-client";', 'const client = import("@tanstack/ai-client");', 'fetch("https://example.com");']) {
    assert.throws(() => assertPureAdapterSource(content, source, ts), /Runtime/);
  }
  assert.throws(() => assertPureAdapterSource('export {};', source), /parser required/);
});

test('pure adapter installs resolve model aliases and helpers inside their own declared closure', () => {
  const model: RegistryItem = {name:'chat-model',type:'registry:lib',title:'Chat model',description:'Pure canonical model types.',files:[{path:'src/components/ui/chat-model.ts',target:'@ui/chat-model.ts',type:'registry:component',content:'export type ChatPart = { type: string };'}]};
  const adapter: RegistryItem = {name:'chat-adapter-ai-sdk',type:'registry:lib',title:'AI SDK adapter',description:'Pure optional message normalization.',registryDependencies:['chat-model'],files:[
    {path:'src/lib/chat-adapters/ai-sdk.ts',target:'@lib/chat-adapters/ai-sdk.ts',type:'registry:lib',content:'import type { ChatPart } from "@/components/ui/chat-model"; export { normalize } from "./shared";'},
    {path:'src/lib/chat-adapters/shared.ts',target:'@lib/chat-adapters/shared.ts',type:'registry:lib',content:'export const normalize = () => [];'},
  ]};
  const index: RegistryIndex = {$schema:'https://ui.shadcn.com/schema/registry.json',name:'ghost-ui',homepage:'http://localhost:3100',items:[model,adapter]}, options={allowedDepNames:ALLOWED,ts};
  assert.doesNotThrow(() => validateRegistryIndex(index,options));
  const missingModel = structuredClone(index); missingModel.items[1].registryDependencies=[];
  assert.throws(() => validateRegistryIndex(missingModel,options), /Missing local import/);
  const wrongDirectory=structuredClone(index); wrongDirectory.items[1].files[1]={path:'src/components/ui/shared.ts',target:'@ui/shared.ts',type:'registry:component',content:'export const normalize = () => [];'};
  assert.throws(() => validateRegistryIndex(wrongDirectory,options), /Missing local import/);
  const runtime=structuredClone(index);runtime.items[1].files[0].content='import { UIMessage } from "@tanstack/ai-client";';
  assert.throws(() => validateRegistryIndex(runtime,options), /Runtime import/);
});

test('chat runtime registry owners allow only their declared paths and local contracts',()=>{
 for(const [file,target]of [['src/lib/chat-runtime.ts','@lib/chat-runtime.ts'],['src/lib/chat-runtime-react.tsx','@lib/chat-runtime-react.tsx']] as const){
  const basename = file.split('/').at(-1);
  assert.ok(basename);
  assert.equal(validateSourcePath(file),basename);
  assert.equal(validateTarget(target,basename,file),target);
 }
 assert.deepEqual(findForbiddenImports(['@/components/ui/chat-model'],{sourcePath:'src/lib/chat-runtime.ts'}),[]);
 assert.deepEqual(findForbiddenImports(['../chat-runtime'],{sourcePath:'src/lib/chat-adapters/shared.ts'}),[]);
 assert.ok(findForbiddenImports(['../private-engine'],{sourcePath:'src/lib/chat-runtime-react.tsx'}).length);
 assert.throws(()=>validateSourcePath('src/lib/chat-runtime-private.ts'),/Foreign/);
});
