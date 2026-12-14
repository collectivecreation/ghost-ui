import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, writeFile, rm } from "node:fs/promises";
import { join } from "node:path";
import os from "node:os";

import {
  checkReleaseAssets,
  extractImports,
  classifyBareSpecifier,
  classifyLocalTarget,
  checkAppBoundary,
  checkBuildAssetNames,
} from "../scripts/check-web-boundary.mts";

// Fixtures live in test-owned temporary directories under os.tmpdir() and are
// removed after each test. No user trees are created or deleted.
let repo: string | null;
let app: string;
type PackageFixture = { private?: boolean; scripts?: Record<string, string>; [key: string]: unknown };
type BoundaryResult = Awaited<ReturnType<typeof checkAppBoundary>>;
type BoundaryViolation = BoundaryResult["violations"][number];
type ReleaseViolations = Awaited<ReturnType<typeof checkReleaseAssets>>;
type ReleaseViolation = ReleaseViolations[number];
type TsConfigFixture = { compilerOptions?: { baseUrl?: string; paths?: Record<string, string | string[]> } };
type WriteStagedOptions = { homepage?: string; extra?: Record<string, string>; omit?: string[]; production?: boolean };


function fixtureRoot(): string {
  assert.ok(repo, "the isolated boundary fixture must be initialized");
  return repo;
}

async function write(rel: string, content = "") {
  const full = join(fixtureRoot(), rel);
  await mkdir(join(full, ".."), { recursive: true });
  await writeFile(full, content);
  return full;
}

async function makeRepo({ pkg = { private: true }, tsconfig = null }: { pkg?: PackageFixture; tsconfig?: TsConfigFixture | null } = {}) {
  repo = await mkdtemp(join(os.tmpdir(), "web-boundary-"));
  app = join(fixtureRoot(), "apps/web");
  // Fixtures model a cut-over repo: production build/deploy scripts plus the
  // production Worker config, so the deploy-config guard passes by default
  // and each test isolates exactly one violation family.
  const scripts = {
    build: "npm run web:verify",
    deploy: "npm run build && wrangler deploy --config apps/web/wrangler.jsonc",
  };
  await write("package.json", JSON.stringify({ scripts, ...pkg }));
  await write(
    "apps/web/wrangler.jsonc",
    JSON.stringify({
      name: "ghost-ui-web",
      main: "./src/worker.ts",
      assets: { directory: "./dist/client" },
    }),
  );
  if (tsconfig) await write("apps/web/tsconfig.json", JSON.stringify(tsconfig));
}

beforeEach(async () => {
  repo = null;
});

afterEach(async () => {
  if (repo) await rm(repo, { recursive: true, force: true });
  repo = null;
});

function reasons(result: { violations: BoundaryViolation[] | ReleaseViolation[] }): (string | null)[] {
  return result.violations.map((v) => v.reason).sort();
}

describe("extractImports", () => {
  it("ignores comments and string literals mentioning docs/routes", () => {
    const specs = extractImports(
      `// see docs for route handling\nimport { x } from "react";\nconst s = "documentation routes";\n/* import "design/ghost-ui/x" */\n`,
      { filename: "a.tsx" },
    );
    assert.deepEqual(specs, ["react"]);
  });

  it("captures literal dynamic imports and require", async () => {
    const specs = extractImports(
      `const a = await import("./lazy");\nconst b = require("@base-ui/react");\n`,
      { filename: "a.ts" },
    );
    assert.deepEqual(specs, ["./lazy", "@base-ui/react"]);
  });

  it("does not resolve computed dynamic imports (documented limitation)", () => {
    const specs = extractImports(`const a = await import(name);`, {
      filename: "a.ts",
    });
    assert.deepEqual(specs, []);
  });

  it("parses CSS @import", () => {
    const specs = extractImports(`@import "./tokens.css";\n`, {
      filename: "a.css",
    });
    assert.deepEqual(specs, ["./tokens.css"]);
  });
});

