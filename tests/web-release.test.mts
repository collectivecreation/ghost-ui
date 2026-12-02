import test from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtemp, mkdir, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";

import {
  assertDeployableOrigin,
  assertOriginForMode,
  collectUrls,
  prepareWebRelease,
  validateEmittedArtifact,
} from "../scripts/prepare-web-release.mts";
import { checkAppBoundary } from "../scripts/check-web-boundary.mts";

const execFileAsync = promisify(execFile);

const ALLOWED = new Set(["@base-ui/react", "lucide-react", "react"]);
const A_TSX = '"use client";\nimport { Button } from "@base-ui/react/button";\n';
const A_CSS = ".ga{}\n";
type FixtureWrite = (rel: string, content: string) => Promise<void>;

async function makeRepo() {
  const repoRoot = await realpath(await mkdtemp(join(tmpdir(), "web-release-")));
  const write: FixtureWrite = async (rel, content) => {
    const full = join(repoRoot, rel);
    await mkdir(join(full, ".."), { recursive: true });
    await writeFile(full, content);
  };
  await write("src/components/ui/a.tsx", A_TSX);
  await write("src/components/ui/a.css", A_CSS);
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
          { path: "src/components/ui/a.tsx", type: "registry:component", target: "@ui/a.tsx", content: A_TSX },
          { path: "src/components/ui/a.css", type: "registry:file", target: "@ui/a.css", content: A_CSS },
        ],
      },
    ],
  };
  await write("design/ghost-ui/public/r/registry.json", `${JSON.stringify(index, null, 2)}\n`);
  await write("apps/web/src/app.tsx", "export const a = 1;\n");
  return { repoRoot, write };
}

test("production origin requires explicit https on a public-looking host", () => {
  assert.equal(assertDeployableOrigin("https://example.com"), "https://example.com");
  assert.equal(assertDeployableOrigin("https://example.com/"), "https://example.com");
  assert.equal(assertDeployableOrigin("https://registry.ghost-ui.dev"), "https://registry.ghost-ui.dev");
  assert.throws(() => assertDeployableOrigin(undefined), /required/);
  assert.throws(() => assertDeployableOrigin(""), /required/);
  assert.throws(() => assertDeployableOrigin("http://localhost:3100"), /https/);
  assert.throws(() => assertDeployableOrigin("http://example.com/"), /https|localhost|only allowed/);
  assert.throws(() => assertDeployableOrigin("https://user:x@example.com/"), /credentials/);
  assert.throws(() => assertDeployableOrigin("https://example.com/?x=1"), /query/);
  assert.throws(() => assertDeployableOrigin("https://example.com/#f"), /hash/);
  assert.throws(() => assertDeployableOrigin("https://example.com/r"), /path/);
  assert.throws(() => assertDeployableOrigin("https://10.0.0.5/"), /private/);
  assert.throws(() => assertDeployableOrigin("https://192.168.1.10/"), /private/);
  assert.throws(() => assertDeployableOrigin("https://intranet/"), /dotted/);
});

test("local mode explicitly allows loopback without weakening production", () => {
  assert.equal(assertOriginForMode("http://localhost:3100", "local"), "http://localhost:3100");
  assert.equal(assertOriginForMode("http://127.0.0.1:3000/", "local"), "http://127.0.0.1:3000");
  assert.equal(assertOriginForMode("http://[::1]:3100/", "local"), "http://[::1]:3100");
  assert.equal(assertOriginForMode("https://example.com", "production"), "https://example.com");
  assert.throws(() => assertOriginForMode("http://localhost:3100", "production"), /https/);
  assert.throws(() => assertOriginForMode("https://example.com", "bogus"), /Invalid --mode/);
});

