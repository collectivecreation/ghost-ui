import assert from "node:assert/strict";
import test from "node:test";
import { markdownHrefForPath } from "../apps/web/src/lib/catalog-paths.ts";
import { prefersMarkdown, varyByAccept } from "../apps/web/src/lib/markdown-negotiation.ts";
import { discoveryText, publicPages } from "../apps/web/src/lib/public-pages.ts";
import { trackComponent, trackPage } from "../apps/web/src/website/analytics.ts";
import { SITE_DESCRIPTION, SITE_ORIGIN } from "../apps/web/src/site.ts";
import repositoryManifest from "../package.json" with { type: "json" };
import packageManifest from "../packages/ghost-ui/package.json" with { type: "json" };

test("public discovery and package metadata share Ghost UI's description and homepage", () => {
  assert.ok(discoveryText(SITE_ORIGIN).includes(`> ${SITE_DESCRIPTION}\n`));
  for (const manifest of [repositoryManifest, packageManifest]) {
    assert.equal(manifest.description, SITE_DESCRIPTION);
    assert.equal(manifest.homepage, SITE_ORIGIN);
  }
});

test("agent inventory covers every unique canonical public page", () => {
  const agentIndex = discoveryText(SITE_ORIGIN);
  assert.equal(new Set(publicPages.map(page => page.path)).size, publicPages.length);
  for (const { path } of publicPages) {
    assert.ok(agentIndex.includes(`](${SITE_ORIGIN}${path})`), path);
    assert.doesNotMatch(path, /^\/(?:design|v01)(?:\/|$)/);
    const alternate = markdownHrefForPath(path);
    if (alternate) assert.ok(agentIndex.includes(`](${SITE_ORIGIN}${alternate})`), alternate);
  }
  assert.equal(markdownHrefForPath("/ai-elements/button"), undefined);
  assert.equal(markdownHrefForPath("/components/no-such-component"), undefined);
});

test("Markdown is opt-in and cache metadata distinguishes representations", async () => {
  for (const accept of [null, "*/*", "text/markdown;q=0", "text/html, text/markdown;q=0.5", "text/markdown;q=unknown"]) {
    assert.equal(prefersMarkdown(accept), false, String(accept));
  }
  for (const accept of ["text/markdown", "text/html;q=.5, Text/Markdown", "text/markdown, */*;q=0.8"]) {
    assert.equal(prefersMarkdown(accept), true, accept);
  }
  const html = varyByAccept(new Response("<main>Docs</main>", { headers: { Vary: "Accept-Encoding" } }), "GET");
  assert.match(html.headers.get("Vary") ?? "", /Accept-Encoding, Accept/i);
  assert.equal(await html.text(), "<main>Docs</main>");
  const markdown = varyByAccept(new Response("# Docs", { headers: { "X-Robots-Tag": "noindex" } }), "HEAD", true);
  assert.equal(markdown.headers.get("X-Robots-Tag"), null);
  assert.match(markdown.headers.get("Cache-Control") ?? "", /^private/);
  assert.equal(markdown.body, null);
});

test("GTM starts once on public production pages and records sanitized navigation and component events", (t) => {
  const dataLayer: unknown[] = [];
  const scripts: { src?: string; async?: boolean }[] = [];
  const location = { origin: "http://localhost:3110", pathname: "/components/button" };
  t.after(() => {
    Reflect.deleteProperty(globalThis, "window");
    Reflect.deleteProperty(globalThis, "document");
  });
  Object.defineProperty(globalThis, "window", { configurable: true, value: { location, dataLayer } });
  Object.defineProperty(globalThis, "document", { configurable: true, value: {
    title: "Button",
    referrer: "https://example.com/private?email=someone",
    createElement: () => ({}),
    head: { appendChild: (script: { src?: string; async?: boolean }) => scripts.push(script) },
  } });
  trackPage("/components/button", "Button");
  location.origin = SITE_ORIGIN;
  trackPage("/design/system", "Design system");
  assert.equal(scripts.length, 0);
  assert.equal(dataLayer.length, 0);

  trackComponent({ event: "view_example", component_slug: "button", example_id: "sizes" });
  trackPage("/components/button", "Button");
  trackComponent({ event: "view_install", component_slug: "button" });
  trackComponent({ event: "copy_code", component_slug: "wrong-slug" });
  trackPage("/docs/installation", "Installation");

  assert.deepEqual(scripts, [{ async: true, src: "https://www.googletagmanager.com/gtm.js?id=GTM-NX7L5527" }]);
  assert.equal(Array.from(dataLayer[0] as ArrayLike<unknown>)[1], "default");
  assert.deepEqual(dataLayer.slice(1).map(entry => (entry as { event: string }).event), ["gtm.js", "ghost_page_view", "view_component", "view_example", "view_install", "ghost_page_view"]);
  assert.equal((dataLayer[2] as { page_referrer: string }).page_referrer, "https://example.com");
  assert.equal((dataLayer.at(-1) as { page_referrer: string }).page_referrer, `${SITE_ORIGIN}/components/button`);
  assert.equal((dataLayer.at(-2) as { example_id: string | null }).example_id, null);
});
