import type { Request as CfRequest, ExecutionContext } from "@cloudflare/workers-types";
import { SITE_ORIGIN, siteOrigin } from "./site";
import { markdownHrefForPath } from "./lib/catalog-paths";
import { prefersMarkdown, varyByAccept } from "./lib/markdown-negotiation";

interface Env {
  ASSETS?: { fetch(request: Request): Promise<Response> };
}

export default {
  async fetch(request: CfRequest, env: Env, _ctx: ExecutionContext) {
    const url = new URL(request.url);
    if (siteOrigin(url.origin) === SITE_ORIGIN && url.origin !== SITE_ORIGIN) {
      return Response.redirect(`${SITE_ORIGIN}${url.pathname}${url.search}`, 308);
    }
    if (url.pathname === "/v01" || url.pathname.startsWith("/v01/")) {
      return new Response(request.method === "HEAD" ? null : "This website archive has been retired.", {
        status: 410,
        headers: { "X-Robots-Tag": "noindex" },
      });
    }
    const readable = request.method === "GET" || request.method === "HEAD";
    const markdown = readable ? markdownHrefForPath(url.pathname) : undefined;
    const acceptsMarkdown = readable && prefersMarkdown(request.headers.get("Accept"));
    const markdownUrl = acceptsMarkdown && markdown ? new URL(markdown, url) : undefined;
    if (!markdownUrl && env.ASSETS && readable && !url.pathname.startsWith("/api/") && url.pathname !== "/llms.txt") {
      const asset = await env.ASSETS.fetch(request as unknown as Request);
      if (asset.ok && /^\/assets\/[^/]+-[\w-]{8,}\.(?:js|css|woff2?|png|jpe?g|svg|webp|avif)$/.test(url.pathname)
          && !request.headers.has("Authorization") && !request.headers.has("Range") && !asset.headers.has("Set-Cookie")) {
        const response = new Response(asset.body, asset);
        response.headers.set("Cache-Control", "public, max-age=31536000, immutable");
        return response;
      }
      if (asset.status !== 404 || /\.(?:js|css|woff2?|png|jpe?g|svg|zip|json|map|md|txt|ico|webmanifest)$/.test(url.pathname)) return markdown ? varyByAccept(asset, request.method) : asset;
    }
    const { default: serverEntry } = await import("@tanstack/react-start/server-entry");
    let appRequest = request as unknown as Request;
    if (markdownUrl) {
      appRequest = new Request(markdownUrl);
    } else if (acceptsMarkdown && !url.pathname.startsWith("/api/")) {
      // Let the HTML router resolve redirects and 404s for paths without an authored alternate.
      const headers = new Headers(appRequest.headers);
      headers.set("Accept", "text/html");
      appRequest = new Request(appRequest, { headers });
    }
    const response = await serverEntry.fetch(appRequest, { context: {} });
    return markdown ? varyByAccept(response, request.method, Boolean(markdownUrl)) : response;
  },
};
