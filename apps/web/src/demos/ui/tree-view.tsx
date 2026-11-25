import * as React from "react";
import { Folder, FileText } from "lucide-react";
import "./tree-view-demo.css";
import { TreeView, type TreeViewItem, type TreeViewProps } from "@/components/ui/tree-view";
import { TableOfContents, type TableOfContentsItem } from "@/components/ui/table-of-contents";
import { useScrollSpy } from "@/components/ui/scroll-spy";

const menuItems: TreeViewItem[] = [{ id: "projects", label: "Projects", children: [
  { id: "website", label: "Website refresh", href: "/projects/website", children: [{ id: "overview", label: "Overview", href: "/projects/website/overview" }, { id: "roadmap", label: "Roadmap", href: "/projects/website/roadmap" }, { id: "research", label: "Research", href: "/projects/website/research" }] },
  { id: "mobile", label: "Mobile app", href: "/projects/mobile", children: [{ id: "prototype", label: "Prototype", href: "/projects/mobile/prototype" }, { id: "release", label: "Release plan", href: "/projects/mobile/release" }] },
] }];
const fileItems: TreeViewItem[] = [{ id: "src", label: "src", children: [{ id: "components", label: "components", children: [{ id: "button", label: "Button.tsx", href: "/files/src/components/Button.tsx" }, { id: "tree", label: "TreeView.tsx", href: "/files/src/components/TreeView.tsx" }] }, { id: "app", label: "App.tsx", href: "/files/src/App.tsx" }] }, { id: "readme", label: "README.md", href: "/files/README.md" }];
const selectableFileItems: TreeViewItem[] = [{ id: "src", label: "src", action: "select", children: [{ id: "components", label: "components", action: "select", children: [{ id: "button", label: "Button.tsx", action: "select" }, { id: "tree", label: "TreeView.tsx", action: "select" }] }, { id: "app", label: "App.tsx", action: "select" }] }];
const codeItems: TreeViewItem[] = [{ id: "root", label: "TreeView", children: [{ id: "branch", label: "Collapsible.Root", children: [{ id: "trigger", label: "Collapsible.Trigger", children: [{ id: "icon-button", label: "IconButton" }] }, { id: "panel", label: "Collapsible.Panel", children: [{ id: "nodes", label: "TreeNode[]" }] }] }] }];
const outlineItems: TableOfContentsItem[] = ["Overview", "Plans", "Billing", "Invoices", "FAQs"].map(label => ({ id: `pricing-${label.toLowerCase()}`, label, depth: 2 }));

export function TreeViewDemo({ items = menuItems, variant = "menu", defaultExpandedIds = ["projects", "website"], activeId: initialActive = "", ...props }: TreeViewProps) {
  const [activeId, setActiveId] = React.useState(initialActive);
  return <TreeView {...props} items={items} variant={variant} defaultExpandedIds={defaultExpandedIds} activeId={activeId} onActiveIdChange={setActiveId} onNavigate={props.onNavigate ?? ((_, event) => event.preventDefault())} aria-label={props["aria-label"] ?? "Project navigation"} />;
}
export function TreeViewPreviewDemo() { return <TreeViewDemo activeId="roadmap" />; }
export function MenuTreeViewDemo() { return <TreeViewThumbnailDemo />; }
export function TreeViewThumbnailDemo() {
  return <TreeViewDemo activeId="roadmap" items={[{ ...menuItems[0], children: [{ ...menuItems[0].children![0], children: menuItems[0].children![0].children!.slice(1) }] }]} />;
}
export function FileTreeViewDemo() { return <TreeViewDemo variant="file" items={fileItems} defaultExpandedIds={["src", "components"]} activeId="tree" aria-label="Project files" />; }
export function FileTreeArrowDemo() { return <TreeViewDemo variant="file" disclosureIndicator="arrow" items={fileItems} defaultExpandedIds={["src", "components"]} activeId="tree" aria-label="Files with branch arrows" />; }
export function TrailingTreeIndicatorDemo() { return <TreeViewDemo variant="file" disclosureIndicator="arrow" disclosurePosition="end" items={fileItems} defaultExpandedIds={["src", "components"]} activeId="tree" aria-label="Files with trailing arrows" />; }
export function LeadingTreeIndicatorDemo() { return <TreeViewDemo disclosurePosition="start" aria-label="Menu with leading arrows" />; }
export function LinkedBranchTreeDemo() { return <TreeViewDemo items={[{ id: "website", label: "Website refresh", href: "/projects/website", action: "navigate", children: [{ id: "roadmap", label: "Roadmap", href: "/projects/website/roadmap" }] }]} defaultExpandedIds={["website"]} activeId="roadmap" aria-label="Project page navigation" />; }
export function FileTreeSelectionDemo() {
  const [activeId, setActiveId] = React.useState("components");
  return <TreeView variant="file" items={selectableFileItems} defaultExpandedIds={["src", "components"]} activeId={activeId} onActiveIdChange={setActiveId} aria-label="Select a project folder" />;
}
export function CodeTreeViewDemo() { return <TreeView variant="code" items={codeItems} aria-label="Tree View composition" />; }
export function NoRailTreeViewDemo() { return <TreeViewDemo rail="none" activeId={undefined} />; }
export function TrunkTreeViewDemo() { return <TreeViewDemo rail="trunk" disclosurePosition="start" activeId={undefined} />; }
export function BranchRailTreeViewDemo() { return <TreeViewDemo rail="branches" disclosurePosition="start" activeId={undefined} />; }
const iconItems: TreeViewItem[] = [{ id: "notes", label: "Notes", icon: <Folder />, children: [{ id: "guide", label: "Guide", icon: <Folder />, children: [{ id: "read", label: "Readme", icon: <FileText />, href: "#readme" }] }] }];
export function LabelIndentTreeViewDemo() { return <TreeViewDemo items={iconItems} disclosurePosition="start" defaultExpandedIds={["notes", "guide"]} aria-label="Label-aligned custom icons" />; }
export function StepIndentTreeViewDemo() { return <TreeViewDemo items={iconItems} disclosurePosition="start" indent="step" defaultExpandedIds={["notes", "guide"]} aria-label="Fixed-step custom icons" />; }
export function NoCounterTreeViewDemo() { return <TreeViewDemo items={menuItems} defaultExpandedIds={["projects"]} activeId={undefined} />; }
export function CounterTreeViewDemo() { return <TreeViewDemo items={menuItems} defaultExpandedIds={["projects"]} counter="children" activeId={undefined} />; }
export function ContentWidthTreeViewDemo() { return <TreeViewDemo itemWidth="content" activeId="roadmap" />; }
export function RowWidthTreeViewDemo() { return <TreeViewDemo itemWidth="row" activeId="roadmap" />; }
export function DisabledTreeViewDemo() { return <TreeViewDemo items={[{ id: "projects", label: "Projects", children: [{ id: "archived", label: "Archived project notes and handover materials", disabled: true }] }]} defaultExpandedIds={["projects"]} activeId={undefined} />; }
export function EmptyTreeViewDemo() { return <TreeView items={[]} emptyLabel="No project folders" aria-label="Project folders" />; }

