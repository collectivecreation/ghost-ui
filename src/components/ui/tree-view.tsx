"use client";

import * as React from "react";
import { ChevronRight, File, Folder, FolderOpen } from "lucide-react";
import { Collapsible } from "./collapsible";
import { Button, IconButton } from "./button";
import { Link, type LinkRender } from "./link";
import { Tooltip, TooltipContent } from "./tooltip";
import "./tree-view.css";

export type TreeViewItem = {
  id: string;
  label: React.ReactNode;
  children?: TreeViewItem[];
  href?: string;
  action?: TreeViewItemAction;
  icon?: React.ReactNode;
  count?: React.ReactNode;
  trailing?: React.ReactNode;
  disabled?: boolean;
  code?: boolean;
};
export type TreeViewItemAction = "navigate" | "toggle" | "select" | "none";
export type TreeViewVariant = "menu" | "file" | "code" | "outline";
export type TreeViewDisclosureIndicator = "arrow" | "folder";
export type TreeViewDisclosurePosition = "start" | "end";
export type TreeViewProps = {
  items?: TreeViewItem[];
  variant?: TreeViewVariant;
  rail?: "none" | "trunk" | "branches";
  /** Align child leading content to the parent label, or use a fixed nesting step. */
  indent?: "label" | "step";
  itemWidth?: "content" | "row";
  disclosureIndicator?: TreeViewDisclosureIndicator;
  disclosurePosition?: TreeViewDisclosurePosition;
  counter?: "none" | "children";
  collapsible?: boolean;
  expandedIds?: string[];
  defaultExpandedIds?: string[];
  onExpandedIdsChange?: (ids: string[]) => void;
  activeId?: string;
  onActiveIdChange?: (id: string) => void;
  onNavigate?: (id: string, event: React.MouseEvent<HTMLAnchorElement>) => void;
  /** Compose a navigation or router link while retaining the tree's href and events. */
  renderLink?: LinkRender;
  /** Wrap each row's trigger, for example to attach a preview to the whole row. */
  renderRow?: (id: string, trigger: React.ReactElement) => React.ReactElement;
  "aria-label"?: string;
  className?: string;
  emptyLabel?: string;
};

type SafeItem = Omit<TreeViewItem, "children"> & { children: SafeItem[] };

function normalizeItems(items: TreeViewItem[] | undefined, used = new Set<string>(), ancestors = new Set<object>()): SafeItem[] {
  return (Array.isArray(items) ? items : []).flatMap((item, index) => {
    if (!item || typeof item !== "object" || typeof item.id !== "string" || ancestors.has(item)) return [];
    const base = item.id.trim() || `item-${index + 1}`;
    let id = base;
    let suffix = 2;
    while (used.has(id)) id = `${base}-${suffix++}`;
    used.add(id);
    const branchAncestors = new Set(ancestors);
    branchAncestors.add(item);
    const children = normalizeItems(item.children, used, branchAncestors);
    return [{ ...item, id, children } as SafeItem];
  });
}

