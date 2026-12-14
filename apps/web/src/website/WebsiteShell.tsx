import { catalogOverviews, componentSlugFromPath, guidePath } from "../lib/catalog-paths";
import {PreviewComponentContext} from "./LoadingState";
import {createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type Ref} from "react";
import {useRouterState} from "@tanstack/react-router";
import {ChevronsDown, ChevronsUp, Github, PanelLeft, Moon, Search, Sun, X} from "lucide-react";
import {Button, IconButton, buttonVariants} from "@/components/ui/button";
import {Kbd} from "@/components/ui/kbd";
import {Sidebar} from "@/components/ui/sidebar";
import {Separator} from "@/components/ui/separator";
import {Link as GhostLink} from "@/components/ui/link";
import {BrandHomeLink, Mascot} from "../brand/Mascot";
import {brandPages} from "../brand/model";
import {SiteCommand} from "../docs/SiteCommand";
import {currentPageDirection, DocsSearch, scrollCurrentPage, type CurrentPageDirection} from "../docs/DocsSearch";
import {GITHUB_REPOSITORY} from "../docs/source";
import {ToastDemoProvider} from "../demos/library/toast-provider";
import {DOCS} from "../inventory";
import type {SidebarState} from "@/components/ui/sidebar";
import "./website.css";
import { TooltipHint } from "@/components/ui/tooltip";

