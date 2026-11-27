import { discoveryRank } from "../../docs/discovery-rank";
import { createFileRoute } from "@tanstack/react-router";
import { createSearchAPI } from "fumadocs-core/search/server";
import indexedDocuments from "../../docs/search-index.generated.json";
import { canonicalCatalogHref } from "../../lib/catalog-paths";
import type { SearchHit } from "../../docs/search-contract";
export type { SearchHit } from "../../docs/search-contract";

const documents = indexedDocuments.map(document => {
  const url = canonicalCatalogHref(document.url);
  return {...document, url, id: url};
});

// Fumadocs searches prebuilt prose; requests never import the MDX/demo catalogue.
// Workers prohibit the indexer's async scheduler at module initialization.
let searchIndex: ReturnType<typeof createSearchAPI> | undefined;
function getSearchIndex() {
  return searchIndex ??= createSearchAPI("advanced", { language: "english", indexes: documents.map(document => ({
    ...document,
    structuredData: { ...document.structuredData, contents: document.structuredData.contents.map(row => ({ content: row.content, heading: row.heading })) },
  })) });
}

const MAX_RESULTS = 20;
const EXCERPT_LEN = 200;

function pageMeta(): Map<string, { title: string; description?: string }> {
  const meta = new Map<string, { title: string; description?: string }>();
  for (const page of documents) {
    meta.set(page.url, {
      title: page.title,
      description: page.description,
    });
  }
  return meta;
}

function toHits(
  results: { id: string; url: string; type: string; content: string }[],
): SearchHit[] {
  const meta = pageMeta();
  // searchAdvanced returns one `page` entry per matched page (content =
  // highlighted title) followed by its `heading`/`text` chunks (content =
  // highlighted match, url carries the #hash). Group by page, keep rank
  // order, and surface the best chunk: real excerpt + deep link. Pages
  // with no chunk (title-only match) fall back to page url + lede.
  // `<mark>` highlight tags are stripped: excerpts are plain text.
  const order: string[] = [];
  const groups = new Map<
    string,
    {
      page?: { id: string; url: string; content: string };
      chunk?: { id: string; url: string; content: string };
    }
  >();
  for (const result of results) {
    const pageUrl = result.url.split("#")[0];
    let group = groups.get(pageUrl);
    if (!group) {
      group = {};
      groups.set(pageUrl, group);
      order.push(pageUrl);
    }
    if (result.type === "page") {
      if (!group.page) group.page = result;
    } else if (!group.chunk) {
      group.chunk = result;
    }
  }
  const hits: SearchHit[] = [];
  for (const pageUrl of order) {
    const group = groups.get(pageUrl);
    if (!group) continue;
    const info = meta.get(pageUrl);
    const rawTitle =
      info?.title ?? group.page?.content ?? group.chunk?.content ?? pageUrl;
    const rawExcerpt = group.chunk
      ? group.chunk.content
      : (info?.description ?? group.page?.content ?? "");
    const excerpt = stripMarks(rawExcerpt);
    hits.push({
      id: (group.chunk ?? group.page)?.id ?? pageUrl,
      url: group.chunk?.url ?? group.page?.url ?? pageUrl,
      title: stripMarks(rawTitle),
      excerpt:
        excerpt.length > EXCERPT_LEN
          ? `${excerpt.slice(0, EXCERPT_LEN)}…`
          : excerpt,
    });
    if (hits.length >= MAX_RESULTS) break;
  }
  return hits;
}

function stripMarks(value: string): string {
  return value.replace(/<\/?mark>/g, "");
}

export const Route = createFileRoute("/api/search")({
  // Note: TanStack Start serves `server.handlers` at runtime (live 200s);
  // the param is typed explicitly because router types infer it as implicit any.
  server: {
    handlers: {
      GET: async ({ request }: { request: Request }) => {
        const query =
          new URL(request.url).searchParams.get("q")?.trim() ?? "";
        // Empty query → no search, empty results (the sidebar never sends
        // one either; this is the direct-hit contract).
        if (query.length === 0) {
          return Response.json({ results: [] });
        }
        if (query.length > 256) return Response.json({ results: [] }, { status: 400 });
        try {
          const results = await getSearchIndex().search(query);
          return Response.json({
            results: (() => {
              const hits = toHits(results);
              const direct = documents.filter(page => [page.title, ...(page.aliases ?? [])].some(name => name.toLowerCase().includes(query.toLowerCase())));
              const seen = new Set(direct.map(page => page.url));
              return [...direct.map(page => ({ id: page.id, url: page.url, title: page.title, excerpt: page.description })), ...hits.filter(hit => !seen.has(hit.url.split("#")[0]))]
                .sort((a, b) => discoveryRank({ label: a.title, url: a.url, aliases: documents.find(page => page.url === a.url.split("#")[0])?.aliases }, query) - discoveryRank({ label: b.title, url: b.url, aliases: documents.find(page => page.url === b.url.split("#")[0])?.aliases }, query))
                .slice(0, MAX_RESULTS);
            })(),
          });
        } catch {
          // Caller falls back to the client label/slug filter on non-2xx.
          return Response.json({ results: [] }, { status: 500 });
        }
      },
    },
  },
});
