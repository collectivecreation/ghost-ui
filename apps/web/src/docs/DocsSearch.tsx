import {useEffect, useLayoutEffect, useRef, useState, type ComponentProps, type CSSProperties, type ReactNode} from "react";
import {CatchBoundary, createLink, useRouterState} from "@tanstack/react-router";
import type {LucideIcon} from "lucide-react";
import {pageCategoryIcons} from "./page-action-icons";
import {componentPath, componentSlugFromPath, guidePath} from "../lib/catalog-paths";
import {Sidebar} from "@/components/ui/sidebar";
import {labelPresentationClassName} from "@/components/ui/internal/label-presentation";
import {SharedBackground} from "@/components/ui/shared-background";
import {PreviewCard} from "@/components/ui/preview-card";
import {LayerCard} from "@/components/ui/layer-card";
import {COMPONENT_SECTIONS, DOC_GROUPS, LIBRARIES, COMPONENT_BY_SLUG, type ComponentEntry} from "../inventory";
import {brandPages} from "../brand/model";
import {Mascot} from "../brand/MascotFigure";
import {demos} from "../demos/registry";
import {SiteLink} from "../website/SiteLink";
import "./sidebar-previews.css";

const collator = new Intl.Collator("en", {sensitivity:"base"});
const sections = COMPONENT_SECTIONS;
const [gettingStarted, ...docGroups] = DOC_GROUPS;
const aiComponents = sections.find(section => section.id === "conversational")?.entries ?? [];
const uiComponents = sections.filter(section => section.id !== "conversational").flatMap(section => section.entries).sort((a, b) => collator.compare(a.label, b.label));
function Section({label, icon: Icon, active, children}: {label: string; icon: LucideIcon; active?: boolean; children: ReactNode}) {
  const [open, setOpen] = useState(true);
  useEffect(() => {if (active) setOpen(true);}, [active]);
  return <Sidebar.Group open={open} onOpenChange={setOpen}>
    <Sidebar.GroupTrigger className={labelPresentationClassName("docs-sidebar-section")}>
      <span className="docs-sidebar-group-label"><Icon aria-hidden="true"/><span>{label}</span></span>
    </Sidebar.GroupTrigger>
    <Sidebar.GroupContent>{children}</Sidebar.GroupContent>
  </Sidebar.Group>;
}
function DocsSidebarItem({children, ...props}: ComponentProps<typeof Sidebar.Item>) {
  return <Sidebar.Item {...props}>{children}{props["aria-current"] === "page" && <Mascot character="ember" size={20} variant="filled" float={false} className="docs-sidebar-ember"/>}</Sidebar.Item>;
}
const Link = createLink(DocsSidebarItem);
const PreviewLink = createLink(PreviewCard.Trigger);
export type CurrentPageDirection = "up" | "down" | null;

function scrollport(scroller: HTMLElement) {
  const top = scroller.getBoundingClientRect().top + scroller.clientTop;
  return {top, bottom: top + scroller.clientHeight};
}

export function currentPageDirection(scroller: HTMLElement): CurrentPageDirection {
  const active = scroller.querySelector<HTMLElement>('[aria-current="page"]');
  if (!active) return null;
  const item = active.getBoundingClientRect();
  const viewport = scrollport(scroller);
  if (!scroller.clientHeight || !Number.isFinite(item.top + item.bottom + viewport.top + viewport.bottom)) return "down";
  return item.top < viewport.top ? "up" : item.bottom > viewport.bottom ? "down" : null;
}

export function scrollCurrentPage(scroller: HTMLElement, behavior: ScrollBehavior, alignment: "center" | "nearest") {
  const active = scroller.querySelector<HTMLElement>('[aria-current="page"]');
  if (!active || !scroller.clientHeight) return null;
  const item = active.getBoundingClientRect();
  const viewport = scrollport(scroller);
  let top = scroller.scrollTop;
  if (alignment === "center") {
    top += item.top + item.height / 2 - (viewport.top + scroller.clientHeight / 2);
  } else if (item.top < viewport.top) {
    top += item.top - viewport.top;
  } else if (item.bottom > viewport.bottom) {
    top += item.bottom - viewport.bottom;
  } else {
    return active;
  }
  scroller.scrollTo({top: Math.max(0, Math.min(top, scroller.scrollHeight - scroller.clientHeight)), behavior});
  return active;
}

