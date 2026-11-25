"use client";

import * as React from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight, FileText, Globe } from "lucide-react";

import { Button, IconButton } from "./button";
import { Badge, BadgeGroup } from "./badge";
import { ButtonGroup } from "./button-group";
import { Drawer } from "./drawer";
import { useResponsiveOverlay } from "./internal/responsive-overlay";
import { Link } from "./link";
import { Popover } from "./popover";

import "./citation.css";

// Bundlers replace this standard React environment expression for browser builds.
declare const process: { env: { NODE_ENV?: string } };

import type { SourceRecord } from "./chat-model";
export type { SourceRecord } from "./chat-model";

type CitationMode = "citations" | "provided";

interface CitationProviderBaseProps {
  sources: readonly SourceRecord[];
  children: React.ReactNode;
  /** Replace the provider's local response Drawer with caller-owned navigation. */
  onViewAll?: (sourceId?: string) => void;
}

export type CitationProviderProps = CitationProviderBaseProps &
  (
    | { mode?: "citations"; citationOrder: readonly string[] }
    | { mode: "provided"; citationOrder?: never }
  );

export interface CitationProps extends React.HTMLAttributes<HTMLSpanElement> {
  sourceIds: readonly string[];
  label?: string;
  placement?: CitationPlacement;
  /** The source-title appearance is a subtle chip; numbered preserves the legacy marker. */
  appearance?: CitationAppearance;
  /** Opens on pointer hover as well as click. Click remains the default pinned interaction. */
  openOnHover?: boolean;
  children?: React.ReactNode;
}

export type CitationPlacement = "end" | "inline";
export type CitationAppearance = "source-title" | "numbered" | "inline";
export type CitationListVariant = "grouped" | "preview" | "numbered";

export interface CitationListProps extends React.OlHTMLAttributes<HTMLOListElement> {
  /** Replaces the grouped trigger's source marks; keep these informational. */
  leading?: React.ReactNode;
  sourceIds?: readonly string[];
  mode?: CitationMode;
  title?: string;
  /** Suppress the standalone section heading when a parent already names the list. */
  showTitle?: boolean;
  variant?: CitationListVariant;
  /** Opens a grouped source preview on hover as well as click. */
  openOnHover?: boolean;
  /** Highlights and scrolls the matching row into view in a caller-composed Drawer. */
  selectedSourceId?: string;
}

interface CitationContextValue {
  mode: CitationMode;
  sources: ReadonlyMap<string, SourceRecord>;
  sourceIds: readonly string[];
  citationOrder: readonly string[];
  assignments: ReadonlyMap<string, number>;
  referencedIds: ReadonlySet<string>;
  totalSourceCount: number;
  requestViewAll: (sourceId?: string, mode?: CitationMode) => void;
}

const CitationContext = React.createContext<CitationContextValue | null>(null);
const useIsomorphicLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

function uniqueIds(ids: readonly string[]): string[] {
  const result: string[] = [];
  const seen = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) continue;
    seen.add(id);
    result.push(id);
  }
  return result;
}

function normalizeSources(sources: readonly SourceRecord[]): { map: ReadonlyMap<string, SourceRecord>; ids: readonly string[] } {
  const map = new Map<string, SourceRecord>();
  const ids: string[] = [];
  for (const source of sources) {
    if (map.has(source.id)) continue;
    ids.push(source.id);
    map.set(source.id, { ...source });
  }
  return { map, ids };
}

function initialAssignments(ids: readonly string[]): ReadonlyMap<string, number> {
  const assignments = new Map<string, number>();
  let number = 1;
  for (const id of uniqueIds(ids)) assignments.set(id, number++);
  return assignments;
}

function appendAssignments(previous: ReadonlyMap<string, number>, ids: readonly string[]): ReadonlyMap<string, number> {
  const assignments = new Map(previous);
  let next = 1;
  for (const number of assignments.values()) next = Math.max(next, number + 1);
  for (const id of uniqueIds(ids)) {
    if (assignments.has(id)) continue;
    assignments.set(id, next++);
  }
  return assignments;
}

