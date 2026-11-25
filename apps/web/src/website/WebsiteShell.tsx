import {PreviewComponentContext} from "./LoadingState";
import {createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type Ref} from "react";
import {useRouterState} from "@tanstack/react-router";
import {ChevronsDown, ChevronsUp, Github, Menu, PanelLeft, Moon, Search, Sun, X} from "lucide-react";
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
import {COMPONENT_BY_SLUG, DOC_BY_SLUG} from "../inventory";
import type {SidebarState} from "@/components/ui/sidebar";
import type {WorkspaceLayout} from "./workspace-state";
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
  sidebarScrolled: false,
  mobile: false,
  setWorkspaceLayout: (_layout: WorkspaceLayout) => {},
});
export function useWebsite() { return useContext(WebsiteContext); }

const documentMarkSlot = <span className="website-document-mark-slot" aria-hidden="true"/>;

function SidebarToggle({label, visibleLabel = label, drawer = false}: {label?:string; visibleLabel?:string; drawer?:boolean}) {
  const {openNavigation, navigationOpen} = useWebsite();
  const title = label ? `Browse documentation, current ${label}` : "Toggle sidebar";
  const content = label ? <span className="website-component-label">{visibleLabel}</span> : undefined;
  return drawer
    ? <span className="website-drawer-control">{label
      ? <Button onClick={openNavigation} aria-expanded={navigationOpen} aria-haspopup="dialog" data-website-navigation-trigger="" className="website-navigation-toggle" variant="text" size="sm" leadingIcon={documentMarkSlot} aria-label={title}>{content}</Button>
      : <IconButton onClick={openNavigation} aria-expanded={navigationOpen} aria-haspopup="dialog" data-website-navigation-trigger="" className="website-navigation-toggle" variant="ghost" size="icon-sm" icon={<span className="website-leading-slot"><Menu size={16}/></span>} aria-label="Open navigation"/>}</span>
    : <span className="website-sidebar-control"><Sidebar.Trigger data-website-navigation-trigger="" className="website-navigation-toggle" variant={label ? "text" : "ghost"} leadingIcon={label ? <span className="website-leading-slot"><PanelLeft size={16}/></span> : undefined} aria-label={title}>{content}</Sidebar.Trigger></span>;
}

