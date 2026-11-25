import componentAliases from "../lib/component-aliases.json";

import { WebsiteHeader } from "../website/WebsiteShell";
import { ComponentLoadingSkeleton } from "../website/LoadingState";
import {pageMetadata} from "../brand/seo";
import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { isValidElement, use, useMemo, type ReactNode } from "react";
import { COMPONENT_BY_SLUG } from "../inventory";
import { demos } from "../demos/registry";
import type { TableOfContentsItem } from "../docs/TableOfContents";
import { adjacentPages } from "../docs/navigation";
import { componentSource } from "../lib/source";
import { sourceMetadata } from "../docs/source";
import { ComponentWorkspace, workspaceExamples, type WorkspaceExample } from "../website/ComponentWorkspace";
import {headingFragment} from "../docs/doc-navigation";

// F2.2: every documented component slug serves MDX from the Fumadocs loader
// first, with specimen source supplied by demos/ui-code and demo-code.
// Unknown slugs still return404.
function getComponentPage(slug: string) {
  return componentSource.getPage([slug]);
}

// Fumadocs TOC entries carry ReactNode titles and hash urls; the Ghost TableOfContents
// takes plain h2 { id, label } pairs. Titles arrive as strings, arrays, or
// elements depending on the heading content, so flatten recursively.
function tocText(node: ReactNode): string {
  if (typeof node === "string") return node;
  if (typeof node === "number" || typeof node === "bigint") {
    return String(node);
  }
  if (Array.isArray(node)) return node.map(tocText).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return tocText(node.props.children);
  }
  return "";
}

function toTableOfContentsItems(
  toc: { title: ReactNode; url: string; depth: number }[],
): TableOfContentsItem[] {
  return toc
    .filter((item) => item.depth >= 2 && item.depth <= 6)
    .map((item) => ({
      id: headingFragment(item.url.replace(/^#/, "")),
      label: tocText(item.title),
      depth: item.depth,
    }));
}

export const Route = createFileRoute("/components/$slug")({
  // Unknown slugs fail in the loader (SSR: HTTP 404 with the shell's
  // NotFound) instead of rendering an empty page with status 200.
  // The inventory check runs first; documented slugs then need an MDX body,
  // except bare `breadcrumb` which renders its demo directly.
  loader: async ({ params }) => {
    const alias = Object.entries(componentAliases).find(([, names]) => names.some(name => name.toLowerCase().replace(/\s+/g, "-") === params.slug));
    if (alias && !Object.hasOwn(COMPONENT_BY_SLUG, params.slug)) throw redirect({ href: `/components/${alias[0]}`, statusCode: 301 });
    if (params.slug === "primitives") throw redirect({ href: "/components/link", statusCode: 301 });
    if (params.slug === "inline-input") throw redirect({ href: "/components/field", statusCode: 301 });
    if (params.slug === "copy-page") throw redirect({ href: "/components/button-group", statusCode: 301 });
    if (params.slug === "member-stack") throw redirect({ href: "/components/avatar", statusCode: 301 });
    // Retired base slugs redirect to their canonical pages (2026-09-19).
    if (params.slug === "base-button") {
      throw redirect({ href: "/components/button", statusCode: 301 });
    }
    if (params.slug === "base-tabs") {
      throw redirect({ href: "/components/tabs", statusCode: 301 });
    }
    if (!Object.hasOwn(COMPONENT_BY_SLUG, params.slug)) {
      throw notFound();
    }
    if (params.slug !== "breadcrumb" && !getComponentPage(params.slug)) {
      throw notFound();
    }
    const page = getComponentPage(params.slug);
    await page?.data.preload();
    return {};
  },
  head: ({ params }) => {
    const entry = COMPONENT_BY_SLUG[params.slug];
    if (!Object.hasOwn(COMPONENT_BY_SLUG, params.slug)) return {meta:[{title:"Not found · Ghost UI"},{name:"robots",content:"noindex, follow"}]};
    return pageMetadata(`/components/${params.slug}`, `${entry.label} React component · Ghost UI`, getComponentPage(params.slug)?.data.description ?? `${entry.label} guidance, examples, and reference for Ghost UI.`);
  },
  pendingComponent: ComponentPending,
  component: ComponentPage,
});

function ComponentPending() {
  const { slug } = Route.useParams();
  const page = getComponentPage(slug);
  const title = page?.data.title ?? COMPONENT_BY_SLUG[slug]?.label ?? "Component";
  return <><WebsiteHeader compact title={title}/><ComponentLoadingSkeleton slug={slug}/></>;
}

function ComponentPage() {
  const { slug } = Route.useParams();
  const markdown = "";
  const entry = COMPONENT_BY_SLUG[slug];
  if (!Object.hasOwn(COMPONENT_BY_SLUG, slug)) throw notFound();
  const page = getComponentPage(slug);
  const content = page ? use(page.data.load()) : undefined;
  const indexed = useMemo(() => workspaceExamples(content?._exports.websiteExamples), [content]);
  const Demo = demos[slug]?.Component;
  const examples = useMemo<WorkspaceExample[]>(() => page || !Demo ? indexed.examples : [{ id: "preview", exampleLegacyId: `example-${slug}`, label: entry.label, headingId: "preview", code: "", children: <Demo /> }], [page, Demo, indexed.examples, slug, entry.label]);
  const toc = useMemo(() => toTableOfContentsItems(content?.toc ?? []), [content]);
  const adjacent = adjacentPages(slug, "components");
  return <ComponentWorkspace key={slug} slug={slug} title={page?.data.title ?? entry.label} description={page?.data.lede} toc={toc} examples={examples} previewError={indexed.previewError} Body={content?.body} fallback={Demo ? <Demo /> : null} actions={{ markdown, pageUrl: `/components/${slug}`, markdownUrl: `/api/markdown?kind=components&slug=${encodeURIComponent(slug)}`, title: page?.data.title ?? entry.label, source: sourceMetadata(entry), previous: adjacent.previous, next: adjacent.next }} />;
}
