import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useId,
  useMemo,
  memo,
  useReducer,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from "react";
import {motion, useReducedMotion} from "motion/react";
import { ClientOnly, useLocation, useNavigate } from "@tanstack/react-router";
import type { MDXContent } from "mdx/types";
import {
  ArrowRight,
  BookOpen,
  Code2,
  GalleryVerticalEnd,
  Maximize2,
  Minimize2,
  Terminal,
  TextInitial,
  X,
} from "lucide-react";
import { Button, IconButton } from "@/components/ui/button";
import { Carousel } from "@/components/ui/carousel";
import { Drawer } from "@/components/ui/drawer";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { Toggle } from "@/components/ui/toggle";
import { ToggleGroup } from "@/components/ui/toggle-group";
import { TableOfContents as Outline } from "@/components/ui/table-of-contents";
import { Snippet } from "@/components/ui/snippet";
import { copySnippetValue } from "@/components/ui/snippet-copy";
import { trackComponent } from "./analytics";
import { TooltipHint } from "@/components/ui/tooltip";
import { githubSourceHref } from "../docs/source";
import { PreviewSkeleton } from "./LoadingState";
import { mdxComponents } from "../components/mdx";
import {
  Preview,
  PreviewReaderContext,
  NativePreviewContext,
  type PreviewProps,
} from "../docs/Preview";
import { RegistryInstall } from "../docs/RegistryInstall";
import { ApiTableCompactContext } from "../docs/ApiTable";
import { DocsFooter } from "../docs/DocsFooter";
import { Changelog } from "../docs/Changelog";
import { changelogFor, changelogHeading } from "../docs/changelog-data";
import type { PageActionsProps } from "../docs/PageActions";
import {PageNavigation} from "../docs/PageActions";
import type { TableOfContentsItem } from "../docs/TableOfContents";
import { PageCopy } from "./PageCopy";
import { SiteLink } from "./SiteLink";
import { WebsiteHeader, useWebsite, useMobile } from "./WebsiteShell";
import { isAboveReadingEdge, previewPageDirection, previewScrollIsOwned, readingTarget } from "./workspace-scroll";
import {DocHeading, DocNavigation} from "../docs/DocHeading";
import {decodeFragment, docScrollBehavior, headingFragment} from "../docs/doc-navigation";
import { documentationReadingOffset } from "../docs/reading-position";
import { ScrollSpy } from "@/components/ui/scroll-spy";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ReadingGosh } from "./ReadingGosh";
import {
  initialWorkspace,
  readerAnchorInset,
  workspaceReducer,
} from "./workspace-state";
import {PageContents, outlineLabels} from "./PageContents";
import {DocumentationPreview, DocumentationPreviewGroup} from "../docs/DocumentationPreview";
import "./workspace.css";

export interface WorkspaceExample extends PreviewProps {
  id: string;
  label: string;
  headingId: string;
}
interface WorkspaceProps {
  slug: string;
  title: string;
  description?: string;
  toc: TableOfContentsItem[];
  actions: PageActionsProps;
  Body?: MDXContent;
  fallback?: ReactNode;
  examples: WorkspaceExample[];
  previewError?: boolean;
}
const fullSnap = [1];

// Keep hidden demo state and Effects without building each newly read example.
const PreviewContents = memo(function PreviewContents({ children }: { children: ReactNode; hidden: boolean }) {
  return <>{children}</>;
}, (_previous, next) => next.hidden);

function ExampleSlide({example, index, count, direction, animate, contentSized = false, ref}: {example:WorkspaceExample; index:number; count:number; direction:"previous"|"next"; animate:boolean; contentSized?:boolean; ref?:Ref<HTMLDivElement>}) {
  const reducedMotion = useReducedMotion();
  const moving = animate && !reducedMotion;
  const wide = example.maxWidth === "wide" || example.bleed;
  return <motion.div ref={ref} className="workspace-live-demo not-typeset" data-direction={direction}
    data-bounded={(example.maxHeight !== undefined && example.maxHeight !== "none") || undefined}
    role="group" aria-roledescription="slide" aria-label={`${index + 1} of ${count}: ${example.label}`}
    initial={moving ? {transform:`translateY(${direction === "previous" ? -12 : 12}px)`, opacity:0} : false}
    animate={{transform:"translateY(0px)",opacity:1}}
    transition={{duration:moving ? .16 : 0,ease:[.23,1,.32,1]}}
    style={{width:contentSized ? "fit-content" : undefined,maxWidth:wide ? (contentSized ? "100%" : 800) : 440,minHeight:example.minHeight,maxHeight:example.maxHeight,aspectRatio:example.sizing === "stage" ? "21 / 9" : undefined}}>
    {example.serverRender ? example.children : <ClientOnly fallback={<PreviewSkeleton/>}>{example.children}</ClientOnly>}
  </motion.div>;
}