export function useMobile() {
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(max-width: 959px)");
    const update = () => setMobile(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return mobile;
}
const WebsiteContext = createContext({
  openSearch: (_trigger?: HTMLElement) => {},
  openNavigation: () => {},
  navigationOpen: false,
  sidebarOpen: false,
  sidebarState: "hidden" as SidebarState,
  sidebarReturn: null as ReactNode,
  sidebarSearchVisible: true,
  mobile: false,
  stars: 4,
});
export function useWebsite() { return useContext(WebsiteContext); }

const guidePaths = new Set([...DOCS.map(page => guidePath(page.slug)), ...catalogOverviews.map(page => page.path), ...brandPages.map(page => page.path)]);
const documentMarkSlot = <span className="website-document-mark-slot" aria-hidden="true"/>;

function SidebarToggle({label, visibleLabel = label, drawer = false}: {label?:string; visibleLabel?:string; drawer?:boolean}) {
  const {openNavigation, navigationOpen, sidebarOpen} = useWebsite();
  const SidebarIcon = sidebarOpen ? X : PanelLeft;
  const title = label ? `Browse documentation, current ${label}` : "Toggle sidebar";
  const content = label ? <span className="website-component-label">{visibleLabel}</span> : undefined;
  return drawer
    ? <span className="website-drawer-control">{label
      ? <Button onClick={openNavigation} aria-expanded={navigationOpen} aria-haspopup="dialog" data-website-navigation-trigger="" className="website-navigation-toggle" variant="text" size="sm" leadingIcon={documentMarkSlot} aria-label={title}>{content}</Button>
      : <IconButton onClick={openNavigation} aria-expanded={navigationOpen} aria-haspopup="dialog" data-website-navigation-trigger="" className="website-navigation-toggle" variant="ghost" size="icon-sm" icon={<span className="website-leading-slot"><PanelLeft size={16}/></span>} aria-label="Open navigation"/>}</span>
    : <span className="website-sidebar-control"><Sidebar.Trigger data-website-navigation-trigger="" className="website-navigation-toggle" variant={label ? "text" : "ghost"} shape={label ? "base" : "square"} leadingIcon={label ? <span className="website-leading-slot"><SidebarIcon size={16}/></span> : undefined} aria-label={title}>{content ?? <SidebarIcon size={16}/>}</Sidebar.Trigger></span>;
}

function SearchTrigger({inSidebar = false, compact = false, grouped = false, onClick}: {inSidebar?:boolean; compact?:boolean; grouped?:boolean; onClick?:React.MouseEventHandler<HTMLButtonElement>}) {
  const {openSearch} = useWebsite();
  const [apple, setApple] = useState(true);
  useEffect(() => setApple(/Mac|iPhone|iPad|iPod/.test(navigator.platform)), []);
  const activate: React.MouseEventHandler<HTMLButtonElement> = onClick ?? (event => openSearch(event.currentTarget));
  const triggerProps = {"aria-label":"Search documentation", "aria-haspopup":"dialog" as const, "aria-keyshortcuts":"Meta+K Control+K", onClick:activate};
  const icon = <span className="website-leading-slot"><Search size={16}/></span>;
  const iconButton = <IconButton {...triggerProps} className={compact ? "website-sidebar-search-handoff" : undefined} variant={grouped ? "subtle" : "ghost"} size="icon-sm" icon={icon}/>;
  return compact || grouped
    ? compact ? <TooltipHint content="Search documentation">{iconButton}</TooltipHint> : iconButton
    : <Button {...triggerProps} className={`website-search ${inSidebar ? "website-sidebar-search" : "website-header-search"}`} variant={inSidebar ? "ghost" : "subtle"} size={inSidebar ? "base" : "sm"} leadingIcon={icon} trailingIcon={<Kbd variant="plain" size="sm" aria-label={apple ? "Command K" : "Control K"}>{apple ? "⌘ K" : "Ctrl K"}</Kbd>}><span className="website-search-label">{inSidebar ? "Search components" : "Search"}</span></Button>;
}
function GithubLink() {
  const {stars} = useWebsite();
  return <TooltipHint content="Star on GitHub"><GhostLink variant="plain" underline="none" className={`${buttonVariants({variant:"ghost",size:"sm"})} website-github`} href={GITHUB_REPOSITORY} target="_blank" rel="noreferrer" icon={false} aria-label={`Star Ghost UI on GitHub, ${stars} ${stars === 1 ? "star" : "stars"}`}><Github size={16} aria-hidden="true"/><span className="website-github-label">Star</span><span className="website-github-count">{Intl.NumberFormat("en", {notation:"compact"}).format(stars)}</span></GhostLink></TooltipHint>;
}
export function WebsiteHeader({children, compact = false, title, mobileTitle = title, alignArticle = false, obscureStart = false, docked = false, scrolled, navigationActions, paginationActions, previewActions, mobileSearchMenu, ref}: {
  children?:ReactNode; compact?:boolean; title?:string; mobileTitle?:string; alignArticle?:boolean; obscureStart?:boolean; docked?:boolean; scrolled?:boolean; navigationActions?:ReactNode; paginationActions?:ReactNode; previewActions?:ReactNode; mobileSearchMenu?:(trigger:ReactNode)=>ReactNode; ref?:Ref<HTMLElement>;
}) {
  const {sidebarOpen, sidebarReturn, sidebarSearchVisible, mobile} = useWebsite();
  const [windowScrolled, setWindowScrolled] = useState(false);
  const tracksWindow = scrolled === undefined;
  useLayoutEffect(() => {
    if (!tracksWindow) return;
    const update = () => setWindowScrolled(window.scrollY > 0);
    update();
    window.addEventListener("scroll", update, {passive:true});
    return () => window.removeEventListener("scroll", update);
  }, [tracksWindow]);
  const mobilePageTrigger = mobile && compact && Boolean(title);
  const documentBrandMark = title && !mobile
    ? <>{documentMarkSlot}<Mascot className="website-desktop-document-mark" size={24} variant="filled" float/></>
    : undefined;
  const actionsRef = useRef<HTMLDivElement>(null);
  const readerActionsRef = useRef<HTMLDivElement>(null);
  const hasReaderActions = Boolean(navigationActions);
  const [actionsWidth, setActionsWidth] = useState(0);
  const [readerActionsWidth, setReaderActionsWidth] = useState(0);
  useLayoutEffect(() => {
    const actions = actionsRef.current;
    const readerActions = readerActionsRef.current;
    if (!actions && !readerActions) return;
    const update = () => {
      if (actions) setActionsWidth(actions.getBoundingClientRect().width);
      setReaderActionsWidth(readerActions?.getBoundingClientRect().width ?? 0);
    };
    update();
    const observer = new ResizeObserver(update);
    if (actions) observer.observe(actions);
    if (readerActions) observer.observe(readerActions);
    return () => observer.disconnect();
  }, [mobile, title, hasReaderActions]);
  return <header ref={ref} data-document={Boolean(title) || undefined} data-docked={docked || undefined} data-scrolled={(scrolled ?? windowScrolled) || undefined} style={{"--website-header-actions-width":`${actionsWidth}px`, "--website-reader-actions-width":`${readerActionsWidth}px`} as CSSProperties} className={`website-header${compact ? " website-header--reader" : ""}${alignArticle ? " website-header--article" : ""}`}>
    <div className="website-header-lane" inert={obscureStart && !sidebarOpen} aria-hidden={obscureStart && !sidebarOpen || undefined}>
      <div className="website-navigation-lane" data-scrolled={!sidebarSearchVisible || undefined}>
      {mobilePageTrigger && <Mascot className="website-document-mark" size={20} variant="filled" float={false}/>}
      {!mobilePageTrigger && <div className="website-brand-slot"><BrandHomeLink className="website-brand" size={mobile ? 20 : 24} markOnly={sidebarOpen ? !sidebarSearchVisible : compact} mark={documentBrandMark}/></div>}
      <div className="website-navigation-control">
        {!mobile && sidebarOpen && sidebarReturn}
        {!mobile && sidebarOpen && !sidebarSearchVisible && <SearchTrigger compact/>}
        {mobilePageTrigger ? <SidebarToggle drawer label={title} visibleLabel={mobileTitle}/> : !mobile && <SidebarToggle label={compact && !sidebarOpen && !alignArticle ? title : undefined}/>}
      </div>
      </div>
      <div className="website-reader-heading" inert={obscureStart} aria-hidden={obscureStart || undefined}>
        <div className="website-header-start">{!mobilePageTrigger && compact && (sidebarOpen || alignArticle) && <TooltipHint content={title}><span className="website-component-label">{title}</span></TooltipHint>}{children}</div>
      </div>
    </div>
    {navigationActions && <div ref={readerActionsRef} className="website-reader-actions">{navigationActions}</div>}
    {previewActions}
    <div ref={actionsRef} className="website-header-actions">
      {!mobilePageTrigger && <div className="website-mobile-home-actions" hidden><GithubLink/><Separator orientation="vertical"/><ThemeButton/></div>}
      <span className="website-header-search-slot">{mobile && mobileSearchMenu ? mobileSearchMenu(<SearchTrigger grouped/>) : <SearchTrigger/>}</span>
      {paginationActions && <Separator orientation="vertical" className="website-header-actions-divider"/>}
      {paginationActions && <span className="website-pagination-actions">{paginationActions}</span>}
      {paginationActions && <Separator orientation="vertical" className="website-header-actions-divider"/>}
      {title && sidebarOpen && <span className="website-mobile-search"><SearchTrigger compact/></span>}
      <GithubLink/>
      <ThemeButton/>
      {!mobilePageTrigger && <SidebarToggle drawer/>}
    </div>
  </header>;
}
function ThemeButton({inMenu = false}: {inMenu?: boolean}) {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const root = document.documentElement;
    const update = () => setDark(root.dataset.theme === "dark");
    update();
    const observer = new MutationObserver(update);
    observer.observe(root, {attributes:true, attributeFilter:["data-theme"]});
    return () => observer.disconnect();
  }, []);
  return <IconButton className={inMenu ? "" : "website-theme"} variant="ghost" size="icon-sm" aria-label={dark ? "Use light theme" : "Use dark theme"} aria-pressed={dark} icon={dark ? <Sun size={16}/> : <Moon size={16}/>} onClick={() => {
    const next = dark ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {localStorage.setItem("ui-theme", next);} catch {/* Privacy settings keep the current in-memory choice. */}
    setDark(!dark);
  }}/>;
}
function updateCurrentPage(scroller: HTMLElement, setDirection: (direction: CurrentPageDirection) => void) {
  const direction = currentPageDirection(scroller);
  if (!direction && document.activeElement?.closest(".website-navigation-current")) {
    (scroller.querySelector<HTMLElement>('[aria-current="page"]') ?? scroller).focus({preventScroll:true});
  }
  setDirection(direction);
}

