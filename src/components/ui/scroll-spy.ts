"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

export interface ScrollSpyState {
  activeId: string | undefined;
  progress: number;
}

export interface UseScrollSpyOptions {
  ids: readonly string[];
  rootRef?: RefObject<HTMLElement | null>;
  /** `undefined` uses window; `null` means the host is not ready yet. */
  root?: HTMLElement | null;
  contentRef?: RefObject<HTMLElement | null>;
  offset?: number | (() => number);
  enabled?: boolean;
  exclude?: string;
  onActiveChange?: (id: string) => void;
  onChange?: (state: ScrollSpyState) => void;
}

export type ScrollSpyProps = UseScrollSpyOptions;

type ScrollRoot = Window | HTMLElement;

export function activeScrollSpyId(
  targets: ReadonlyArray<{ id: string; top: number }>,
  rootTop: number,
  atEnd = false,
  offset = 20,
): string | undefined {
  let active = targets[0]?.id;
  for (const target of targets)
    if (target.top <= rootTop + offset + 1 || atEnd) active = target.id;
  return active;
}

function isWindowRoot(root: ScrollRoot): root is Window {
  return root === window;
}

function scrollTop(root: ScrollRoot): number {
  return isWindowRoot(root) ? window.scrollY || window.pageYOffset || 0 : root.scrollTop;
}

function viewport(root: ScrollRoot) {
  if (isWindowRoot(root)) return { top: 0, height: window.innerHeight };
  const rect = root.getBoundingClientRect();
  return { top: rect.top + root.clientTop, height: root.clientHeight };
}

function contentHeight(element: HTMLElement): number {
  const rect = element.getBoundingClientRect();
  return Math.max(element.scrollHeight, element.offsetHeight, Number.isFinite(rect.height) ? rect.height : 0);
}

function progressFor(content: HTMLElement, root: ScrollRoot): number {
  const rootView = viewport(root);
  const contentRect = content.getBoundingClientRect();
  const start = content === root ? 0 : isWindowRoot(root)
    ? contentRect.top + content.clientTop + scrollTop(root)
    : contentRect.top + content.clientTop - rootView.top + scrollTop(root);
  const end = start + (content === root ? content.scrollHeight : contentHeight(content)) - rootView.height;
  const current = scrollTop(root);
  return end > start ? Math.min(1, Math.max(0, (current - start) / (end - start))) : 0;
}

function atScrollEnd(root: ScrollRoot): boolean {
  const height = isWindowRoot(root)
    ? Math.max(document.documentElement.scrollHeight, document.body.scrollHeight)
    : root.scrollHeight;
  const viewHeight = viewport(root).height;
  return height > viewHeight && scrollTop(root) + viewHeight >= height - 1;
}

function sameState(a: ScrollSpyState, b: ScrollSpyState): boolean {
  return a.activeId === b.activeId && a.progress === b.progress;
}

/** Tracks section position and reading progress without owning navigation or presentation. */
export function useScrollSpy(options: UseScrollSpyOptions): ScrollSpyState {
  const [state, setState] = useState<ScrollSpyState>({ activeId: undefined, progress: 0 });
  useScrollSpyTracking(options, setState);
  return state;
}