function assignmentKey(assignments: ReadonlyMap<string, number>): string {
  return JSON.stringify([...assignments]);
}

function sourceTitle(source: SourceRecord | undefined, id: string): string {
  return source?.title?.trim() || `Unresolved source ${id}`;
}

function sourceDetail(source: SourceRecord | undefined): string | null {
  if (!source) return null;
  const details = [source.domain, source.author, source.publishedAt].filter(Boolean);
  if (source.document) {
    details.push(source.document.name);
    if (typeof source.document.page === "number" && Number.isFinite(source.document.page)) details.push(`page ${source.document.page}`);
    if (source.document.location) details.push(source.document.location);
  }
  if (source.connectorName) details.push(source.connectorName);
  if (source.mediaType) details.push(source.mediaType);
  if (typeof source.size === "number" && Number.isFinite(source.size) && source.size >= 0) details.push(`${Math.round(source.size / 1024)} KB`);
  return details.length ? details.join(" · ") : null;
}

function safeExternalUrl(url: string | undefined): string | null {
  if (!url?.trim()) return null;
  try {
    const parsed = new URL(url);
    if ((parsed.protocol !== "http:" && parsed.protocol !== "https:") || parsed.username || parsed.password) return null;
    return parsed.href;
  } catch {
    return null;
  }
}

function unresolvedMarker(id: string, source: SourceRecord | undefined, number: number | undefined, referenced: boolean): string {
  const title = sourceTitle(source, id);
  if (number !== undefined && referenced) return `${title} (source ${number})`;
  return `${title} (unresolved source)`;
}

function reportUnknownCitationIds(ids: readonly string[], referencedIds: ReadonlySet<string>, mode: CitationMode): void {
  if (mode !== "citations" || process.env.NODE_ENV === "production") return;
  for (const id of ids) {
    if (referencedIds.has(id)) continue;
    console.warn(`Citation source id "${id}" is not present in citationOrder; append it before numbering.`);
  }
}

export function CitationProvider(props: CitationProviderProps) {
  const { sources, children, onViewAll } = props;
  const mode: CitationMode = props.mode ?? "citations";
  const normalized = React.useMemo(() => normalizeSources(sources), [sources]);
  const citationOrder = props.mode === "provided" ? [] : props.citationOrder ?? normalized.ids;
  const orderedIds = React.useMemo(() => uniqueIds([...citationOrder, ...normalized.ids]), [citationOrder, normalized.ids]);
  const [assignments, setAssignments] = React.useState<ReadonlyMap<string, number>>(() => initialAssignments(orderedIds));
  const nextAssignments = React.useMemo(() => appendAssignments(assignments, orderedIds), [assignments, orderedIds]);
  const currentAssignmentKey = assignmentKey(assignments);
  const nextAssignmentKey = assignmentKey(nextAssignments);
  const inputIdentity = JSON.stringify([mode, citationOrder, normalized.ids]);
  const committedInputRef = React.useRef<string | null>(null);
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const presentation = useResponsiveOverlay(drawerOpen, false, true);
  const [drawerMode, setDrawerMode] = React.useState<CitationMode>(mode);
  const [activeSourceId, setActiveSourceId] = React.useState<string>();

  useIsomorphicLayoutEffect(() => {
    if (committedInputRef.current === inputIdentity) return;
    committedInputRef.current = inputIdentity;
    if (nextAssignmentKey !== currentAssignmentKey) setAssignments(nextAssignments);
  }, [currentAssignmentKey, inputIdentity, nextAssignmentKey, nextAssignments]);

  const referencedIds = React.useMemo(() => new Set(mode === "provided" ? normalized.ids : citationOrder), [citationOrder, mode, normalized.ids]);
  const totalSourceCount = mode === "provided" ? normalized.ids.length : uniqueIds(citationOrder).length;
  React.useEffect(() => {
    if (activeSourceId && !orderedIds.includes(activeSourceId)) setActiveSourceId(undefined);
  }, [activeSourceId, orderedIds]);

  const requestViewAll = React.useCallback((sourceId?: string, requestedMode: CitationMode = mode) => {
    if (onViewAll) {
      onViewAll(sourceId);
      return;
    }
    setActiveSourceId(sourceId && orderedIds.includes(sourceId) ? sourceId : undefined);
    setDrawerMode(requestedMode);
    setDrawerOpen(true);
  }, [mode, onViewAll, orderedIds]);

  const context = React.useMemo<CitationContextValue>(() => ({
    mode,
    sources: normalized.map,
    sourceIds: normalized.ids,
    citationOrder,
    assignments: nextAssignments,
    referencedIds,
    totalSourceCount,
    requestViewAll,
  }), [citationOrder, mode, nextAssignments, normalized.ids, normalized.map, referencedIds, requestViewAll, totalSourceCount]);

  return (
    <CitationContext.Provider value={context}>
      <Drawer.Root open={drawerOpen} swipeDirection={presentation.mobile ? "down" : "right"} onOpenChange={(next, details) => { if (!details.isCanceled) setDrawerOpen(next); presentation.onOpenChange(next, details.isCanceled); }} onOpenChangeComplete={presentation.onOpenChangeComplete}>
        {children}
        {onViewAll ? null : <CitationDrawerContent
          open={drawerOpen}
          mobile={presentation.mobile}
          sourceIds={drawerMode === "provided" ? normalized.ids : uniqueIds(citationOrder)}
          selectedSourceId={activeSourceId}
          title={drawerMode === "provided" ? "Sources provided" : "Citations"}
        />}
      </Drawer.Root>
    </CitationContext.Provider>
  );
}