function CurrentPageButton({scroller, direction}: {scroller: HTMLElement | null; direction: CurrentPageDirection}) {
  if (!direction || !scroller) return null;
  const activate = (event: React.MouseEvent<HTMLButtonElement>) => {
    const behavior = event.detail === 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
    const active = scrollCurrentPage(scroller, behavior, "center");
    (active ?? scroller).focus({preventScroll:true});
  };
  return <TooltipHint content="Back to current page">
    <IconButton className="website-navigation-current" variant="ghost" size="icon-sm" aria-label="Back to current page" icon={direction === "up" ? <ChevronsUp size={16}/> : <ChevronsDown size={16}/>} onClick={activate}/>
  </TooltipHint>;
}

export function WebsiteShell({children}: {children: ReactNode}) {
  // Location changes before loaders finish; chrome must follow the rendered matches.
  const pathname = useRouterState({select:state => state.matches.at(-1)?.pathname ?? state.location.pathname});
  const mobile = useMobile();
  const [stars, setStars] = useState(4);
  useEffect(() => {
    const request = new AbortController();
    void fetch("/api/repository-stars", {signal:request.signal})
      .then(async response => {
        if (!response.ok) return;
        const {count} = await response.json() as {count?:number};
        if (!request.signal.aborted && typeof count === "number" && Number.isSafeInteger(count) && count >= 0) setStars(count);
      })
      .catch(() => {});
    return () => request.abort();
  }, []);

  const [searchOpen, setSearchOpen] = useState(false);
  const [navigationOpen, setNavigationOpen] = useState(false);
  const [sidebarSearchVisible, setSidebarSearchVisible] = useState(true);
  const sidebarRef = useRef<HTMLElement>(null);
  const [navigationScroller, setNavigationScroller] = useState<HTMLDivElement | null>(null);
  const [sidebarDirection, setSidebarDirection] = useState<CurrentPageDirection>(null);


  const updateNavigation = useCallback((scroller: HTMLElement) => {
    updateCurrentPage(scroller, setSidebarDirection);
  }, []);
  const [preferences, setPreferences] = useState<Partial<Record<"reading" | "showcase", "expanded" | "hidden">>>({});
  const searchReturnFocus = useRef<HTMLElement | null>(null);
  const componentPage = Boolean(componentSlugFromPath(pathname));
  const cleanPath = pathname.replace(/\/$/, "");
  const guidePage = guidePaths.has(cleanPath);
  const mode = componentPage ? "showcase" : "reading";
  const desktopState = (preferences[mode] ?? (mode === "reading" ? "expanded" : "hidden")) === "expanded" ? "expanded" : "hidden";
  const sidebarState: SidebarState = mobile ? navigationOpen ? "expanded" : "hidden" : desktopState;
  const sidebarOpen = !mobile && sidebarState === "expanded";
  useLayoutEffect(() => {
    const scrollers = [
      !mobile && sidebarOpen ? sidebarRef.current?.querySelector<HTMLElement>(".ui-sidebar__core") : null,
      mobile && navigationOpen ? navigationScroller : null,
    ].filter((scroller): scroller is HTMLElement => !!scroller);
    if (!scrollers.length) {
      setSidebarDirection(null);
      setSidebarSearchVisible(true);
      return;
    }
    const observers: ResizeObserver[] = [];
    const scrollHandlers = new Map<HTMLElement, () => void>();
    const update = (scroller: HTMLElement) => {
      const search = scroller.querySelector<HTMLElement>(".website-sidebar-search");
      if (search) {
        const bounds = scroller.getBoundingClientRect();
        const target = search.getBoundingClientRect();
        setSidebarSearchVisible(!bounds.height || !target.height || (target.bottom > bounds.top && target.top < bounds.bottom));
      }
      if (scroller === navigationScroller) updateNavigation(scroller);
      else updateCurrentPage(scroller, setSidebarDirection);
    };
    for (const scroller of scrollers) {
      update(scroller);
      const observer = new ResizeObserver(() => update(scroller));
      observer.observe(scroller);
      const navigation = scroller.querySelector<HTMLElement>('[aria-label="All documentation"]');
      if (navigation) observer.observe(navigation);
      observers.push(observer);
      const onScroll = () => update(scroller);
      scrollHandlers.set(scroller, onScroll);
      scroller.addEventListener("scroll", onScroll, {passive:true});
    }
    const resize = () => scrollers.forEach(update);
    window.addEventListener("resize", resize);
    return () => {
      observers.forEach(observer => observer.disconnect());
      scrollHandlers.forEach((onScroll, scroller) => scroller.removeEventListener("scroll", onScroll));
      window.removeEventListener("resize", resize);
    };
  }, [mobile, sidebarOpen, navigationOpen, pathname, navigationScroller, updateNavigation]);
  useEffect(() => {setNavigationOpen(false); setSearchOpen(false);}, [pathname]);
  useEffect(() => {if (!mobile) setNavigationOpen(false);}, [mobile]);
  useEffect(() => {
    function keydown(event:KeyboardEvent) {
      if (!event.defaultPrevented && (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (!searchOpen) searchReturnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        setSearchOpen(!searchOpen);
      }
    }
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  }, [searchOpen]);
  const openSearch = (trigger?:HTMLElement) => {
    searchReturnFocus.current = trigger ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    setSearchOpen(true);
  };
  const currentPageScroller = mobile ? navigationScroller : sidebarRef.current?.querySelector<HTMLElement>(".ui-sidebar__core") ?? null;
  const sidebarReturn = (sidebarOpen || mobile && navigationOpen) && sidebarDirection
    ? <CurrentPageButton scroller={currentPageScroller} direction={sidebarDirection}/>
    : null;
  return <WebsiteContext.Provider value={{openSearch, navigationOpen, openNavigation: () => setNavigationOpen(true), sidebarOpen, sidebarState, sidebarReturn, sidebarSearchVisible, mobile, stars}}>
    <Sidebar.Root className="site-v2" state={sidebarState} collapseTo="hidden" mobileBreakpoint={959} onStateChange={state => {
      if (mobile) setNavigationOpen(state === "expanded");
      else {
        setPreferences(previous => ({...previous, [mode]:state === "expanded" ? "expanded" : "hidden"}));
      }
    }} data-website-version="0.2" data-page={componentPage ? "component" : guidePage ? "guide" : pathname === "/" ? "home" : "other"} data-sidebar-open={sidebarOpen ? "true" : "false"}>
      <a className="web-skip" href="#main">Skip to content</a>
      {!componentPage && !guidePage && <WebsiteHeader compact={pathname === "/" && !mobile && !sidebarOpen}/>}
      <Sidebar.Panel ref={sidebarRef} className={`website-sidebar${mobile ? " website-sidebar--mobile" : ""}`} aria-label="Documentation navigation">
          {mobile && <Sidebar.Header className="website-sidebar-controls" data-scrolled={!sidebarSearchVisible || undefined}>
            <BrandHomeLink className="website-mobile-brand" size={24} markOnly={!sidebarSearchVisible}/>
            <div className="website-navigation-actions">
              {sidebarReturn}<ThemeButton inMenu/><GithubLink/>
              {!sidebarSearchVisible && <SearchTrigger compact onClick={event => {setNavigationOpen(false);openSearch(document.querySelector<HTMLButtonElement>('[data-website-navigation-trigger]') ?? event.currentTarget);}}/>}
              <Sidebar.Trigger targetState="hidden" className="website-navigation-toggle" shape="square" aria-label="Close navigation"><X size={16}/></Sidebar.Trigger>
            </div>
          </Sidebar.Header>}
          <Sidebar.Core ref={mobile ? setNavigationScroller : undefined} tabIndex={-1}>
            <DocsSearch showHome={mobile} componentPreviews={!mobile} revealCurrent={mobile ? navigationOpen : sidebarOpen} search={<SearchTrigger inSidebar onClick={mobile ? event => {setNavigationOpen(false);openSearch(document.querySelector<HTMLButtonElement>('[data-website-navigation-trigger]') ?? event.currentTarget);} : undefined}/>} onNavigate={() => {if (mobile) setNavigationOpen(false);}}/>
          </Sidebar.Core>
      </Sidebar.Panel>
      <Sidebar.Inset className="website-frame">
        <main id="main" className={`website-main${componentPage ? " website-main--component" : ""}`} tabIndex={-1}><ToastDemoProvider><PreviewComponentContext.Provider value={pathname.split("/").at(-1) ?? null}>{children}</PreviewComponentContext.Provider></ToastDemoProvider></main>
      </Sidebar.Inset>
    </Sidebar.Root>
    <SiteCommand open={searchOpen} onOpenChange={setSearchOpen} finalFocus={() => {
      const target = searchReturnFocus.current;
      if (target?.isConnected && !target.closest("[hidden]") && target.getClientRects().length) return target;
      return Array.from(document.querySelectorAll<HTMLElement>('[aria-label="Search documentation"], [data-website-navigation-trigger]')).find(node => !node.closest("[hidden]") && node.getClientRects().length > 0) ?? false;
    }}/>

  </WebsiteContext.Provider>;
}
