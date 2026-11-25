"use client";

import {
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type ReactNode,
  type RefObject,
} from "react";
import { Search, X } from "lucide-react";
import { Button, IconButton } from "./button";
import { Drawer } from "./drawer";
import { InputGroup } from "./input-group";
import { useResponsiveOverlay } from "./internal/responsive-overlay";
import { PreviewCard } from "./preview-card";
import "./message-scroller.css";

export const CONVERSATION_EDGE_TOLERANCE = 48;

export interface MessageScrollerHandle {
  viewportRef: RefObject<HTMLDivElement | null>;
  contentRef: RefObject<HTMLDivElement | null>;
  isAway: boolean;
  isAtStart: boolean;
  scrollToLatest: () => void;
  scrollToStart: () => void;
  scrollToItem: (id: string) => void;
}

export interface MessageScrollerOptions {
  follow: "when-at-end" | "never";
  initialPosition: "start" | "end" | "last-anchor";
  resetKey?: string;
  previousItemPeek?: number;
}

interface StableAnchor {
  id: string;
  offset: number;
}

function rows(viewport: HTMLDivElement): HTMLElement[] {
  return Array.from(
    viewport.querySelectorAll<HTMLElement>("[data-conversation-item-id]"),
  );
}

function rowById(viewport: HTMLDivElement, id: string): HTMLElement | null {
  return (
    rows(viewport).find((row) => row.dataset.conversationItemId === id) ?? null
  );
}

function isAtEnd(viewport: HTMLDivElement): boolean {
  return (
    viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop <=
    CONVERSATION_EDGE_TOLERANCE
  );
}

function firstVisible(viewport: HTMLDivElement): StableAnchor | null {
  const viewportTop = viewport.getBoundingClientRect().top;
  const candidate = rows(viewport).find(
    (row) => row.getBoundingClientRect().bottom > viewportTop,
  );
  if (!candidate) return null;
  return {
    id: candidate.dataset.conversationItemId ?? "",
    offset: candidate.getBoundingClientRect().top - viewportTop,
  };
}

function anchorOffset(
  viewport: HTMLDivElement,
  anchor: StableAnchor,
): number | null {
  const row = rowById(viewport, anchor.id);
  if (!row) return null;
  return row.getBoundingClientRect().top - viewport.getBoundingClientRect().top;
}

function setScrollTop(viewport: HTMLDivElement, top: number) {
  viewport.scrollTo?.({ top, behavior: "auto" });
  viewport.scrollTop = top;
}

function isInteractiveElement(element: HTMLElement): boolean {
  return element.matches(
    'button, a, input, textarea, select, summary, [contenteditable="true"], [role="button"], [tabindex]:not([tabindex="-1"])',
  );
}

function hasLiveReadingIntent(
  viewport: HTMLDivElement,
  manualIntent: boolean,
): boolean {
  const selection = viewport.ownerDocument.defaultView?.getSelection?.();
  if (
    selection &&
    !selection.isCollapsed &&
    selection.anchorNode &&
    viewport.contains(selection.anchorNode)
  )
    return true;

  const active = viewport.ownerDocument.activeElement;
  if (
    active instanceof HTMLElement &&
    active !== viewport &&
    viewport.contains(active) &&
    isInteractiveElement(active)
  )
    return true;
  return manualIntent;
}

