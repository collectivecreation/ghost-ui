"use client";

import * as React from "react";
import { ChevronDown, Search } from "lucide-react";
import { Progress } from "./progress";
import { Popover } from "./popover";
import { Button } from "./button";
import { InputGroup } from "./input-group";
import { Toggle } from "./toggle";
import { EmptyState } from "./empty-state";
import { TreeView, type TreeViewItem, type TreeViewProps } from "./tree-view";
import "./table-of-contents.css";

export type TableOfContentsItem = {
  id: string;
  label: React.ReactNode;
  depth?: number;
  href?: string;
  trailing?: React.ReactNode;
};

/** "select" is a deprecated alias of "popover". */
export type TableOfContentsCompact = "popover" | "hidden" | "tree" | "select";

export interface TableOfContentsProps {
  items?: TableOfContentsItem[];
  activeId?: string;
  onNavigate?: (id: string, event?: React.MouseEvent<HTMLAnchorElement>) => void;
  maxDepth?: number;
  collapsible?: boolean;
  indent?: TreeViewProps["indent"];
  defaultExpandedIds?: string[];
  expandedIds?: string[];
  onExpandedIdsChange?: (ids: string[]) => void;
  compact?: TableOfContentsCompact;
  /** Deprecated: presentation no longer switches by viewport. The popover
      trigger always renders in popover mode and the tree always renders in
      tree mode. Kept for callers and still reflected as data-responsive. */
  responsive?: boolean;
  /** Reading progress as a fraction from 0 to 1. The caller owns scroll observation. */
  readingProgress?: number;
  completed?: number;
  total?: number;
  label?: string;
  stickyOffset?: number | string;
  /** Compose the navigation link while retaining its href and events. */
  renderLink?: TreeViewProps["renderLink"];
  renderRow?: TreeViewProps["renderRow"];
  className?: string;
  leading?: React.ReactNode;
  currentLabel?: React.ReactNode;
  panelHeader?: React.ReactNode;
  panelTitle?: React.ReactNode;
  searchable?: boolean;
  searchPlaceholder?: string;
  searchQuery?: string;
  onSearchQueryChange?: (query: string) => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  defaultOpen?: boolean;
}

type NormalizedItem = TableOfContentsItem & { id: string; depth: number; href: string };

function safeDepth(value: number | undefined, maxDepth: number) {
  if (!Number.isFinite(value)) return 2;
  const depth = Math.trunc(value as number);
  return depth >= 2 && depth <= Math.min(6, maxDepth) ? depth : null;
}

function normalizeItems(items: TableOfContentsItem[] | undefined, maxDepth: number) {
  const used = new Set<string>();
  return (Array.isArray(items) ? items : []).flatMap((item) => {
    if (!item || typeof item !== "object" || typeof item.id !== "string") return [];
    const base = item.id.trim();
    const depth = safeDepth(item.depth, maxDepth);
    if (!base || depth === null) return [];
    if (used.has(base)) return [];
    const id = base;
    used.add(id);
    const href = typeof item.href === "string" && item.href.trim() ? item.href : `#${id}`;
    return [{ ...item, id, depth, href }];
  });
}

function toTreeItems(items: NormalizedItem[]): TreeViewItem[] {
  const roots: TreeViewItem[] = [];
  const stack: Array<{ depth: number; item: TreeViewItem }> = [];
  for (const item of items) {
    while (stack.at(-1) && stack.at(-1)!.depth >= item.depth) stack.pop();
    const treeItem: TreeViewItem = {
      id: item.id,
      label: item.label,
      href: item.href,
      trailing: item.trailing,
      // TOC headings are always links, including branches. Keep this
      // explicit because TreeView's inferred branch default may change.
      action: "navigate",
    };
    const parent = stack.at(-1)?.item;
    if (parent) {
      parent.children = [...(parent.children ?? []), treeItem];
    } else {
      roots.push(treeItem);
    }
    stack.push({ depth: item.depth, item: treeItem });
  }
  return roots;
}

function labelText(label: React.ReactNode, fallback: string): string {
  if (typeof label === "string") return label;
  if (typeof label === "number" || typeof label === "bigint") return String(label);
  if (Array.isArray(label)) return label.map((child) => labelText(child, "")).join("");
  if (React.isValidElement<{ children?: React.ReactNode }>(label)) return labelText(label.props.children, "");
  return fallback;
}

