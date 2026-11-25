import { readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { parse } from "yaml";
import aliases from "../apps/web/src/lib/component-aliases.json" with { type: "json" };
import remarkMdx from "remark-mdx";
import { structure } from "fumadocs-core/mdx-plugins/remark-structure";
import { loadInventory } from "./load-doc-inventory.mts";
const aliasMap: Readonly<Record<string, string[]>> = aliases;

/** Extract searchable prose at build time without importing or executing demonstrations. */
type SearchMetadata = { title?: unknown; description?: unknown; lede?: unknown };
type SearchDocument = { id: string; url: string; title: string; aliases: string[]; description: unknown; structuredData: unknown };
function isSearchMetadata(value: unknown): value is SearchMetadata {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
export function searchDocument(source: string, url: string): SearchDocument {
  const frontmatter = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
  if (!frontmatter) throw new Error(`Missing search metadata: ${url}`);
  const parsed: unknown = parse(frontmatter[1]);
  const meta = isSearchMetadata(parsed) ? parsed : {};
  if (typeof meta.title !== "string" || !meta.title.trim()) throw new Error(`Invalid search title: ${url}`);
  const slug = url.split("/").at(-1);
  const documentAliases = url.startsWith("/components/") && slug
    ? aliasMap[slug] ?? []
    : [];
  return { id: url, url, title: meta.title, aliases: documentAliases, description: meta.description ?? meta.lede ?? "", structuredData: structure(source.slice(frontmatter[0].length), [remarkMdx]) };
}

export async function buildDocSearch() {
  const inventory = await loadInventory();
  const documents = [];
  const collections: Array<[string, Array<{ slug: string }>] > = [
    ["docs", inventory.DOCS],
    ["components", Object.values(inventory.COMPONENT_BY_SLUG)],
  ];
  for (const [kind, entries] of collections) {
    for (const entry of entries) {
      const source = await readFile(`apps/web/content/${kind}/${entry.slug}.mdx`, "utf8");
      documents.push(searchDocument(source, `/${kind}/${entry.slug}`));
    }
  }
  const target = "apps/web/src/docs/search-index.generated.json";
  const output = JSON.stringify(documents) + "\n";
  const summaries = JSON.stringify(Object.fromEntries(documents.map(page => [page.url, page.description]))) + "\n";
  for (const [file, contents] of [[target, output], ["apps/web/src/docs/page-summaries.generated.json", summaries]]) {
    if (process.argv.includes("--check")) {
      if (await readFile(file, "utf8") !== contents) throw new Error(`Stale documentation search metadata: ${file}`);
    } else await writeFile(file, contents);
  }
  console.log(`Search: ${documents.length} pages, ${Buffer.byteLength(output)} bytes; no runtime MDX imports.`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await buildDocSearch();
