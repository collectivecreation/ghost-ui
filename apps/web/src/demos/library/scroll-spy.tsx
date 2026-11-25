import { useId, useMemo, useRef, useState, type MouseEvent, type ReactNode, type RefObject } from "react";
import { Button } from "@/components/ui/button";
import { Tabs } from "@/components/ui/tabs";
import { ScrollSpy, useScrollSpy, type ScrollSpyState } from "@/components/ui/scroll-spy";
import { TableOfContents, type TableOfContentsItem } from "@/components/ui/table-of-contents";
import "./scroll-spy-demo.css";

const report = [
  { id: "overview", title: "Overview", text: "Teams are moving from search results to answers they can verify. The opportunity is a faster first pass, with a clear path back to the evidence." },
  { id: "needs", title: "What teams need", text: "A useful answer keeps sources close. Product teams need to inspect a claim, compare alternatives and share the reasoning behind a decision." },
  { id: "signals", title: "Adoption signals", text: "Look for repeat use on real tasks. A saved answer is a stronger signal when a teammate can follow its sources and use it to make a decision." },
  { id: "recommendation", title: "Recommendation", text: "Start with a focused research workflow. Let readers move between the summary, evidence and recommendation without losing their place." },
];
const nestedReport = [report[0], report[1], { id: "quality", title: "Source quality", text: "Prioritize original research and show where each claim came from. Keep conflicting evidence visible alongside the synthesis." }, report[2], report[3]];
const thumbnailReport = report.map((section, index) => index === 0 ? { ...section, text: "Teams need answers they can verify, with a clear path back to the evidence." } : section);

function navigate(root: HTMLElement | null, id: string, event?: MouseEvent<HTMLAnchorElement>) {
  if (!root || event && (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)) return;
  const target = [...root.querySelectorAll<HTMLElement>("[id]")].find(node => node.id === id);
  if (!target) return;
  event?.preventDefault();
  const keyboard = !event || event.detail === 0;
  root.scrollTo({ top: root.scrollTop + target.getBoundingClientRect().top - root.getBoundingClientRect().top - root.clientTop - 20, behavior: keyboard || matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  target.focus({ preventScroll: true });
}

function useReport(sections = report) {
  const prefix = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const items = useMemo(() => sections.map(section => ({ id: `${prefix}-${section.id}`, label: section.title, depth: section.id === "quality" ? 4 : 3 })), [prefix, sections]);
  const spy = useScrollSpy({ rootRef, ids: items.map(item => item.id) });
  return { rootRef, items, spy };
}

function Brief({ rootRef, items, navigation, children, className = "", sections = report }: {
  rootRef: RefObject<HTMLDivElement | null>;
  items: TableOfContentsItem[];
  navigation: ReactNode;
  children?: ReactNode;
  className?: string;
  sections?: typeof report;
}) {
  return <div className={`scroll-spy-demo ${className}`}>
    <div className="scroll-spy-demo__workspace">
      <div className="scroll-spy-demo__navigation">{navigation}</div>
      <div ref={rootRef} className="scroll-spy-demo__reader" data-workspace-scroll="native" tabIndex={0} role="region" aria-label="Research brief">
        <div className="scroll-spy-demo__content">
          {sections.map((section, index) => {
            const Heading = items[index].depth === 4 ? "h4" : "h3";
            return <section key={section.id} id={items[index].id} tabIndex={-1}><Heading>{section.title}</Heading><p>{section.text}</p></section>;
          })}
          {children}
        </div>
      </div>
    </div>
  </div>;
}

export function ScrollSpyDemo() {
  const { rootRef, items, spy } = useReport();
  return <Brief rootRef={rootRef} items={items} navigation={<TableOfContents items={items} activeId={spy.activeId} compact="tree" label="In this brief" onNavigate={(id, event) => navigate(rootRef.current, id, event)} />} />;
}

export function NestedScrollSpyDemo() {
  const { rootRef, items, spy } = useReport(nestedReport);
  return <Brief rootRef={rootRef} items={items} sections={nestedReport} navigation={<TableOfContents items={items} activeId={spy.activeId} compact="tree" label="In this brief" onNavigate={(id, event) => navigate(rootRef.current, id, event)} />} />;
}

export function CompactScrollSpyDemo() {
  const { rootRef, items, spy } = useReport();
  return <Brief className="scroll-spy-demo--compact" rootRef={rootRef} items={items} navigation={<TableOfContents items={items} activeId={spy.activeId} readingProgress={spy.progress} compact="popover" responsive={false} label="In this brief" onNavigate={(id, event) => navigate(rootRef.current, id, event)} />} />;
}

export function CustomScrollSpyDemo() {
  const { rootRef, items, spy } = useReport();
  return <Brief className="scroll-spy-demo--links" rootRef={rootRef} items={items} navigation={<Tabs value={spy.activeId ?? ""} onValueChange={(value) => navigate(rootRef.current, String(value))} variant="line" size="sm"><Tabs.List aria-label="Research sections">{items.map(item => <Tabs.Tab key={item.id} value={item.id}>{item.label}</Tabs.Tab>)}</Tabs.List></Tabs>} />;
}

export function DynamicScrollSpyDemo() {
  const prefix = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [appended, setAppended] = useState(false);
  const [spy, setSpy] = useState<ScrollSpyState>({ activeId: undefined, progress: 0 });
  const sections = appended ? [...report, { id: "follow-up", title: "Follow-up study", text: "Interview teams after two weeks of use. Compare the answers they saved with the decisions they made, and record where evidence was missing." }] : report;
  // Reserve the incoming ID: DOM observation discovers it when the section arrives.
  const ids = [...report.map(section => `${prefix}-${section.id}`), `${prefix}-follow-up`];
  const items = sections.map(section => ({ id: `${prefix}-${section.id}`, label: section.title, depth: 3 }));
  return <>
    <ScrollSpy rootRef={rootRef} ids={ids} onChange={setSpy} />
    <Brief rootRef={rootRef} items={items} sections={sections} navigation={<TableOfContents items={items} activeId={spy.activeId} compact="tree" label="In this brief" onNavigate={(id, event) => navigate(rootRef.current, id, event)} />}>
      {!appended && <Button variant="outline" onClick={() => setAppended(true)}>Add follow-up study</Button>}
    </Brief>
  </>;
}

export function Thumbnail() {
  const { rootRef, items, spy } = useReport();
  return <Brief className="scroll-spy-demo--thumbnail" rootRef={rootRef} items={items} sections={thumbnailReport} navigation={<TableOfContents items={items} activeId={spy.activeId} compact="tree" label="In this brief" onNavigate={(id, event) => navigate(rootRef.current, id, event)} />} />;
}

export default ScrollSpyDemo;
