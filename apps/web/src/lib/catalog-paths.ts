import { COMPONENT_BY_SLUG, COMPONENT_SECTIONS, DOC_GROUPS, DOCS, LIBRARY_GUIDE_SLUGS } from "../inventory.ts";

const aiSlugs = new Set(COMPONENT_SECTIONS.find(section => section.id === "conversational")?.entries.map(entry => entry.slug));
const articleSlugs = new Set(DOC_GROUPS.find(group => group.id === "articles")?.entries.map(entry => entry.slug));

export const catalogOverviews = [
  { section: "ai-elements", path: "/ai-elements/overview", label: "AI elements" },
  { section: "components", path: "/components/overview", label: "UI components" },
] as const;

export function componentPath(slug: string) {
  return `/${aiSlugs.has(slug) ? "ai-elements" : "components"}/${slug}`;
}

export function componentSlugFromPath(path: string) {
  const slug = path.match(/^\/(?:components|ai-elements)\/([^/?#]+)(?:[?#]|$)/)?.[1];
  return slug && Object.hasOwn(COMPONENT_BY_SLUG, slug) ? slug : undefined;
}

export function guidePath(slug: string) {
  if (slug === "libraries") return "/libraries/overview";
  if (LIBRARY_GUIDE_SLUGS.has(slug)) return `/libraries/${slug}`;
  if (articleSlugs.has(slug)) return `/articles/${slug === "guides" ? "overview" : slug}`;
  return `/docs/${slug}`;
}

export function canonicalCatalogHref(href: string) {
  const [, path, suffix] = /^([^?#]*)(.*)$/.exec(href)!;
  if (path === "/components" || path === "/components/") {
    if (suffix === "#ai-components") return "/ai-elements/overview";
    if (suffix === "#ui-components") return "/components/overview";
    return "/components/overview" + suffix;
  }
  if (path === "/brand" || path === "/brand/") return "/brand/overview" + suffix;
  if (path === "/libraries" || path === "/libraries/") return "/libraries/overview" + suffix;
  if (path === "/articles" || path === "/articles/") return "/articles/overview" + suffix;
  if (path === "/ai-elements" || path === "/ai-elements/") return "/ai-elements/overview" + suffix;
  const component = componentSlugFromPath(path);
  if (component) return componentPath(component) + suffix;
  if (path.startsWith("/docs/")) return guidePath(path.slice(6)) + suffix;
  return href;
}

export function guideSlugFromPath(path: string) {
  return DOCS.find(page => guidePath(page.slug) === path)?.slug;
}

export function markdownHrefForPath(path: string) {
  const overview = catalogOverviews.find(page => page.path === path);
  if (overview) return `/api/markdown?kind=catalog&slug=${overview.section}`;
  const component = componentSlugFromPath(path);
  if (component && componentPath(component) === path) return `/api/markdown?kind=components&slug=${encodeURIComponent(component)}`;
  const guide = guideSlugFromPath(path);
  if (guide) return `/api/markdown?kind=docs&slug=${encodeURIComponent(guide)}`;
}