function useScrollSpyTracking({
  ids,
  rootRef,
  root: explicitRoot,
  contentRef,
  offset = 20,
  enabled = true,
  exclude,
  onActiveChange,
  onChange,
}: UseScrollSpyOptions, setState?: (state: ScrollSpyState) => void) {
  const previousState = useRef<ScrollSpyState>({ activeId: undefined, progress: 0 });
  const publishedState = useRef(false);
  const previousActiveId = useRef<string | undefined>(undefined);
  const activeCallback = useRef(onActiveChange);
  const changeCallback = useRef(onChange);
  activeCallback.current = onActiveChange;
  changeCallback.current = onChange;
  // JSON encoding keeps opaque IDs distinct without placing them in selectors.
  const idsKey = JSON.stringify(ids);
  const rootRefCurrent = rootRef?.current;
  const contentRefCurrent = contentRef?.current;

  function publish(next: ScrollSpyState) {
    if (publishedState.current && sameState(previousState.current, next)) return;
    publishedState.current = true;
    previousState.current = next;
    setState?.(next);
    changeCallback.current?.(next);
  }

  useEffect(() => {
    const resolvedRoot = rootRef ? rootRef.current : explicitRoot;
    if (!enabled || !ids.length || (rootRef && !resolvedRoot) || (!rootRef && explicitRoot === null) || (contentRef && !contentRef.current)) {
      const empty = { activeId: undefined, progress: 0 };
      previousActiveId.current = undefined;
      publish(empty);
      return;
    }

    const root: ScrollRoot = rootRef ? resolvedRoot! : explicitRoot ?? window;
    const scrollingElement = document.scrollingElement;
    const documentRoot = scrollingElement instanceof HTMLElement ? scrollingElement : document.documentElement;
    const content = contentRef?.current ?? (isWindowRoot(root) ? documentRoot : root);
    const allowed = new Set(ids.filter(Boolean));
    const targetNodes: HTMLElement[] = [];
    const sizeObserver = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule);
    const mutations = typeof MutationObserver === "undefined" ? null : new MutationObserver((records) => {
      targetsDirty ||= records.some(record => record.type === "childList" || record.attributeName === "id");
      schedule();
    });
    let frame = 0;
    let disposed = false;
    let targetsDirty = true;

    function eligible(node: HTMLElement): boolean {
      if (!allowed.has(node.id) || node.hidden || (exclude && node.closest(exclude))) return false;
      if (node.closest("[hidden]")) return false;
      const style = window.getComputedStyle(node);
      if (style.display === "none" || style.visibility === "hidden" || style.visibility === "collapse") return false;
      const rect = node.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    }

    function discover() {
      targetNodes.length = 0;
      const descendants = [...content.querySelectorAll<HTMLElement>("*")];
      const candidates = [content, ...descendants.filter(node => node.hasAttribute("id"))];
      const observed = new Set<Element>([content]);
      if (!isWindowRoot(root)) observed.add(root);
      for (const node of candidates) {
        if (allowed.has(node.id) && (!exclude || !node.closest(exclude))) targetNodes.push(node);
      }
      for (const node of descendants) observed.add(node);
      sizeObserver?.disconnect();
      for (const node of observed) sizeObserver?.observe(node);
    }

    function update() {
      frame = 0;
      if (targetsDirty) { targetsDirty = false; discover(); }
      const view = viewport(root);
      const seen = new Set<string>();
      const targets = targetNodes.flatMap(node => {
        if (!node.isConnected || seen.has(node.id) || !eligible(node)) return [];
        seen.add(node.id);
        return [{ id: node.id, top: node.getBoundingClientRect().top }];
      });
      const rawOffset = typeof offset === "function" ? offset() : offset;
      const safeOffset = typeof rawOffset === "number" && Number.isFinite(rawOffset) ? rawOffset : 20;
      const next: ScrollSpyState = {
        activeId: activeScrollSpyId(targets, view.top, atScrollEnd(root), safeOffset),
        progress: targets.length ? progressFor(content, root) : 0,
      };
      if (next.activeId !== previousActiveId.current && next.activeId) activeCallback.current?.(next.activeId);
      previousActiveId.current = next.activeId;
      publish(next);
    }

    function schedule() {
      if (!disposed && !frame) frame = requestAnimationFrame(update);
    }

    mutations?.observe(content, { childList: true, subtree: true, characterData: true, attributes: true });
    schedule();
    const scrollTarget: EventTarget = isWindowRoot(root) ? window : root;
    scrollTarget.addEventListener("scroll", schedule, { passive: true });
    if (isWindowRoot(root)) document.addEventListener("scroll", schedule, { capture: true, passive: true });
    window.addEventListener("resize", schedule);
    document.fonts?.addEventListener("loadingdone", schedule);
    content.addEventListener("load", schedule, true);
    void document.fonts?.ready.then(schedule);

    return () => {
      disposed = true;
      scrollTarget.removeEventListener("scroll", schedule);
      if (isWindowRoot(root)) document.removeEventListener("scroll", schedule, true);
      window.removeEventListener("resize", schedule);
      document.fonts?.removeEventListener("loadingdone", schedule);
      content.removeEventListener("load", schedule, true);
      sizeObserver?.disconnect();
      mutations?.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsKey, rootRef, rootRefCurrent, explicitRoot, contentRef, contentRefCurrent, offset, enabled, exclude]);

}

/** Compatibility component for callers that only need the active-section callback. */
export function ScrollSpy(props: ScrollSpyProps) {
  useScrollSpyTracking(props);
  return null;
}