describe("classifyBareSpecifier", () => {
  it("rejects Agentation, Kumo, wrangler packages", () => {
    assert.equal(classifyBareSpecifier("agentation"), "forbidden:agentation");
    assert.equal(
      classifyBareSpecifier("@cloudflare/kumo/styles/tailwind"),
      "forbidden:@cloudflare/kumo",
    );
    assert.equal(classifyBareSpecifier("wrangler"), "forbidden:wrangler");
  });

  it("allows legitimate Cloudflare and framework packages", () => {
    assert.equal(classifyBareSpecifier("@cloudflare/vite-plugin"), null);
    assert.equal(classifyBareSpecifier("@tanstack/react-router"), null);
    assert.equal(classifyBareSpecifier("react"), null);
  });
});

describe("classifyLocalTarget", () => {
  it("rejects studio, legacy app, legacy components, private notes", () => {
    assert.equal(classifyLocalTarget("design/ghost-ui/entry.tsx"), "studio-design");
    assert.equal(classifyLocalTarget("design-system/x.css"), "studio-design");
    assert.equal(classifyLocalTarget("src/routes/index.tsx"), "legacy-app");
    assert.equal(classifyLocalTarget("src/styles.css"), "legacy-app");
    assert.equal(classifyLocalTarget("src/components/kumo/x.tsx"), "legacy-component");
    assert.equal(classifyLocalTarget("src/components/docs/x.tsx"), "legacy-component");
    assert.equal(classifyLocalTarget("src/lib/catalog.ts"), "legacy-app");
    assert.equal(classifyLocalTarget(".agents/notes.md"), "private-note");
    assert.equal(classifyLocalTarget("apps/web/src/demos/ui-code/notes.txt"), "private-note");
    assert.equal(classifyLocalTarget("apps/web/src/demos/ui-code/private/example.jsx.txt"), "private-note");
    assert.equal(classifyLocalTarget("apps/web/src/demos/ui-code/chart/line.jsx.txt"), null);
  });

  it("allows shared ui source, token truth, utils, and app-local paths", () => {
    assert.equal(classifyLocalTarget("src/components/ui/components.tsx"), null);
    assert.equal(classifyLocalTarget("src/components/ui/button.tsx"), null);
    assert.equal(classifyLocalTarget("src/components/ui/banner.tsx"), null);
    assert.equal(classifyLocalTarget("src/components/ui/banner.css"), null);
    assert.equal(classifyLocalTarget("design-system/tokens.css"), null);
    assert.equal(classifyLocalTarget("design-system/typeset.css"), null);
    assert.equal(classifyLocalTarget("src/lib/utils.ts"), null);
    for (const name of ["ai-sdk", "tanstack", "shared"]) {
      assert.equal(classifyLocalTarget(`src/lib/chat-adapters/${name}`), null);
      assert.equal(classifyLocalTarget(`src/lib/chat-adapters/${name}.ts`), null);
    }
    assert.equal(classifyLocalTarget("src/lib/chat-adapters/network.ts"), "legacy-app");
    assert.equal(classifyLocalTarget("src/lib/chat-adapters/ai-sdk.ts.bak"), "legacy-app");
    for (const name of ["chat-runtime", "chat-runtime.ts", "chat-runtime-react", "chat-runtime-react.tsx"]) {
      assert.equal(classifyLocalTarget(`src/lib/${name}`), null);
    }
    assert.equal(classifyLocalTarget("src/lib/chat-runtime-private.ts"), "legacy-app");
    assert.equal(classifyLocalTarget("src/lib/chat-runtime-react.tsx.bak"), "legacy-app");
    for (const suffix of ["", "-accent", "-adapters", "-data", "-defaults"]) {
      assert.equal(classifyLocalTarget(`src/lib/emoji-icon-picker${suffix}.ts`), null);
    }
    assert.equal(classifyLocalTarget("src/lib/emoji-icon-picker-private.ts"), "legacy-app");
    assert.equal(classifyLocalTarget("src/lib/emoji-icon-picker.ts.bak"), "legacy-app");
    assert.equal(classifyLocalTarget("apps/web/src/routes/index.tsx"), null);
  });

  it("keeps every other design-system path rejected", () => {
    assert.equal(classifyLocalTarget("design-system/catalog.json"), "studio-design");
    assert.equal(classifyLocalTarget("design-system/upstream/kumo/ai/component-registry.json"), "studio-design");
    assert.equal(classifyLocalTarget("design-system/tokens.css.bak"), "studio-design");
  });

  it("does not reject paths merely containing docs/route substrings", () => {
    assert.equal(classifyLocalTarget("apps/web/src/route-map.ts"), null);
    assert.equal(classifyLocalTarget("apps/web/src/docs-panel.tsx"), null);
  });
});

