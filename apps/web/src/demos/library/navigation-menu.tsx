import { useState, type MouseEvent, type ReactNode } from "react";
import { ArrowUpRight, BookOpen, ChevronDown, ChevronRight, FileText, Folder, Layers } from "lucide-react";
import { Astroid } from "@/components/ui/internal/astroid";
import { Button } from "@/components/ui/button";
import { NavigationMenu } from "@/components/ui/navigation-menu";
import { TreeView, type TreeViewItem } from "@/components/ui/tree-view";
import "./navigation-menu-demo.css";

type Destination = { id: string; label: string; description?: string; icon?: ReactNode };
const projects: Destination[] = [
  { id: "research", label: "Research" },
  { id: "roadmap", label: "Roadmap" },
  { id: "archive", label: "Archive" },
];
const templateGroups = [
  { label: "Writing", items: [
    { id: "research-brief", label: "Research brief", description: "Frame the next product question.", icon: <BookOpen aria-hidden="true" /> },
    { id: "meeting-recap", label: "Meeting recap", description: "Turn notes into decisions.", icon: <FileText aria-hidden="true" /> },
  ] },
  { label: "Workflows", items: [
    { id: "review-queue", label: "Review queue", description: "Keep drafts ready for review.", icon: <Layers aria-hidden="true" /> },
    { id: "daily-digest", label: "Daily digest", description: "Catch up on project changes.", icon: <Astroid aria-hidden="true" /> },
  ] },
];
const documentation: Destination[] = [
  { id: "getting-started", label: "Getting started" },
  { id: "guides", label: "Guides" },
  { id: "api-reference", label: "API reference" },
];
function MenuShell({ className, side, container, boundary }: { className?: string; side?: "right"; container?: HTMLElement | null; boundary?: HTMLElement | null }) {
  return <NavigationMenu.Portal container={container}><NavigationMenu.Positioner align="start" side={side} collisionBoundary={boundary ?? undefined}>
    <NavigationMenu.Popup className={className}><NavigationMenu.Arrow /><NavigationMenu.Viewport /></NavigationMenu.Popup>
  </NavigationMenu.Positioner></NavigationMenu.Portal>;
}
function Trigger({ children }: { children: ReactNode }) {
  return <NavigationMenu.Trigger render={<Button variant="ghost" />}>
    {children}<NavigationMenu.Icon><ChevronDown aria-hidden="true" /></NavigationMenu.Icon>
  </NavigationMenu.Trigger>;
}
function NestedTrigger({ children }: { children: ReactNode }) {
  return <NavigationMenu.Trigger render={<button />}>
    {children}<NavigationMenu.Icon><ChevronRight aria-hidden="true" /></NavigationMenu.Icon>
  </NavigationMenu.Trigger>;
}
function DemoFrame({ children, popupClassName, docs = false, className, contained = true }: { children: ReactNode; popupClassName?: string; docs?: boolean; className?: string; contained?: boolean }) {
  const [value, setValue] = useState<string | null>(null);
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  const keepDemoHere = (event: MouseEvent<HTMLDivElement>) => {
    if (!(event.target instanceof Element) || !event.target.closest("a")) return;
    event.preventDefault();
    if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey) setValue(null);
  };
  return <div ref={setContainer} className={["web-navigation-menu-demo", className].filter(Boolean).join(" ")} onClick={keepDemoHere} onAuxClick={keepDemoHere}>
    <NavigationMenu.Root aria-label="Workspace navigation" value={value} onValueChange={setValue}>
      <NavigationMenu.List>{children}{docs && <NavigationMenu.Item><Button variant="ghost" nativeButton={false} render={<NavigationMenu.Link href="#" />}>Docs</Button></NavigationMenu.Item>}</NavigationMenu.List>
      <MenuShell className={popupClassName} container={contained ? container : undefined} boundary={contained ? container?.closest(".workspace-stage") : undefined} />
    </NavigationMenu.Root>
  </div>;
}
function MenuItem({ value, label, children, className }: { value: string; label: string; children: ReactNode; className?: string }) {
  return <NavigationMenu.Item value={value}><Trigger>{label}</Trigger><NavigationMenu.Content className={className}>{children}</NavigationMenu.Content></NavigationMenu.Item>;
}
function Destinations({ items, current, onChoose }: { items: Destination[]; current?: string; onChoose?: (id: string) => void }) {
  return <ul className="web-navigation-destinations">{items.map(({ id, label, description, icon }) => <li key={id}>
    <NavigationMenu.Link href="#" active={current === id} onClick={event => { if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey) onChoose?.(id); }}>
      {icon}<span className="ui-navigation-description"><span>{label}</span>{description && <small>{description}</small>}</span>
    </NavigationMenu.Link>
  </li>)}</ul>;
}
function TemplateGroups({ current, onChoose }: { current?: string; onChoose?: (id: string) => void }) {
  return <div className="ui-navigation-columns">{templateGroups.map(group => <section key={group.label} aria-label={group.label}>
    <div className="ui-menu-label ui-navigation-group-label">{group.label}</div><Destinations current={current} onChoose={onChoose} items={group.items.map(({ icon: _icon, ...item }) => item)} />
  </section>)}</div>;
}
function NavigationDemo({ contained = true }: { contained?: boolean }) {
  return <DemoFrame docs contained={contained}><MenuItem value="projects" label="Projects"><Destinations items={projects} /></MenuItem><MenuItem value="templates" label="Templates"><TemplateGroups /></MenuItem></DemoFrame>;
}
export default function Demo() { return <NavigationDemo />; }