function SearchTrigger({inSidebar = false, compact = false, grouped = false, onClick}: {inSidebar?:boolean; compact?:boolean; grouped?:boolean; onClick?:React.MouseEventHandler<HTMLButtonElement>}) {
  const {openSearch} = useWebsite();
  const [apple, setApple] = useState(true);
  useEffect(() => setApple(/Mac|iPhone|iPad|iPod/.test(navigator.platform)), []);
  const activate: React.MouseEventHandler<HTMLButtonElement> = onClick ?? (event => openSearch(event.currentTarget));
  const triggerProps = {"aria-label":"Search documentation", "aria-haspopup":"dialog" as const, "aria-keyshortcuts":"Meta+K Control+K", onClick:activate};
  const icon = <span className="website-leading-slot"><Search size={16}/></span>;
  const iconButton = <IconButton {...triggerProps} className={compact ? "website-sidebar-search-handoff" : "website-header-search"} variant={grouped ? "subtle" : "ghost"} size="icon-sm" icon={icon}/>;
  return compact || grouped
    ? compact ? <TooltipHint content="Search documentation">{iconButton}</TooltipHint> : iconButton
    : <Button {...triggerProps} className={`website-search ${inSidebar ? "website-sidebar-search" : "website-header-search"}`} variant="subtle" size={inSidebar ? "base" : "sm"} leadingIcon={icon} trailingIcon={<Kbd variant="plain" aria-label={apple ? "Command K" : "Control K"}>{apple ? "⌘ K" : "Ctrl K"}</Kbd>}><span className="website-search-label">Search components</span></Button>;
}
function GithubLink({compact = false}: {compact?:boolean}) {
  return <TooltipHint content="Star on GitHub"><GhostLink variant="plain" underline="none" className={`${buttonVariants({variant:"ghost",size:compact ? "icon-sm" : "sm"})} website-github`} href={GITHUB_REPOSITORY} target="_blank" rel="noreferrer" icon={false} aria-label="Star Ghost UI on GitHub"><Github size={16} aria-hidden="true"/>{!compact && <span>Star</span>}</GhostLink></TooltipHint>;
}
export function WebsiteHeader({children, compact = false, title, mobileTitle = title, alignArticle = false, obscureStart = false, docked = false, scrolled, readerActions, mobileSearchMenu, ref}: {
  children?:ReactNode; compact?:boolean; title?:string; mobileTitle?:string; alignArticle?:boolean; obscureStart?:boolean; docked?:boolean; scrolled?:boolean; readerActions?:ReactNode; mobileSearchMenu?:(trigger:ReactNode)=>ReactNode; ref?:Ref<HTMLElement>;
}) {
  const {sidebarOpen, sidebarReturn, sidebarSearchVisible, sidebarScrolled, mobile} = useWebsite();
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
  const documentBrandMark = title
    ? <>{documentMarkSlot}{!mobile && <Mascot className="website-desktop-document-mark" size={24} variant="filled" float/>}</>
    : undefined;
  const actionsRef = useRef<HTMLDivElement>(null);
  const [actionsWidth, setActionsWidth] = useState(0);
  useLayoutEffect(() => {
    const actions = actionsRef.current;
    if (!actions) return;
    const update = () => setActionsWidth(actions.getBoundingClientRect().width);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(actions);
    return () => observer.disconnect();
  }, [mobile, title]);
  return <header ref={ref} data-document={Boolean(title) || undefined} data-docked={docked || undefined} data-scrolled={(scrolled ?? windowScrolled) || undefined} style={{"--website-header-actions-width":`${actionsWidth}px`} as CSSProperties} className={`website-header${compact ? " website-header--reader" : ""}${alignArticle ? " website-header--article" : ""}`}>
    <div className="website-header-lane" inert={obscureStart && !sidebarOpen} aria-hidden={obscureStart && !sidebarOpen || undefined}>
      <div className="website-navigation-lane" data-scrolled={sidebarScrolled || undefined}>
      {title && <Mascot className="website-document-mark" size={20} variant="filled" float={false}/>}
      {!mobilePageTrigger && <div className="website-brand-slot"><BrandHomeLink className="website-brand" size={mobile ? 20 : 24} markOnly={compact && !sidebarOpen} mark={documentBrandMark}/></div>}
      <div className="website-navigation-control">
        {mobilePageTrigger ? <SidebarToggle drawer label={title} visibleLabel={mobileTitle}/> : !mobile && <SidebarToggle label={compact && !sidebarOpen && !alignArticle ? title : undefined}/>}
        {!mobile && sidebarOpen && !sidebarSearchVisible && <SearchTrigger compact/>}
        {!mobile && sidebarOpen && sidebarReturn}
      </div>
      </div>
      <div className="website-reader-heading" inert={obscureStart} aria-hidden={obscureStart || undefined}>
        <div className="website-header-start">{!mobilePageTrigger && compact && (sidebarOpen || alignArticle) && <TooltipHint content={title}><span className="website-component-label">{title}</span></TooltipHint>}{children}</div>
        {readerActions && <div className="website-reader-actions">{readerActions}</div>}
      </div>
    </div>
    <div ref={actionsRef} className="website-header-actions">
      {!title && <div className="website-mobile-home-actions" hidden><GithubLink/><Separator orientation="vertical"/><ThemeButton/></div>}
      {mobile && mobileSearchMenu ? mobileSearchMenu(<SearchTrigger grouped/>) : <SearchTrigger/>}
      {title && sidebarOpen && <span className="website-mobile-search"><SearchTrigger compact/></span>}
      <ThemeButton/>
      <GithubLink/>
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
  const [searchOpen, setSearchOpen] = useState(false);
  const [navigationOpen, setNavigationOpen] = useState(false);
  const [sidebarSearchVisible, setSidebarSearchVisible] = useState(true);
  const sidebarRef = useRef<HTMLElement>(null);
  const [navigationScroller, setNavigationScroller] = useState<HTMLDivElement | null>(null);
  const [sidebarDirection, setSidebarDirection] = useState<CurrentPageDirection>(null);
  const [sidebarScrolled, setSidebarScrolled] = useState(false);


  const updateNavigation = useCallback((scroller: HTMLElement) => {
    updateCurrentPage(scroller, setSidebarDirection);
  }, []);
  const [preferences, setPreferences] = useState<Partial<Record<"reading" | "showcase", "expanded" | "hidden">>>({});
  const [workspace, setWorkspace] = useState<{path:string; layout:WorkspaceLayout}>();
  const searchReturnFocus = useRef<HTMLElement | null>(null);
  const componentSlug = pathname.startsWith("/components/") ? pathname.slice(12) : "";
  const componentPage = Boolean(COMPONENT_BY_SLUG[componentSlug]);
  const guidePage = pathname.replace(/\/$/, "") === "/components" || (pathname.startsWith("/docs/") && Boolean(DOC_BY_SLUG[pathname.slice(6)])) || brandPages.some(page => page.path === pathname.replace(/\/$/, ""));
  const layout = workspace?.path === pathname ? workspace.layout : "preview";
  const mode = !componentPage || layout === "docs" ? "reading" : "showcase";
  const desktopState = (preferences[mode] ?? (mode === "reading" ? "expanded" : "hidden")) === "expanded" ? "expanded" : "hidden";
  const sidebarState: SidebarState = mobile ? navigationOpen ? "expanded" : "hidden" : desktopState;
  const sidebarOpen = !mobile && sidebarState === "expanded";
  useLayoutEffect(() => {
    const scroller = mobile ? navigationScroller : sidebarRef.current?.querySelector<HTMLElement>(".ui-sidebar__core");
    const search = scroller?.querySelector<HTMLElement>(".website-sidebar-search");
    if (!(mobile ? navigationOpen : sidebarOpen) || !scroller || !search) {
      setSidebarSearchVisible(true);
      return;
    }
    const bounds = scroller.getBoundingClientRect();
    const target = search.getBoundingClientRect();
    setSidebarSearchVisible(target.bottom > bounds.top && target.top < bounds.bottom);
    const observer = new IntersectionObserver(([entry]) => setSidebarSearchVisible(entry.isIntersecting && entry.intersectionRatio > 0), {root:scroller});
    observer.observe(search);
    return () => observer.disconnect();
  }, [sidebarOpen, mobile, pathname, navigationOpen, navigationScroller]);
  useLayoutEffect(() => {
    const scrollers = [
      !mobile && sidebarOpen ? sidebarRef.current?.querySelector<HTMLElement>(".ui-sidebar__core") : null,
      mobile && navigationOpen ? navigationScroller : null,
    ].filter((scroller): scroller is HTMLElement => !!scroller);
    if (!scrollers.length) {
      setSidebarDirection(null);
      setSidebarScrolled(false);
      return;
    }
    const observers: ResizeObserver[] = [];
    const update = (scroller: HTMLElement) => {
      setSidebarScrolled(scroller.scrollTop > 0);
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
    }
    const resize = () => scrollers.forEach(update);
    window.addEventListener("resize", resize);
    return () => {
      observers.forEach(observer => observer.disconnect());
      window.removeEventListener("resize", resize);
    };
  }, [mobile, sidebarOpen, navigationOpen, pathname, navigationScroller, updateNavigation]);
  const setWorkspaceLayout = useCallback((value:WorkspaceLayout) => setWorkspace(previous => previous?.path === pathname && previous.layout === value ? previous : {path:pathname, layout:value}), [pathname]);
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
  return <WebsiteContext.Provider value={{openSearch, navigationOpen, openNavigation: () => setNavigationOpen(true), sidebarOpen, sidebarState, sidebarReturn, sidebarSearchVisible, sidebarScrolled, mobile, setWorkspaceLayout}}>
    <Sidebar.Root className="site-v2" state={sidebarState} collapseTo="hidden" mobileBreakpoint={959} onStateChange={state => {
      if (mobile) setNavigationOpen(state === "expanded");
      else {
        setPreferences(previous => ({...previous, [mode]:state === "expanded" ? "expanded" : "hidden"}));
      }
    }} data-website-version="0.2" data-page={componentPage ? "component" : guidePage ? "guide" : pathname === "/" ? "home" : "other"} data-sidebar-open={sidebarOpen ? "true" : "false"}>
      <GhostLink className="web-skip" href="#main" icon={false}>Skip to content</GhostLink>
      {!componentPage && !guidePage && <WebsiteHeader compact={pathname === "/" && !mobile && !sidebarOpen}/>}
      <Sidebar.Panel ref={sidebarRef} className={`website-sidebar${mobile ? " website-sidebar--mobile" : ""}`} aria-label="Documentation navigation">
          {mobile && <Sidebar.Header className="website-sidebar-controls" data-scrolled={sidebarScrolled || undefined}>
            <BrandHomeLink className="website-mobile-brand" size={24}/>
            <div className="website-navigation-actions">
              {!sidebarSearchVisible && <SearchTrigger compact onClick={event => {setNavigationOpen(false);openSearch(document.querySelector<HTMLButtonElement>('[data-website-navigation-trigger]') ?? event.currentTarget);}}/>}{sidebarReturn}
              <ThemeButton inMenu/><GithubLink compact/>
              <Sidebar.Trigger targetState="hidden" aria-label="Close navigation"><X size={16}/></Sidebar.Trigger>
            </div>
          </Sidebar.Header>}
          <Sidebar.Core ref={mobile ? setNavigationScroller : undefined} tabIndex={-1} onScroll={event => {
            const scroller = event.currentTarget;
            setSidebarScrolled(scroller.scrollTop > 0);
            if (mobile) updateNavigation(scroller);
            else updateCurrentPage(scroller, setSidebarDirection);
          }}>
            <DocsSearch showHome={mobile} componentPreviews={!mobile} revealCurrent={mobile ? navigationOpen : sidebarOpen} search={<SearchTrigger inSidebar onClick={mobile ? event => {setNavigationOpen(false);openSearch(document.querySelector<HTMLButtonElement>('[data-website-navigation-trigger]') ?? event.currentTarget);} : undefined}/>} onNavigate={() => {if (mobile) setNavigationOpen(false);}}/>
          </Sidebar.Core>
      </Sidebar.Panel>
      <Sidebar.Inset className="website-frame">
        <main id="main" className={`website-main${componentPage ? " website-main--component" : ""}`} tabIndex={-1}><ToastDemoProvider><PreviewComponentContext.Provider value={pathname.split("/").at(-1) ?? null}>{children}</PreviewComponentContext.Provider></ToastDemoProvider></main>
      </Sidebar.Inset>
    </Sidebar.Root>
    <SiteCommand open={searchOpen} onOpenChange={setSearchOpen} finalFocus={() => {
      const target = searchReturnFocus.current;
      if (target?.isConnected && !target.closest("[hidden]")) return target;
      return Array.from(document.querySelectorAll<HTMLElement>('[aria-label="Search documentation"], [data-website-navigation-trigger]')).find(node => !node.closest("[hidden]") && node.getClientRects().length > 0) ?? false;
    }}/>

  </WebsiteContext.Provider>;
}
