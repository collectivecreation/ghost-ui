import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { build } from "esbuild";
import { createSearchAPI } from "fumadocs-core/search/server";
import { searchDocument } from "../scripts/build-doc-search.mts";

type SearchStructuredData = { headings: { id: string; content: string }[]; contents: { heading: string | undefined; content: string }[] };
type SearchFixture = ReturnType<typeof searchDocument> & { description: string; structuredData: SearchStructuredData };

test("search extraction preserves real section anchors without executing MDX code", async () => {
  const source = '---\ntitle: Example\ndescription: A useful page\n---\n\nimport Demo from "not-a-runtime-dependency";\n\nexport const probe = (() => { throw new Error("must not execute"); })();\n\n## Keyboard [#keys]\n\nNavigate the options with arrow keys.\n\n<Demo />';
  const document = searchDocument(source, "/components/example") as SearchFixture;
  assert.deepEqual(document.structuredData.headings, [{id:"keys", content:"Keyboard"}]);
  const search = createSearchAPI("advanced", {indexes:[document],language:"english"});
  const hits = await search.search("arrow keys");
  assert.ok(hits.some(hit => hit.url === "/components/example#keys"));
  assert.throws(() => searchDocument("no metadata", "/docs/bad"), /Missing search metadata/);
  assert.throws(() => searchDocument("---\ntitle: 5\n---\n", "/docs/bad"), /Invalid search title/);
});

test("search request dependency graph contains no MDX modules or demonstrations", async () => {
  const result = await build({entryPoints:["apps/web/src/routes/api/search.ts"],bundle:true,write:false,metafile:true,platform:"node",packages:"external",logLevel:"silent"});
  const inputs = Object.keys(result.metafile.inputs);
  assert.ok(inputs.some(path => path.endsWith("search-index.generated.json")));
  assert.ok(!inputs.some(path => path.endsWith(".mdx") || path.includes("/demos/") || path.endsWith("/lib/source.ts")));
  const index: {url:string}[] = JSON.parse(await readFile("apps/web/src/docs/search-index.generated.json", "utf8"));
  assert.equal(new Set(index.map(page => page.url)).size,index.length);
  assert.ok(index.some(page => page.url === "/components/data-grid"));
  assert.ok(index.some(page => page.url === "/docs/installation"));
});

test("real search handler initializes inside a Worker request and serves repeated prose queries", async () => {
  const { Miniflare, convertV4MiniflareOptions } = await import("miniflare");
  const result = await build({
    stdin:{contents:'import {Route} from "./apps/web/src/routes/api/search.ts"; export default {fetch:request=>Route.server.handlers.GET({request})};',resolveDir:process.cwd(),sourcefile:"search-worker-test.ts"},
    bundle:true,write:false,format:"esm",platform:"node",conditions:["workerd","worker","browser"],logLevel:"silent",
    plugins:[{name:"route-contract",setup(builder){builder.onResolve({filter:/^@tanstack\/react-router$/},()=>({path:"router",namespace:"test"}));builder.onLoad({filter:/.*/,namespace:"test"},()=>({contents:"export const createFileRoute=()=>options=>options;"}));}}],
  });
  const worker = new Miniflare(convertV4MiniflareOptions({modules:true,script:result.outputFiles[0].text,compatibilityDate:"2026-09-11",compatibilityFlags:["nodejs_compat"]}));
  try {
    for (const query of ["accordion","keyboard","data grid","Calendar","Hovercard","File tree","Permission confirmation","Time wheel","Chips","Thread","Message bubble","Spreadsheet","Sidepanel","Spinner","Voice orb","Prompt input","Harvey ball","Notification bar","Agent todos","Dropzone","List item","Event calendar","Callout","Admonition"]) {
      const response = await worker.dispatchFetch("http://localhost/api/search?q="+encodeURIComponent(query));
      assert.equal(response.status,200);
      const {results} = await response.json() as { results: { url: string }[] };
      assert.ok(results.length>0,query);
      const expected = {Calendar:"calendar", Hovercard:"preview-card", "File tree":"tree-view", "Permission confirmation":"tool", "Time wheel":"time-picker", Chips:"tag-group", Thread:"conversation", "Message bubble":"message", Spreadsheet:"data-grid", Sidepanel:"sidebar", Spinner:"loader", "Voice orb":"voice-indicator", "Prompt input":"composer", "Harvey ball":"progress", "Notification bar":"banner", "Agent todos":"todo-list", Dropzone:"file-upload", "List item":"item", "Event calendar":"calendar", Callout:"banner", Admonition:"banner"}[query];
      if (expected) {
        const ai = ["tool", "conversation", "message", "voice-indicator", "composer", "todo-list"].includes(expected);
        assert.equal(results[0].url, `/${ai ? "ai-elements" : "components"}/${expected}`, query);
      }
      if (query === "Calendar") assert.ok(results.some(result => result.url === "/components/date-picker"), "Calendar also discovers Date picker");
      assert.ok(results.every(result=>/^\/(?:components|ai-elements|docs|libraries|articles)\//.test(result.url)));
    }
    const empty=await worker.dispatchFetch("http://localhost/api/search?q=");assert.deepEqual(await empty.json(),{results:[]});
    const long=await worker.dispatchFetch("http://localhost/api/search?q="+"a".repeat(257));assert.equal(long.status,400);
  } finally { await worker.dispose(); }
});

test("aliases identify existing canonical pages and have explanatory documentation", async () => {
  const aliases: Record<string, string[]> = JSON.parse(await readFile("apps/web/src/lib/component-aliases.json", "utf8"));
  const ids = new Set();
  for (const [slug, names] of Object.entries(aliases)) {
    const source = await readFile(`apps/web/content/components/${slug}.mdx`, "utf8");
    assert.ok(source.includes('title="Also known as" id="also-known-as"'), slug);
    for (const name of names) {
      const id = name.toLowerCase().replace(/\s+/g, "-");
      assert.ok(!ids.has(id), id); ids.add(id);
      assert.ok(source.includes(name), name);
    }
  }
});

test("an exact component name outranks another component's matching alias", async () => {
  const output = await build({entryPoints:["apps/web/src/docs/discovery-rank.ts"],bundle:true,write:false,format:"esm",platform:"node"});
  const {discoveryRank} = await import(`data:text/javascript;base64,${Buffer.from(output.outputFiles[0].text).toString("base64")}`);
  const datePicker = {label:"Date picker",url:"/components/date-picker",aliases:["Calendar"]};
  const calendar = {label:"Calendar",url:"/components/calendar",aliases:["Event calendar","Callout","Admonition"]};
  assert.ok(discoveryRank(calendar,"Calendar") < discoveryRank(datePicker,"Calendar"));
  assert.equal(discoveryRank(calendar,"Event calendar"),1);
  assert.equal(discoveryRank(datePicker,"Date picker"),0);
});