function codeLabel(label: React.ReactNode) {
  if (typeof label !== "string") return label;
  return label.split(/([./:#()[\]{}<>])/g).map((part, index) => {
    const punctuation = /^[./:#()[\]{}<>]$/.test(part);
    return punctuation ? <span className="ui-tree-view__token--punctuation" key={`${part}-${index}`}>{part}</span> : part;
  });
}

function branchIds(items: SafeItem[]): string[] {
  return items.flatMap((item) => item.children.length > 0 ? [item.id, ...branchIds(item.children)] : []);
}

function resolveAction(item: SafeItem, variant: TreeViewVariant, hasActiveCallback: boolean): TreeViewItemAction {
  const hasChildren = item.children.length > 0;
  const code = item.code || variant === "code";
  if (item.action !== undefined) {
    if (item.action === "navigate" || item.action === "toggle" || item.action === "select" || item.action === "none") return item.action;
    return "none";
  }
  if (code && !hasChildren) return "none";
  if (hasChildren && variant !== "outline") return "toggle";
  if (typeof item.href === "string" && item.href.length > 0) return "navigate";
  if (hasChildren) return "toggle";
  if (!code && hasActiveCallback) return "select";
  return "none";
}

export function TreeView({ items, variant = "menu", rail, indent = "label", itemWidth, disclosureIndicator, disclosurePosition, counter = "none", collapsible = true, expandedIds, defaultExpandedIds, onExpandedIdsChange, activeId, onActiveIdChange, onNavigate, renderLink, renderRow, className, emptyLabel = "No items", "aria-label": ariaLabel = "Tree view" }: TreeViewProps) {
  const normalized = React.useMemo(() => normalizeItems(items), [items]);
  const resolvedRail = rail ?? (variant === "code" ? "branches" : "none");
  const resolvedItemWidth = itemWidth ?? (variant === "outline" ? "content" : "row");
  const resolvedDisclosureIndicator = disclosureIndicator ?? (variant === "file" ? "folder" : "arrow");
  const resolvedDisclosurePosition = disclosurePosition ?? (variant === "file" || variant === "code" ? "start" : "end");
  const controlledExpansion = expandedIds !== undefined;
  const [internalExpanded, setInternalExpanded] = React.useState(() => new Set(defaultExpandedIds ?? (variant === "code" ? branchIds(normalized) : [])));
  const [internalActive, setInternalActive] = React.useState<string | undefined>(undefined);
  const expanded = controlledExpansion ? new Set(expandedIds) : internalExpanded;
  const currentActive = activeId ?? internalActive;
  const setExpanded = (id: string, open: boolean) => {
    const next = new Set(expanded);
    open ? next.add(id) : next.delete(id);
    if (!controlledExpansion) setInternalExpanded(next);
    onExpandedIdsChange?.([...next]);
  };
  const setActive = (id: string) => { if (activeId === undefined) setInternalActive(id); onActiveIdChange?.(id); };
  return (
    <nav className={["ui-tree-view", `ui-tree-view--${variant}`, className].filter(Boolean).join(" ")} data-rail={resolvedRail} data-indent={indent} data-item-width={resolvedItemWidth} aria-label={ariaLabel}>
      {normalized.length === 0 ? <p className="ui-tree-view__empty">{emptyLabel}</p> : <ul className="ui-tree-view__list">
        {normalized.map((item) => <TreeNode key={item.id} item={item} variant={variant} counter={counter} collapsible={collapsible} expanded={expanded} setExpanded={setExpanded} activeId={currentActive} setActive={setActive} hasActiveCallback={Boolean(onActiveIdChange)} onNavigate={onNavigate} renderLink={renderLink} renderRow={renderRow} disclosureIndicator={resolvedDisclosureIndicator} disclosurePosition={resolvedDisclosurePosition} />)}
      </ul>}
    </nav>
  );
}

function branchLayout(leadingIndicator: boolean, separateDisclosure: boolean, icon: boolean): React.CSSProperties {
  const slots = [
    leadingIndicator ? `var(--ui-tree-view-${separateDisclosure ? "disclosure" : "indicator"}-size)` : null,
    icon ? "var(--ui-tree-view-icon-size)" : null,
  ].filter((slot): slot is string => slot !== null);
  return {
    "--ui-tree-view-leading-inset": leadingIndicator && separateDisclosure
      ? "calc((var(--ui-tree-view-disclosure-size) - var(--ui-tree-view-icon-size)) / 2)"
      : "0px",
    "--ui-tree-view-label-indent": slots.length ? `calc(${slots.join(" + ")} + ${slots.length} * var(--ui-tree-view-gap))` : "var(--space-6)",
    "--ui-tree-view-rail-center": leadingIndicator
      ? `calc(var(--ui-tree-view-padding) + var(--ui-tree-view-${separateDisclosure ? "disclosure" : "indicator"}-size) / 2)`
      : icon ? "calc(var(--ui-tree-view-padding) + var(--ui-tree-view-icon-size) / 2)" : "var(--ui-tree-view-padding)",
  } as React.CSSProperties;
}

type NodeProps = {
  item: SafeItem;
  variant: TreeViewVariant;
  counter: TreeViewProps["counter"];
  collapsible: boolean;
  expanded: Set<string>;
  setExpanded: (id: string, open: boolean) => void;
  activeId?: string;
  setActive: (id: string) => void;
  hasActiveCallback: boolean;
  onNavigate?: TreeViewProps["onNavigate"];
  renderLink?: TreeViewProps["renderLink"];
  renderRow?: TreeViewProps["renderRow"];
  disclosureIndicator: TreeViewDisclosureIndicator;
  disclosurePosition: TreeViewDisclosurePosition;
  depth?: number;
};

function TreeNode({ item, variant, counter, collapsible, expanded, setExpanded, activeId, setActive, hasActiveCallback, onNavigate, renderLink, renderRow, disclosureIndicator, disclosurePosition, depth = 0 }: NodeProps) {
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const panelRef = React.useRef<HTMLDivElement>(null);
  const labelRef = React.useRef<HTMLSpanElement>(null);
  const [truncated, setTruncated] = React.useState(false);
  React.useLayoutEffect(() => {
    const label = labelRef.current;
    if (!label) return;
    let disposed = false;
    const measure = () => { if (!disposed) setTruncated(label.clientWidth > 0 && label.scrollWidth > label.clientWidth); };
    measure();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(label);
    void document.fonts?.ready.then(measure);
    return () => { disposed = true; observer?.disconnect(); };
  }, [item.label]);
  const wasOpen = React.useRef(expanded.has(item.id));
  const hasChildren = item.children.length > 0;
  const open = !collapsible || expanded.has(item.id);
  const active = activeId === item.id;
  const code = item.code || variant === "code";
  const action = resolveAction(item, variant, hasActiveCallback);
  const label = code ? codeLabel(item.label) : item.label;
  const icon = code ? null : item.icon ?? (variant === "file" ? hasChildren ? null : <File /> : null);
  const count = item.count ?? (counter === "children" && hasChildren ? item.children.length : undefined);
  const indicator = disclosureIndicator === "folder"
    ? open ? <FolderOpen /> : <Folder />
    : <ChevronRight className="ui-tree-view__chevron" data-open={open} />;
  const indicatorElement = hasChildren && collapsible ? <span className="ui-tree-view__indicator" aria-hidden="true">{indicator}</span> : null;
  const children = <>{icon != null && <span className="ui-tree-view__icon" aria-hidden="true">{icon}</span>}<span ref={labelRef} className="ui-tree-view__label">{label}</span>{count !== undefined && <span className="ui-tree-view__count">{count}</span>}</>;
  const triggerChildren = disclosurePosition === "start" ? <>{indicatorElement}{children}</> : <>{children}{indicatorElement}</>;
  const contentClass = ["ui-tree-view__content", variant === "menu" ? "ui-menu-item" : "", active ? "is-active" : "", code ? "is-code" : ""].filter(Boolean).join(" ");
  const defaultToggle = action === "toggle" && hasChildren && collapsible;
  const layout = branchLayout(disclosurePosition === "start" && hasChildren && collapsible, !defaultToggle, icon != null);
  const content = defaultToggle
    ? <Collapsible.Trigger indicator={null} className={`${contentClass} ui-tree-view__content--toggle`} render={variant === "menu" ? <button ref={triggerRef} type="button" disabled={item.disabled}>{triggerChildren}</button> : <Button ref={triggerRef} type="button" variant="ghost" size="sm" disabled={item.disabled}>{triggerChildren}</Button>} />
    : action === "navigate" && typeof item.href === "string" && item.href.length > 0 && !item.disabled
      ? <Link className={contentClass} variant="plain" icon={false} render={renderLink} underline="none" href={item.href} aria-current={active ? variant === "outline" ? "location" : "page" : undefined} onClick={(event) => { if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return; setActive(item.id); onNavigate?.(item.id, event); }}>{children}</Link>
      : action === "select"
        ? <Button type="button" variant="ghost" size="sm" className={contentClass} disabled={item.disabled} aria-pressed={active} onClick={() => setActive(item.id)}>{children}</Button>
        : <span className={contentClass} aria-disabled={item.disabled || undefined}>{children}</span>;
  const disclosure = hasChildren && collapsible && !defaultToggle
    ? <Collapsible.Trigger indicator={null} className="ui-tree-view__disclosure" render={<IconButton ref={triggerRef} type="button" variant="ghost" size="icon-xs" icon={indicator} disabled={item.disabled} aria-label={`${open ? "Collapse" : "Expand"} ${typeof item.label === "string" ? item.label : item.id}`} />} />
    : null;
  const trigger = <Tooltip.Trigger render={<div data-disclosure-position={disclosurePosition} style={{ ...layout, "--ui-tree-view-depth": depth } as React.CSSProperties} className={["ui-tree-view__row", active ? "is-active" : "", item.disabled ? "is-disabled" : ""].filter(Boolean).join(" ")}>
    {disclosurePosition === "start" ? disclosure : null}
    {content}
    {item.trailing != null && <span className="ui-tree-view__trailing">{item.trailing}</span>}
    {disclosurePosition === "end" ? disclosure : null}
  </div>} />;
  const row = <Tooltip.Root disabled={!truncated}>{renderRow ? renderRow(item.id, trigger) : trigger}<TooltipContent>{item.label}</TooltipContent></Tooltip.Root>;
  const returnFocusIfNeeded = () => {
    if (panelRef.current?.contains(document.activeElement)) triggerRef.current?.focus();
  };
  React.useEffect(() => {
    if (wasOpen.current && !open) returnFocusIfNeeded();
    wasOpen.current = open;
  }, [open]);
  if (!hasChildren) return <li data-tree-id={item.id}>{row}</li>;
  if (!collapsible) return <li data-tree-id={item.id}><div className="ui-tree-view__branch">{row}<div className="ui-tree-view__panel" style={layout}><ul className="ui-tree-view__list">{item.children.map(child => <TreeNode key={child.id} item={child} variant={variant} counter={counter} collapsible={false} expanded={expanded} setExpanded={setExpanded} activeId={activeId} setActive={setActive} hasActiveCallback={hasActiveCallback} onNavigate={onNavigate} renderLink={renderLink} renderRow={renderRow} disclosureIndicator={disclosureIndicator} disclosurePosition={disclosurePosition} depth={depth + 1} />)}</ul></div></div></li>;
  return <li data-tree-id={item.id}><Collapsible.Root variant="plain" className="ui-tree-view__branch" open={open} onOpenChange={(next) => { if (!next) returnFocusIfNeeded(); setExpanded(item.id, next); }}>
    {row}
    <Collapsible.Panel ref={panelRef} className="ui-tree-view__panel" style={layout}><ul className="ui-tree-view__list">{item.children.map((child) => <TreeNode key={child.id} item={child} variant={variant} counter={counter} collapsible={collapsible} expanded={expanded} setExpanded={setExpanded} activeId={activeId} setActive={setActive} hasActiveCallback={hasActiveCallback} onNavigate={onNavigate} renderLink={renderLink} renderRow={renderRow} disclosureIndicator={disclosureIndicator} disclosurePosition={disclosurePosition} depth={depth + 1} />)}</ul></Collapsible.Panel>
  </Collapsible.Root></li>;
}
