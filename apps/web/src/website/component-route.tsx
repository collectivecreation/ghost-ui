import componentAliases from "../lib/component-aliases.json";
import { WebsiteHeader } from "./WebsiteShell";
import { ComponentLoadingSkeleton } from "./LoadingState";
import { pageMetadata } from "../brand/seo";
import { notFound, redirect, type ParsedLocation } from "@tanstack/react-router";
import { componentSource } from "../lib/source";
import { COMPONENT_BY_SLUG } from "../inventory";
import { componentPath } from "../lib/catalog-paths";

// Keep route metadata and pending UI separate from the lazy workspace.
export function getComponentPage(slug: string) {
  return componentSource.getPage([slug]);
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
