import { COMPONENT_SECTIONS } from "../inventory";
import pageSummaries from "../docs/page-summaries.generated.json";
import { catalogOverviews, componentPath } from "./catalog-paths";

export type CatalogSection = typeof catalogOverviews[number]["section"];

export function catalogOverview(section: CatalogSection) {
  const overview = catalogOverviews.find(page => page.section === section)!;
  const summaries: Record<string, string> = pageSummaries;
  const description = section === "ai-elements"
    ? "Find interface elements for conversations, model output, and agent activity."
    : "Find React components for forms, navigation, feedback, and data display.";
  const entries = COMPONENT_SECTIONS
    .filter(group => (group.id === "conversational") === (section === "ai-elements"))
    .flatMap(group => group.entries)
    .sort((a, b) => a.label.localeCompare(b.label, "en"))
    .map(entry => ({ ...entry, href: componentPath(entry.slug), description: summaries[`/components/${entry.slug}`] ?? "" }));
  return { ...overview, description, entries };
}

export function catalogMarkdown(section: CatalogSection) {
  const { label, description, entries } = catalogOverview(section);
  return [
    `# ${label}\n\n${description}\n`,
    "| Name | Description |",
    "| --- | --- |",
    ...entries.map(entry => `| [${entry.label}](${entry.href}) | ${entry.description.replace(/\|/g, "\\|").replace(/\s*\n\s*/g, " ")} |`),
    "",
  ].join("\n");
}