/** Ghost-owned transcript mechanics. It has no transport or rendering dependency. */
export function useMessageScroller(
  options: MessageScrollerOptions,
): MessageScrollerHandle {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const followRef = useRef(options.follow === "when-at-end");
  const readingIntentRef = useRef(false);
  const directJumpRef = useRef(false);
  const anchorRef = useRef<StableAnchor | null>(null);
  const activeTurnAnchorRef = useRef<string | null>(null);
  const knownTurnAnchorsRef = useRef<Set<string>>(new Set());
  const previousRowIdsRef = useRef<Set<string>>(new Set());
  const previousScrollHeightRef = useRef<number | null>(null);
  const openingPendingRef = useRef(true);
  const rafRef = useRef<number | null>(null);
  const touchStartRef = useRef<number | null>(null);
  const [isAway, setIsAway] = useState(false);
  const [isAtStart, setIsAtStart] = useState(true);

  const updateAway = useCallback(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    setIsAway(
      viewport.scrollHeight > viewport.clientHeight && !isAtEnd(viewport),
    );
    setIsAtStart(
      viewport.scrollTop <= CONVERSATION_EDGE_TOLERANCE ||
        viewport.scrollHeight <= viewport.clientHeight,
    );
  }, []);

  const clearAnchorSpace = useCallback(() => {
    contentRef.current?.style.removeProperty("--conversation-anchor-space");
  }, []);

  const setAnchorSpace = useCallback((space: number) => {
    const content = contentRef.current;
    if (!content) return;
    content.style.setProperty(
      "--conversation-anchor-space",
      `${Math.max(0, Math.ceil(space))}px`,
    );
  }, []);

  const clearTurnPin = useCallback(() => {
    activeTurnAnchorRef.current = null;
    clearAnchorSpace();
  }, [clearAnchorSpace]);

  const scrollToLatest = useCallback(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    clearTurnPin();
    directJumpRef.current = false;
    // An explicit latest command is the reader opting back into the live edge.
    readingIntentRef.current = false;
    followRef.current = options.follow === "when-at-end";
    setScrollTop(
      viewport,
      Math.max(0, viewport.scrollHeight - viewport.clientHeight),
    );
    updateAway();
    anchorRef.current = firstVisible(viewport);
  }, [clearTurnPin, options.follow, updateAway]);

  const scrollToStart = useCallback(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    clearTurnPin();
    directJumpRef.current = true;
    readingIntentRef.current = true;
    followRef.current = false;
    setScrollTop(viewport, 0);
    updateAway();
    anchorRef.current = firstVisible(viewport);
  }, [clearTurnPin, updateAway]);

  const scrollToItem = useCallback(
    (id: string) => {
      const viewport = viewportRef.current;
      const row = viewport ? rowById(viewport, id) : null;
      if (!viewport || !row) return;
      clearTurnPin();
      directJumpRef.current = true;
      readingIntentRef.current = true;
      followRef.current = false;
      setScrollTop(
        viewport,
        Math.max(
          0,
          viewport.scrollTop +
            row.getBoundingClientRect().top -
            viewport.getBoundingClientRect().top,
        ),
      );
      updateAway();
      anchorRef.current = firstVisible(viewport);
    },
    [clearTurnPin, updateAway],
  );

  const openTranscript = useCallback(
    (itemRows: HTMLElement[]) => {
      const viewport = viewportRef.current;
      if (!viewport || !itemRows.length) return;
      clearTurnPin();
      const anchors = itemRows.filter(
        (row) => row.dataset.conversationItemAnchor === "true",
      );
      knownTurnAnchorsRef.current = new Set(
        anchors.map((row) => row.dataset.conversationItemId ?? ""),
      );
      previousRowIdsRef.current = new Set(
        itemRows.map((row) => row.dataset.conversationItemId ?? ""),
      );
      setScrollTop(
        viewport,
        options.initialPosition === "start"
          ? 0
          : Math.max(0, viewport.scrollHeight - viewport.clientHeight),
      );
      if (options.initialPosition === "last-anchor") {
        const lastAnchor = anchors.at(-1);
        if (lastAnchor)
          setScrollTop(
            viewport,
            Math.max(
              0,
              viewport.scrollTop +
                lastAnchor.getBoundingClientRect().top -
                viewport.getBoundingClientRect().top,
            ),
          );
      }
      openingPendingRef.current = false;
      directJumpRef.current = false;
      followRef.current = options.follow === "when-at-end" && isAtEnd(viewport);
      readingIntentRef.current = false;
      anchorRef.current = firstVisible(viewport);
      updateAway();
    },
    [clearTurnPin, options.initialPosition, options.follow, updateAway],
  );

  const handleChanges = useCallback(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const itemRows = rows(viewport);
    const currentRowIds = new Set(
      itemRows
        .map((row) => row.dataset.conversationItemId ?? "")
        .filter(Boolean),
    );
    const previousRows = previousRowIdsRef.current;
    const scrollHeight = viewport.scrollHeight;
    const shrank =
      previousScrollHeightRef.current !== null &&
      scrollHeight < previousScrollHeightRef.current;
    previousScrollHeightRef.current = scrollHeight;
    if (!itemRows.length) {
      openingPendingRef.current = true;
      anchorRef.current = null;
      activeTurnAnchorRef.current = null;
      knownTurnAnchorsRef.current.clear();
      previousRowIdsRef.current = currentRowIds;
      clearAnchorSpace();
      setScrollTop(viewport, 0);
      followRef.current = options.follow === "when-at-end";
      updateAway();
      return;
    }

    if (openingPendingRef.current) {
      openTranscript(itemRows);
      return;
    }

    const explicitAnchors = itemRows
      .filter((row) => row.dataset.conversationItemAnchor === "true")
      .map((row) => row.dataset.conversationItemId ?? "")
      .filter(Boolean);
    const currentAnchorIds = new Set(explicitAnchors);
    for (const knownId of knownTurnAnchorsRef.current) {
      if (!currentAnchorIds.has(knownId))
        knownTurnAnchorsRef.current.delete(knownId);
    }

    if (
      activeTurnAnchorRef.current &&
      (!currentAnchorIds.has(activeTurnAnchorRef.current) || shrank)
    ) {
      clearTurnPin();
    }

    const firstExistingIndex = itemRows.findIndex((row) =>
      previousRows.has(row.dataset.conversationItemId ?? ""),
    );
    const newAnchorIds = explicitAnchors.filter(
      (id) => !knownTurnAnchorsRef.current.has(id),
    );
    const newTurnAnchorIds = newAnchorIds.filter((id) => {
      const rowIndex = itemRows.findIndex(
        (row) => row.dataset.conversationItemId === id,
      );
      // An anchor introduced before the prior transcript is history, not a new turn.
      return (
        !previousRows.size ||
        firstExistingIndex < 0 ||
        rowIndex >= firstExistingIndex
      );
    });
    explicitAnchors.forEach((id) => knownTurnAnchorsRef.current.add(id));
    const explicitAnchorId = newTurnAnchorIds.at(-1) ?? null;

    if (explicitAnchorId) {
      activeTurnAnchorRef.current = explicitAnchorId;
      clearAnchorSpace();
      const row = rowById(viewport, explicitAnchorId);
      if (row) {
        const viewportRect = viewport.getBoundingClientRect();
        const rowTop = row.getBoundingClientRect().top - viewportRect.top;
        // The viewport's scrollHeight is at least clientHeight. Use the real
        // transcript height so short turns receive enough space to reach top.
        const contentHeight =
          contentRef.current?.scrollHeight ?? viewport.scrollHeight;
        const targetTop = Math.max(
          0,
          viewport.scrollTop +
            rowTop -
            Math.max(0, options.previousItemPeek ?? 0),
        );
        setAnchorSpace(targetTop + viewport.clientHeight - contentHeight);
        setScrollTop(viewport, targetTop);
      }
    } else if (activeTurnAnchorRef.current && anchorRef.current) {
      const nextOffset = anchorOffset(viewport, anchorRef.current);
      if (nextOffset !== null)
        setScrollTop(
          viewport,
          viewport.scrollTop + nextOffset - anchorRef.current.offset,
        );
    } else if (
      options.follow === "when-at-end" &&
      followRef.current &&
      !readingIntentRef.current
    ) {
      scrollToLatest();
    } else if (anchorRef.current) {
      const nextOffset = anchorOffset(viewport, anchorRef.current);
      if (nextOffset !== null) {
        setScrollTop(
          viewport,
          viewport.scrollTop + nextOffset - anchorRef.current.offset,
        );
      }
    }

    anchorRef.current = firstVisible(viewport);
    previousRowIdsRef.current = currentRowIds;
    updateAway();
  }, [
    clearAnchorSpace,
    clearTurnPin,
    options.follow,
    options.previousItemPeek,
    openTranscript,
    scrollToLatest,
    setAnchorSpace,
    updateAway,
  ]);

  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    clearTurnPin();
    knownTurnAnchorsRef.current.clear();
    previousRowIdsRef.current.clear();
    previousScrollHeightRef.current = null;
    openingPendingRef.current = true;
    openTranscript(rows(viewport));
  }, [clearTurnPin, openTranscript, options.resetKey]);

  useEffect(() => {
    const viewport = viewportRef.current;
    const content = contentRef.current;
    if (!viewport || !content) return;

    const schedule = () => {
      if (rafRef.current !== null) return;
      const run = () => {
        rafRef.current = null;
        handleChanges();
      };
      if (typeof window.requestAnimationFrame === "function")
        rafRef.current = window.requestAnimationFrame(run);
      else run();
    };

    const onScroll = () => {
      const atEnd = isAtEnd(viewport);
      const liveIntent = hasLiveReadingIntent(viewport, false);
      if (atEnd && !liveIntent && !directJumpRef.current) {
        readingIntentRef.current = false;
        followRef.current = options.follow === "when-at-end";
      } else if (!atEnd) followRef.current = false;
      anchorRef.current = firstVisible(viewport);
      updateAway();
    };
    const onWheel = (event: WheelEvent) => {
      if (event.defaultPrevented) return;
      directJumpRef.current = false;
      if (event.deltaY < 0) readingIntentRef.current = true;
      else if (
        event.deltaY > 0 &&
        isAtEnd(viewport) &&
        !hasLiveReadingIntent(viewport, false)
      )
        readingIntentRef.current = false;
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (["PageUp", "PageDown", "Home", "End", "ArrowUp", "ArrowDown"].includes(event.key)) directJumpRef.current = false;
      if (
        event.key === "PageUp" ||
        event.key === "Home" ||
        event.key === "ArrowUp"
      )
        readingIntentRef.current = true;
    };
    const onTouchStart = (event: TouchEvent) => {
      touchStartRef.current = event.touches[0]?.clientY ?? null;
    };
    const onTouchMove = (event: TouchEvent) => {
      if (event.defaultPrevented) return;
      directJumpRef.current = false;
      const start = touchStartRef.current;
      const current = event.touches[0]?.clientY;
      if (start !== null && current !== undefined && current > start)
        readingIntentRef.current = true;
    };
    const onFocusIn = (event: FocusEvent) => {
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        target !== viewport &&
        viewport.contains(target) &&
        isInteractiveElement(target)
      )
        readingIntentRef.current = true;
    };
    const onSelectionChange = () => {
      const selection = window.getSelection?.();
      if (
        selection &&
        !selection.isCollapsed &&
        selection.anchorNode &&
        viewport.contains(selection.anchorNode)
      )
        readingIntentRef.current = true;
    };

    const mutationObserver =
      typeof MutationObserver !== "undefined"
        ? new MutationObserver(schedule)
        : null;
    mutationObserver?.observe(content, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: [
        "data-conversation-item-anchor",
        "data-conversation-item-id",
      ],
    });

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(schedule)
        : null;
    resizeObserver?.observe(content);
    // CSS, host resizing and layout can change the viewport without changing
    // transcript height. Apply follow/anchor rules to those changes as well.
    resizeObserver?.observe(viewport);

    viewport.addEventListener("scroll", onScroll, { passive: true });
    viewport.addEventListener("wheel", onWheel, { passive: true });
    viewport.addEventListener("keydown", onKeyDown);
    viewport.addEventListener("touchstart", onTouchStart, { passive: true });
    viewport.addEventListener("touchmove", onTouchMove, { passive: true });
    viewport.addEventListener("focusin", onFocusIn);
    document.addEventListener("selectionchange", onSelectionChange);
    schedule();

    return () => {
      mutationObserver?.disconnect();
      resizeObserver?.disconnect();
      viewport.removeEventListener("scroll", onScroll);
      viewport.removeEventListener("wheel", onWheel);
      viewport.removeEventListener("keydown", onKeyDown);
      viewport.removeEventListener("touchstart", onTouchStart);
      viewport.removeEventListener("touchmove", onTouchMove);
      viewport.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("selectionchange", onSelectionChange);
      if (
        rafRef.current !== null &&
        typeof window.cancelAnimationFrame === "function"
      )
        window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    };
  }, [handleChanges, options.follow, updateAway]);

  return useMemo(
    () => ({
      viewportRef,
      contentRef,
      isAway,
      isAtStart,
      scrollToLatest,
      scrollToStart,
      scrollToItem,
    }),
    [isAway, isAtStart, scrollToLatest, scrollToStart, scrollToItem],
  );
}

