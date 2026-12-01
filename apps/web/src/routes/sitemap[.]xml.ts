import { createFileRoute } from "@tanstack/react-router";
import { publicPages } from "../lib/public-pages";
import {siteOrigin} from "../site";

// F3.2: public sitemap, generated from the inventory at request time so it
// stays 1:1 with DOCS + COMPONENT_BY_SLUG by construction (no static file
// to drift). Production URLs use the canonical domain. The inventory excludes
// internal design previews.
function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildSitemap(origin: string): string {
  const paths = [...new Set(publicPages.map(page => page.path))];
  const body = paths
    .map((path) => `  <url><loc>${escapeXml(origin)}${path}</loc></url>`)
    .join("\n");
  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    `${body}\n` +
    `</urlset>\n`
  );
}

export const Route = createFileRoute("/sitemap.xml")({
  // Note: TanStack Start serves `server.handlers` at runtime (live 200s);
  // the param is typed explicitly because router types infer it as implicit any.
  server: {
    handlers: {
      GET: async ({ request }: { request: Request }) => {
        const origin = siteOrigin(new URL(request.url).origin);
        return new Response(buildSitemap(origin), {
          headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=300" },
        });
      },
    },
  },
});
