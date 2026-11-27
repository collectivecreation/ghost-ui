import { COMPONENT_SECTIONS, SIDEBAR_COMPONENT_SECTIONS, DOC_GROUPS, LIBRARIES } from "../inventory";
import { catalogOverviews, componentPath, guidePath } from "../lib/catalog-paths";

export interface AdjacentPage { label: string; href: string }

/** Main documentation follows the sidebar; domain guides retain their own sequence. */
export function navigationEntries(kind: "components" | "docs") {
  return kind === "components"
    ? SIDEBAR_COMPONENT_SECTIONS.flatMap((section) => section.entries)
    : DOC_GROUPS.filter(group => group.id !== "articles").flatMap(group => group.entries);
}

export function adjacentPages(slug: string, kind: "components" | "ai-elements" | "docs") {
  if (kind === "docs" && slug === "libraries") return {};
  const guide = (entry: { slug: string; label: string }): AdjacentPage => ({label: entry.label, href: guidePath(entry.slug)});
  const library = kind === "docs" ? LIBRARIES.find(group => group.guides.some(entry => entry.slug === slug)) : undefined;
  const articles = kind === "docs" ? DOC_GROUPS.find(group => group.id === "articles" && group.entries.some(entry => entry.slug === slug)) : undefined;
  const entries = library || articles
    ? (library?.guides ?? articles!.entries).map(guide)
    : [
      ...DOC_GROUPS.filter(group => group.id === "getting-started").flatMap(group => group.entries.map(guide)),
      ...catalogOverviews.flatMap(overview => [
        {label: overview.label, href: overview.path},
        ...COMPONENT_SECTIONS.filter(group => (group.id === "conversational") === (overview.section === "ai-elements"))
          .flatMap(group => group.entries).sort((a, b) => a.label.localeCompare(b.label, "en"))
          .map(entry => ({label: entry.label, href: componentPath(entry.slug)})),
      ]),
      ...DOC_GROUPS.filter(group => group.id !== "getting-started" && group.id !== "articles").flatMap(group => group.entries.map(guide)),
    ];
  const path = kind === "docs" ? guidePath(slug) : slug ? componentPath(slug) : `/${kind}/overview`;
  const index = entries.findIndex(entry => entry.href === path);
  return { previous: index >= 0 ? entries[index - 1] : undefined, next: index >= 0 ? entries[index + 1] : undefined };
}
