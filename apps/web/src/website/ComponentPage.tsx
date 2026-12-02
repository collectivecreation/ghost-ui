import { notFound } from "@tanstack/react-router";
import { isValidElement, use, useMemo, type ReactNode } from "react";
import { COMPONENT_BY_SLUG } from "../inventory";
import { demos } from "../demos/registry";
import type { TableOfContentsItem } from "../docs/TableOfContents";
import { adjacentPages } from "../docs/navigation";
import { sourceMetadata } from "../docs/source";
import { ComponentWorkspace, workspaceExamples, type WorkspaceExample } from "../website/ComponentWorkspace";
import {componentPath} from "../lib/catalog-paths";
import {headingFragment} from "../docs/doc-navigation";
import { getComponentPage } from "./component-route";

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
