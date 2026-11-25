import { COMPONENT_BY_SLUG, DOC_BY_SLUG } from "../inventory";
import { getPublicMarkdown } from "./markdown";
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
      return new Response(body, {
        headers: {
          "Content-Type": "text/markdown; charset=utf-8",
          "X-Content-Type-Options": "nosniff",
          "Cache-Control": "public, max-age=60",
          "X-Robots-Tag": "noindex, follow",
          "Link": `<${new URL(`/${kind}/${slug}`, siteOrigin(new URL(request.url).origin)).href}>; rel="canonical"`,
        },
      });
    } catch {
      return new Response("Markdown is unavailable. Try again.", { status: 503 });
    }
  };
}