test("emitted-artifact validation pins a single origin and no production loopback", () => {
  const docs = new Map([
    ["r/registry.json", { homepage: "https://example.com", items: [] }],
    ["r/ghost-a.json", { name: "ghost-a", registryDependencies: ["https://example.com/r/ui-b.json"] }],
  ]);
  assert.equal(validateEmittedArtifact(docs, { origin: "https://example.com", mode: "production" }), true);
  const badHome = new Map([["r/registry.json", { homepage: "http://localhost:3100", items: [] }]]);
  assert.throws(
    () => validateEmittedArtifact(badHome, { origin: "https://example.com", mode: "production" }),
    /homepage mismatch/,
  );
  const foreign = new Map([
    ["r/registry.json", { homepage: "https://example.com", items: [] }],
    ["r/ghost-a.json", { name: "ghost-a", registryDependencies: ["https://other.dev/r/ui-a.json"] }],
  ]);
  assert.throws(() => validateEmittedArtifact(foreign, { origin: "https://example.com", mode: "production" }), /Foreign URL/);
  const loopback = new Map([
    ["r/registry.json", { homepage: "https://example.com", items: [] }],
    ["r/ghost-a.json", { name: "ghost-a", registryDependencies: ["http://localhost:3100/r/ui-a.json"] }],
  ]);
  assert.throws(() => validateEmittedArtifact(loopback, { origin: "https://example.com", mode: "production" }), /Foreign URL|Loopback/);
  assert.deepEqual(collectUrls({ a: ["https://example.com/r/x.json", "plain"] }), ["https://example.com/r/x.json"]);
});

test("release rejects source content in the directory catalog", () => {
  const documents = new Map([
    ["r/registry.json", {
      homepage: "https://example.com",
      items: [{ name: "ghost-a", files: [{ content: "" }] }],
    }],
  ]);
  assert.throws(
    () => validateEmittedArtifact(documents, { origin: "https://example.com", mode: "production" }),
    /Registry catalog embeds file content for ghost-a/,
  );
});

test("prepare stages only the exact expected JSON into apps/web/public/r", async () => {
  const { repoRoot } = await makeRepo();
  try {
    const result = await prepareWebRelease({
      repoRoot,
      origin: "https://example.com/",
      mode: "production",
      regen: false,
      outDir: join(repoRoot, "dist/registry/r"),
      stagedDir: join(repoRoot, "apps/web/public/r"),
      allowedDepNames: ALLOWED,
    });
    assert.equal(result.origin, "https://example.com");
    assert.deepEqual(result.files, ["r/ghost-a.json", "r/registry.json"]);
    const stagedIndex = JSON.parse(await readFile(join(repoRoot, "apps/web/public/r/registry.json"), "utf8"));
    assert.equal(stagedIndex.homepage, "https://example.com");
    const stagedItem = JSON.parse(await readFile(join(repoRoot, "apps/web/public/r/ghost-a.json"), "utf8"));
    assert.equal(stagedItem.files[0].content, A_TSX);
  } finally {
    await rm(repoRoot, { recursive: true, force: true });
  }
});

test("prepare local mode stages a loopback origin only when explicit", async () => {
  const { repoRoot } = await makeRepo();
  try {
    const result = await prepareWebRelease({
      repoRoot,
      origin: "http://localhost:3100",
      mode: "local",
      regen: false,
      outDir: join(repoRoot, "dist/registry/r"),
      stagedDir: join(repoRoot, "apps/web/public/r"),
      allowedDepNames: ALLOWED,
    });
    assert.equal(result.origin, "http://localhost:3100");
    const stagedIndex = JSON.parse(await readFile(join(repoRoot, "apps/web/public/r/registry.json"), "utf8"));
    assert.equal(stagedIndex.homepage, "http://localhost:3100");
  } finally {
    await rm(repoRoot, { recursive: true, force: true });
  }
});

test("prepare production rejects a loopback origin before writing anything", async () => {
  const { repoRoot } = await makeRepo();
  try {
    await assert.rejects(
      prepareWebRelease({ repoRoot, outDir: join(repoRoot, "dist/registry/r"), stagedDir: join(repoRoot, "apps/web/public/r"), origin: "http://localhost:3100", regen: false, allowedDepNames: ALLOWED }),
      /https/,
    );
    await assert.rejects(
      readFile(join(repoRoot, "apps/web/public/r/registry.json"), "utf8"),
      "no staged fixture may exist after a rejected production prepare",
    );
  } finally {
    await rm(repoRoot, { recursive: true, force: true });
  }
});