function CitationDrawerContent({ open, mobile, sourceIds, selectedSourceId, title }: { open: boolean; mobile: boolean; sourceIds: readonly string[]; selectedSourceId?: string; title: string }) {
  return <Drawer.Portal>
    <Drawer.Viewport className={mobile ? undefined : "ui-drawer-viewport--right"}>
      <Drawer.Backdrop />
      <Drawer.Popup grip={mobile} className="ui-citation-drawer">
        <Drawer.Header>
          <Drawer.Title className="ui-citation-drawer-title">{title}<Badge kind="counter" className="ui-citation-chip-count">{sourceIds.length}</Badge></Drawer.Title>
          <Drawer.Close render={<IconButton type="button" variant="ghost" size="icon-sm" aria-label="Close sources" icon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6" /></svg>} />} />
        </Drawer.Header>
        <Drawer.Core className="ui-citation-drawer-core">
          <CitationList variant="preview" sourceIds={sourceIds} selectedSourceId={open ? selectedSourceId : undefined} aria-label={title} showTitle={false} />
        </Drawer.Core>
      </Drawer.Popup>
    </Drawer.Viewport>
  </Drawer.Portal>;
}

function SourceGlyph({ source }: { source: SourceRecord | undefined }) {
  return source?.type === "document" ? <FileText aria-hidden="true" /> : <Globe aria-hidden="true" />;
}

function CitationEntry({ id, context, compact = false, grouped = false, selected = false }: { id: string; context: CitationContextValue; compact?: boolean; grouped?: boolean; selected?: boolean }) {
  const source = context.sources.get(id);
  const number = context.assignments.get(id);
  const referenced = context.referencedIds.has(id);
  const showNumber = context.mode === "provided" ? number !== undefined : number !== undefined && referenced;
  const title = sourceTitle(source, id);
  const url = safeExternalUrl(source?.url);
  const detail = sourceDetail(source);
  return <li className="ui-citation-list-item" data-source-id={id} data-source-type={source?.type} data-number={showNumber ? number : undefined} data-selected={selected ? "" : undefined} aria-current={selected ? "location" : undefined}>
    {grouped ? <span className="ui-citation-resource-icon" aria-hidden="true"><SourceGlyph source={source} /></span> : <span className="ui-citation-list-number" aria-hidden="true">{showNumber ? number : "—"}</span>}
    <div className="ui-citation-list-content">
      {url ? <Link variant="plain" underline="none" href={url} target="_blank" rel="noopener noreferrer" aria-label={`${title}; opens in a new tab`}>{grouped && source?.connectorName ? `${source.connectorName} · ` : ""}{title}{grouped && typeof source?.size === "number" && source.size >= 0 ? ` · ${Math.round(source.size / 1024)} KB` : ""}</Link>
        : <span className="ui-citation-entry-title">{grouped && source?.connectorName ? `${source.connectorName} · ` : ""}{title}{grouped && typeof source?.size === "number" && source.size >= 0 ? ` · ${Math.round(source.size / 1024)} KB` : ""}</span>}
      {!compact && detail ? <span className="ui-citation-detail">{detail}</span> : null}
      {!compact && source?.snippet ? <span className="ui-citation-snippet">{source.snippet}</span> : null}
      {!referenced && context.mode === "citations" ? <span className="ui-citation-unresolved">Not in citation order</span> : null}
    </div>
  </li>;
}

function CitationCountButton({ context, sourceId }: { context: CitationContextValue; sourceId?: string }) {
  return <Popover.Close render={<Button type="button" size="xs" variant="ghost" className="ui-citation-view-all" disabled={context.totalSourceCount === 0} onClick={() => context.requestViewAll(sourceId)} />}>View all <Badge kind="counter" className="ui-citation-chip-count">{context.totalSourceCount}</Badge></Popover.Close>;
}

function CitationPager({ index, count, onChange }: { index: number; count: number; onChange: (next: number) => void }) {
  if (count <= 1) return null;
  return <ButtonGroup aria-label="Source navigation" className="ui-citation-pager">
    <IconButton type="button" variant="ghost" size="icon-xs" aria-label="Previous source" icon={<ChevronLeft />} disabled={index <= 0} onClick={() => onChange(index - 1)} />
    <span className="ui-citation-pager-position" aria-live="polite">{index + 1} / {count}</span>
    <IconButton type="button" variant="ghost" size="icon-xs" aria-label="Next source" icon={<ChevronRight />} disabled={index >= count - 1} onClick={() => onChange(index + 1)} />
  </ButtonGroup>;
}

export const Citation = React.forwardRef<HTMLSpanElement, CitationProps>(function Citation({
  sourceIds,
  label,
  placement = "end",
  appearance = "source-title",
  openOnHover = false,
  children,
  className,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
  ...props
}, ref) {
  const context = React.useContext(CitationContext);
  const ids = uniqueIds(sourceIds);
  const triggerId = React.useId();
  const [activeId, setActiveId] = React.useState<string | undefined>(ids[0]);
  const idsKey = JSON.stringify(ids);
  React.useEffect(() => setActiveId(id => id && ids.includes(id) ? id : ids[0]), [idsKey]);
  if (ids.length === 0) return null;
  if (context) reportUnknownCitationIds(ids, context.referencedIds, context.mode);
  const selectedId = activeId && ids.includes(activeId) ? activeId : ids[0]!;
  const selectedIndex = ids.indexOf(selectedId);
  const source = context?.sources.get(selectedId);
  const resolvedLabel = label ?? ids.map(id => unresolvedMarker(id, context?.sources.get(id), context?.assignments.get(id), context?.referencedIds.has(id) ?? false)).join(", ");
  const visual = children ?? ids.map(id => context?.assignments.get(id) !== undefined && (context?.referencedIds.has(id) ?? false) ? context?.assignments.get(id) : undefined).filter(Boolean).join(", ");
  const displayedVisual = visual || "?";
  const title = children ?? sourceTitle(context?.sources.get(ids[0]!), ids[0]!);
  const safeUrl = safeExternalUrl(source?.url);
  const detail = sourceDetail(source);
  const entryContext = context ?? { mode: "citations" as const, sources: new Map<string, SourceRecord>(), sourceIds: [], citationOrder: [], assignments: new Map<string, number>(), referencedIds: new Set<string>(), totalSourceCount: 0, requestViewAll: () => {} };

  return <span ref={ref} className={["ui-citation", className].filter(Boolean).join(" ")} data-source-ids={ids.join(",")} data-placement={placement} data-appearance={appearance} {...props}>
    <Popover.Root mobilePresentation="drawer">
      {appearance === "inline" ? <Popover.Trigger id={triggerId} openOnHover={openOnHover} render={<button type="button" className="ui-citation-inline-marker" aria-label={ariaLabel ?? (ariaLabelledby ? undefined : resolvedLabel)} aria-labelledby={ariaLabelledby} />}><span aria-hidden="true">{displayedVisual}</span></Popover.Trigger> : <Popover.Trigger id={triggerId} openOnHover={openOnHover} render={<Badge
        layered={appearance === "source-title"}
        render={<Button type="button" variant="ghost" size="xs" />}
        kind={appearance === "numbered" ? "counter" : "label"}
        className={`ui-citation-trigger ui-citation-trigger--${appearance}`}
        aria-label={ariaLabel ?? (ariaLabelledby ? undefined : resolvedLabel)} aria-labelledby={ariaLabelledby}
        trailing={appearance === "source-title" ? <Badge kind="counter" className="ui-citation-chip-count">{ids.length}</Badge> : undefined}
      />}>
        {appearance === "source-title" ? <span className="ui-citation-chip-title">{title}</span> : <span aria-hidden="true">{displayedVisual}</span>}
      </Popover.Trigger>}
      <Popover.Portal><Popover.Positioner sideOffset={8}><Popover.Popup className="ui-citation-popup ui-citation-inline-popup" aria-label={`Evidence for ${resolvedLabel}`}>
        <Popover.Arrow />
        <Popover.Header className="ui-citation-source-header">
          <div className="ui-citation-source-heading"><span className="ui-citation-list-number" aria-hidden="true">{entryContext.referencedIds.has(selectedId) ? entryContext.assignments.get(selectedId) ?? "—" : "—"}</span><div className="ui-citation-source-copy"><span className="ui-citation-entry-title">{sourceTitle(source, selectedId)}</span>{detail ? <span className="ui-citation-detail">{detail}</span> : null}</div></div>
          {safeUrl ? <Link className="ui-citation-source-link" icon={false} href={safeUrl} target="_blank" rel="noopener noreferrer" aria-label={`Open ${sourceTitle(source, selectedId)} in a new tab`}><ArrowUpRight size={12} strokeWidth={1.5} aria-hidden="true" /></Link> : null}
        </Popover.Header>
        <Popover.Core className="ui-citation-source-core">
          {source?.snippet ? <p className="ui-citation-snippet">{source.snippet}</p> : <p className="ui-citation-snippet ui-citation-snippet--missing">Source details are unavailable.</p>}
          {!entryContext.referencedIds.has(selectedId) && entryContext.mode === "citations" ? <span className="ui-citation-unresolved">Not in citation order</span> : null}
        </Popover.Core>
        <Popover.Footer className="ui-citation-inline-footer">
          {ids.length > 1 ? <>
            <div className="ui-citation-footer-actions"><Popover.Close className="ui-citation-close" aria-label="Close citation preview" /><CitationCountButton context={entryContext} sourceId={selectedId} /></div>
            <CitationPager index={selectedIndex} count={ids.length} onChange={index => setActiveId(ids[index])} />
          </> : <>
            <CitationCountButton context={entryContext} sourceId={selectedId} />
            <Popover.Close className="ui-citation-close" aria-label="Close citation preview" />
          </>}
        </Popover.Footer>
      </Popover.Popup></Popover.Positioner></Popover.Portal>
    </Popover.Root>
  </span>;
});

export const CitationList = React.forwardRef<HTMLOListElement, CitationListProps>(function CitationList({ sourceIds, mode: requestedMode, title, showTitle = true, className, variant = "grouped", openOnHover = false, selectedSourceId, leading, ...props }, forwardedRef) {
  const context = React.useContext(CitationContext);
  const triggerId = React.useId();
  const listRef = React.useRef<HTMLOListElement | null>(null);
  const setRefs = React.useCallback((node: HTMLOListElement | null) => {
    listRef.current = node;
    if (typeof forwardedRef === "function") forwardedRef(node);
    else if (forwardedRef) forwardedRef.current = node;
  }, [forwardedRef]);
  const mode = requestedMode ?? context?.mode ?? "citations";
  const ids = uniqueIds(sourceIds ?? (mode === "provided" ? context?.sourceIds ?? [] : context?.citationOrder ?? []));
  React.useEffect(() => {
    if (!selectedSourceId || !listRef.current) return;
    const row = [...listRef.current.querySelectorAll<HTMLElement>("[data-source-id]")].find(item => item.getAttribute("data-source-id") === selectedSourceId);
    row?.scrollIntoView?.({ block: "nearest" });
  }, [JSON.stringify(ids), selectedSourceId, variant]);
  if (!context || ids.length === 0) return null;
  const listContext = { ...context, mode, totalSourceCount: mode === "provided" ? context.sourceIds.length : uniqueIds(context.citationOrder).length, requestViewAll: (sourceId?: string) => context.requestViewAll(sourceId, mode) };
  const row = (id: string) => <CitationEntry key={id} id={id} context={listContext} compact={variant === "numbered"} selected={selectedSourceId === id} />;

  if (variant === "grouped") {
    const visible = ids.slice(0, 3);
    const listTitle = title ?? (mode === "provided" ? "Sources provided" : "Citations");
    const triggerLabel = title ?? (mode === "provided" ? "Sources" : "Citations");
    const scrollRows = ids.map(row);
    return <ol {...props} ref={setRefs} className={["ui-citation-list-grouped", className].filter(Boolean).join(" ")} role={props.role ?? "group"} aria-label={props["aria-label"] ?? listTitle} data-variant="grouped">
      <li className="ui-citation-list-summary"><Popover.Root mobilePresentation="drawer">
        <Popover.Trigger id={triggerId} openOnHover={openOnHover} render={<Badge layered variant="ghost" className="ui-citation-list-trigger" aria-label={`${listTitle}, ${ids.length} sources`} render={<Button type="button" variant="ghost" size="xs" />} />}>
          <span className="ui-citation-list-trigger-label">{triggerLabel}</span>
          <BadgeGroup overlap aria-hidden="true" className="ui-citation-source-stack">
            {leading ?? visible.map(id => <Badge kind="object" key={id}><SourceGlyph source={context.sources.get(id)} /></Badge>)}
            <Badge kind="counter" className="ui-citation-chip-count">{ids.length}</Badge>
          </BadgeGroup>
        </Popover.Trigger>
        <Popover.Portal><Popover.Positioner sideOffset={8}><Popover.Popup className="ui-citation-popup ui-citation-popup--grouped" aria-label={listTitle}>
          <Popover.Arrow />
          <Popover.Header className="ui-citation-list-header"><Popover.Title className="ui-citation-preview-title">{title ?? (mode === "provided" ? "Sources provided" : "Sources for this response")}</Popover.Title><CitationCountButton context={listContext} /><Popover.Close render={<IconButton type="button" variant="ghost" size="icon-xs" aria-label="Close source preview" icon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6" /></svg>} />} /></Popover.Header>
          <Popover.Core className="ui-citation-list-core"><ol className="ui-citation-popup-list">{scrollRows}</ol></Popover.Core>
        </Popover.Popup></Popover.Positioner></Popover.Portal>
      </Popover.Root></li>
    </ol>;
  }

  const list = <ol ref={setRefs} className={["ui-citation-list", className].filter(Boolean).join(" ")} {...props}>{ids.map(row)}</ol>;
  if (!showTitle || (!title && mode !== "provided")) return list;
  return <section className="ui-citation-list-section" aria-label={title ?? "Sources provided"}><h3 className="ui-citation-list-title">{title ?? "Sources provided"}</h3>{list}</section>;
});
