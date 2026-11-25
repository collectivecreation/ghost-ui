import * as React from "react";
import { TableOfContents, type TableOfContentsItem } from "@/components/ui/table-of-contents";

const headings: TableOfContentsItem[] = [
  { id: "overview", label: "Overview", depth: 2, href: "#overview" },
  { id: "principles", label: "Principles", depth: 2, href: "#principles" },
  { id: "calm-controls", label: "Calm controls keep content visible", depth: 3, href: "#calm-controls" },
  { id: "native-links", label: "Native links preserve browser behavior", depth: 3, href: "#native-links" },
  { id: "states", label: "States and boundaries", depth: 2, href: "#states" },
  { id: "keyboard", label: "Keyboard and reduced motion", depth: 3, href: "#keyboard" },
  { id: "api", label: "API reference", depth: 2, href: "#api" },
  { id: "props", label: "Properties", depth: 3, href: "#props" },
  { id: "events", label: "Navigation events", depth: 4, href: "#events" },
];

function useDemoNavigation() {
  const [activeId, setActiveId] = React.useState("overview");
  const onNavigate = React.useCallback((id: string, event?: React.MouseEvent<HTMLAnchorElement>) => {
    event?.preventDefault();
    setActiveId(id);
  }, []);
  return { activeId, onNavigate };
}

export function NestedTableOfContentsDemo() {
  const { activeId, onNavigate } = useDemoNavigation();
  return <div className="ui-demo-stack">
    <TableOfContents items={headings} activeId={activeId} onNavigate={onNavigate} compact="tree" readingProgress={3 / 9} />
  </div>;
}

export function CompactTableOfContentsDemo() {
  const { activeId, onNavigate } = useDemoNavigation();
  return <div className="ui-demo-stack">
    <TableOfContents items={headings.slice(0, 6)} activeId={activeId} onNavigate={onNavigate} compact="select" responsive={false} readingProgress={2 / 6} />
  </div>;
}

export function HiddenTableOfContentsDemo() {
  const { activeId, onNavigate } = useDemoNavigation();
  return <div className="ui-demo-stack">
    <TableOfContents items={headings.slice(0, 6)} activeId={activeId} onNavigate={onNavigate} compact="hidden" label="Contents" />
  </div>;
}

export function DepthLimitedTableOfContentsDemo() {
  const { activeId, onNavigate } = useDemoNavigation();
  const [expandedIds, setExpandedIds] = React.useState(["principles"]);
  return <div className="ui-demo-stack">
    <TableOfContents items={headings} activeId={activeId} onNavigate={onNavigate} compact="tree" collapsible maxDepth={3} defaultExpandedIds={["principles"]} expandedIds={expandedIds} onExpandedIdsChange={setExpandedIds} label="Sections through level three" />
  </div>;
}

export { headings };