test("prepare fails closed on unexpected staged files without deleting", async () => {
  const { repoRoot, write } = await makeRepo();
  try {
    await write("apps/web/public/r/preview.html", "<html></html>");
    await assert.rejects(
      prepareWebRelease({ repoRoot, outDir: join(repoRoot, "dist/registry/r"), stagedDir: join(repoRoot, "apps/web/public/r"), origin: "https://example.com", regen: false, allowedDepNames: ALLOWED }),
      /unexpected existing files/,
    );
    assert.equal(await readFile(join(repoRoot, "apps/web/public/r/preview.html"), "utf8"), "<html></html>");
  } finally {
    await rm(repoRoot, { recursive: true, force: true });
  }
});

test("prepare CLI preflight rejects missing and production-local origins", async () => {
  const script = new URL("../scripts/prepare-web-release.mts", import.meta.url);
  await assert.rejects(execFileAsync("node", [script.pathname]), /required/);
  await assert.rejects(execFileAsync("node", [script.pathname, "--origin", "http://localhost:3100"]), /https/);
  await assert.rejects(
    execFileAsync("node", [script.pathname, "--origin", "https://user:x@example.com/"]),
    /credentials/,
  );
});

test("ship path wires the release-production gate (G3a deploy-gate)", async () => {
  const pkg = JSON.parse(
    await readFile(new URL("../package.json", import.meta.url), "utf8"),
  );
  const verify = String(pkg.scripts?.["web:verify"] ?? "");
  const checkBuild = String(pkg.scripts?.["web:check:build"] ?? "");
  assert.ok(verify.includes("web:check:build"), "web:verify must run the extended check-build gate");
  assert.ok(
    verify.includes("web:check:release:production") || checkBuild.includes("web:check:release"),
    "ship path must reference the production preflight or extended gate",
  );
});

async function makeBoundaryRepo() {
  const repoRoot = await realpath(await mkdtemp(join(tmpdir(), "web-g3a-")));
  const write: FixtureWrite = async (rel, content) => {
    const full = join(repoRoot, rel);
    await mkdir(join(full, ".."), { recursive: true });
    await writeFile(full, content);
  };
  await write(
    "package.json",
    JSON.stringify({
      private: true,
      scripts: {
        build: "npm run web:verify",
        deploy: "npm run build && wrangler deploy --config apps/web/wrangler.jsonc",
      },
    }),
  );
  await write(
    "apps/web/wrangler.jsonc",
    JSON.stringify({ name: "ghost-ui-web", main: "./src/worker.ts", assets: { directory: "./dist/client" } }),
  );
  await write("apps/web/src/app.tsx", "export const a = 1;\n");
  await write("apps/web/dist/server/index.js", "export default {};\n");
  await write("apps/web/dist/client/assets/app-abc123.js", "console.log(1);\n");
  await write("apps/web/dist/client/assets/app-abc123.css", ".a{color:red}\n");
  return { repoRoot, write };
}

async function writeG3aStaged(write: FixtureWrite, homepage: string) {
  await write(
    "apps/web/public/r/registry.json",
    JSON.stringify({ $schema: "s", name: "ghost-ui", homepage, items: [{ name: "ghost-a" }] }),
  );
  await write("apps/web/public/r/ghost-a.json", JSON.stringify({ name: "ghost-a" }));
}

test("build gate fails localhost-staged, passes production/absent (G3a)", async () => {
  let ctx = await makeBoundaryRepo();
  try {
    await writeG3aStaged(ctx.write, "http://localhost:3100");
    const loopback = await checkAppBoundary({ repoRoot: ctx.repoRoot, checkBuild: true });
    assert.ok(
      loopback.violations.some((v) => v.reason === "release-localhost-origin"),
      `expected release-localhost-origin, got ${JSON.stringify(loopback.violations)}`,
    );
  } finally {
    await rm(ctx.repoRoot, { recursive: true, force: true });
  }
  ctx = await makeBoundaryRepo();
  try {
    await writeG3aStaged(ctx.write, "https://example.com");
    const prod = await checkAppBoundary({ repoRoot: ctx.repoRoot, checkBuild: true });
    assert.deepEqual(prod.violations, []);
  } finally {
    await rm(ctx.repoRoot, { recursive: true, force: true });
  }
  ctx = await makeBoundaryRepo();
  try {
    const absent = await checkAppBoundary({ repoRoot: ctx.repoRoot, checkBuild: true });
    assert.deepEqual(absent.violations, []);
  } finally {
    await rm(ctx.repoRoot, { recursive: true, force: true });
  }
});
