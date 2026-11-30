import componentAliases from "../lib/component-aliases.json";

import { WebsiteHeader } from "../website/WebsiteShell";
import { ComponentLoadingSkeleton } from "../website/LoadingState";
import {pageMetadata} from "../brand/seo";
import { notFound, redirect, type ParsedLocation } from "@tanstack/react-router";
import { isValidElement, use, useMemo, type ReactNode } from "react";
import { COMPONENT_BY_SLUG } from "../inventory";
import { demos } from "../demos/registry";
import type { TableOfContentsItem } from "../docs/TableOfContents";
import { adjacentPages } from "../docs/navigation";
import { componentSource } from "../lib/source";
import { sourceMetadata } from "../docs/source";
import { ComponentWorkspace, workspaceExamples, type WorkspaceExample } from "../website/ComponentWorkspace";
import {componentPath} from "../lib/catalog-paths";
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

export async function loadComponent(slug: string, location: ParsedLocation, namespace: "components" | "ai-elements") {
  const alias = Object.entries(componentAliases).find(([, names]) => names.some(name => name.toLowerCase().replace(/\s+/g, "-") === slug));
  const legacy: Record<string, string> = {primitives: "link", "inline-input": "field", "copy-page": "button-group", "member-stack": "avatar", "base-button": "button", "base-tabs": "tabs"};
  const canonical = Object.hasOwn(COMPONENT_BY_SLUG, slug) ? slug : legacy[slug] ?? alias?.[0];
  if (!canonical || !Object.hasOwn(COMPONENT_BY_SLUG, canonical)) throw notFound();
  const path = componentPath(canonical);
  if (path !== `/${namespace}/${slug}`) {
    throw redirect({ href: path + location.searchStr + (location.hash ? `#${location.hash}` : ""), statusCode: 301 });
  }
  const page = getComponentPage(canonical);
  if (canonical !== "breadcrumb" && !page) throw notFound();
  await page?.data.preload();
  return {};
}

export function componentHead(slug: string) {
  if (!Object.hasOwn(COMPONENT_BY_SLUG, slug)) return {meta:[{title:"Not found · Ghost UI"},{name:"robots",content:"noindex, follow"}]};
  const entry = COMPONENT_BY_SLUG[slug];
  return pageMetadata(componentPath(slug), `${entry.label} React component · Ghost UI`, getComponentPage(slug)?.data.description ?? `${entry.label} guidance, examples, and reference for Ghost UI.`);
}

export function ComponentPending({slug}: {slug: string}) {
  const page = getComponentPage(slug);
  const title = page?.data.title ?? COMPONENT_BY_SLUG[slug]?.label ?? "Component";
  return <><WebsiteHeader compact title={title}/><ComponentLoadingSkeleton slug={slug}/></>;
}

export function ComponentPage({slug}: {slug: string}) {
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
  const source = sourceMetadata(entry, page ? `apps/web/content/components/${page.path}` : undefined);
  return <ComponentWorkspace key={slug} slug={slug} title={page?.data.title ?? entry.label} description={page?.data.lede} toc={toc} examples={examples} previewError={indexed.previewError} Body={content?.body} fallback={Demo ? <Demo /> : null} actions={{ markdown, pageUrl: componentPath(slug), markdownUrl: `/api/markdown?kind=components&slug=${encodeURIComponent(slug)}`, title: page?.data.title ?? entry.label, source, previous: adjacent.previous, next: adjacent.next }} />;
}