export type MessageScrollerPosition = "start" | "end" | "last-anchor";

export interface MessageScrollerProviderProps {
  children?: ReactNode;
  autoScroll?: boolean;
  defaultScrollPosition?: MessageScrollerPosition;
  resetKey?: string;
  scrollPreviousItemPeek?: number;
}

const MessageScrollerContext = createContext<MessageScrollerHandle | null>(
  null,
);

export function MessageScrollerProvider({
  children,
  autoScroll = false,
  defaultScrollPosition = "end",
  resetKey,
  scrollPreviousItemPeek = 64,
}: MessageScrollerProviderProps) {
  const scroller = useMessageScroller({
    follow: autoScroll ? "when-at-end" : "never",
    initialPosition: defaultScrollPosition,
    resetKey,
    previousItemPeek: scrollPreviousItemPeek,
  });
  return (
    <MessageScrollerContext.Provider value={scroller}>
      {children}
    </MessageScrollerContext.Provider>
  );
}

function useScrollerContext() {
  const scroller = useContext(MessageScrollerContext);
  if (!scroller)
    throw new Error(
      "Message Scroller parts must be inside MessageScrollerProvider.",
    );
  return scroller;
}

export interface MessageScrollerProps extends ComponentPropsWithoutRef<"div"> {
  children?: ReactNode;
}

