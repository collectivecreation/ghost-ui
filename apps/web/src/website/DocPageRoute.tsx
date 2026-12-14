import {pageMetadata} from "../brand/seo";
import { notFound, redirect, type ParsedLocation } from "@tanstack/react-router";
import { isValidElement, use, type ReactNode } from "react";
import { DOC_BY_SLUG } from "../inventory";
import { GuidePage } from "../website/GuidePage";
import type { TableOfContentsItem } from "../docs/TableOfContents";
import { adjacentPages } from "../docs/navigation";
import { DOC_CONTENT } from "../docs/content";
import { source } from "../lib/source";
import { githubSourceHref } from "../docs/source";
import { mdxComponents } from "../components/mdx";
import {guidePath} from "../lib/catalog-paths";
import {changelogFor} from "../docs/changelog-data";
import {headingFragment} from "../docs/doc-navigation";

// F2.1: every docs slug serves MDX from the Fumadocs loader first.
// DOC_CONTENT remains as fallback only for slugs without an MDX body;
// unknown slugs still 404.
function getMdxPage(slug: string) {
  return source.getPage(slug.split("/"));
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

type GuideNamespace = "docs" | "libraries" | "articles";

export function guideSlug(splat: string, namespace: GuideNamespace) {
  if (splat === "overview") {
    if (namespace === "libraries") return "libraries";
    if (namespace === "articles") return "guides";
  }
  return splat;
}

export async function loadGuide(splat: string, location: ParsedLocation, namespace: GuideNamespace) {
  const aliases: Record<string, string> = {skills: "skill/overview", skill: "skill/component-design", documentation: "skill/technical-writing", components: "ui-architecture"};
  const slug = namespace === "docs" && Object.hasOwn(aliases, splat) ? aliases[splat] : guideSlug(splat, namespace);
  if (!Object.hasOwn(DOC_BY_SLUG, slug)) throw notFound();
  const path = guidePath(slug);
  if (path !== `/${namespace}/${splat}`) {
    if (namespace !== "docs") throw notFound();
    throw redirect({href: path + location.searchStr + (location.hash ? `#${location.hash}` : ""), statusCode: 301});
  }
  const page = getMdxPage(slug);
  if (!page && !DOC_CONTENT[slug]) throw notFound();
  await page?.data.preload();
  return {};
}

export function guideHead(slug: string) {
  if (!Object.hasOwn(DOC_BY_SLUG, slug)) return {meta:[{title:"Not found · Ghost UI"},{name:"robots",content:"noindex, follow"}]};
  const entry = DOC_BY_SLUG[slug];
  const page = getMdxPage(slug);
  return pageMetadata(guidePath(slug), `${page?.data.title ?? entry.label} · Ghost UI docs`, page?.data.description ?? `${entry.label} guidance, examples, and reference for Ghost UI.`);
}

export function DocPageRoute({slug}: {slug: string}) {
  const markdown = "";
  const entry = DOC_BY_SLUG[slug];
  const page = getMdxPage(slug);
  const mdx = page ? use(page.data.load()) : undefined;
  const content = DOC_CONTENT[slug];
  if (!Object.hasOwn(DOC_BY_SLUG, slug) || (!page && !content)) throw notFound();
  const adjacent = adjacentPages(slug, "docs");
  const sourcePath = page ? `apps/web/content/docs/${page.path}` : "apps/web/src/docs/content.tsx";
  const title = page?.data.title ?? content?.title ?? entry.label;
  const MdxBody = mdx?.body;
  const FallbackBody = content?.Body;
  const toc = slug === "changelog"
    ? changelogFor().map(({date}) => ({id:date,label:date,depth:2}))
    : page ? toTableOfContentsItems(mdx!.toc) : content?.toc ?? [];
  return <GuidePage key={slug} slug={slug} title={title} description={page?.data.lede ?? content?.lede} toc={toc} actions={{ markdown, pageUrl: guidePath(slug), markdownUrl: `/api/markdown?kind=docs&slug=${encodeURIComponent(slug)}`, title, source: { path: sourcePath, githubUrl: githubSourceHref(sourcePath) }, previous: adjacent.previous, next: adjacent.next }}>{MdxBody ? <MdxBody components={mdxComponents} /> : FallbackBody ? <FallbackBody /> : null}</GuidePage>;
}