function examplePreview(example: WorkspaceExample) {
  const width = example.maxWidth === "wide" || example.bleed ? 800 : 440;
  return <div className="workspace-live-demo not-typeset" style={{width, minHeight:example.minHeight, aspectRatio:example.sizing === "stage" ? "21 / 9" : undefined}}>{example.children}</div>;
}

export function workspaceExamples(factory: unknown): {
  examples: WorkspaceExample[];
  previewError: boolean;
} {
  if (typeof factory !== "function")
    return { examples: [], previewError: false };
  try {
    const records: unknown = factory({ components: mdxComponents });
    if (!Array.isArray(records)) return { examples: [], previewError: true };
    const seen = new Set<string>();
    const examples = records.filter((record): record is WorkspaceExample => {
      if (
        !record ||
        typeof record !== "object" ||
        typeof record.id !== "string" ||
        !record.id ||
        seen.has(record.id) ||
        typeof record.label !== "string" ||
        typeof record.headingId !== "string"
      )
        return false;
      seen.add(record.id);
      return true;
    });
    return { examples, previewError: examples.length !== records.length };
  } catch {
    return { examples: [], previewError: true };
  }
}

export function ComponentWorkspace({
  slug,
  title,
  description,
  toc,
  actions,
  Body,
  fallback,
  examples,
  previewError,
}: WorkspaceProps) {
  const nativePreviews = ["table", "data-grid", "diagram", "node-canvas"].includes(slug);
  const DocumentationBody = useMemo(() => Body && nativePreviews ? memo(Body) : Body, [Body, nativePreviews]);
  const [state, dispatch] = useReducer(
    workspaceReducer,
    examples[0]?.id ?? null,
    initialWorkspace,
  );
  const mobile = useMobile();
  const {sidebarOpen} = useWebsite();
  useLayoutEffect(() => {
    // Keep the inline example mounted when its narrow reading layout widens.
    if (mobile && state.layout === "split" && !state.utility) dispatch({type:"layout", layout:"docs"});
  }, [mobile, state.layout, state.utility]);
  const layout = mobile && state.layout === "split" ? "docs" : state.layout;
  const [previewMotion, setPreviewMotion] = useState(false);
  const selected =
    examples.find((example) => example.id === state.exampleId) ?? examples[0];
  const stageExample = selected;
  const readRef = useRef<HTMLDivElement>(null);
  const readingHash = useRef<string | undefined>(undefined);
  const readingHashTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const previewGesture = useRef({lastAt:0, total:0, committed:false});
  const stageRef = useRef<HTMLElement>(null);
  const introRef = useRef<HTMLElement>(null);
  const docActionsRef = useRef<HTMLDivElement>(null);
  const [docsHeaderCompact, setDocsHeaderCompact] = useState(false);
  const [docsScrolled, setDocsScrolled] = useState(false);
  const [docsActionsDocked, setDocsActionsDocked] = useState(false);
  const [portal, setPortal] = useState<HTMLDivElement | null>(null);
  const sourceTrigger = useRef<HTMLButtonElement>(null);
  const installTrigger = useRef<HTMLButtonElement>(null);
  const galleryMenuTrigger = useRef<HTMLButtonElement>(null);
  const closeTrigger = useRef<HTMLButtonElement>(null);
  const codeId = useId(),
    installId = useId(),
    drawerId = useId();
  const navigationHeld = useRef(false);
  const pendingScroll = useRef<number | undefined>(undefined);
  const smoothScroll = useRef(false);
  const smoothTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const lastUtility = useRef<"code" | "install">("code");
  const utilityScrollY = useRef(0);
  const initializedHash = useRef(false);
  const previousLayout = useRef(layout);
  const previousSidebar = useRef(sidebarOpen);
  const navigate = useNavigate();
  const routerHash = useLocation({select: location => location.hash});
  const writtenHash = useRef<string | undefined>(undefined);
  const items = useMemo(() => {
    const result: TableOfContentsItem[] = [
      { id: "overview", label: "Overview", depth: 2 },
    ];
    const included = new Set<string>();
    for (const item of toc) {
      const linked = examples.filter(
        (example) => example.headingId === item.id,
      );
      const merged = linked.some(example => example.exampleLabelHidden);
      if (!merged) result.push(item);
      for (const example of linked) {
        result.push({
          id: example.id,
          label: example.exampleLabelHidden ? item.label : example.label,
          depth: Math.min(6, (item.depth ?? 2) + (example.exampleLabelHidden ? 0 : 1)),
        });
        included.add(example.id);
      }
    }
    for (const example of examples.filter(
      (example) => !included.has(example.id),
    ))
      result.push({ id: example.id, label: example.label, depth: 3 });
    if (actions.pageUrl && changelogFor(actions.pageUrl).length) result.push(changelogHeading);
    return result.filter(
      (item, index, all) =>
        all.findIndex((other) => other.id === item.id) === index,
    );
  }, [toc, examples, actions.pageUrl]);

  function exampleForSection(id: string) {
    const direct = examples.find(example => example.id === id) ?? examples.find(example => example.headingId === id);
    if (direct) return direct;
    for (let index = items.findIndex(item => item.id === id) - 1; index >= 0; index--) {
      const preceding = examples.find(example => example.id === items[index].id);
      if (preceding) return preceding;
    }
  }

  function cancelReadingHash() {
    clearTimeout(readingHashTimer.current);
    readingHash.current = undefined;
  }
  function writeHash(id: string, replace: boolean) {
    cancelReadingHash();
    writtenHash.current = id;
    void navigate({
      hash: id,
      replace,
      resetScroll: false,
      hashScrollIntoView: false,
    });
  }
  function scheduleReadingHash() {
    clearTimeout(readingHashTimer.current);
    if (!readingHash.current) return;
    readingHashTimer.current = setTimeout(() => {
      const id = readingHash.current;
      if (id && window.location.hash.slice(1) !== id) writeHash(id, true);
      else cancelReadingHash();
    }, 180);
  }
  useEffect(() => () => {
    cancelReadingHash();
    if (pendingScroll.current !== undefined) cancelAnimationFrame(pendingScroll.current);
    clearTimeout(smoothTimer.current);
  }, []);
  function toggleUtility(utility: "code" | "install") {
    if (state.utility !== utility) {
      trackComponent(utility === "install"
        ? { event: "view_install", component_slug: slug }
        : { event: "view_code", component_slug: slug, example_id: selected?.id });
    }
    if (!state.utility) utilityScrollY.current = window.scrollY;
    else if (state.utility === utility)
      window.scrollTo({ top: utilityScrollY.current, behavior: "instant" });
    lastUtility.current = utility;
    dispatch({ type: "utility", utility, mobile });
  }
  function closeUtility() {
    window.scrollTo({ top: utilityScrollY.current, behavior: "instant" });
    dispatch({ type: "close-utility" });
  }
  function scrollReader(id: string, focus = false, behavior: ScrollBehavior = "instant") {
    const example = examples.find((example) => example.id === id);
    const heading =
      example?.exampleLabelHidden
        ? example.headingId
        : id;
    const root = readRef.current, node = readingTarget(root, heading);
    if (!node || !root || !root.contains(node)) return;
    const top = Math.max(0, Math.min(root.scrollHeight - root.clientHeight, heading === "overview" ? 0 :
        root.scrollTop +
        node.getBoundingClientRect().top -
        root.getBoundingClientRect().top -
        readerAnchorInset));
    smoothScroll.current = behavior === "smooth" && Math.abs(root.scrollTop - top) > 1;
    root.scrollTo({top, behavior});
    if (Math.abs(root.scrollTop - top) < 1) smoothScroll.current = false;
    settleSmoothScroll();
    navigationHeld.current = true;
    if (focus) {
      node.tabIndex = -1;
      node.focus({ preventScroll: true });
    }
  }
  function settleSmoothScroll() {
    clearTimeout(smoothTimer.current);
    if (!smoothScroll.current) return;
    smoothTimer.current = setTimeout(() => {
      smoothScroll.current = false;
    }, 180);
  }
  function scheduleScroll(id: string, focus = false) {
    cancelReadingHash();
    if (pendingScroll.current !== undefined) cancelAnimationFrame(pendingScroll.current);
    pendingScroll.current = requestAnimationFrame(() => {
      pendingScroll.current = undefined;
      scrollReader(id, focus, docScrollBehavior());
    });
  }
  const resumeReading = useCallback(() => {
    if (pendingScroll.current !== undefined) cancelAnimationFrame(pendingScroll.current);
    pendingScroll.current = undefined;
    smoothScroll.current = false;
    navigationHeld.current = false;
    clearTimeout(smoothTimer.current);
  }, []);
  useEffect(() => {
    const root = readRef.current;
    for (const type of ["wheel", "touchstart", "pointerdown", "keydown"]) root?.addEventListener(type, resumeReading, {passive:true});
    return () => {for (const type of ["wheel", "touchstart", "pointerdown", "keydown"]) root?.removeEventListener(type, resumeReading);};
  }, [resumeReading]);
  function chooseTarget(id: string) {
    const example = examples.find((example) => example.id === id);
    if (example) dispatch({ type: "choose", id });
    else {
      if (state.utility) closeUtility();
      const associated = exampleForSection(id);
      dispatch({ type: "read", sectionId: id, exampleId: associated?.id });
      if (
        layout === "preview" ||
        (state.utility && state.returnLayout === "preview")
      )
        dispatch({ type: "layout", layout: mobile ? "docs" : "split" });
    }
    writeHash(id, false);
    scheduleScroll(id);
  }
  function navigateHeading(id: string) {
    if (!readingTarget(readRef.current, id)) return;
    if (state.utility) closeUtility();
    dispatch({type:"layout", layout:mobile ? "docs" : layout === "preview" ? "split" : layout});
    const example = exampleForSection(id);
    dispatch({type:"read", sectionId:id, exampleId:example?.id});
    writeHash(id, false);
    scheduleScroll(id, true);
  }


  useLayoutEffect(() => {
    if (previousLayout.current === layout && previousSidebar.current === sidebarOpen) return;
    previousLayout.current = layout;
    previousSidebar.current = sidebarOpen;
    // Inline examples change article height when a pane opens or maximizes.
    if (pendingScroll.current === undefined) {
      scrollReader(state.sectionId);
      if (state.sectionId === "overview") navigationHeld.current = false;
    }
  }, [layout, sidebarOpen]);

  useEffect(() => {
    function fromHistory(event?: Event) {
      if (!event && initializedHash.current && routerHash === writtenHash.current) return;
      cancelReadingHash();
      const fragment = decodeFragment(window.location.hash);
      const id = examples.find(example => example.id === fragment || example.exampleLegacyId === fragment)?.id ?? headingFragment(fragment);
      const exactExample = examples.find((example) => example.id === id);
      const target = readingTarget(readRef.current, id);
      const knownSection = items.some(item => item.id === id) || toc.some(item => item.id === id);
      if (!id || (!exactExample && !knownSection && (!target || !readRef.current?.contains(target)))) {
        initializedHash.current = true;
        return;
      }
      if (id !== fragment) writeHash(id, true);
      const example = exampleForSection(id);
      if (example) dispatch({ type: "choose", id: example.id });
      dispatch({ type: "read", sectionId: id });
      if (!initializedHash.current)
        dispatch({ type: "layout", layout: mobile ? "docs" : "split" });
      initializedHash.current = true;
      scheduleScroll(id);
    }
    fromHistory();
    window.addEventListener("hashchange", fromHistory);
    window.addEventListener("popstate", fromHistory);
    return () => {
      window.removeEventListener("hashchange", fromHistory);
      window.removeEventListener("popstate", fromHistory);
    };
  }, [examples, items, toc, mobile, routerHash]);

  const updateDocsHeader = useCallback(() => {
    const root = readRef.current;
    const reading = root && layout !== "preview" && !state.utility;
    const edge = root?.getBoundingClientRect().top ?? 0;
    setDocsScrolled(Boolean(reading && root.scrollTop > 0));
    setDocsHeaderCompact(Boolean(reading && layout === "docs" && isAboveReadingEdge(introRef.current?.querySelector("h1"), edge)));
    setDocsActionsDocked(Boolean(reading && isAboveReadingEdge(docActionsRef.current, edge)));
  }, [layout, state.utility]);

  useLayoutEffect(() => {
    const root = readRef.current;
    if (!root) return;
    const observer = new ResizeObserver(updateDocsHeader);
    observer.observe(root);
    if (introRef.current) observer.observe(introRef.current);
    const frame = requestAnimationFrame(updateDocsHeader);
    updateDocsHeader();
    return () => { cancelAnimationFrame(frame); observer.disconnect(); };
  }, [routerHash, updateDocsHeader]);

  const trackedIds = useMemo(() => [...new Set([...items, ...toc].map(item => item.id))], [items, toc]);
  const readingOffset = useCallback(() => documentationReadingOffset(readRef.current), []);
  function readSection(active: string) {
    const root = readRef.current;
    // Browser fragment and layout scrolls must not release an explicit destination.
    if (!root || pendingScroll.current !== undefined || smoothScroll.current || navigationHeld.current) return;
    const associated = exampleForSection(active);
    dispatch({type:"read", sectionId:active, exampleId:associated?.id});
    if (window.location.hash.slice(1) !== active) {
      readingHash.current = active;
      scheduleReadingHash();
    } else cancelReadingHash();
  }

  useEffect(() => {
    const stage = stageRef.current, reader = readRef.current;
    if (!stage || !reader || state.utility || layout === "docs") return;
    const forward = (delta:number, discrete = false) => {
      if (layout === "preview") {
        const now = performance.now();
        if (!state.hasEntered && state.sectionId === "overview") {
          if (delta < 0) return false;
          previewGesture.current = {lastAt:now, total:delta, committed:true};
          dispatch({type:"entry", entered:true, mobile});
          if (mobile && document.activeElement === stage) requestAnimationFrame(() => reader.focus({preventScroll:true}));
        } else {
          const direction = discrete ? (delta > 0 ? 1 : -1) : previewPageDirection(previewGesture.current, delta, now);
          if (direction) {
            const index = examples.findIndex(example => example.id === selected?.id);
            const next = examples[index + direction];
            if (next) chooseTarget(next.id);
          }
        }
      } else { resumeReading(); reader.scrollBy({top:delta, behavior:"instant"}); }
      return true;
    };
    const wheel = (event:WheelEvent) => {
      if (event.defaultPrevented || previewScrollIsOwned(event.target, stage, event.deltaY, event.deltaX, event.ctrlKey || event.metaKey || event.altKey || event.shiftKey)) return;
      const delta = event.deltaY * (event.deltaMode === 1 ? 24 : event.deltaMode === 2 ? reader.clientHeight : 1);
      if (forward(delta)) event.preventDefault();
    };
    let touch:{x:number;y:number; paging:boolean} | null = null;
    const start = (event:TouchEvent) => {
      touch = event.touches.length === 1 ? {x:event.touches[0].clientX, y:event.touches[0].clientY, paging:false} : null;
    };
    const move = (event:TouchEvent) => {
      if (!touch || event.touches.length !== 1 || event.defaultPrevented) {touch = null; return;}
      const next = event.touches[0], deltaY = touch.y - next.clientY, deltaX = touch.x - next.clientX;
      if (!touch.paging && Math.max(Math.abs(deltaY),Math.abs(deltaX)) < 8) return;
      if (layout === "preview") {
        if (!touch.paging && previewScrollIsOwned(event.target, stage, deltaY, deltaX)) {touch = null; return;}
        if (!event.cancelable) {touch = null; return;}
        touch.paging = true;
        event.preventDefault();
        return;
      }
      touch = {x:next.clientX, y:next.clientY, paging:false};
      if (previewScrollIsOwned(event.target, stage, deltaY, deltaX)) return;
      if (forward(deltaY)) event.preventDefault();
    };
    const end = (event:TouchEvent) => {
      const last = event.changedTouches[0];
      if (touch?.paging && last && Math.abs(touch.y - last.clientY) >= 32) forward(touch.y - last.clientY, true);
      touch = null;
    };
    const cancel = () => {touch = null;};
    const key = (event:KeyboardEvent) => {
      if (event.target !== stage || event.ctrlKey || event.metaKey || event.altKey) return;
      const delta = event.key === "PageDown" || (event.key === " " && !event.shiftKey) ? reader.clientHeight * .8 : event.key === "PageUp" || (event.key === " " && event.shiftKey) ? -reader.clientHeight * .8 : event.key === "ArrowDown" ? 48 : event.key === "ArrowUp" ? -48 : 0;
      if (delta && forward(delta, true)) event.preventDefault();
    };
    stage.addEventListener("wheel", wheel, {passive:false});
    stage.addEventListener("touchstart", start, {passive:true});
    stage.addEventListener("touchmove", move, {passive:false});
    stage.addEventListener("touchend", end, {passive:true});
    stage.addEventListener("touchcancel", cancel, {passive:true});
    stage.addEventListener("keydown", key);
    return () => {stage.removeEventListener("wheel", wheel);stage.removeEventListener("touchstart", start);stage.removeEventListener("touchmove", move);stage.removeEventListener("touchend", end);stage.removeEventListener("touchcancel", cancel);stage.removeEventListener("keydown", key);};
  }, [layout, state.hasEntered, state.sectionId, state.utility, mobile, selected?.id, examples, resumeReading]);


  const sectionLabel =
    items.find((item) => item.id === state.sectionId)?.label ??
    toc.find((item) => item.id === state.sectionId)?.label ??
    "Overview";
  const atExample = examples.some(example => example.id === state.sectionId || (example.exampleLabelHidden && example.headingId === state.sectionId));
  const current = layout === "preview" ? (selected?.label ?? sectionLabel) : sectionLabel;
  const activeExampleId = layout === "preview" || atExample ? selected?.id : undefined;
  const viewedExamples = useRef(new Set<string>());
  const visibleExampleId = state.utility ? undefined : layout !== "docs" ? stageExample?.id : activeExampleId;
  useEffect(() => {
    if (!visibleExampleId || viewedExamples.current.has(visibleExampleId)) return;
    const frame = requestAnimationFrame(() => {
      viewedExamples.current.add(visibleExampleId);
      trackComponent({ event: "view_example", component_slug: slug, example_id: visibleExampleId });
    });
    return () => cancelAnimationFrame(frame);
  }, [slug, visibleExampleId]);
  const idleOutlineItems = useMemo(() => outlineLabels(items, examples), [items, examples]);
  const readingOutlineItems = useMemo(() => {
    const active = outlineLabels(items.filter(item => item.id === activeExampleId), examples, activeExampleId)[0];
    return active ? idleOutlineItems.map(item => item.id === active.id ? active : item) : idleOutlineItems;
  }, [items, examples, activeExampleId, idleOutlineItems]);
  const outlineSectionId = layout === "preview" ? selected?.id ?? state.sectionId : items.some(item => item.id === state.sectionId) ? state.sectionId : examples.find(example => example.headingId === state.sectionId)?.id ?? state.sectionId;
  const direction = examples.findIndex(example => example.id === selected?.id) < examples.findIndex(example => example.id === state.previousExampleId) ? "previous" : "next";
  const sources = selected
    ? [
        {
          id: "tsx",
          label: selected.language?.toUpperCase() ?? "TSX",
          value: selected.code ?? "",
          language: selected.language ?? "tsx",
          filename: selected.filename,
          emptyLabel: "No source is available for this example.",
        },
        ...(selected.cssCode?.trim() ? [{
          id: "css",
          label: "CSS",
          value: selected.cssCode ?? "",
          language: "css",
          filename: selected.cssFilename,
        }] : []),
      ]
    : [];
  const [activeSource, setActiveSource] = useState("tsx");

  const outlineProps = {
    items,
    examples: examples.map(example => ({id:example.id, label:example.label, preview:examplePreview(example)})),
    current,
    sectionId: outlineSectionId,
    selected,
    chooseTarget,
    activeExampleId,
  };
  const mobilePreviewControls = mobile && (layout === "preview" || state.returnLayout === "preview");
  const pageNavigation = <PageNavigation previous={actions.previous} next={actions.next}/>;
  const nextPage = layout !== "docs" && !state.utility && stageExample === examples.at(-1) ? actions.next : undefined;
  const docLayoutLabel = mobile ? "Show gallery" : layout === "preview" ? "Show docs" : layout === "docs" ? "Minimize docs" : "Maximize docs";
  const docLayoutIcon = mobile ? <GalleryVerticalEnd size={16}/> : layout === "preview" ? <BookOpen size={16}/> : layout === "docs" ? <Minimize2 size={16}/> : <Maximize2 size={16}/>;
  const changeDocLayout = () => {
    dispatch(mobile ? {type:"docs", mobile} : {type:"layout", layout:layout === "docs" ? "split" : "docs"});
    if (mobile) {
      const destination = layout === "preview" ? readRef : stageRef;
      requestAnimationFrame(() => destination.current?.focus({preventScroll:true}));
    }
  };
  const docActions = (compact: boolean) => mobile && selected ? (
    <PageCopy actions={actions} compact galleryMenu={{
      trigger: <Button className="workspace-show-gallery" variant="solid" aria-label={docLayoutLabel} leadingIcon={docLayoutIcon} onClick={changeDocLayout}>{docLayoutLabel}</Button>,
      firstItem: <DropdownMenu.Item onClick={() => toggleUtility("install")}><Terminal size={16} aria-hidden="true"/>Install component</DropdownMenu.Item>,
      menuTriggerRef: galleryMenuTrigger,
    }}/>
  ) : <>
    <PageCopy actions={actions} compact={compact} shortLabel={mobile} size={compact ? "sm" : undefined}/>
    {selected && compact && layout !== "split" && <TooltipHint content={docLayoutLabel}><IconButton variant="ghost" size="icon-sm" aria-label={docLayoutLabel} icon={docLayoutIcon} onClick={changeDocLayout}/></TooltipHint>}
    {selected && !compact && !mobile && <Button variant="ghost" aria-label={docLayoutLabel} leadingIcon={docLayoutIcon} onClick={changeDocLayout}>{docLayoutLabel}</Button>}
  </>;
  const paneValues = [
    ...(layout !== "docs" ? ["gallery"] : []),
    ...(layout !== "preview" && !state.utility ? ["docs"] : []),
    ...(state.utility === "code" ? ["code"] : []),
    ...(state.utility === "install" ? ["install"] : []),
  ];
  const changeGalleryPane = () => {
    dispatch({type:"layout", layout: layout === "docs" ? (mobile ? "preview" : "split") : "docs"});
    if (mobile) {
      const destination = layout === "docs" ? stageRef : readRef;
      requestAnimationFrame(() => destination.current?.focus({preventScroll:true}));
    }
  };
  const changeDocsPane = () => {
    dispatch(state.utility ? {type:"layout", layout:mobile ? "docs" : "split"} : {type:"docs", mobile});
    if (mobile) requestAnimationFrame(() => readRef.current?.focus({preventScroll:true}));
  };
  const changePanes = (next: string[]) => {
    const changed = next.find(value => !paneValues.includes(value)) ?? paneValues.find(value => !next.includes(value));
    if (changed === "gallery") changeGalleryPane();
    else if (changed === "docs") changeDocsPane();
    else if (changed === "code") toggleUtility("code");
    else if (changed === "install") toggleUtility("install");
  };
  const previewControls = <div className="workspace-utility-tabs">
    <ToggleGroup multiple content="icon-text" variant="ghost" size={mobile ? "base" : "sm"} aria-label="Documentation views" value={paneValues} onValueChange={changePanes}>
      <Toggle value="gallery" aria-label="Gallery" icon={<GalleryVerticalEnd size={16}/>}>Gallery</Toggle>
      <Toggle value="docs" aria-label="Docs" icon={<TextInitial size={16}/>} disabled={!examples.length}>Docs</Toggle>
      <Toggle ref={sourceTrigger} value="code" id={codeId} aria-label={`Code${selected ? ` for ${selected.label}` : ""}`} icon={<Code2 size={16}/>} aria-expanded={state.utility === "code"} aria-controls={state.utility === "code" ? drawerId : undefined} disabled={!selected || !selected.code}>Code</Toggle>
      <Toggle ref={installTrigger} value="install" id={installId} aria-label="Install" icon={<Terminal size={16}/>} aria-expanded={state.utility === "install"} aria-controls={state.utility === "install" ? drawerId : undefined}>Install</Toggle>
    </ToggleGroup>
  </div>;

  return (
    <Drawer.Root
      open={state.utility !== null}
      onOpenChange={(open) => {
        if (!open) closeUtility();
      }}
      modal={false}
      disablePointerDismissal
      snapPoints={fullSnap}
      snapPoint={state.utility ? 1 : null}
    >
      <div
        className="website-workspace"
        onPointerDownCapture={() => setPreviewMotion(true)}
        onWheelCapture={() => setPreviewMotion(true)}
        onTouchStartCapture={() => setPreviewMotion(true)}
        onKeyDownCapture={() => setPreviewMotion(false)}
        data-layout={layout}
        data-utility={state.utility ?? undefined}
        data-mobile-preview-controls={mobilePreviewControls || undefined}
        data-active-example={selected?.id}
      >
        <ScrollSpy rootRef={readRef} ids={trackedIds} exclude=".web-preview" enabled={layout !== "preview" && !state.utility} offset={readingOffset} onChange={({activeId}) => { if (activeId) readSection(activeId); }}/>
        <WebsiteHeader compact={layout !== "docs" || docsHeaderCompact} title={title} alignArticle={!mobile && layout === "docs" && docsHeaderCompact} obscureStart={Boolean(state.utility)} docked={layout === "split" || docsHeaderCompact || docsActionsDocked} scrolled={layout !== "preview" && !state.utility && docsScrolled}
          navigationActions={!mobile && docsActionsDocked ? <>{docActions(true)}{pageNavigation}</> : undefined}
          paginationActions={!mobile && layout === "preview" && (actions.previous || actions.next) ? pageNavigation : undefined}
          previewActions={!mobile && layout !== "docs" ? <div className="workspace-utilities workspace-header-utilities" role="group" aria-label="Preview controls">{previewControls}</div> : undefined}
          mobileSearchMenu={mobile && (layout === "preview" || docsActionsDocked) ? trigger => <PageCopy actions={actions} compact size="sm" searchMenu={{
            trigger,
            ellipsis: true,
            firstItem: selected && <DropdownMenu.Item onClick={changeDocLayout}>{layout === "preview" ? <TextInitial size={16}/> : docLayoutIcon}{layout === "preview" ? "Show docs" : docLayoutLabel}</DropdownMenu.Item>,
          }}/> : undefined}>
          {(layout !== "docs" || docsHeaderCompact) && <PageContents {...outlineProps}/>}
        </WebsiteHeader>
        <aside
          className="workspace-reader"
          aria-label={`${title} documentation`}
        >
          <ScrollArea.Root
            className="workspace-reader-surface"
            scrollbar="hidden"
            inert={layout === "preview" || Boolean(state.utility)}
          >
            <ScrollArea.Viewport
              ref={readRef}
              className="workspace-reading"
              tabIndex={0}
              aria-label="Documentation content"
              onScroll={() => {updateDocsHeader(); if (smoothScroll.current) settleSmoothScroll(); else scheduleReadingHash();}}
            >
              <DocNavigation.Provider value={navigateHeading}>
              <article className="web-prose typeset typeset-docs workspace-article">
                <section
                  id="overview"
                  ref={introRef}
                  className="workspace-intro"
                  tabIndex={-1}
                >
                  <DocHeading as="h1" anchorId="overview">{title}</DocHeading>
                  {description && <p>{description}</p>}
                  <div ref={docActionsRef} className="workspace-document-actions" data-docked={docsActionsDocked || undefined} inert={docsActionsDocked || undefined}>
                    {docActions(false)}
                    {!docsActionsDocked && pageNavigation}
                  </div>
                </section>
                {previewError && (
                  <p role="status">
                    The showcase is unavailable. The full documentation remains
                    below.
                  </p>
                )}
                <PreviewReaderContext.Provider
                  value={layout === "docs" ? "inline" : "reference"}
                >
                  <NativePreviewContext.Provider value={nativePreviews}>
                  <ApiTableCompactContext.Provider
                    value={layout === "split" || mobile}
                  >
                    {DocumentationBody ? (
                      <DocumentationBody components={mdxComponents} />
                    ) : examples.length ? (
                      examples.map((example) => (
                        <Preview
                          key={example.id}
                          {...example}
                          exampleId={example.id}
                          exampleLabel={example.label}
                        />
                      ))
                    ) : (
                      fallback
                    )}
                  </ApiTableCompactContext.Provider>
                  </NativePreviewContext.Provider>
                </PreviewReaderContext.Provider>
                {actions.pageUrl && <Changelog path={actions.pageUrl}/>}
                <DocsFooter previous={actions.previous} next={actions.next} />
                {(layout !== "preview" || state.hasEntered) && <ReadingGosh rootRef={readRef} examples={examples} activeId={state.sectionId}/>}
              </article>
              </DocNavigation.Provider>
            </ScrollArea.Viewport>
            <ScrollArea.Scrollbar orientation="vertical"><ScrollArea.Thumb /></ScrollArea.Scrollbar>
          </ScrollArea.Root>
          {layout === "docs" && <aside className="workspace-page-outline" aria-label="On this page" inert={Boolean(state.utility)}><Outline items={readingOutlineItems} activeId={outlineSectionId} compact="tree" maxDepth={6} onNavigate={(id,event) => {event?.preventDefault();chooseTarget(id);}}/></aside>}
          <div className="workspace-drawer-host" ref={setPortal} />
        </aside>
        {stageExample && (
          <section
            ref={stageRef}
            className="workspace-stage"
            inert={layout === "docs"}
            aria-hidden={layout === "docs" || undefined}
            tabIndex={0}
            aria-label={`Preview: ${stageExample.label}`}
          >
            <PreviewContents hidden={nativePreviews && layout === "docs"}>
            <ExampleSlide key={stageExample.id} example={stageExample} index={examples.indexOf(stageExample)} count={examples.length} direction={direction} animate={previewMotion} contentSized={nativePreviews}/>
            {!state.utility && examples.length > 1 && <DocumentationPreviewGroup className="docs-documentation-preview--example ui-radius-container" showHeading><Carousel.Indicators className="workspace-example-dots" orientation="vertical" role="group" aria-label="Choose an example" count={examples.length} value={examples.indexOf(stageExample)} onValueChange={index => chooseTarget(examples[index].id)} renderIndicator={(indicator, index) => <DocumentationPreview label={examples[index].label} preview={examplePreview(examples[index])}>{indicator}</DocumentationPreview>}/></DocumentationPreviewGroup>}
            <span className="ui-sr-only" role="status" aria-atomic="true">{`Example ${examples.indexOf(stageExample) + 1} of ${examples.length}: ${stageExample.label}`}</span>
            </PreviewContents>
          </section>
        )}
        {mobilePreviewControls && <footer className="workspace-utilities workspace-footer-utilities" aria-label="Preview controls">{previewControls}</footer>}
        {nextPage && (
          <footer className="workspace-next-footer">
            <Button nativeButton={false} render={<SiteLink to={nextPage.href} icon={false}/>} variant="ghost" size={mobile ? "base" : "sm"} className="workspace-next-page" trailingIcon={<ArrowRight aria-hidden="true"/>}>
              <span className="workspace-next-label">Next: {nextPage.label}</span>
            </Button>
          </footer>
        )}
        {portal && (
          <Drawer.Portal container={portal} className="workspace-drawer-portal">
            <Drawer.Viewport className="ui-drawer-viewport--contained workspace-drawer-viewport">
              <Drawer.Popup
                id={drawerId}
                className="ui-drawer--snap workspace-drawer"
                initialFocus={() => {
                  if (state.utility) closeTrigger.current?.focus({preventScroll:true});
                  return false;
                }}
                finalFocus={() =>
                  document.activeElement?.closest(".workspace-utilities, .workspace-reading")
                    ? false
                    : lastUtility.current === "install"
                      ? installTrigger.current ?? galleryMenuTrigger.current
                      : sourceTrigger.current
                }
              >
                <Drawer.Content>
                  <Drawer.Header>
                    <Drawer.Title>
                      {state.utility === "install" ? "Install" : "Code"}
                    </Drawer.Title>
                    <Drawer.Close
                      render={
                        <IconButton
                          ref={closeTrigger}
                          variant="ghost"
                          size={mobile ? "icon" : "icon-sm"}
                          aria-label="Close drawer"
                          icon={<X size={16} />}
                        />
                      }
                    />
                  </Drawer.Header>
                  <Drawer.Description className="ui-sr-only">
                    {state.utility === "code"
                      ? `Source for ${selected?.label ?? title}.`
                      : `Install ${title}.`}
                  </Drawer.Description>
                  <Drawer.Core>
                    {state.utility === "install" ? (
                      <RegistryInstall item={slug} />
                    ) : selected ? (
                      <Snippet
                        className="workspace-source"
                        variant="block"
                        value={selected.code ?? ""}
                        sources={sources}
                        sourceHref={githubSourceHref(selected?.sourcePath)}
                        assetsHref={selected?.assetsHref}
                        activeSource={activeSource}
                        onSourceChange={setActiveSource}
                        onCopy={async value => {
                          await copySnippetValue(value);
                          trackComponent({ event: "copy_code", component_slug: slug, example_id: selected.id });
                        }}
                        sourceTabVariant="line"
                        sourceTabSize="sm"
                        maxExpandedLines={10000}
                      />
                    ) : (
                      <p>No source is available.</p>
                    )}
                  </Drawer.Core>
                </Drawer.Content>
              </Drawer.Popup>
            </Drawer.Viewport>
          </Drawer.Portal>
        )}
      </div>
    </Drawer.Root>
  );
}
