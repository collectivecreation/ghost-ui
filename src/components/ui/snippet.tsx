import * as React from "react";
import { Check, ChevronDown, ChevronUp, Copy, Download, Github } from "lucide-react";
import { Button, IconButton, buttonVariants } from "./button";
import { ScrollArea } from "./scroll-area";
import { Tabs } from "./tabs";
import { copySnippetValue } from "./snippet-copy";
import { logicalLineCount, SyntaxCode } from "./syntax-code";
import "./snippet.css";
import { TooltipHint } from "./tooltip";

export type SnippetVariant = "basic" | "block" | "inline";
export type SnippetAppearance = "subtle" | "outline";
export type SnippetContentType = "code" | "text";
export type SnippetCopyStatus = "idle" | "copied" | "failed";
export type SnippetCollapseMode = "truncate" | "hide";

export interface SnippetSource {
  id: string;
  label: string;
  value: string;
  language?: string;
  icon?: React.ReactNode;
  filename?: string;
  copyLabel?: string;
  copiedLabel?: string;
  copyFailedLabel?: string;
  emptyLabel?: string;
}

export interface SnippetProps {
  value: string;
  /** Optional canonical content for the basic or block body. */
  children?: React.ReactNode;
  variant?: SnippetVariant;
  /** Inline copy presentation; the complete value remains the copy target. */
  inlineCopy?: "value" | "inline" | "floating";
  /** Floating actions can stay visible or appear on hover, focus, or tap. */
  copyVisibility?: "always" | "hover";
  /** Surface treatment, independent of the content layout. */
  appearance?: SnippetAppearance;
  contentType?: SnippetContentType;
  language?: string;
  title?: string;
  icon?: React.ReactNode;
  /** Optional source repository link beside the source controls. */
  sourceHref?: string;
  /** Optional supporting assets; code and CSS remain copyable in place. */
  assetsHref?: string;
  sources?: SnippetSource[];
  activeSource?: string;
  defaultSource?: string;
  onSourceChange?: (sourceId: string) => void;
  expanded?: boolean;
  defaultExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  collapsible?: boolean;
  collapseMode?: SnippetCollapseMode;
  expandLabel?: string;
  collapseLabel?: string;
  headerSeparator?: boolean;
  sourceTabVariant?: "line" | "segmented";
  sourceTabSize?: "sm" | "base";
  sourceTabsActivateOnFocus?: boolean;
  initialLines?: number;
  maxExpandedLines?: number;
  onCopy?: (value: string) => void | Promise<void>;
  disabled?: boolean;
  className?: string;
}

function normalizeSources(sources: SnippetSource[] | undefined, fallback: SnippetSource): SnippetSource[] {
  if (!Array.isArray(sources) || sources.length === 0) return [fallback];
  const used = new Set<string>();
  const normalized = sources.flatMap((source, index) => {
    if (!source || typeof source !== "object") return [];
    const base = typeof source.id === "string" && source.id.trim() ? source.id.trim() : `source-${index + 1}`;
    let id = base;
    let suffix = 2;
    while (used.has(id)) id = `${base}-${suffix++}`;
    used.add(id);
    return [{
      ...source,
      id,
      label: typeof source.label === "string" && source.label.trim() ? source.label : id,
      value: typeof source.value === "string" ? source.value : "",
    }];
  });
  return normalized.length > 0 ? normalized : [fallback];
}

function lineLimit(value: number | undefined, fallback: number) {
  if (value == null || !Number.isFinite(value)) return fallback;
  return Math.max(1, Math.floor(value));
}