describe("checkAppBoundary fixtures", () => {
  it("passes a clean app (positive fixture)", async () => {
    await makeRepo();
    await write("apps/web/src/app.tsx", `import { Button } from "react";\nimport { x } from "./local";\n`);
    await write("apps/web/src/local.ts", `export const x = 1;\n`);
    await write("src/components/ui/ok.tsx", `export const ok = 1;\n`);
    const result = await checkAppBoundary({ repoRoot: fixtureRoot() });
    assert.deepEqual(result.violations, []);
    assert.equal(result.filesChecked, 2);
  });

  it("flags a studio HTML/demo import", async () => {
    await makeRepo();
    await write(
      "apps/web/src/app.tsx",
      `import { demo } from "../../../design/ghost-ui/conversation-demos";\n`,
    );
    const result = await checkAppBoundary({ repoRoot: fixtureRoot() });
    assert.deepEqual(reasons(result), ["studio-design"]);
  });

  it("flags Agentation and Kumo bare imports", async () => {
    await makeRepo();
    await write(
      "apps/web/src/app.tsx",
      `import "agentation";\nimport "@cloudflare/kumo/styles/tailwind";\nimport { plugin } from "@cloudflare/vite-plugin";\n`,
    );
    const result = await checkAppBoundary({ repoRoot: fixtureRoot() });
    assert.deepEqual(reasons(result), [
      "forbidden:@cloudflare/kumo",
      "forbidden:agentation",
    ]);
  });

  it("rejects retired Agentation even behind a DEV guard", async () => {
    await makeRepo();
    await write(
      "apps/web/src/routes/design.route.tsx",
      `import { lazy } from "react";\nconst Agentation = import.meta.env.DEV ? lazy(() => import("agentation")) : null;\nconsole.log(Agentation);\n`,
    );
    const result = await checkAppBoundary({ repoRoot: fixtureRoot() });
    assert.deepEqual(reasons(result), ["forbidden:agentation"]);
  });

  it("still flags unguarded Agentation inside design routes", async () => {
    await makeRepo();
    await write(
      "apps/web/src/routes/design.route.tsx",
      `import { Agentation } from "agentation";\nconsole.log(Agentation);\n`,
    );
    const result = await checkAppBoundary({ repoRoot: fixtureRoot() });
    assert.deepEqual(reasons(result), ["forbidden:agentation"]);
  });

  it("flags legacy src/routes imports including alias resolution", async () => {    await makeRepo({
      tsconfig: { compilerOptions: { baseUrl: ".", paths: { "@/*": ["../../src/*"] } } },
    });
    await write(
      "apps/web/src/app.tsx",
      `import { old } from "../../../src/routes/index";\nimport { older } from "@/routes/other";\n`,
    );
    await write("src/routes/index.tsx", `export const old = 1;\n`);
    await write("src/routes/other.tsx", `export const older = 1;\n`);
    const result = await checkAppBoundary({ repoRoot: fixtureRoot() });
    assert.deepEqual(reasons(result), ["legacy-app", "legacy-app"]);
  });

  it("flags transitive leaks through an allowed entry", async () => {
    await makeRepo();
    await write("apps/web/src/a.tsx", `import "./b";\nexport const a = 1;\n`);
    await write(
      "apps/web/src/b.ts",
      `import { k } from "../../../src/components/kumo/k";\nexport const b = k;\n`,
    );
    await write("src/components/kumo/k.ts", `export const k = 1;\n`);
    const result = await checkAppBoundary({ repoRoot: fixtureRoot() });
    assert.equal(result.violations.length, 1);
    assert.equal(result.violations[0].reason, "legacy-component");
    assert.ok(
      (result.violations[0].via ?? []).join(" ").includes("a.tsx"),
      "violation records the import chain",
    );
  });

  it("flags literal dynamic imports of studio modules", async () => {
    await makeRepo();
    await write(
      "apps/web/src/app.tsx",
      `const m = await import("../../../design/ghost-ui/manifest");\nconsole.log(m);\n`,
    );
    const result = await checkAppBoundary({ repoRoot: fixtureRoot() });
    assert.deepEqual(reasons(result), ["studio-design"]);
  });

  it("flags unsafe copied public assets", async () => {
    await makeRepo();
    await write("apps/web/src/app.tsx", `export const a = 1;\n`);
    await write("apps/web/public/gallery.html", `<html></html>`);
    await write("apps/web/public/kumo-logo.png", `fake`);
    const result = await checkAppBoundary({ repoRoot: fixtureRoot() });
    assert.deepEqual(reasons(result), [
      "forbidden:kumo-path",
      "studio-asset-html",
    ]);
  });

  it("allows only the named authored public source documents", async () => {
    await makeRepo();
    await write("apps/web/src/app.tsx", `export const a = 1;\n`);
    await write("apps/web/public/examples/receipt-policy.html", "<main>Receipt policy</main>");
    await write("apps/web/public/examples/refund-terms.html", "<main>Refund terms</main>");
    await write("apps/web/public/examples/mobile-rollout-plan.html", "<main>Rollout plan</main>");
    await write("apps/web/public/examples/staging-support-sla.html", "<main>Support SLA</main>");
    await write("apps/web/public/examples/private-notes.html", "<main>Private</main>");
    await write("apps/web/public/design/receipt-policy.html", "<main>Studio</main>");
    const result = await checkAppBoundary({ repoRoot: fixtureRoot() });
    assert.deepEqual(result.violations.map(({ file, reason }) => ({ file, reason })), [
      { file: "apps/web/public/design/receipt-policy.html", reason: "studio-asset-html" },
      { file: "apps/web/public/examples/private-notes.html", reason: "studio-asset-html" },
    ]);
  });

  it("resolves raw alias imports and still follows public recipe imports into private files", async () => {
    await makeRepo({tsconfig: {compilerOptions: {baseUrl: ".", paths: {"@/*": ["../../src/*"]}}}});
    await write("src/components/ui/example.css", ".example { color: red; }");
    await write("apps/web/src/app.tsx", 'import css from "@/components/ui/example.css?raw"; export {css};');
    assert.deepEqual((await checkAppBoundary({repoRoot: fixtureRoot()})).violations, []);
    await write("apps/web/src/app.tsx", 'import source from "./demos/ui-code/example.jsx.txt?raw"; export {source};');
    await write("apps/web/src/demos/ui-code/example.jsx.txt", 'import secret from "../../../../../.agents/notes.md"; export default secret;');
    await write(".agents/notes.md", "Private notes");
    assert.ok(reasons(await checkAppBoundary({repoRoot: fixtureRoot()})).includes("private-note"));
  });

  it("allows public skill/credit text only at its exact output path with matching canonical bytes", async () => {
    await makeRepo();
    const fontLicense = "fonts/typeset/dm-sans-LICENSE.txt";
    const audioCredits = "audio/README.txt";
    for (const name of ["skill.md", "writing-skill.md", "ghost-ui-skill.md", "examples/item/README.txt", "licenses/lobe-icons.txt", "brand/downloads/LICENSE.txt", "brand/downloads/FONT-LICENSE.txt", "brand/downloads/brand-guide.md", "brand/pages/assets.md", "brand/pages/characters.md", "brand/pages/guidelines.md", audioCredits, fontLicense, "fonts/typeset/inter-LICENSE.txt", "fonts/typeset/plus-jakarta-sans-LICENSE.txt"]) {
      await write("apps/web/public/" + name, "Authored public content\n");
      await write("apps/web/dist/client/" + name, "Authored public content\n");
    }
    assert.deepEqual((await checkAppBoundary({ repoRoot: fixtureRoot() })).violations, []);
    await write("apps/web/public/fonts/typeset/private-notes.txt", "Private");
    assert.deepEqual((await checkAppBoundary({ repoRoot: fixtureRoot() })).violations.map(({ file, reason }) => ({ file, reason })), [
      { file: "apps/web/public/fonts/typeset/private-notes.txt", reason: "private-note" },
    ]);
    await write("apps/web/dist/client/private-notes.txt", "Private");
    assert.deepEqual((await checkBuildAssetNames(join(app, "dist"), fixtureRoot())).map(v => v.file), ["apps/web/dist/client/private-notes.txt"]);
    await write("apps/web/dist/client/skill.md", "Different bytes");
    await write("apps/web/dist/client/brand/downloads/LICENSE.txt", "Different bytes");
    await write("apps/web/dist/client/" + audioCredits, "Different bytes");
    await write("apps/web/dist/client/" + fontLicense, "Different bytes");
    await write("apps/web/dist/server/" + fontLicense, "Authored public content\n");
    await write("apps/web/dist/client/brand/downloads/private-notes.md", "Authored public content\n");
    const violations = await checkBuildAssetNames(join(app, "dist"), fixtureRoot());
    assert.ok(violations.some(v => v.file.endsWith("client/skill.md") && v.reason === "private-note"));
    assert.ok(violations.some(v => v.file.endsWith("brand/downloads/LICENSE.txt") && v.reason === "private-note"));
    assert.ok(violations.some(v => v.file.endsWith("client/" + audioCredits) && v.reason === "private-note"));
    assert.ok(violations.some(v => v.file.endsWith("brand/downloads/private-notes.md") && v.reason === "private-note"));
    assert.ok(violations.some(v => v.file.endsWith("client/" + fontLicense) && v.reason === "private-note"));
    assert.ok(violations.some(v => v.file.endsWith("server/" + fontLicense) && v.reason === "private-note"));
  });

  it("walks public chat-runtime imports and still rejects a transitive studio dependency", async () => {
    await makeRepo();
    await write("apps/web/src/app.tsx", 'import { value } from "../../../src/lib/chat-runtime-react"; console.log(value);');
    await write("src/lib/chat-runtime-react.tsx", 'export const value = {};');
    assert.deepEqual(reasons(await checkAppBoundary({ repoRoot: fixtureRoot() })), []);
    await write("design/private.ts", 'export const value = {};');
    await write("src/lib/chat-runtime-react.tsx", 'export { value } from "../../design/private";');
    assert.ok(reasons(await checkAppBoundary({ repoRoot: fixtureRoot() })).includes("studio-design"));
  });

  it("flags unresolved local imports fail-closed", async () => {
    await makeRepo();
    await write("apps/web/src/app.tsx", `import { x } from "./missing";\nconsole.log(x);\n`);
    const result = await checkAppBoundary({ repoRoot: fixtureRoot() });
    assert.deepEqual(reasons(result), ["unresolved-local-import"]);
  });

  it("allows node builtins and the generated router tree", async () => {
    await makeRepo();
    await write(
      "apps/web/vite.config.ts",
      `import { fileURLToPath } from "node:url";\nimport { resolve } from "node:path";\nconsole.log(fileURLToPath, resolve);\n`,
    );
    await write(
      "apps/web/src/router.tsx",
      `import { routeTree } from "./routeTree.gen";\nconsole.log(routeTree);\n`,
    );
    const result = await checkAppBoundary({ repoRoot: fixtureRoot() });
    assert.deepEqual(result.violations, []);
  });

  it("flags symlink escapes into forbidden roots", async () => {
    await makeRepo();
    const { symlink } = await import("node:fs/promises");
    await write("src/routes/secret.tsx", `export const s = 1;\n`);
    await write("apps/web/src/app.tsx", `import { s } from "./linked";\nconsole.log(s);\n`);
    await symlink(join(fixtureRoot(), "src/routes/secret.tsx"), join(fixtureRoot(), "apps/web/src/linked.tsx"));
    const result = await checkAppBoundary({ repoRoot: fixtureRoot() });
    assert.deepEqual(reasons(result), ["symlink-escape"]);
  });

  it("allows symlinks into shared ghost source", async () => {
    await makeRepo();
    const { symlink } = await import("node:fs/promises");
    await write("src/components/ui/shared.ts", `export const s = 1;\n`);
    await write("apps/web/src/app.tsx", `import { s } from "./linked";\nconsole.log(s);\n`);
    await symlink(join(fixtureRoot(), "src/components/ui/shared.ts"), join(fixtureRoot(), "apps/web/src/linked.ts"));
    const result = await checkAppBoundary({ repoRoot: fixtureRoot() });
    assert.deepEqual(result.violations, []);
  });

  it("flags a missing app dir", async () => {
    await makeRepo();
    // makeRepo writes the compliant deploy config; remove the whole app dir
    // so this fixture isolates the missing-dir case.
    await rm(join(fixtureRoot(), "apps/web"), { recursive: true, force: true });
    const result = await checkAppBoundary({ repoRoot: fixtureRoot() });
    assert.deepEqual(reasons(result), ["missing-app-dir"]);
  });

  it("fails closed on a missing build output when requested", async () => {
    await makeRepo();
    await write("apps/web/src/app.tsx", `export const a = 1;\n`);
    const result = await checkAppBoundary({ repoRoot: fixtureRoot(), checkBuild: true });
    assert.deepEqual(reasons(result), ["missing-build-output"]);
  });

  it("passes an SSR build output without any dist/index.html", async () => {
    await makeRepo();
    await write("apps/web/src/app.tsx", `export const a = 1;\n`);
    await write("apps/web/dist/server/index.js", `export default {};\n`);
    await write("apps/web/dist/client/assets/app-abc123.js", `console.log(1);\n`);
    await write("apps/web/dist/client/assets/app-abc123.css", `.a{color:red}\n`);
    const result = await checkAppBoundary({ repoRoot: fixtureRoot(), checkBuild: true });
    assert.deepEqual(result.violations, []);
  });

  it("fails a server dir without a worker bundle", async () => {
    await makeRepo();
    await write("apps/web/src/app.tsx", `export const a = 1;\n`);
    await write("apps/web/dist/server/assets/chunk.js", `console.log(1);\n`);
    await write("apps/web/dist/client/assets/app-abc123.js", `console.log(1);\n`);
    await write("apps/web/dist/client/assets/app-abc123.css", `.a{color:red}\n`);
    const result = await checkAppBoundary({ repoRoot: fixtureRoot(), checkBuild: true });
    assert.deepEqual(reasons(result), ["missing-server-bundle"]);
  });

  it("fails client output without hashed js/css", async () => {
    await makeRepo();
    await write("apps/web/src/app.tsx", `export const a = 1;\n`);
    await write("apps/web/dist/server/index.js", `export default {};\n`);
    await write("apps/web/dist/client/assets/logo.png", `fake`);
    const result = await checkAppBoundary({ repoRoot: fixtureRoot(), checkBuild: true });
    assert.deepEqual(reasons(result), ["missing-client-css", "missing-client-js"]);
  });

  it("fails a build root without client/server dirs", async () => {
    await makeRepo();
    await write("apps/web/src/app.tsx", `export const a = 1;\n`);
    await write("apps/web/dist/index.html", `<html></html>`);
    const result = await checkAppBoundary({ repoRoot: fixtureRoot(), checkBuild: true });
    assert.deepEqual(reasons(result), ["missing-ssr-output-dirs"]);
  });

  it("flags studio artboard names leaked into build output", async () => {
    await makeRepo();
    await write("apps/web/src/app.tsx", `export const a = 1;\n`);
    await write("apps/web/dist/server/index.js", `export default {};\n`);
    await write("apps/web/dist/client/assets/app-abc123.js", `console.log(1);\n`);
    await write("apps/web/dist/client/assets/app-abc123.css", `.a{color:red}\n`);
    await write("design/ghost-ui/button--base--default.html", `<html></html>`);
    await write("apps/web/dist/client/button--base--default.html", `<html></html>`);
    const result = await checkAppBoundary({ repoRoot: fixtureRoot(), checkBuild: true });
    assert.deepEqual(reasons(result), ["studio-artboard-in-output"]);
  });

  it("flags a non-private root package", async () => {
    await makeRepo({ pkg: { private: false } });
    await write("apps/web/src/app.tsx", `export const a = 1;\n`);
    const result = await checkAppBoundary({ repoRoot: fixtureRoot() });
    assert.deepEqual(reasons(result), ["root-not-private"]);
  });
});

