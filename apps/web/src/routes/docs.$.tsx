import {pageMetadata} from "../brand/seo";
import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { isValidElement, use, type ReactNode } from "react";
import { DOC_BY_SLUG } from "../inventory";
import { GuidePage } from "../website/GuidePage";
import type { TableOfContentsItem } from "../docs/TableOfContents";
import { adjacentPages } from "../docs/navigation";
import { DOC_CONTENT } from "../docs/content";
import { source } from "../lib/source";
import { GITHUB_DEFAULT_BRANCH, GITHUB_REPOSITORY } from "../docs/source";
import { REPOSITORY_PUBLIC } from "../site";
import { mdxComponents } from "../components/mdx";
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

export const Route = createFileRoute("/docs/$")({
  // Unknown slugs fail in the loader (SSR: HTTP 404 with the shell's
  // NotFound) instead of rendering an empty page with status 200.
  loader: async ({ params, location }) => {
    const slug = params._splat ?? "";
    const redirects: Record<string, string> = { skills: "skill/overview", skill: "skill/component-design", documentation: "skill/technical-writing", components: "ui-architecture" };
    const legacy = Object.hasOwn(redirects, slug) ? redirects[slug] : undefined;
    if (legacy) throw redirect({ href: `/docs/${legacy}${location.searchStr}${location.hash ? `#${location.hash}` : ""}`, statusCode: 301 });
    if (!Object.hasOwn(DOC_BY_SLUG, slug)) {
      throw notFound();
    }
    if (!getMdxPage(slug) && !DOC_CONTENT[slug]) {
      throw notFound();
    }
    const page = getMdxPage(slug);
    await page?.data.preload();
    return {};
  },
  head: ({ params }) => {
    const slug = params._splat ?? "";
    const entry = DOC_BY_SLUG[slug];
    if (!Object.hasOwn(DOC_BY_SLUG, slug)) return {meta:[{title:"Not found · Ghost UI"},{name:"robots",content:"noindex, follow"}]};
    const page = getMdxPage(slug);
    return pageMetadata(`/docs/${slug}`, `${page?.data.title ?? entry.label} · Ghost UI docs`, page?.data.description ?? `${entry.label} guidance, examples, and reference for Ghost UI.`);
  },
  component: DocPageRoute,
});

function DocPageRoute() {
  const slug = Route.useParams()._splat ?? "";
  const markdown = "";
  const entry = DOC_BY_SLUG[slug];
  const page = getMdxPage(slug);
  const mdx = page ? use(page.data.load()) : undefined;
  const content = DOC_CONTENT[slug];
  if (!Object.hasOwn(DOC_BY_SLUG, slug) || (!page && !content)) throw notFound();
  const adjacent = adjacentPages(slug, "docs");
  const sourcePath = `apps/web/content/docs/${slug}.mdx`;
  const title = page?.data.title ?? content?.title ?? entry.label;
  const MdxBody = mdx?.body;
  const FallbackBody = content?.Body;
  return <GuidePage key={slug} slug={slug} title={title} description={page?.data.lede ?? content?.lede} toc={page ? toTableOfContentsItems(mdx!.toc) : content?.toc ?? []} actions={{ markdown, pageUrl: `/docs/${slug}`, markdownUrl: `/api/markdown?kind=docs&slug=${encodeURIComponent(slug)}`, title, source: { path: sourcePath, githubUrl: REPOSITORY_PUBLIC ? `${GITHUB_REPOSITORY}/blob/${GITHUB_DEFAULT_BRANCH}/${sourcePath}` : undefined }, previous: adjacent.previous, next: adjacent.next }}>{MdxBody ? <MdxBody components={mdxComponents} /> : FallbackBody ? <FallbackBody /> : null}</GuidePage>;
}