export const MessageScroller = forwardRef<HTMLDivElement, MessageScrollerProps>(
  function MessageScroller({ className, children, ...props }, ref) {
    return (
      <div
        ref={ref}
        className={["ui-message-scroller", className].filter(Boolean).join(" ")}
        data-slot="message-scroller"
        {...props}
      >
        {children}
      </div>
    );
  },
);

export interface MessageScrollerViewportProps extends ComponentPropsWithoutRef<"div"> {
  label?: string;
  children?: ReactNode;
}

export const MessageScrollerViewport = forwardRef<
  HTMLDivElement,
  MessageScrollerViewportProps
>(function MessageScrollerViewport(
  {
    className,
    children,
    label = "Conversation messages",
    role = "region",
    tabIndex = 0,
    ...props
  },
  ref,
) {
  const scroller = useScrollerContext();
  const viewportRef = useCallback(
    (node: HTMLDivElement | null) => {
      scroller.viewportRef.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    },
    [ref, scroller.viewportRef],
  );
  return (
    <div
      ref={viewportRef}
      className={["ui-message-scroller-viewport", className]
        .filter(Boolean)
        .join(" ")}
      data-slot="message-scroller-viewport"
      role={role}
      aria-label={label}
      aria-live="off"
      tabIndex={tabIndex}
      {...props}
    >
      {children}
    </div>
  );
});