describe("checkReleaseAssets fixtures", () => {
  async function writeStaged({ homepage = "https://example.com", extra = {}, omit = [], production = false }: WriteStagedOptions = {}) {
    const items = [{ name: "ghost-a", registryDependencies: [`${homepage}/r/ui-b.json`] }, { name: "ghost-b" }];
    await write(
      "apps/web/public/r/registry.json",
      JSON.stringify({ $schema: "https://ui.shadcn.com/schema/registry.json", name: "ghost-ui", homepage, items }),
    );
    for (const item of items) {
      await write(
        `apps/web/public/r/${item.name}.json`,
        JSON.stringify({ $schema: "https://ui.shadcn.com/schema/registry-item.json", name: item.name, ...(item.registryDependencies ? { registryDependencies: item.registryDependencies } : {}) }),
      );
    }
    for (const [name, content] of Object.entries(extra)) await write(`apps/web/public/r/${name}`, content);
    const { rm } = await import("node:fs/promises");
    for (const name of omit) await rm(join(fixtureRoot(), `apps/web/public/r/${name}`), { force: true });
    return checkReleaseAssets({ repoRoot: fixtureRoot(), appDir: join(fixtureRoot(), "apps/web"), production });
  }

  it("passes an exact staged set sharing one origin", async () => {
    await makeRepo();
    await write("apps/web/src/app.tsx", `export const a = 1;\n`);
    assert.deepEqual(await writeStaged(), []);
    assert.deepEqual(await writeStaged({ production: true }), []);
  });

  it("stays out of the default boundary so normal development is unblocked", async () => {
    await makeRepo();
    await write("apps/web/src/app.tsx", `export const a = 1;\n`);
    const result = await checkAppBoundary({ repoRoot: fixtureRoot() });
    assert.deepEqual(result.violations, [], "no public/r is required for ordinary development");
  });

  it("fails closed when staged assets are absent", async () => {
    await makeRepo();
    assert.deepEqual((await checkReleaseAssets({ repoRoot: fixtureRoot(), appDir: join(fixtureRoot(), "apps/web") })).map((v) => v.reason), [
      "missing-release-assets",
    ]);
  });

  it("flags unexpected, missing, unparseable, and mismatched staged files", async () => {
    const fresh = async () => {
      if (repo) await rm(repo, { recursive: true, force: true });
      await makeRepo();
    };
    await fresh();
    assert.deepEqual((await writeStaged({ extra: { "preview.html": "<html></html>" } })).map((v) => v.reason), [
      "unexpected-release-file",
    ]);
    await fresh();
    assert.deepEqual((await writeStaged({ omit: ["ghost-b.json"] })).map((v) => v.reason), ["missing-release-file"]);
    await fresh();
    assert.deepEqual((await writeStaged({ extra: { "ghost-b.json": "not json{" } })).map((v) => v.reason), [
      "invalid-release-json",
    ]);
    await fresh();
    const violations = await writeStaged({ extra: { "ghost-b.json": JSON.stringify({ name: "ghost-typo" }) } });
    assert.deepEqual(violations.map((v) => v.reason), ["release-name-mismatch"]);
  });

  it("flags foreign origins, and loopback origins only in production mode", async () => {
    const fresh = async () => {
      if (repo) await rm(repo, { recursive: true, force: true });
      await makeRepo();
    };
    await fresh();
    const foreign = await writeStaged({ homepage: "https://example.com", extra: {} });
    assert.deepEqual(foreign, []);
    await fresh();
    const mixed = await (async () => {
      await write(
        "apps/web/public/r/registry.json",
        JSON.stringify({ $schema: "s", name: "ghost-ui", homepage: "https://example.com", items: [{ name: "ghost-a" }] }),
      );
      await write(
        "apps/web/public/r/ghost-a.json",
        JSON.stringify({ name: "ghost-a", registryDependencies: ["https://other.dev/r/ghost-a.json"] }),
      );
      return checkReleaseAssets({ repoRoot: fixtureRoot(), appDir: join(fixtureRoot(), "apps/web") });
    })();
    assert.deepEqual(mixed.map((v) => v.reason), ["release-origin-mismatch"]);
    await fresh();
    await write(
      "apps/web/public/r/registry.json",
      JSON.stringify({ $schema: "s", name: "ghost-ui", homepage: "http://localhost:3100", items: [{ name: "ghost-a" }] }),
    );
    await write("apps/web/public/r/ghost-a.json", JSON.stringify({ name: "ghost-a" }));
    const localAllowed = await checkReleaseAssets({ repoRoot: fixtureRoot(), appDir: join(fixtureRoot(), "apps/web") });
    assert.deepEqual(localAllowed, [], "loopback verifies in non-production mode");
    const localBlocked = await checkReleaseAssets({ repoRoot: fixtureRoot(), appDir: join(fixtureRoot(), "apps/web"), production: true });
    assert.deepEqual(localBlocked.map((v) => v.reason), ["release-localhost-origin"]);
  });
});