function filterTocItems(items: NormalizedItem[], query: string): NormalizedItem[] {
  const text = query.trim().toLocaleLowerCase();
  if (!text) return items;
  const visible = new Set<string>();
  const parents: NormalizedItem[] = [];
  for (const item of items) {
    while (parents.length && parents.at(-1)!.depth >= item.depth) parents.pop();
    if (labelText(item.label, item.id).toLocaleLowerCase().includes(text)) {
      visible.add(item.id);
      for (const parent of parents) visible.add(parent.id);
    }
    parents.push(item);
  }
  return items.filter((item) => visible.has(item.id));
}

function stickyStyle(stickyOffset: number | string | undefined): React.CSSProperties | undefined {
  if (stickyOffset === undefined) return undefined;
  return { "--ui-table-of-contents-sticky-offset": typeof stickyOffset === "number" ? `${stickyOffset}px` : stickyOffset } as React.CSSProperties;
}

function activeAncestors(items: TreeViewItem[], id: string, parents: string[] = []): string[] | undefined {
  for (const item of items) {
    if (item.id === id) return parents;
    const found = item.children && activeAncestors(item.children, id, [...parents, item.id]);
    if (found) return found;
  }
}

export function TableOfContents({
  items,
  activeId,
  onNavigate,
  maxDepth = 6,
  collapsible = false,
  indent = "label",
  defaultExpandedIds,
  expandedIds,
  onExpandedIdsChange,
  compact = "popover",
  responsive = true,
  readingProgress,
  completed,
  total,
  label = "On this page",
  stickyOffset,
  className,
  renderLink,
  renderRow,
  leading,
  currentLabel,
  panelHeader,
  panelTitle,
  searchable = true,
  searchPlaceholder = "Filter contents…",
  searchQuery,
  onSearchQueryChange,
  open,
  onOpenChange,
  defaultOpen,
}: TableOfContentsProps) {
  const resolvedCompact = compact === "select" ? "popover" : compact;
  const boundedMaxDepth = Number.isFinite(maxDepth) ? Math.min(6, Math.max(2, Math.trunc(maxDepth))) : 6;
  const normalized = React.useMemo(() => normalizeItems(items, boundedMaxDepth), [items, boundedMaxDepth]);
  const treeItems = React.useMemo(() => toTreeItems(normalized), [normalized]);
  const [internalActiveId, setInternalActiveId] = React.useState<string | undefined>(undefined);
  const [internalExpandedIds, setInternalExpandedIds] = React.useState<string[]>(defaultExpandedIds ?? []);
  const [internalOpen, setInternalOpen] = React.useState(defaultOpen ?? false);
  const [internalQuery, setInternalQuery] = React.useState("");
  const [searchVisible, setSearchVisible] = React.useState(false);
  const [scrolled, setScrolled] = React.useState(false);
  const searchId = React.useId();
  const treeRef = React.useRef<HTMLDivElement>(null);
  const [railGeometry, setRailGeometry] = React.useState<{ top: number; height: number; activeTop: number; activeHeight: number } | null>(null);
  const currentActiveId = activeId ?? internalActiveId;
  const currentOpen = open ?? internalOpen;
  const query = searchQuery ?? internalQuery;
  const filtered = React.useMemo(() => filterTocItems(normalized, query), [normalized, query]);
  const filteredTreeItems = React.useMemo(() => toTreeItems(filtered), [filtered]);
  const ancestorKey = JSON.stringify(currentActiveId ? activeAncestors(treeItems, currentActiveId) ?? [] : []);
  React.useEffect(() => {
    if (!collapsible || expandedIds !== undefined) return;
    const ancestors = JSON.parse(ancestorKey) as string[];
    setInternalExpandedIds(current => ancestors.every(id => current.includes(id)) ? current : [...new Set([...current, ...ancestors])]);
  }, [ancestorKey, currentActiveId, expandedIds, collapsible]);
  React.useLayoutEffect(() => {
    const tree = treeRef.current;
    if (!tree) return;
    let resizeObserver: ResizeObserver | undefined;
    function measureRail() {
      const host = treeRef.current;
      if (!host || host.getClientRects().length === 0) {
        setRailGeometry(null);
        return;
      }
      const hostRect = host.getBoundingClientRect();
      const rows = [...host.querySelectorAll<HTMLElement>("a[href]")]
        .filter(row => row.getClientRects().length > 0)
        .map(row => ({ row, rect: row.getBoundingClientRect() }));
      const active = rows.find(({ row }) => row.getAttribute("aria-current") === "location")
        ?? rows.find(({ row }) => row.getAttribute("aria-current") === "page");
      if (!rows.length) {
        setRailGeometry(null);
        return;
      }
      const firstTop = Math.min(...rows.map(({ rect }) => rect.top));
      const lastBottom = Math.max(...rows.map(({ rect }) => rect.bottom));
      const next = {
        top: firstTop - hostRect.top,
        height: Math.max(0, lastBottom - firstTop),
        activeTop: active ? active.rect.top - hostRect.top : 0,
        activeHeight: active ? Math.max(0, active.rect.height) : 0,
      };
      setRailGeometry(previous => previous && Object.keys(next).every(key => next[key as keyof typeof next] === previous[key as keyof typeof previous]) ? previous : next);
      resizeObserver?.observe(host);
      for (const { row } of rows) resizeObserver?.observe(row);
    }
    resizeObserver = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(measureRail);
    const mutationObserver = typeof MutationObserver === "undefined" ? undefined : new MutationObserver(measureRail);
    mutationObserver?.observe(tree, { childList: true, subtree: true, attributes: true, attributeFilter: ["aria-current", "hidden", "inert"] });
    measureRail();
    window.addEventListener("resize", measureRail);
    return () => { resizeObserver?.disconnect(); mutationObserver?.disconnect(); window.removeEventListener("resize", measureRail); };
  }, [treeItems, currentActiveId, expandedIds, collapsible]);
  const selectedId = normalized.some((item) => item.id === currentActiveId) ? currentActiveId : normalized[0]?.id ?? null;
  const selectedItemLabel = normalized.find((item) => item.id === selectedId)?.label;
  const accessibleLabel = label || "On this page";
  const triggerText = labelText(currentLabel ?? selectedItemLabel, "");
  const triggerAriaLabel = triggerText ? `${accessibleLabel}, current ${triggerText}` : accessibleLabel;
  const showProgress = readingProgress !== undefined || completed !== undefined || total !== undefined;
  const progress = readingProgress !== undefined
    ? Number.isFinite(readingProgress) ? Math.min(1, Math.max(0, readingProgress)) : 0
    : total && Number.isFinite(total) && total > 0 && Number.isFinite(completed) ? Math.min(1, Math.max(0, (completed ?? 0) / total)) : 0;
  const resolvedLeading = leading !== undefined ? leading : showProgress ? (
    <Progress.Clock value={readingProgress !== undefined ? progress * 100 : completed ?? 0} max={readingProgress !== undefined ? 100 : total ?? 0} label={`${accessibleLabel} reading progress`} showCount={false} />
  ) : null;

  if (normalized.length === 0) return null;

  const handleOpenChange = (next: boolean) => {
    if (open === undefined) setInternalOpen(next);
    onOpenChange?.(next);
    if (!next) {
      setSearchVisible(false);
      setScrolled(false);
      if (searchQuery === undefined) setInternalQuery("");
      onSearchQueryChange?.("");
    }
  };

  const handleQueryChange = (next: string) => {
    if (searchQuery === undefined) setInternalQuery(next);
    onSearchQueryChange?.(next);
  };

  const handleSearchVisible = (next: boolean) => {
    setSearchVisible(next);
    if (!next) handleQueryChange("");
  };

  const handleNavigate = (id: string, event?: React.MouseEvent<HTMLAnchorElement>) => {
    setInternalActiveId(id);
    onNavigate?.(id, event);
    handleOpenChange(false);
  };

  const handleExpandedIdsChange = (ids: string[]) => {
    if (expandedIds === undefined) setInternalExpandedIds(ids);
    onExpandedIdsChange?.(ids);
  };

  return (
    <aside
      className={["ui-table-of-contents", `ui-table-of-contents--${resolvedCompact}`, compact === "select" && "ui-table-of-contents--select", className].filter(Boolean).join(" ")}
      data-compact={resolvedCompact}
      data-responsive={responsive ? undefined : "false"}
      style={stickyStyle(stickyOffset)}
    >
      {label && <div className="ui-table-of-contents__header">
        <span className="ui-table-of-contents__label">{label}</span>
      </div>}
      <div className="ui-table-of-contents__compact" aria-label={`${accessibleLabel} selector`}>
        <Popover.Root mobilePresentation="drawer" open={currentOpen} onOpenChange={handleOpenChange}>
          <Popover.Trigger
            render={
              <Button
                type="button"
                variant="text"
                size="sm"
                leadingIcon={resolvedLeading}
                trailingIcon={<ChevronDown aria-hidden="true" />}
                className="ui-table-of-contents__trigger"
                aria-label={triggerAriaLabel}
              />
            }
          >
            <span className="ui-table-of-contents__value">{currentLabel ?? selectedItemLabel ?? "Choose a section"}</span>
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Positioner side="bottom" align="start">
              <Popover.Popup className="ui-table-of-contents__panel" aria-label={`${accessibleLabel} sections`}>
                <Popover.Arrow />
                <Popover.Header data-scrolled={scrolled || undefined}>
                  <div className="ui-table-of-contents__toolbar">
                    {panelHeader ? <span className="ui-table-of-contents__panel-header">{panelHeader}</span> : <span className="ui-table-of-contents__panel-title">{panelTitle ?? accessibleLabel}</span>}
                    <div className="ui-table-of-contents__actions">
                      {searchable ? (
                        <Toggle
                          size="xs"
                          icon={<Search size={16} />}
                          aria-label="Search contents"
                          aria-expanded={searchVisible}
                          aria-controls={searchVisible ? searchId : undefined}
                          pressed={searchVisible}
                          onPressedChange={handleSearchVisible}
                        />
                      ) : null}
                      <Popover.Close aria-label={`Close ${accessibleLabel}`} />
                    </div>
                  </div>
                  {searchable && searchVisible ? (
                    <InputGroup.Root className="ui-table-of-contents__search" controlSize="xs" variant="subtle" style={{"--ui-input-group-height": "var(--space-6)", "--ui-input-group-radius": "var(--radius-control-xs)"} as React.CSSProperties}>
                      <InputGroup.Addon><Search size={16} aria-hidden="true" /></InputGroup.Addon>
                      <InputGroup.Control
                        id={searchId}
                        autoFocus
                        aria-label="Filter contents"
                        placeholder={searchPlaceholder}
                        value={query}
                        onChange={(event) => handleQueryChange(event.target.value)}
                      />
                    </InputGroup.Root>
                  ) : null}
                </Popover.Header>
                <Popover.Core role="region" aria-label={`${accessibleLabel} sections`} onScroll={(event) => setScrolled(event.currentTarget.scrollTop > 0)}>
                  {filteredTreeItems.length === 0 ? (
                    <div role="status"><EmptyState size="sm" title="No results found" description="Try a different search term." media={<Search />} /></div>
                  ) : (
                    <TreeView renderLink={renderLink} renderRow={renderRow} indent={indent}
                      variant="outline"
                      itemWidth="content"
                      collapsible={collapsible}
                      items={filteredTreeItems}
                      activeId={currentActiveId}
                      onActiveIdChange={setInternalActiveId}
                      onNavigate={handleNavigate}
                      expandedIds={expandedIds ?? internalExpandedIds}
                      onExpandedIdsChange={handleExpandedIdsChange}
                      aria-label={accessibleLabel}
                    />
                  )}
                </Popover.Core>
              </Popover.Popup>
            </Popover.Positioner>
          </Popover.Portal>
        </Popover.Root>
      </div>
      <div
        ref={treeRef}
        className="ui-table-of-contents__tree"
        data-reading-progress={showProgress || undefined}
        data-active-row={railGeometry && railGeometry.activeHeight > 0 ? "true" : undefined}
        style={{
          "--ui-table-of-contents-reading-progress": progress,
          ...(railGeometry ? {
          "--ui-table-of-contents-rail-top": `${railGeometry.top}px`,
          "--ui-table-of-contents-rail-height": `${railGeometry.height}px`,
          "--ui-table-of-contents-active-top": `${railGeometry.activeTop}px`,
          "--ui-table-of-contents-active-height": `${railGeometry.activeHeight}px`,
          } : {}),
        } as React.CSSProperties}
      >
        <TreeView renderLink={renderLink} renderRow={renderRow} indent={indent}
          variant="outline"
          itemWidth="content"
          collapsible={collapsible}
          items={treeItems}
          activeId={currentActiveId}
          onActiveIdChange={setInternalActiveId}
          onNavigate={handleNavigate}
          expandedIds={expandedIds ?? internalExpandedIds}
          onExpandedIdsChange={handleExpandedIdsChange}
          aria-label={accessibleLabel}
        />
      </div>
    </aside>
  );
}