export interface MessageScrollerContentProps extends ComponentPropsWithoutRef<"div"> {
  children?: ReactNode;
}

export const MessageScrollerContent = forwardRef<
  HTMLDivElement,
  MessageScrollerContentProps
>(function MessageScrollerContent({ className, children, ...props }, ref) {
  const scroller = useScrollerContext();
  const contentRef = useCallback(
    (node: HTMLDivElement | null) => {
      scroller.contentRef.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    },
    [ref, scroller.contentRef],
  );
  return (
    <div
      ref={contentRef}
      className={["ui-message-scroller-content", className]
        .filter(Boolean)
        .join(" ")}
      data-slot="message-scroller-content"
      data-conversation-content="true"
      {...props}
    >
      {children}
    </div>
  );
});

export interface MessageScrollerItemProps extends ComponentPropsWithoutRef<"div"> {
  messageId: string;
  scrollAnchor?: boolean;
  children?: ReactNode;
}

export const MessageScrollerItem = forwardRef<
  HTMLDivElement,
  MessageScrollerItemProps
>(function MessageScrollerItem(
  { messageId, scrollAnchor = false, id, className, children, tabIndex = -1, ...props },
  ref,
) {
  const generatedId = useId();
  return (
    <div
      ref={ref}
      id={id ?? `message-${generatedId}`}
      tabIndex={tabIndex}
      className={["ui-message-scroller-item", className]
        .filter(Boolean)
        .join(" ")}
      data-slot="message-scroller-item"
      data-message-scroller-item-id={messageId}
      data-conversation-item-id={messageId}
      data-conversation-item-anchor={scrollAnchor ? "true" : undefined}
      {...props}
    >
      {children}
    </div>
  );
});

export interface MessageScrollerNavigationItem {
  messageId: string;
  prompt: string;
  reply?: string;
  metadata?: ReactNode;
}

export interface MessageScrollerNavigationProps extends Omit<ComponentPropsWithoutRef<"nav">, "children"> {
  items: readonly MessageScrollerNavigationItem[];
}