// Four tiers beneath Projects; placeholder links remain inside this demo.
const projectTree: TreeViewItem[] = [
  { id: "research", label: "Research", children: [
    { id: "interviews", label: "Interviews", children: [
      { id: "onboarding", label: "Onboarding", children: [
        { id: "session-notes", label: "Session notes", href: "#" },
        { id: "findings", label: "Findings", href: "#" },
      ] },
      { id: "activation", label: "Activation", children: [
        { id: "activation-notes", label: "Session notes", href: "#" },
        { id: "activation-findings", label: "Findings", href: "#" },
      ] },
    ] },
    { id: "surveys", label: "Surveys", children: [
      { id: "product-fit", label: "Product fit", children: [
        { id: "responses", label: "Responses", href: "#" },
        { id: "summary", label: "Summary", href: "#" },
      ] },
    ] },
  ] },
  { id: "delivery", label: "Delivery", children: [
    { id: "releases", label: "Releases", children: [
      { id: "agents", label: "Scheduled agents", children: [
        { id: "launch-plan", label: "Launch plan", href: "#" },
        { id: "release-notes", label: "Release notes", href: "#" },
      ] },
    ] },
    { id: "planning", label: "Planning", children: [
      { id: "next-cycle", label: "Next cycle", children: [
        { id: "roadmap", label: "Roadmap", href: "#" },
        { id: "checklist", label: "Checklist", href: "#" },
      ] },
    ] },
  ] },
];
function NestedFrame({ children, popupClassName }: { children: ReactNode; popupClassName?: string }) {
  return <DemoFrame popupClassName={popupClassName}><MenuItem value="projects" label="Projects">{children}</MenuItem></DemoFrame>;
}
function FlyoutTier({ items }: { items: TreeViewItem[] }) {
  return <NavigationMenu.Root orientation="vertical" className="ui-navigation-nested-popup"><NavigationMenu.List>
    {items.map(item => <NavigationMenu.Item key={item.id} value={item.id}>
      {item.children?.length ? <><NestedTrigger>{item.label}</NestedTrigger><NavigationMenu.Content><FlyoutTier items={item.children} /></NavigationMenu.Content></> : <NavigationMenu.Link href="#">{item.label}</NavigationMenu.Link>}
    </NavigationMenu.Item>)}
  </NavigationMenu.List><MenuShell side="right" /></NavigationMenu.Root>;
}
export function NestedPopup() { return <NestedFrame><FlyoutTier items={projectTree} /></NestedFrame>; }
function InlineProjects() {
  const [expanded, setExpanded] = useState<string[]>([]);
  const [active, setActive] = useState<string>();
  return <TreeView aria-label="Projects" variant="menu" itemWidth="row" disclosurePosition="end" items={projectTree}
    expandedIds={expanded} activeId={active} renderLink={<NavigationMenu.Link />}
    onExpandedIdsChange={next => {
      setActive(next.find(id => !expanded.includes(id)) ?? expanded.find(id => !next.includes(id)));
      setExpanded(next);
    }} />;
}
export function NestedInline() { return <NestedFrame><InlineProjects /></NestedFrame>; }
function SplitTier({ items, path, onPathChange, level = 0 }: { items: TreeViewItem[]; path: string[]; onPathChange: (path: string[]) => void; level?: number }) {
  const category = path[level] ?? null;
  if (!items.some(item => item.children?.length)) return <ul className="web-navigation-split-leaves">{items.map(item => <li key={item.id}><NavigationMenu.Link href="#">{item.label}</NavigationMenu.Link></li>)}</ul>;
  return <NavigationMenu.Root aria-label="Project sections" orientation="vertical" value={category} onValueChange={next => { if (next !== null && next !== category) onPathChange([...path.slice(0, level), next]); }} className="web-navigation-split">
    <NavigationMenu.List>{items.map(item => <NavigationMenu.Item key={item.id} value={item.id}>
      <NestedTrigger>{item.label}</NestedTrigger><NavigationMenu.Content><SplitTier items={item.children ?? []} path={path} onPathChange={onPathChange} level={level + 1} /></NavigationMenu.Content>
    </NavigationMenu.Item>)}</NavigationMenu.List><NavigationMenu.Viewport hidden={category === null} />
  </NavigationMenu.Root>;
}
function SplitProjects() {
  const [path, setPath] = useState<string[]>([]);
  return <SplitTier items={projectTree} path={path} onPathChange={setPath} />;
}
export function NestedSplit() { return <NestedFrame popupClassName="web-navigation-popup--split"><SplitProjects /></NestedFrame>; }
export function ActiveRoute() {
  const [current, setCurrent] = useState(projects[0].id);
  return <DemoFrame>
    <MenuItem value="projects" label="Projects"><Destinations items={projects} current={current} onChoose={setCurrent} /></MenuItem>
    <MenuItem value="templates" label="Templates"><TemplateGroups current={current} onChoose={setCurrent} /></MenuItem>
    <MenuItem value="docs" label="Docs"><Destinations items={documentation} current={current} onChoose={setCurrent} /></MenuItem>
  </DemoFrame>;
}
function ReleasePanel() {
  return <div className="web-navigation-mixed">
    <section aria-label="Workspace"><div className="ui-menu-label ui-navigation-group-label">Workspace</div><Destinations items={projects} /></section>
    <section className="web-navigation-release" aria-label="Scheduled agents">
      <div className="web-navigation-product-image" role="img" aria-label="Scheduled research agent: weekly customer insights report">
        <div className="web-navigation-agent-card"><span><Astroid aria-hidden="true" />Customer insights</span><span className="web-navigation-agent-schedule">Every Monday · 9:00 AM</span><div className="web-navigation-agent-result"><span /><span /><span /></div><span className="web-navigation-agent-status">Report ready</span></div>
      </div>
      <div className="web-navigation-release-copy"><span className="ui-menu-label">New release</span><span>Research on your schedule</span><p>Let agents turn customer feedback into a weekly brief.</p><Button variant="ghost" size="sm" nativeButton={false} render={<a href="#" />} trailingIcon={<ArrowUpRight aria-hidden="true" />}>Meet scheduled agents</Button></div>
    </section>
  </div>;
}
export function ContentStructures() {
  return <DemoFrame className="web-navigation-menu-demo--organization">
    <MenuItem value="projects" label="Projects"><Destinations items={projects} /></MenuItem>
    <MenuItem value="templates" label="Templates"><TemplateGroups /></MenuItem>
    <MenuItem value="explore" label="Explore" className="web-navigation-content--grid"><Destinations items={templateGroups.flatMap(group => group.items).map(({ icon: _icon, ...item }) => item)} /></MenuItem>
    <MenuItem value="updates" label="What's new" className="web-navigation-content--mixed"><ReleasePanel /></MenuItem>
  </DemoFrame>;
}
export function ItemCompositions() {
  return <DemoFrame>
    <MenuItem value="projects" label="Projects"><Destinations items={projects} /></MenuItem>
    <MenuItem value="collections" label="Collections"><Destinations items={projects.map(item => ({ ...item, icon: <Folder aria-hidden="true" /> }))} /></MenuItem>
    <MenuItem value="templates" label="Templates"><Destinations items={templateGroups[0].items.map(({ icon: _icon, ...item }) => item)} /></MenuItem>
  </DemoFrame>;
}
export function LongMenu() {
  return <DemoFrame><MenuItem value="all" label="All templates" className="ui-navigation-long"><Destinations items={[
    { id: "planning", label: "Planning and prioritization" },
    { id: "research", label: "Product research and customer interviews" },
    { id: "design", label: "Design systems and shared components" },
    { id: "engineering", label: "Engineering delivery and release planning" },
    { id: "analytics", label: "Analytics and reporting" },
    { id: "team", label: "Team notes and decisions" },
  ]} /></MenuItem></DemoFrame>;
}
export function Thumbnail() { return <div className="navigation-menu-thumbnail"><NavigationDemo contained={false} /></div>; }
