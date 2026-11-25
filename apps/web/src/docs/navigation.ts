import { SIDEBAR_COMPONENT_SECTIONS, DOC_GROUPS, LIBRARIES } from "../inventory";

export interface AdjacentPage { label: string; href: string }

/** Main documentation follows the sidebar; domain guides retain their own sequence. */
export function navigationEntries(kind: "components" | "docs") {
  return kind === "components"
    ? SIDEBAR_COMPONENT_SECTIONS.flatMap((section) => section.entries)
    : DOC_GROUPS.filter(group => group.id !== "articles").flatMap(group => group.entries);
}

export function adjacentPages(slug: string, kind: "components" | "docs") {
  if (kind === "docs" && slug === "libraries") return {};
  const page = (entry: { slug: string; label: string }, section: "components" | "docs"): AdjacentPage =>
    ({ label: entry.label, href: `/${section}/${entry.slug}` });
  const library = kind === "docs" ? LIBRARIES.find(group => group.guides.some(guide => guide.slug === slug)) : undefined;
  const articles = kind === "docs" ? DOC_GROUPS.find(group => group.id === "articles" && group.entries.some(entry => entry.slug === slug)) : undefined;
  const entries = library || articles
    ? (library?.guides ?? articles!.entries).map(entry => page(entry, "docs"))
    : [
      ...DOC_GROUPS.filter(group => group.id === "getting-started").flatMap(group => group.entries.map(entry => page(entry, "docs"))),
      {label: "Components", href: "/components"},
      ...navigationEntries("components").map(entry => page(entry, "components")),
      ...DOC_GROUPS.filter(group => group.id !== "getting-started" && group.id !== "articles").flatMap(group => group.entries.map(entry => page(entry, "docs"))),
    ];
  const index = entries.findIndex(entry => entry.href === (kind === "components" && !slug ? "/components" : `/${kind}/${slug}`));
  return { previous: index >= 0 ? entries[index - 1] : undefined, next: index >= 0 ? entries[index + 1] : undefined };
}
