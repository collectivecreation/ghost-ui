import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const client = "apps/web/dist/client";
const routes = ["/", "/docs/installation", "/components/chart", "/ai-elements/chat"];
const assets = new Map<string, Buffer>();

for (const route of routes) {
  const html = readFileSync(join(client, route, "index.html"), "utf8");
  const head = html.slice(0, html.indexOf("</head>"));
  const refs = new Set<string>();
  let workspaceScripts = false;
  let workspaceStyles = false;
  for (const [tag] of head.matchAll(/<link\b[^>]*>/g)) {
    const [, kind] = tag.match(/\brel="(modulepreload|stylesheet)"/) ?? [];
    const [, ref] = tag.match(/\bhref="(\/assets\/[^"]+)"/) ?? [];
    if (!kind || !ref) continue;
    refs.add(ref);
    const asset = assets.get(ref) ?? readFileSync(join(client, ref));
    assets.set(ref, asset);
    if (kind === "stylesheet") workspaceStyles ||= asset.includes(".workspace-stage");
    if (kind === "modulepreload") workspaceScripts ||= asset.includes('"workspace-stage"');
  }
  assert.ok(refs.size > 0, `${route} is missing initial assets`);
  const gzipBytes = [...refs].reduce((sum, ref) => sum + gzipSync(assets.get(ref)!, { level: 9 }).length, 0);
  console.log(`${route}: ${refs.size} initial JS/CSS links, ${gzipBytes} gzip bytes`);
  const hasWorkspace = route === "/components/chart" || route === "/ai-elements/chat";
  assert.equal(workspaceStyles, hasWorkspace, `${route} workspace styles before hydration`);
  if (!hasWorkspace) assert.equal(workspaceScripts, false, `${route} preloads workspace JavaScript`);
}
