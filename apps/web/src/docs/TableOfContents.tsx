import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { TableOfContents as LibraryTableOfContents, type TableOfContentsCompact } from "../../../../src/components/ui/table-of-contents";
import { useScrollSpy } from "../../../../src/components/ui/scroll-spy";
import { documentationReadingOffset } from "./reading-position";

function findContent(): HTMLElement | null {
  return document.querySelector<HTMLElement>("article.web-prose")
    ?? document.querySelector<HTMLElement>(".web-docpage-frame > div");
}

function isScrollContainer(element: HTMLElement): boolean {
  const style = window.getComputedStyle(element);
  const overflow = `${style.overflowY} ${style.overflow}`;
  return /(auto|scroll|overlay)/.test(overflow);
}

function findScrollRoot(content: HTMLElement | null): HTMLElement | undefined {
  let ancestor = content?.parentElement ?? null;
  while (ancestor && ancestor !== document.body) {
    if (isScrollContainer(ancestor)) return ancestor;
    ancestor = ancestor.parentElement;
  }
  // The docs shell scrolls the page itself. Keep this explicit so a future
  // app-owned scroll container can be selected from the content geometry.
  return undefined;
}


// Docs own host discovery, hash sync and focus; ScrollSpy owns observation.
export interface TableOfContentsItem {
  id: string;
  label: string;
  href?: string;
  depth?: number;
}

export function TableOfContents({
  items,
  activeId: controlledActiveId,
  compact = "popover",
  className,
  onActiveChange,
  onNavigate,
}: {
  items: TableOfContentsItem[];
  activeId?: string | null;
  compact?: TableOfContentsCompact;
  className?: string;
  onActiveChange?: (id: string | null) => void;
  onNavigate?: (id: string) => void;
}) {
  const [spiedId, setSpiedId] = useState<string | null>(null);
  const [contentNode, setContentNode] = useState<HTMLElement | null>(null);
  const [scrollRoot, setScrollRoot] = useState<HTMLElement | null | undefined>(null);
  const tocRef = useRef<HTMLElement>(null);
  const list = Array.isArray(items) ? items : [];
  const activeId = controlledActiveId !== undefined ? controlledActiveId : spiedId;
  const ids = list.map(item => item.id);
  const idsKey = JSON.stringify(ids);
  const contentRef = useMemo(() => ({ current: contentNode }), [contentNode]);
  const stickyOffset = useCallback(() => {
    const root = scrollRoot;
    const viewportTop = root ? root.getBoundingClientRect().top + root.clientTop : 0;
    const viewportBottom = viewportTop + (root ? root.clientHeight : window.innerHeight);
    const shell = tocRef.current?.closest(".web-pagehead-shell");
    const header = shell?.querySelector<HTMLElement>(".web-pagehead");
    const compact = tocRef.current?.querySelector<HTMLElement>(".ui-table-of-contents__compact");
    const compactBottom = shell?.getAttribute("data-sticky") === "true" && compact && compact.getClientRects().length > 0
      ? compact.getBoundingClientRect().bottom : viewportTop;
    const headerPosition = header ? window.getComputedStyle(header).position : "static";
    const stickyHeaderBottom = header && (headerPosition === "sticky" || headerPosition === "fixed")
      ? header.getBoundingClientRect().bottom : viewportTop;
    const boundary = Math.min(viewportBottom, Math.max(viewportTop, compactBottom, stickyHeaderBottom));
    return documentationReadingOffset(root, Math.max(0, boundary - viewportTop));
  }, [scrollRoot]);

  useEffect(() => {
    function refreshHost() {
      const content = findContent();
      const root = findScrollRoot(content);
      setContentNode(current => current === content ? current : content);
      setScrollRoot(current => {
        return current === root ? current : root;
      });
    }
    refreshHost();
    const host = document.querySelector(".web-docpage-frame") ?? document.body;
    const mutations = typeof MutationObserver === "undefined" ? null : new MutationObserver(refreshHost);
    mutations?.observe(host, { childList: true, subtree: true });
    window.addEventListener("resize", refreshHost);
    return () => { mutations?.disconnect(); window.removeEventListener("resize", refreshHost); };
  }, [idsKey]);

  const spy = useScrollSpy({
    ids,
    root: contentNode ? scrollRoot : null,
    contentRef,
    offset: stickyOffset,
    enabled: ids.length > 0,
    onChange: state => {
      const id = state.activeId ?? null;
      setSpiedId(id);
      onActiveChange?.(id);
    },
  });

  // Hash sync: deep links and back/forward hash changes scroll to the
  // section. Malformed escapes keep the raw fragment; a missing target is
  // a no-op so the plain anchor default still applies.
  useEffect(() => {
    if (onNavigate) return;
    function scrollToHash() {
      const raw = window.location.hash.replace(/^#/, "");
      if (raw.length === 0) return;
      let id = raw;
      try {
        id = decodeURIComponent(raw);
      } catch {
        // Malformed escape keeps the raw fragment; lookup may miss safely.
      }
      const section = document.getElementById(id);
      if (!section) return;
      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      section.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "start",
      });
    }
    scrollToHash();
    window.addEventListener("hashchange", scrollToHash);
    return () => window.removeEventListener("hashchange", scrollToHash);
  }, [idsKey, Boolean(onNavigate)]);

  if (list.length === 0) return null;

  function handleNavigate(id: string, event?: React.MouseEvent<HTMLAnchorElement>) {
    if (event && (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)) return;
    const href = list.find(item => item.id === id)?.href;
    if (href && href !== `#${id}`) return;
    if (onNavigate) {
      event?.preventDefault();
      onNavigate(id);
      return;
    }
    const section = document.getElementById(id);
    if (!section) return;
    event?.preventDefault();
    // Keyboard activation (Enter/Space fires click with detail 0) jumps
    // instantly so focus and viewport land together; pointer keeps smooth.
    const keyboard = !event || event.detail === 0;
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    section.scrollIntoView({
      behavior: keyboard || reduceMotion ? "auto" : "smooth",
      block: "start",
    });
    setSpiedId(id);
    onActiveChange?.(id);
    window.history.replaceState(window.history.state, "", `#${id}`);
    section.setAttribute("tabindex", "-1");
    section.focus({ preventScroll: true });
  }

  return (
    <aside ref={tocRef} className={["web-toc", className].filter(Boolean).join(" ")} aria-label="On this page">
      <LibraryTableOfContents items={list} activeId={activeId ?? undefined} onNavigate={handleNavigate} compact={compact} maxDepth={6} readingProgress={spy.progress} />
    </aside>
  );
}