/** Optional turn index. The caller supplies excerpts; the scroller owns movement. */
export const MessageScrollerNavigation = forwardRef<HTMLElement, MessageScrollerNavigationProps>(
  function MessageScrollerNavigation({ items, className, onKeyDown, onBlur, onFocus, onPointerLeave, "aria-label": label = "Conversation turns", ...props }, ref) {
    const scroller = useScrollerContext();
    const listRef = useRef<HTMLDivElement | null>(null);
    const pendingFocus = useRef<string | null>(null);
    const touchExpand = useRef(false);
    const actionsRef = useRef<NonNullable<ComponentPropsWithoutRef<typeof PreviewCard.Root>["actionsRef"]>["current"]>(null);
    const [open, setOpen] = useState(false);
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [searchVisible, setSearchVisible] = useState(false);
    const [query, setQuery] = useState("");
    const searchId = useId();
    const searchToggleRef = useRef<HTMLButtonElement>(null);
    const selectedTurn = useRef<string | null>(null);
    const presentation = useResponsiveOverlay(drawerOpen, false, true);
    const [focusedId, setFocusedId] = useState<string | null>(null);
    const [hoveredId, setHoveredId] = useState<string | null>(null);
    const [hoverWithin, setHoverWithin] = useState(false);
    const [focusWithin, setFocusWithin] = useState(false);
    const [targets, setTargets] = useState(new Map<string, string>());
    const turns = useMemo(() => {
      const seen = new Set<string>();
      return items.filter(({ messageId }) => {
        if (!messageId || seen.has(messageId)) return false;
        seen.add(messageId);
        return true;
      });
    }, [items]);
    const ids = JSON.stringify(turns.map((turn) => turn.messageId));
    const expanded = hoverWithin || focusWithin || open;
    const start = expanded ? 0 : Math.max(0, turns.length - 7);
    const visible = turns.slice(start);


    useEffect(() => {
      const viewport = scroller.viewportRef.current;
      const content = scroller.contentRef.current;
      if (!viewport || !content) return;
      const turnIds = new Set<string>(JSON.parse(ids));
      const update = () => {
        const next = new Map(rows(viewport).filter((row) => turnIds.has(row.dataset.conversationItemId ?? "")).map((row) => [row.dataset.conversationItemId!, row.id]));
        setTargets((current) => current.size === next.size && [...next].every(([id, target]) => current.get(id) === target) ? current : next);
      };
      const mutation = new MutationObserver(update);
      mutation.observe(content, { childList: true, subtree: true, attributes: true, attributeFilter: ["id", "data-conversation-item-id"] });
      update();
      return () => mutation.disconnect();
    }, [ids, scroller.viewportRef, scroller.contentRef]);

    useLayoutEffect(() => {
      const list = listRef.current;
      if (expanded && list) list.scrollTop = list.scrollHeight;
    }, [expanded]);

    useLayoutEffect(() => {
      if (!pendingFocus.current) return;
      const list = listRef.current;
      const link = Array.from(list?.querySelectorAll<HTMLAnchorElement>("[data-turn-id]") ?? []).find((element) => element.dataset.turnId === pendingFocus.current);
      if (link && list) {
        pendingFocus.current = null;
        link.focus({ preventScroll: true });
        if (link.offsetTop < list.scrollTop) list.scrollTop = link.offsetTop;
        else if (link.offsetTop + link.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = link.offsetTop + link.offsetHeight - list.clientHeight;
      }
    }, [expanded, focusedId, ids]);

    if (!turns.length) return null;
    const tabStop = visible.find((turn) => turn.messageId === focusedId && targets.has(turn.messageId))?.messageId ?? visible.find((turn) => targets.has(turn.messageId))?.messageId;
    const filteredTurns = turns.filter(turn => `${turn.prompt} ${turn.reply ?? ""}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
    const mobileNavigator = presentation.mobile ? <Drawer.Root search open={drawerOpen}
      onOpenChange={(next, details) => {
        if (details.isCanceled) return;
        setDrawerOpen(next);
        presentation.onOpenChange(next);
        if (next) { selectedTurn.current = null; setSearchVisible(false); setQuery(""); }
      }}
      onOpenChangeComplete={(next) => {
        presentation.onOpenChangeComplete(next);
        if (!next && selectedTurn.current) {
          const id = selectedTurn.current;
          selectedTurn.current = null;
          const viewport = scroller.viewportRef.current;
          const row = viewport ? rowById(viewport, id) : null;
          if (row) { scroller.scrollToItem(id); row.focus({ preventScroll: true }); }
        }
      }}>
      <Drawer.Trigger render={<Button variant="ghost" className="ui-message-scroller-navigation-trigger" aria-label={label} />}>
        <span aria-hidden="true" className="ui-message-scroller-navigation-bars">
          {turns.slice(-7).map(turn => <span key={turn.messageId} className="ui-message-scroller-navigation-mark" />)}
        </span>
      </Drawer.Trigger>
      <Drawer.Portal>
        <Drawer.Backdrop />
        <Drawer.VirtualKeyboardProvider>
          <Drawer.Viewport><Drawer.Popup className="ui-message-scroller-turn-drawer" finalFocus={selectedTurn.current ? false : undefined}>
            <Drawer.Content>
              <Drawer.Header>
                <Drawer.Title>{label}</Drawer.Title>
                <div className="ui-message-scroller-turn-toolbar">
                  <IconButton ref={searchToggleRef} variant="ghost" size="icon-sm" icon={<Search />} aria-label="Search conversation turns" aria-expanded={searchVisible} aria-controls={searchVisible ? searchId : undefined}
                    onClick={() => { setSearchVisible(!searchVisible); setQuery(""); }} />
                  <Drawer.Close render={<IconButton variant="ghost" size="icon-sm" icon={<X />} aria-label="Close conversation turns" />} />
                </div>
                {searchVisible && <InputGroup.Root className="ui-message-scroller-turn-search" controlSize="sm" variant="subtle">
                  <InputGroup.Addon><Search aria-hidden="true" /></InputGroup.Addon>
                  <InputGroup.Control id={searchId} autoFocus aria-label="Filter conversation turns" placeholder="Search turns…" value={query} onChange={event => setQuery(event.target.value)} />
                  <InputGroup.Addon><IconButton variant="ghost" size="icon-sm" icon={<X />} aria-label="Close search"
                    onClick={() => { setSearchVisible(false); setQuery(""); searchToggleRef.current?.focus(); }} /></InputGroup.Addon>
                </InputGroup.Root>}
              </Drawer.Header>
              <Drawer.Core>
                {filteredTurns.map(turn => {
                  const index = turns.indexOf(turn);
                  return <Button key={turn.messageId} variant="ghost" className="ui-message-scroller-turn-row" disabled={!targets.has(turn.messageId)} onClick={() => { selectedTurn.current = turn.messageId; setDrawerOpen(false); }}>
                    <span className="ui-message-scroller-turn-number" aria-hidden="true">{index + 1}</span>
                    <span className="ui-message-scroller-turn-text"><span>{turn.prompt.trim() || `Turn ${index + 1}`}</span>{turn.reply && <span className="ui-message-scroller-navigation-reply">{turn.reply}</span>}{turn.metadata != null && <span className="ui-message-scroller-navigation-meta">{turn.metadata}</span>}</span>
                  </Button>;
                })}
                {!filteredTurns.length && <p role="status">No turns found.</p>}
              </Drawer.Core>
            </Drawer.Content>
          </Drawer.Popup></Drawer.Viewport>
        </Drawer.VirtualKeyboardProvider>
      </Drawer.Portal>
    </Drawer.Root> : null;
    return (
      <nav {...props} ref={ref} aria-label={label} className={["ui-message-scroller-navigation", className].filter(Boolean).join(" ")} data-slot="message-scroller-navigation" data-expanded={expanded || undefined}
        onPointerEnter={(event) => { props.onPointerEnter?.(event); if (event.pointerType === "mouse") setHoverWithin(true); }}
        onPointerLeave={(event) => { onPointerLeave?.(event); setHoveredId(null); setHoverWithin(false); }}
        onFocus={(event) => { onFocus?.(event); setFocusWithin(true); }}
        onBlur={(event) => {
          onBlur?.(event);
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) { setFocusedId(null); setFocusWithin(false); }
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
          const id = (event.target as HTMLElement).dataset.turnId;
          if (!id) return;
          const available = turns.filter((turn) => targets.has(turn.messageId));
          const index = available.findIndex((turn) => turn.messageId === id);
          const next = event.key === "Home" ? 0 : event.key === "End" ? available.length - 1 : event.key === "ArrowDown" ? Math.min(index + 1, available.length - 1) : event.key === "ArrowUp" ? Math.max(index - 1, 0) : -1;
          if (next < 0) return;
          event.preventDefault();
          const turn = available[next];
          if (!turn) return;
          pendingFocus.current = turn.messageId;
          setFocusedId(turn.messageId);
          setHoveredId(null);
        }}>
        {presentation.mobile ? mobileNavigator : <PreviewCard.Root<string> actionsRef={actionsRef} onOpenChange={setOpen}>
          {({ payload }) => {
            const preview = turns.find((turn) => turn.messageId === payload && targets.has(turn.messageId));
            const emphasized = hoveredId ?? focusedId ?? (open ? payload : null);
            const emphasisIndex = emphasized == null ? -1 : turns.findIndex((turn) => turn.messageId === emphasized);
            return <>
              <div ref={listRef} className="ui-message-scroller-navigation-list">
                {visible.map((turn, localIndex) => {
                  const index = start + localIndex;
                  const target = targets.get(turn.messageId);
                  const prompt = turn.prompt.trim() || `Turn ${index + 1}`;
                  const distance = emphasisIndex < 0 ? undefined : Math.abs(index - emphasisIndex);
                  return <PreviewCard.Trigger key={turn.messageId} payload={turn.messageId} href={target ? `#${encodeURIComponent(target)}` : undefined}
                    delay={open ? 0 : 300} closeDelay={100} className="ui-message-scroller-navigation-link"
                    data-turn-id={turn.messageId} data-distance={distance != null && distance < 3 ? distance : undefined} aria-label={`Turn ${index + 1}: ${prompt}`}
                    aria-disabled={!target || undefined} tabIndex={target && turn.messageId === tabStop ? 0 : -1}
                    onPointerEnter={(event) => { if (event.pointerType === "mouse") setHoveredId(turn.messageId); }}
                    onPointerDown={(event) => { touchExpand.current = event.pointerType === "touch" && !expanded; }}
                    onFocus={(event) => { setFocusedId(turn.messageId); if (event.currentTarget.matches(":focus-visible")) setHoveredId(null); }}
                    onClick={(event) => {
                      if (!target) { event.preventDefault(); return; }
                      if (touchExpand.current) { touchExpand.current = false; event.preventDefault(); event.currentTarget.focus({ preventScroll: true }); return; }
                      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                      event.preventDefault();
                      const row = scroller.viewportRef.current ? rowById(scroller.viewportRef.current, turn.messageId) : null;
                      if (!row) return;
                      scroller.scrollToItem(turn.messageId);
                      actionsRef.current?.close();
                      setHoveredId(null);
                      row.focus({ preventScroll: true });
                    }}><span aria-hidden="true" className="ui-message-scroller-navigation-mark" /></PreviewCard.Trigger>;
                })}
              </div>
              {preview && <PreviewCard.Portal>
                <PreviewCard.Positioner side="inline-start" sideOffset={8} collisionPadding={12}>
                  <PreviewCard.Popup className="ui-message-scroller-navigation-preview">
                    <PreviewCard.Arrow />
                    <div className="ui-message-scroller-navigation-excerpt">
                      <div className="ui-message-scroller-navigation-prompt">{preview.prompt.trim() || `Turn ${turns.indexOf(preview) + 1}`}</div>
                      {preview.reply && <div className="ui-message-scroller-navigation-reply">{preview.reply}</div>}
                      {preview.metadata != null && <div className="ui-message-scroller-navigation-meta">{preview.metadata}</div>}
                    </div>
                  </PreviewCard.Popup>
                </PreviewCard.Positioner>
              </PreviewCard.Portal>}
            </>;
          }}
        </PreviewCard.Root>}
      </nav>
    );
  },
);

