import {Table} from "@/components/ui/table";
import {COMPONENT_SECTIONS} from "../inventory";
import pageSummaries from "../docs/page-summaries.generated.json";
import {adjacentPages} from "../docs/navigation";
import {DocHeading} from "../docs/DocHeading";
import {GuidePage} from "./GuidePage";
import {SiteLink} from "./SiteLink";

const descriptions: Record<string, string> = pageSummaries;
const bodyCellStyle = {paddingBlock: "var(--space-2)", verticalAlign: "top"} as const;
const sections = [
  {id: "ai-components", heading: "AI components", entries: COMPONENT_SECTIONS.filter(section => section.id === "conversational").flatMap(section => section.entries)},
  {id: "ui-components", heading: "UI components", entries: COMPONENT_SECTIONS.filter(section => section.id !== "conversational").flatMap(section => section.entries)},
].map(section => ({...section, entries: [...section.entries].sort((a, b) => a.label.localeCompare(b.label, "en"))}));
const markdown = ["# Components", "Find the component for your task.", ...sections.map(section => [
  `## ${section.heading}`, "| No. | Name | Description |", "| --- | --- | --- |",
  ...section.entries.map((component, index) => `| ${index + 1} | [${component.label}](/components/${component.slug}) | ${(descriptions[`/components/${component.slug}`] ?? "").replace(/\|/g, "\\|").replace(/\n/g, " ")} |`),
].join("\n"))].join("\n\n");

export function ComponentsIndex() {
  return <GuidePage slug="components" title="Components" description="Find the component for your task." toc={sections.map(section => ({id:section.id, label:section.heading, depth:2}))} actions={{markdown, pageUrl: "/components", markdownUrl: "", title: "Components", ...adjacentPages("", "components")}}>
    {sections.map(section => <section key={section.id} aria-labelledby={section.id}>
      <DocHeading as="h2" id={section.id}>{section.heading}</DocHeading>
      <Table aria-label={section.heading} layout="wrap">
        <Table.Header><Table.Row><Table.Head widthMode="fit">No.</Table.Head><Table.Head widthMode="fit">Name</Table.Head><Table.Head widthMode="fill">Description</Table.Head></Table.Row></Table.Header>
        <Table.Body>{section.entries.map((component, index) => <Table.Row key={component.slug}>
          <Table.Cell widthMode="fit" style={bodyCellStyle}>{index + 1}</Table.Cell>
          <Table.Cell widthMode="fit" style={bodyCellStyle}><SiteLink to="/components/$slug" params={{slug: component.slug}}>{component.label}</SiteLink></Table.Cell>
          <Table.Cell widthMode="fill" style={bodyCellStyle}>{descriptions[`/components/${component.slug}`]}</Table.Cell>
        </Table.Row>)}</Table.Body>
      </Table>
    </section>)}
  </GuidePage>;
}