export function Snippet({
  value,
  children,
  variant = "basic",
  inlineCopy = "value",
  copyVisibility = "always",
  appearance,
  contentType = "code",
  language = "tsx",
  title,
  icon,
  sources,
  sourceHref,
  assetsHref,
  activeSource,
  defaultSource,
  onSourceChange,
  expanded,
  defaultExpanded = false,
  onExpandedChange,
  collapsible = false,
  collapseMode = "truncate",
  expandLabel = "Show more",
  collapseLabel = "Show less",
  headerSeparator = true,
  sourceTabVariant = "segmented",
  sourceTabSize = "sm",
  sourceTabsActivateOnFocus = false,
  initialLines = 8,
  maxExpandedLines = 24,
  onCopy,
  disabled = false,
  className,
}: SnippetProps) {
  const fallbackSource = { id: "default", label: title ?? "Source", value: typeof value === "string" ? value : "", language, icon };
  const availableSources = React.useMemo(() => normalizeSources(sources, fallbackSource), [sources, fallbackSource.id, fallbackSource.label, fallbackSource.value, fallbackSource.language, fallbackSource.icon]);
  const [uncontrolledSource, setUncontrolledSource] = React.useState(defaultSource ?? availableSources[0].id);
  const [uncontrolledExpanded, setUncontrolledExpanded] = React.useState(defaultExpanded);
  const [status, setStatus] = React.useState<SnippetCopyStatus>("idle");
  const [copyRevealed, setCopyRevealed] = React.useState(false);
  const contentId = React.useId();
  const timer = React.useRef<number | null>(null);
  const generation = React.useRef(0);
  const latestAttempt = React.useRef(0);
  const mounted = React.useRef(false);
  const sourceIdCandidate = activeSource ?? uncontrolledSource;
  const sourceId = availableSources.some((source) => source.id === sourceIdCandidate) ? sourceIdCandidate : availableSources[0].id;
  const source = availableSources.find((item) => item.id === sourceId) ?? availableSources[0];
  const isExpanded = expanded ?? uncontrolledExpanded;
  const lines = logicalLineCount(source.value);
  const initial = lineLimit(initialLines, 8);
  const requestedMax = lineLimit(maxExpandedLines, 24);
  const max = collapsible ? Math.max(initial, requestedMax) : requestedMax;
  const scrollLines = collapsible && !isExpanded ? initial : max;
  const hideMode = collapsible && collapseMode === "hide" && variant !== "inline";
  const hasDisclosure = collapsible && (hideMode || (source.value.length > 0 && lines > initial && max > initial));
  const canCopy = !disabled && source.value.length > 0;
  const disclosureSize = "xs";
  const hasHeader = Boolean(title || icon || sourceHref || assetsHref || (sources && availableSources.length > 0) || (hideMode && collapsible));

  const headerHasActions = hasHeader && (variant === "block" || hideMode);
  const copySize = "icon-xs";

  const clearTimer = React.useCallback(() => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
  }, []);

  React.useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      generation.current += 1;
      latestAttempt.current += 1;
      clearTimer();
    };
  }, [clearTimer]);

  React.useEffect(() => {
    generation.current += 1;
    latestAttempt.current += 1;
    setStatus("idle");
    clearTimer();
    return () => {
      generation.current += 1;
      clearTimer();
    };
  }, [sourceId, source.value, clearTimer]);

  React.useEffect(() => {
    if (hideMode && !isExpanded) {
      generation.current += 1;
      latestAttempt.current += 1;
      setStatus("idle");
      clearTimer();
    }
  }, [hideMode, isExpanded, clearTimer]);

  const setSource = (next: string) => {
    if (activeSource === undefined) setUncontrolledSource(next);
    onSourceChange?.(next);
  };

  const setExpanded = (next: boolean) => {
    if (expanded === undefined) setUncontrolledExpanded(next);
    onExpandedChange?.(next);
  };

  const handleCopy = async () => {
    if (!canCopy) return;
    const requestGeneration = generation.current;
    const requestAttempt = ++latestAttempt.current;
    try {
      if (onCopy) await onCopy(source.value);
      else await copySnippetValue(source.value);
      if (!mounted.current || requestGeneration !== generation.current || requestAttempt !== latestAttempt.current) return;
      setStatus("copied");
    } catch {
      if (!mounted.current || requestGeneration !== generation.current || requestAttempt !== latestAttempt.current) return;
      clearTimer();
      setStatus("failed");
      return;
    }
    if (!mounted.current || requestGeneration !== generation.current || requestAttempt !== latestAttempt.current) return;
    clearTimer();
    timer.current = window.setTimeout(() => {
      if (mounted.current && requestGeneration === generation.current && requestAttempt === latestAttempt.current) setStatus("idle");
    }, 2000);
  };

  const toggleExpanded = () => {
    if (hideMode && isExpanded) {
      generation.current += 1;
      latestAttempt.current += 1;
      setStatus("idle");
      clearTimer();
    }
    setExpanded(!isExpanded);
  };

  const copyLabel = status === "copied" ? (source.copiedLabel ?? "Copied") : status === "failed" ? (source.copyFailedLabel ?? "Copy failed. Try again.") : (source.copyLabel ?? "Copy");
  const copyHint = status === "idle" ? (source.copyLabel ?? "Click to copy") : copyLabel;
  const visibleValue = variant !== "inline" && hasDisclosure && !isExpanded && !hideMode
    ? source.value.split(/\r?\n/).slice(0, initial).join("\n")
    : source.value;
  const rendered = source.value.length === 0
    ? <span className="ui-snippet-empty">{source.emptyLabel ?? "No source."}</span>
    : contentType === "code" ? <SyntaxCode value={visibleValue} totalLines={lines} language={source.language ?? language} inline={variant === "inline"} /> : <span className="ui-snippet-text">{visibleValue}</span>;
  const copyControl = <TooltipHint content={copyHint}><IconButton type="button" variant={variant === "inline" || headerHasActions ? "ghost" : "glass"} size={copySize} icon={status === "copied" ? <Check /> : <Copy />} aria-label={copyLabel} disabled={!canCopy} onClick={handleCopy} /></TooltipHint>;
  const disclosure = hasDisclosure ? <Button type="button" variant="ghost" size={disclosureSize} trailingIcon={isExpanded ? <ChevronUp /> : <ChevronDown />} onClick={toggleExpanded} aria-expanded={isExpanded} aria-controls={hideMode ? contentId : undefined}>{isExpanded ? collapseLabel : expandLabel}</Button> : null;
  const sourceControl = sourceHref ? <TooltipHint content="View example on GitHub"><a href={sourceHref} className={buttonVariants({variant:"ghost",size:"icon-xs"})} aria-label="View example on GitHub"><Github aria-hidden="true" /></a></TooltipHint> : null;
  const assetControl = assetsHref ? <TooltipHint content="Download example assets"><a href={assetsHref} download className={buttonVariants({variant:"ghost",size:"icon-xs"})} aria-label="Download example assets"><Download aria-hidden="true" /></a></TooltipHint> : null;
  const headerContents = <>
    <div className="ui-snippet-header-leading">
      {title || icon ? <div className="ui-snippet-heading">{icon ? <span className="ui-snippet-heading-icon" aria-hidden="true">{icon}</span> : null}{title ? <span>{title}</span> : null}</div> : null}
      {sources && availableSources.length > 0 ? <Tabs.Root value={sourceId} onValueChange={(next) => setSource(String(next))} variant={sourceTabVariant} size={sourceTabSize}><Tabs.List aria-label="Snippet sources" activateOnFocus={sourceTabsActivateOnFocus}>{availableSources.map((item) => <TooltipHint key={item.id} content={item.filename}><Tabs.Tab className="ui-snippet-source-tab" value={item.id} aria-label={item.filename ? `${item.label} source, ${item.filename}` : undefined}>{item.icon ? <span aria-hidden="true">{item.icon}</span> : null}{item.label}</Tabs.Tab></TooltipHint>)}</Tabs.List></Tabs.Root> : null}
    </div>
    {headerHasActions ? <div className="ui-snippet-actions">{sourceControl}{disclosure}{assetControl}{!hideMode || isExpanded ? copyControl : null}</div> : null}
  </>;
  const header = hasHeader ? <div className="ui-snippet-header">{headerContents}</div> : null;

  if (variant === "inline") {
    return <span className={["ui-snippet", "ui-snippet--inline", `ui-snippet--${contentType}`, className].filter(Boolean).join(" ")} data-inline-copy={inlineCopy} data-copy-visibility={copyVisibility} data-copy-status={status} data-expanded={isExpanded || undefined}>
      <TooltipHint content={copyHint}><Button type="button" variant="text" className="ui-snippet-inline-trigger" disabled={!canCopy} onClick={handleCopy} aria-label={`${copyLabel}: ${source.value}`}>
        <span className="ui-snippet-inline-value">{rendered}</span>
        {inlineCopy !== "value" ? <span className="ui-snippet-inline-icon" aria-hidden="true">{status === "copied" ? <Check /> : <Copy />}</span> : null}
      </Button></TooltipHint>
      <span className="ui-snippet-status" role={status === "failed" ? "alert" : "status"} aria-live="polite">{status === "copied" ? "Copied." : status === "failed" ? "Copy failed. Select and copy the text manually." : ""}</span>
    </span>;
  }

  const bodyContents = <><ScrollArea.Root className="ui-snippet-scroll"><ScrollArea.Viewport className="ui-snippet-viewport"><ScrollArea.Content className="ui-snippet-content">{children ?? rendered}</ScrollArea.Content></ScrollArea.Viewport><ScrollArea.Scrollbar orientation="vertical" aria-hidden="true"><ScrollArea.Thumb /></ScrollArea.Scrollbar></ScrollArea.Root>{!headerHasActions && !children ? <div className="ui-snippet-copy">{copyControl}</div> : null}</>;
  const body = <div className="ui-snippet-body" data-expanded={isExpanded || undefined}>{bodyContents}</div>;

  const rootClassName = ["ui-snippet", `ui-snippet--${variant}`, `ui-snippet--${contentType}`, className].filter(Boolean).join(" ");
  const rootStyle = { "--snippet-scroll-lines": scrollLines } as React.CSSProperties;
  const renderedBody = hideMode ? <div id={contentId} hidden={!isExpanded}>{isExpanded ? body : null}</div> : body;
  const contents = <>{header}{renderedBody}{!headerHasActions ? disclosure : null}<span className="ui-snippet-status" role={status === "failed" ? "alert" : "status"} aria-live="polite">{status === "copied" ? `${source.copiedLabel ?? "Copied"}.` : status === "failed" ? `${source.copyFailedLabel ?? "Copy failed"}. Select and copy the text manually.` : ""}</span></>;
  return <div className={rootClassName} data-appearance={appearance} data-copy-visibility={copyVisibility} data-copy-revealed={copyRevealed || undefined} onPointerDown={() => { if (copyVisibility === "hover") setCopyRevealed(true); }} onPointerLeave={(event) => { if (event.pointerType === "mouse") setCopyRevealed(false); }} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setCopyRevealed(false); }} data-header-separator={hasHeader ? headerSeparator : undefined} data-content-hidden={hideMode && !isExpanded || undefined} data-expanded={isExpanded || undefined} data-collapsed={hasDisclosure && !isExpanded || undefined} data-source-filename={source.filename || undefined} data-source-language={source.language ?? language} style={rootStyle}>{contents}</div>;
}
