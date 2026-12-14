import { COMPONENT_BY_SLUG, DOC_BY_SLUG } from "../inventory";
import { changelogMarkdown } from "./changelog-data";
import { getPublicMarkdown } from "./markdown";
import { catalogMarkdown } from "../lib/catalog-overviews";
import { componentPath, guidePath } from "../lib/catalog-paths";
import { siteOrigin } from "../site";

type MarkdownSource = {
  getPage: (slugs: string[]) => { data: Parameters<typeof getPublicMarkdown>[0]["data"] } | undefined;
};

export function createMarkdownResponse(collections: {
  componentSource: MarkdownSource;
  source: MarkdownSource;
}) {
  return async function markdownResponse(request: Request) {
    const query = new URL(request.url).searchParams;
    const kind = query.get("kind");
    const slug = query.get("slug") ?? "";
    const response = (body: string, path: string) => new Response(body, {
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "public, max-age=60",
        "X-Robots-Tag": "noindex, follow",
        "Link": `<${new URL(path, siteOrigin(new URL(request.url).origin)).href}>; rel="canonical"`,
      },
    });
    if (kind === "catalog" && (slug === "components" || slug === "ai-elements")) {
      return response(catalogMarkdown(slug), `/${slug}/overview`);
    }
    if ((kind !== "components" && kind !== "docs") || !/^[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*$/.test(slug)) {
      return new Response("Not found", { status: 404 });
    }
    const entries = kind === "components" ? COMPONENT_BY_SLUG : DOC_BY_SLUG;
    if (!Object.hasOwn(entries, slug)) return new Response("Not found", { status: 404 });
    const page = (kind === "components" ? collections.componentSource : collections.source).getPage(slug.split("/"));
    if (!page) {
      return new Response("Markdown source unavailable", {
        status: 503,
        headers: { "Content-Type": "text/plain; charset=utf-8", "X-Content-Type-Options": "nosniff" },
      });
    }
    try {
      const body = await getPublicMarkdown(page);
      const path = kind === "components" ? componentPath(slug) : guidePath(slug);
      const history = changelogMarkdown(path);
      return response(history ? `${body}\n${history}` : body, path);
    } catch {
      return new Response("Markdown is unavailable. Try again.", { status: 503 });
    }
  };
}