function ComponentLink({slug, label, onNavigate, previews, previewOpen, onPreviewPointer, onPreviewFocus}: {slug:string; label:string; onNavigate:()=>void; previews:boolean; previewOpen:boolean; onPreviewPointer:()=>void; onPreviewFocus:()=>void}) {
  return previews && demos[slug]
    ? <PreviewLink to={componentPath(slug)} onClick={onNavigate} onPointerEnter={onPreviewPointer} onFocus={onPreviewFocus} activeProps={{"aria-current":"page"}} payload={slug} delay={previewOpen ? 0 : 250} closeDelay={150} render={<DocsSidebarItem/>}>{label}</PreviewLink>
    : <Link to={componentPath(slug)} onClick={onNavigate} activeProps={{"aria-current":"page"}}>{label}</Link>;
}
function ComponentThumbnail({slug}: {slug:string}) {
  const demo = demos[slug];
  const Thumbnail = demo?.Thumbnail ?? demo?.Component;
  return Thumbnail ? <Thumbnail/> : null;
}
function Group({label, icon, children, active, defaultOpen = false}: {label:string; icon?:ReactNode; children:ReactNode; active:boolean; defaultOpen?:boolean}) {
  const [open, setOpen] = useState(active || defaultOpen);
  useEffect(() => {if (active) setOpen(true);}, [active]);
  return <Sidebar.Group open={open} onOpenChange={setOpen}>
    <Sidebar.GroupTrigger>{icon ? <span className="docs-sidebar-group-label">{icon}<span>{label}</span></span> : label}</Sidebar.GroupTrigger>
    <Sidebar.GroupContent>{children}</Sidebar.GroupContent>
  </Sidebar.Group>;
}
export function DocsSearch({onNavigate, componentPreviews = true, search, revealCurrent = true, showHome = false}: {onNavigate:()=>void; componentPreviews?:boolean; search?:ReactNode; revealCurrent?:boolean; showHome?:boolean}) {
  const path = useRouterState({select:state => state.location.pathname});
  const navigationRef = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (!revealCurrent) return;
    const frame = requestAnimationFrame(() => {
      const navigation = navigationRef.current;
      const active = navigation?.querySelector<HTMLElement>('[aria-current="page"]');
      const scroller = navigation?.closest<HTMLElement>(".ui-sidebar__core, .ui-drawer-core");
      if (active && scroller && currentPageDirection(scroller)) scrollCurrentPage(scroller, "instant", "nearest");
    });
    return () => cancelAnimationFrame(frame);
  }, [path, revealCurrent]);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewMotion, setPreviewMotion] = useState(false);
  useEffect(() => {setPreviewOpen(false);setPreviewMotion(false);}, [path, componentPreviews]);
  const navigate = () => {setPreviewOpen(false);setPreviewMotion(false);onNavigate();};
  const docActive = (items:readonly {slug:string}[]) => items.some(entry => path === guidePath(entry.slug));
  const componentActive = (items:readonly string[]) => items.some(slug => componentSlugFromPath(path) === slug);
  const docLinks = (items:readonly {slug:string;label:string}[]) => <Sidebar.List>{items.map(entry => <li key={entry.slug}><Link to={guidePath(entry.slug)} onClick={navigate} activeProps={{"aria-current":"page"}}>{entry.label}</Link></li>)}</Sidebar.List>;
  const componentLinks = (items:readonly ComponentEntry[]) => <Sidebar.List>{items.map(entry => <li key={entry.slug}><ComponentLink slug={entry.slug} label={entry.label} onNavigate={navigate} previews={componentPreviews} previewOpen={previewOpen} onPreviewPointer={() => setPreviewMotion(true)} onPreviewFocus={() => setPreviewMotion(false)}/></li>)}</Sidebar.List>;
  return <PreviewCard.Root<string> open={componentPreviews && previewOpen} onOpenChange={setPreviewOpen}>{({payload}) => <>
    <SharedBackground className="docs-sidebar-hover" inset={0} targetSelector='.ui-sidebar__item:not([aria-current="page"])'>
    <Sidebar.Navigation ref={navigationRef} className="docs-sidebar-navigation" aria-label="All documentation">
    {search}
    {showHome && path !== "/" && <Sidebar.List><li><Link to="/" onClick={navigate}>Home</Link></li></Sidebar.List>}
    <Section label={gettingStarted.label} icon={pageCategoryIcons["getting-started"]} active={DOC_GROUPS.some(group => docActive(group.entries))}>
      {docLinks(gettingStarted.entries)}
      {docGroups.filter(group => group.id !== "articles").map(group => <Group key={group.id} label={group.label} active={docActive(group.entries)}>{docLinks(group.entries)}</Group>)}
    </Section>
    <Section label="AI elements" icon={pageCategoryIcons["ai-element"]} active={path === "/ai-elements/overview" || componentActive(aiComponents.map(entry => entry.slug))}>
      <Sidebar.List><li><Link to="/ai-elements/overview" onClick={navigate} activeProps={{"aria-current":"page"}}>Overview</Link></li></Sidebar.List>
      {componentLinks(aiComponents)}
    </Section>
    <Section label="UI components" icon={pageCategoryIcons.component} active={path === "/components/overview" || componentActive(uiComponents.map(entry => entry.slug))}>
      <Sidebar.List><li><Link to="/components/overview" onClick={navigate} activeOptions={{exact:true}} activeProps={{"aria-current":"page"}}>Overview</Link></li></Sidebar.List>
      {componentLinks(uiComponents)}
    </Section>
    <Section label="Libraries" icon={pageCategoryIcons.library} active={path === "/libraries/overview" || LIBRARIES.some(library => docActive(library.guides) || componentActive(library.components))}>
      <Sidebar.List><li><Link to={guidePath("libraries")} onClick={navigate} activeProps={{"aria-current":"page"}}>Overview</Link></li></Sidebar.List>
      {LIBRARIES.map(library => <Group key={library.id} label={library.label} active={docActive(library.guides) || componentActive(library.components)}>
        {docLinks(library.guides.filter(guide => !("group" in guide)))}
        {[...new Set(library.guides.flatMap(guide => "group" in guide ? [guide.group] : []))].map(group => {
          const guides = library.guides.filter(guide => "group" in guide && guide.group === group);
          return <Group key={group} label={group} active={docActive(guides)}>{docLinks(guides)}</Group>;
        })}
        <Group label="Components" active={componentActive(library.components)}>{componentLinks([...library.components].sort((a,b) => collator.compare(COMPONENT_BY_SLUG[a]?.label ?? a, COMPONENT_BY_SLUG[b]?.label ?? b)).map(slug => COMPONENT_BY_SLUG[slug]).filter((entry): entry is ComponentEntry => !!entry))}</Group>
      </Group>)}
    </Section>
    <Section label="Articles" icon={pageCategoryIcons.article} active={docActive(docGroups.find(group => group.id === "articles")?.entries ?? [])}>{docLinks(docGroups.find(group => group.id === "articles")?.entries ?? [])}</Section>
    <Section label="Brand" icon={pageCategoryIcons.brand} active={path.startsWith("/brand")}><Sidebar.List>{brandPages.map(page => <li key={page.path}><Link to={page.path} onClick={navigate} activeOptions={{exact:true}} activeProps={{"aria-current":"page"}}>{page.label}</Link></li>)}</Sidebar.List></Section>
    </Sidebar.Navigation>
    </SharedBackground>
    <PreviewCard.Portal>
      <PreviewCard.Positioner side="right" align="start" sideOffset={12} arrowPadding={24} collisionPadding={16} className={previewMotion ? "ui-shared-background-motion" : undefined}>
        <PreviewCard.Popup aria-label={`${payload ? COMPONENT_BY_SLUG[payload]?.label ?? payload : "Component"} preview`} data-component-preview={payload}>
          <PreviewCard.Arrow/>
          {payload && <SiteLink to={componentPath(payload)} onClick={navigate} className="website-component-preview-link ui-preview-action" icon={false} tabIndex={-1} aria-hidden="true" aria-label={`Open ${COMPONENT_BY_SLUG[payload]?.label ?? payload} documentation`}/>}
          <LayerCard variant="basic" primarySurface="card" secondaryVisible={false} className="website-component-preview-card" style={{"--ui-layer-card-padding":"var(--space-1)"} as CSSProperties} inert aria-hidden="true">
            <LayerCard.Primary density="compact" className="website-component-preview not-typeset">
              {payload && <CatchBoundary getResetKey={() => payload} errorComponent={() => <span>Preview unavailable</span>}><ComponentThumbnail key={payload} slug={payload}/></CatchBoundary>}
            </LayerCard.Primary>
          </LayerCard>
        </PreviewCard.Popup>
      </PreviewCard.Positioner>
    </PreviewCard.Portal>
  </>}</PreviewCard.Root>;
}
