import {useEffect, useLayoutEffect, useRef, useState, type HTMLAttributes, type ReactNode} from "react";
import {useLocation, useNavigate} from "@tanstack/react-router";
import { TableOfContents } from "../docs/TableOfContents";
import { DocsFooter } from "../docs/DocsFooter";
import type { PageActionsProps } from "../docs/PageActions";
import {PageNavigation} from "../docs/PageActions";
import type { TableOfContentsItem } from "../docs/TableOfContents";
import { PageCopy } from "./PageCopy";
import {PageContents} from "./PageContents";
import {WebsiteHeader, useWebsite} from "./WebsiteShell";
import "./guide.css";
import {Changelog} from "../docs/Changelog";
import {changelogFor, changelogHeading} from "../docs/changelog-data";
import {DocHeading, DocNavigation} from "../docs/DocHeading";
import {decodeFragment, docScrollBehavior, headingFragment} from "../docs/doc-navigation";
import {isAboveReadingEdge, readingTarget} from "./workspace-scroll";

export interface GuidePageProps {
  slug: string;
  title: string;
  description?: string;
  toc: TableOfContentsItem[];
  actions: PageActionsProps;
  customIntro?: (actions: ReactNode) => ReactNode;
  rootProps?: HTMLAttributes<HTMLDivElement> & {[key: `data-${string}`]: string | undefined};
  children: ReactNode;
}
export function GuidePage({
  title,
  description,
  toc: pageToc,
  actions,
  customIntro,
  rootProps,
  children,
}: GuidePageProps) {
  const changelog = actions.pageUrl && changelogFor(actions.pageUrl).length > 0;
  const toc = changelog ? [...pageToc, changelogHeading] : pageToc;
  const intro = useRef<HTMLElement>(null);
  const article = useRef<HTMLElement>(null);
  const header = useRef<HTMLElement>(null);
  const [compact, setCompact] = useState(false);
  const [copyDocked, setCopyDocked] = useState(false);
  const [sectionId, setSectionId] = useState<string | null>(null);
  const hasCopySource = Boolean(actions.markdown.trim() || actions.markdownUrl);
  const {mobile} = useWebsite();
  const navigate = useNavigate();
  const routerHash = useLocation({select: location => location.hash});
  const writtenHash = useRef<string | undefined>(undefined);
  const explicitTarget = useRef(false);
  useEffect(() => {
    const resumeReading = () => { explicitTarget.current = false; };
    const events = ["wheel", "touchstart", "pointerdown", "keydown"];
    for (const event of events) window.addEventListener(event, resumeReading, {passive:true});
    return () => { for (const event of events) window.removeEventListener(event, resumeReading); };
  }, []);
  useLayoutEffect(() => {
    const title = intro.current?.querySelector("h1");
    const actionRow = intro.current?.querySelector(".website-guide-actions");
    const update = () => {
      const edge = header.current?.getBoundingClientRect().bottom ?? 0;
      setCompact(isAboveReadingEdge(title, edge));
      setCopyDocked(isAboveReadingEdge(actionRow, edge));
    };
    update();
    window.addEventListener("scroll", update, {passive:true});
    window.addEventListener("resize", update);
    const observer = new ResizeObserver(update);
    if (intro.current) observer.observe(intro.current);
    if (header.current) observer.observe(header.current);
    return () => {window.removeEventListener("scroll", update); window.removeEventListener("resize", update); observer.disconnect();};
  }, []);
  function scrollToTarget(id:string, focus = false) {
    const target = readingTarget(article.current, id);
    if (!target) return;
    explicitTarget.current = true;
    setSectionId(id);
    target.scrollIntoView({block:"start", behavior:docScrollBehavior()});
    if (focus) {
      target.tabIndex = -1;
      target.focus({preventScroll:true});
    }
  }
  function chooseTarget(id:string) {
    if (!readingTarget(article.current, id)) return;
    writtenHash.current = id;
    void navigate({hash:id, resetScroll:false, hashScrollIntoView:false});
    scrollToTarget(id, true);
  }
  useEffect(() => {
    let frame: number;
    const fromHistory = (event?: Event) => {
      if (!event && routerHash === writtenHash.current) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => scrollToTarget(headingFragment(decodeFragment(window.location.hash))));
    };
    fromHistory();
    window.addEventListener("hashchange", fromHistory);
    window.addEventListener("popstate", fromHistory);
    return () => {cancelAnimationFrame(frame); window.removeEventListener("hashchange", fromHistory); window.removeEventListener("popstate", fromHistory);};
  }, [routerHash]);
  const pagination = <PageNavigation previous={actions.previous} next={actions.next}/>;
  const inlineActions = (
    <div className="website-guide-actions" inert={copyDocked || undefined}>
      {hasCopySource && <PageCopy actions={actions} shortLabel={mobile} size="sm"/>}
      {pagination}
    </div>
  );
  return (
    <DocNavigation.Provider value={chooseTarget}>
    <div {...rootProps} className={["website-guide", rootProps?.className].filter(Boolean).join(" ")} data-compact={compact}>
      <WebsiteHeader ref={header} compact={compact} docked={compact || copyDocked} title={title} alignArticle={compact && !mobile}
        navigationActions={!mobile && copyDocked ? <>{hasCopySource && <PageCopy actions={actions} compact size="sm"/>}{pagination}</> : undefined}
        mobileSearchMenu={mobile && copyDocked ? trigger => <PageCopy actions={actions} compact size="sm" searchMenu={{trigger, ellipsis:true}}/> : undefined}>
        {compact && toc.length > 0 && <PageContents items={toc} current={toc.find(item => item.id === sectionId)?.label} sectionId={sectionId ?? undefined} chooseTarget={chooseTarget}/>}
      </WebsiteHeader>
      <article ref={article} className="website-guide-article web-prose typeset typeset-docs">
        <header ref={intro} className="website-guide-intro" data-copy-docked={copyDocked || undefined}>
          {customIntro ? customIntro(inlineActions) : <>
            <DocHeading as="h1" id="overview">{title}</DocHeading>
            {description && <p>{description}</p>}
            {inlineActions}
          </>}
        </header>
        {children}
        {changelog && <Changelog path={actions.pageUrl}/>}
        <DocsFooter previous={actions.previous} next={actions.next} />
      </article>
      {toc.length > 0 && <aside className="website-guide-outline" aria-label="On this page"><TableOfContents items={toc} activeId={sectionId} compact="tree" onActiveChange={id => { if (!explicitTarget.current) setSectionId(id); }} onNavigate={chooseTarget}/></aside>}
    </div>
    </DocNavigation.Provider>
  );
}