export interface MessageScrollerControls {
  jumpToLatest: () => void;
  jumpToStart: () => void;
  jumpToMessage: (messageId: string) => void;
  isAway: boolean;
  isAtStart: boolean;
}

export function useMessageScrollerControls(): MessageScrollerControls {
  const scroller = useScrollerContext();
  return useMemo(
    () => ({
      jumpToLatest: scroller.scrollToLatest,
      jumpToStart: scroller.scrollToStart,
      jumpToMessage: scroller.scrollToItem,
      isAway: scroller.isAway,
      isAtStart: scroller.isAtStart,
    }),
    [scroller],
  );
}

export interface MessageScrollerButtonProps extends Omit<
  ComponentPropsWithoutRef<typeof Button>,
  "size"
> {
  dataSlot?: string;
  direction?: "start" | "end";
  size?:
    | "xs"
    | "sm"
    | "base"
    | "lg"
    | "touch"
    | "icon"
    | "icon-xs"
    | "icon-sm"
    | "icon-lg";
}

export const MessageScrollerButton = forwardRef<
  HTMLButtonElement,
  MessageScrollerButtonProps
>(function MessageScrollerButton(
  {
    direction = "end",
    dataSlot = "message-scroller-button",
    className,
    children,
    onClick,
    onFocus,
    size = "icon-sm",
    variant = "glass",
    style,
    tabIndex,
    disabled,
    ...props
  },
  ref,
) {
  const scroller = useScrollerContext();
  const active = direction === "end" ? scroller.isAway : !scroller.isAtStart;
  const wasFocused = useRef(false);
  const elementRef = useRef<HTMLButtonElement | null>(null);
  const buttonRef = useCallback(
    (node: HTMLButtonElement | null) => {
      elementRef.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    },
    [ref],
  );
  useLayoutEffect(
    () => () => {
      if (
        active &&
        elementRef.current?.ownerDocument.activeElement === elementRef.current
      )
        wasFocused.current = true;
    },
    [active],
  );
  useLayoutEffect(() => {
    if (!active && wasFocused.current) {
      scroller.viewportRef.current?.focus({ preventScroll: true });
      wasFocused.current = false;
    }
  }, [active, scroller.viewportRef]);
  return (
    <Button
      ref={buttonRef}
      type="button"
      {...props}
      className={["ui-message-scroller-button", className]
        .filter(Boolean)
        .join(" ")}
      data-slot={dataSlot}
      data-direction={direction}
      aria-label={props["aria-label"] ?? (direction === "end" ? "Jump to latest message" : "Jump to first message")}
      aria-hidden={!active || undefined}
      tabIndex={active ? tabIndex : -1}
      disabled={!active || disabled}
      size={size as ComponentPropsWithoutRef<typeof Button>["size"]}
      variant={variant}
      style={variant === "outline" ? { background: "var(--background)", ...style } : style}
      onFocus={(event) => {
        if (active) wasFocused.current = true;
        onFocus?.(event);
      }}
      onBlur={(event) => {
        if (active) wasFocused.current = false;
        props.onBlur?.(event);
      }}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) {
          if (direction === "end") scroller.scrollToLatest();
          else scroller.scrollToStart();
        }
      }}
    >
      {children ?? (
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path
            d={
              direction === "end"
                ? "M8 2v12m-5-5 5 5 5-5"
                : "M8 14V2m-5 5 5-5 5 5"
            }
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </Button>
  );
});