describe("build release gate (G3a deploy-gate)", () => {
  async function writeBuildOutput() {
    await write("apps/web/src/app.tsx", `export const a = 1;\n`);
    await write("apps/web/dist/server/index.js", `export default {};\n`);
    await write("apps/web/dist/client/assets/app-abc123.js", `console.log(1);\n`);
    await write("apps/web/dist/client/assets/app-abc123.css", `.a{color:red}\n`);
  }

  async function writeStagedPublic(homepage: string) {
    const items = [{ name: "ghost-a" }];
    await write(
      "apps/web/public/r/registry.json",
      JSON.stringify({ $schema: "https://ui.shadcn.com/schema/registry.json", name: "ghost-ui", homepage, items }),
    );
    for (const item of items) {
      await write(
        `apps/web/public/r/${item.name}.json`,
        JSON.stringify({ $schema: "https://ui.shadcn.com/schema/registry-item.json", name: item.name }),
      );
    }
  }

  it("fails the build gate when localhost-staged release exists", async () => {
    await makeRepo();
    await writeBuildOutput();
    await writeStagedPublic("http://localhost:3100");
    const result = await checkAppBoundary({ repoRoot: fixtureRoot(), checkBuild: true });
    assert.ok(
      result.violations.some((v) => v.reason === "release-localhost-origin"),
      `expected release-localhost-origin, got ${JSON.stringify(result.violations)}`,
    );
  });

  it("passes the build gate when production-staged release exists", async () => {
    await makeRepo();
    await writeBuildOutput();
    await writeStagedPublic("https://example.com");
    const result = await checkAppBoundary({ repoRoot: fixtureRoot(), checkBuild: true });
    assert.deepEqual(result.violations, []);
  });

  it("passes the build gate when release dirs are absent", async () => {
    await makeRepo();
    await writeBuildOutput();
    const result = await checkAppBoundary({ repoRoot: fixtureRoot(), checkBuild: true });
    assert.deepEqual(result.violations, []);
  });

  it("fails the build gate when emitted localhost registry exists", async () => {
    await makeRepo();
    await writeBuildOutput();
    await write(
      "apps/web/dist/client/r/registry.json",
      JSON.stringify({ homepage: "http://localhost:3100", items: [] }),
    );
    const result = await checkAppBoundary({ repoRoot: fixtureRoot(), checkBuild: true });
    assert.ok(
      result.violations.some((v) => v.reason === "release-localhost-origin"),
      `expected emitted release-localhost-origin, got ${JSON.stringify(result.violations)}`,
    );
  });

  it("leaves the default dev boundary unblocked with localhost-staged", async () => {
    await makeRepo();
    await write("apps/web/src/app.tsx", `export const a = 1;\n`);
    await writeStagedPublic("http://localhost:3100");
    const result = await checkAppBoundary({ repoRoot: fixtureRoot() });
    assert.deepEqual(result.violations, []);
  });

  it("accepts deploy via the generated no-bundle dist config (same production app)", async () => {
    await makeRepo();
    await writeBuildOutput();
    await writeStagedPublic("https://example.com");
    await write(
      "package.json",
      JSON.stringify({
        scripts: {
          build: "npm run web:verify",
          deploy: "npm run build && wrangler deploy --config apps/web/dist/server/wrangler.json",
        },
        private: true,
      }),
    );
    const result = await checkAppBoundary({ repoRoot: fixtureRoot(), checkBuild: true });
    assert.deepEqual(result.violations, []);
  });
});

it("keeps the thumbnail-states preview gated out of production", async () => {
  const source = await readFile(
    new URL("../apps/web/src/routes/design.thumbnail-states.tsx", import.meta.url),
    "utf8",
  );
  assert.match(source, /beforeLoad:[\s\S]*?import\.meta\.env\.PROD[\s\S]*?throw notFound\(\)/);
});

it("keeps the thumbnail-states preview out of published discovery surfaces", async () => {
  const discoveryFiles = [
    "../apps/web/src/lib/public-pages.ts",
    "../apps/web/src/routes/sitemap[.]xml.ts",
    "../apps/web/src/routes/llms[.]txt.ts",
    "../apps/web/public/robots.txt",
    "../scripts/build-doc-search.mts",
  ];
  for (const file of discoveryFiles) {
    const source = await readFile(new URL(file, import.meta.url), "utf8");
    assert.doesNotMatch(source, /thumbnail-states/, file);
  }
});