export function OutlineTreeViewDemo() {
  const [activeId, setActiveId] = React.useState("pricing-billing");
  return <TableOfContents items={outlineItems} activeId={activeId} compact="tree" readingProgress={0.5} onNavigate={(id, event) => { event?.preventDefault(); setActiveId(id); }} />;
}

/** This scrollable document supplies both the section and the actual reading fraction. */
export function MobileTableOfContentsDemo() {
  const articleRef = React.useRef<HTMLDivElement>(null);
  const interactedRef = React.useRef(false);
  const [activeId, setActiveId] = React.useState("mobile-billing");
  const sections = outlineItems.map(item => ({ ...item, id: item.id.replace("pricing-", "mobile-") }));
  const { progress } = useScrollSpy({ ids: sections.map(section => section.id), rootRef: articleRef, contentRef: articleRef, offset: 32, onActiveChange: setActiveId });
  React.useEffect(() => {
    const article = articleRef.current;
    if (!article) return;
    let disposed = false;
    const initialize = () => {
      if (disposed) return;
      if (!interactedRef.current) article.scrollTop = (article.scrollHeight - article.clientHeight) / 2;
    };
    initialize();
    // Font loading can change the scroll range while the fixed viewport stays the same size.
    void document.fonts?.ready.then(initialize);
    return () => { disposed = true; };
  }, []);
  return <div className="ui-tree-view-mobile-example">
    <h2>Pricing guide</h2>
    <TableOfContents items={sections} activeId={activeId} readingProgress={progress} compact="popover" responsive={false} onNavigate={(id, event) => {
      event?.preventDefault();
      const article = articleRef.current;
      const heading = article && [...article.querySelectorAll<HTMLElement>("[id]")].find(node => node.id === id);
      if (!article || !heading) return;
      interactedRef.current = true;
      setActiveId(id);
      article.scrollTop += heading.getBoundingClientRect().top - article.getBoundingClientRect().top;
    }} />
    <div ref={articleRef} className="ui-tree-view-reading-example" onWheel={() => { interactedRef.current = true; }} onPointerDown={() => { interactedRef.current = true; }} onKeyDown={() => { interactedRef.current = true; }} tabIndex={0} role="region" aria-label="Pricing guide article">
      {sections.map((section, index) => <section key={section.id}>
        <h3 id={section.id}>{section.label}</h3>
        <p>{[
          "Choose a plan that fits your team. Every plan includes shared projects and version history.",
          "Start with the essentials. Add seats as your team grows, and change your plan at any time.",
          "Choose monthly or annual billing. Your plan renews on the same date each period.",
          "Download invoices from your billing history. Each invoice includes the plan, seats and billing period.",
          "Plan changes take effect at the next billing period. Contact your account owner to update payment details.",
        ][index]}</p>
      </section>)}
    </div>
  </div>;
}

export { menuItems, fileItems, codeItems, outlineItems, selectableFileItems };
