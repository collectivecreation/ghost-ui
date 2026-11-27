import * as React from "react";
import { ArrowLeft, ArrowRight, Check, ChevronDown, Copy, EllipsisVertical, Github, Link as LinkIcon, Type } from "lucide-react";

import { Button, IconButton } from "@/components/ui/button";
import { ButtonGroup, ButtonGroupSeparator } from "@/components/ui/button-group";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { copySnippetValue } from "@/components/ui/snippet-copy";
import { BaseUiMark, ChatGPTMark, ClaudeMark } from "./page-action-icons";
import "./copy-page-actions.css";
import { TooltipHint } from "@/components/ui/tooltip";
import type { AdjacentPage } from "./navigation";

export type CopyPageActionsStatus = "idle" | "loading" | "copied" | "failed";

export interface CopyPageActionsProps {
  markdown: string;
  pageUrl: string;
  markdownUrl: string;
  githubUrl?: string;
  baseUIUrl?: string;
  title?: string;
  compact?: boolean;
  shortLabel?: boolean;
  size?: "sm";
  disabled?: boolean;
  className?: string;
  searchMenu?: { trigger: React.ReactNode; firstItem?: React.ReactNode; ellipsis?: boolean };
  galleryMenu?: { trigger: React.ReactNode; firstItem: React.ReactNode; menuTriggerRef?: React.Ref<HTMLButtonElement> };
  previous?: AdjacentPage;
  next?: AdjacentPage;
}

function safeCopyPageActionsUrl(value: string): string | null {
  try {
    if (typeof value !== "string" || value.length > 2048) return null;
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

function copyPageActionsAiUrl(base: string, pageUrl: string, title: string): string {
  const url = new URL(base);
  url.searchParams.set("prompt", `Help me understand this page: ${title.slice(0, 120)} (${pageUrl})`);
  return url.toString();
}

export function CopyPageActions({ markdown, pageUrl, markdownUrl, githubUrl, baseUIUrl, title = "this page", compact = false, shortLabel = false, size, disabled = false, className, searchMenu, galleryMenu, previous, next }: CopyPageActionsProps) {
  const galleryGroupRef = React.useRef<HTMLDivElement>(null);
  const [status, setStatus] = React.useState<CopyPageActionsStatus>("idle");
  const [copiedKind, setCopiedKind] = React.useState<"page" | "link">("page");
  const generation = React.useRef(0);
  const mounted = React.useRef(false);
  const timer = React.useRef<number | null>(null);
  const download = React.useRef<AbortController | null>(null);
  const safePageUrl = React.useMemo(() => safeCopyPageActionsUrl(pageUrl), [pageUrl]);
  const safeMarkdownUrl = React.useMemo(() => safeCopyPageActionsUrl(markdownUrl), [markdownUrl]);
  const safeGithubUrl = React.useMemo(() => githubUrl ? safeCopyPageActionsUrl(githubUrl) : null, [githubUrl]);
  const safeBaseUIUrl = React.useMemo(() => baseUIUrl ? safeCopyPageActionsUrl(baseUIUrl) : null, [baseUIUrl]);
  const canCopy = !disabled && status !== "loading" && Boolean(markdown || safeMarkdownUrl);

  React.useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      generation.current += 1;
      download.current?.abort();
      if (timer.current !== null) window.clearTimeout(timer.current);
    };
  }, []);

  React.useEffect(() => {
    generation.current += 1;
    download.current?.abort();
    setStatus("idle");
    if (timer.current !== null) window.clearTimeout(timer.current);
  }, [markdown, pageUrl, markdownUrl, disabled]);

  const copyPageActionsValue = React.useCallback(async (value: string, kind: "page" | "link" = "page") => {
    if (disabled || (!value && (kind !== "page" || !safeMarkdownUrl))) return;
    const request = ++generation.current;
    try {
      let content: string | Promise<string> = value;
      if (!value && safeMarkdownUrl) {
        download.current?.abort();
        const controller = new AbortController();
        download.current = controller;
        setStatus("loading");
        content = fetch(safeMarkdownUrl, { signal: controller.signal }).then(async response => {
          if (!response.ok || !/text\/(markdown|plain)/i.test(response.headers.get("content-type") ?? "")) throw new Error("Markdown unavailable");
          const text = await response.text();
          if (!mounted.current || request !== generation.current || !text.trim()) throw new Error("Markdown unavailable");
          return text;
        });
      }
      await copySnippetValue(content);
      if (!mounted.current || request !== generation.current) return;
      setCopiedKind(kind);
      setStatus("copied");
      if (timer.current !== null) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        if (mounted.current && request === generation.current) setStatus("idle");
      }, 2000);
    } catch {
      if (!mounted.current || request !== generation.current) return;
      setStatus("failed");
    }
  }, [disabled, safeMarkdownUrl]);

  const label = status === "loading" ? "Copying page" : status === "copied" ? "Copied" : status === "failed" ? "Copy failed. Try again." : "Copy page";
  const primaryLabel = compact ? label : status === "loading" ? "Copying page" : status === "copied" ? (copiedKind === "link" ? "Link copied" : "Page copied") : status === "failed" ? "Copy failed" : "Copy page";
  const shortText = {idle: "Copy", loading: "Copying", copied: "Copied", failed: "Retry"}[status];
  const buttonText = shortLabel ? shortText : primaryLabel;
  const actionMenu = galleryMenu ?? searchMenu;
  const copyButton = (
    <TooltipHint content={compact ? label : undefined}>
      <Button size={size} shape={compact ? "square" : "base"} data-icon-only={compact || undefined} type="button" variant="subtle"
        leadingIcon={status === "copied" ? <Check/> : <Copy/>} aria-label={primaryLabel} aria-busy={status === "loading" || undefined}
        disabled={!canCopy} onClick={() => void copyPageActionsValue(markdown)}>
        {compact ? null : buttonText}
      </Button>
    </TooltipHint>
  );
  const aiLinks = safePageUrl && !disabled ? [
    { label: "Open in ChatGPT", href: copyPageActionsAiUrl("https://chatgpt.com/", safePageUrl, title), icon: <ChatGPTMark /> },
    { label: "Open in Claude", href: copyPageActionsAiUrl("https://claude.ai/new", safePageUrl, title), icon: <ClaudeMark /> },
  ] : [];

  return (
    <div className={["web-copy-page-actions", compact ? "web-copy-page-actions--compact" : undefined, galleryMenu ? "web-copy-page-actions--gallery" : undefined, className].filter(Boolean).join(" ")} data-status={status}>
      <ButtonGroup ref={galleryMenu ? galleryGroupRef : undefined} aria-label={galleryMenu ? "Gallery and document actions" : searchMenu ? "Search and document actions" : title ? `Page actions for ${title}` : "Page actions"}>
        {actionMenu?.trigger ?? copyButton}
        <ButtonGroupSeparator />
        <DropdownMenu.Root disabled={disabled && !actionMenu}>
          <DropdownMenu.Trigger render={<IconButton ref={galleryMenu?.menuTriggerRef} type="button" variant={galleryMenu ? "solid" : "subtle"} size={size === "sm" ? "icon-sm" : "icon"} icon={searchMenu?.ellipsis ? <EllipsisVertical/> : <ChevronDown/>} aria-label="More page actions" />} />
          <DropdownMenu.Portal><DropdownMenu.Positioner anchor={galleryMenu ? galleryGroupRef : undefined} sideOffset={6} align={galleryMenu ? "start" : "end"}><DropdownMenu.Popup aria-label="More page actions">
            {actionMenu?.firstItem && <>{actionMenu.firstItem}<DropdownMenu.Separator /></>}
            {searchMenu && <DropdownMenu.Item disabled={!canCopy} closeOnClick={false} onClick={() => void copyPageActionsValue(markdown)}>
              {status === "copied" && copiedKind === "page" ? <Check size={14}/> : <Copy size={14}/>}
              {status === "idle" || (status === "copied" && copiedKind === "link") ? "Copy to clipboard" : label}
            </DropdownMenu.Item>}
            {safeMarkdownUrl && !disabled ? <DropdownMenu.LinkItem render={<a href={safeMarkdownUrl} target="_blank" rel="noreferrer" />}><Type size={14} aria-hidden="true" />View as markdown</DropdownMenu.LinkItem> : <DropdownMenu.Item disabled><Type size={14} aria-hidden="true" />View as markdown</DropdownMenu.Item>}
            <DropdownMenu.Item disabled={disabled || !safePageUrl} onClick={() => safePageUrl && void copyPageActionsValue(safePageUrl, "link")}><LinkIcon size={14} aria-hidden="true" />Copy link</DropdownMenu.Item>
            <DropdownMenu.Separator />
            {aiLinks.map((link) => <DropdownMenu.LinkItem key={link.label} render={<a href={link.href} target="_blank" rel="noreferrer" />}>{link.icon}{link.label}</DropdownMenu.LinkItem>)}
            {aiLinks.length > 0 && (safeGithubUrl || safeBaseUIUrl) ? <DropdownMenu.Separator /> : null}
            {safeGithubUrl && !disabled ? <DropdownMenu.LinkItem render={<a href={safeGithubUrl} target="_blank" rel="noreferrer" />}><Github size={14} aria-hidden="true" />Open in GitHub</DropdownMenu.LinkItem> : null}
            {safeBaseUIUrl && !disabled ? <DropdownMenu.LinkItem render={<a href={safeBaseUIUrl} target="_blank" rel="noreferrer" />}><BaseUiMark />Open in Base UI</DropdownMenu.LinkItem> : null}
            {(next || previous) && <DropdownMenu.Separator />}
            {next && <DropdownMenu.LinkItem render={<a href={next.href} />} aria-label={`Next: ${next.label}`}><ArrowRight size={14} aria-hidden="true" />{next.label}</DropdownMenu.LinkItem>}
            {previous && <DropdownMenu.LinkItem render={<a href={previous.href} />} aria-label={`Previous: ${previous.label}`}><ArrowLeft size={14} aria-hidden="true" />{previous.label}</DropdownMenu.LinkItem>}
          </DropdownMenu.Popup></DropdownMenu.Positioner></DropdownMenu.Portal>
        </DropdownMenu.Root>
      </ButtonGroup>
      {galleryMenu && copyButton}
      <span className="web-copy-page-actions__status" role={status === "failed" ? "alert" : "status"} aria-live="polite">{status === "copied" ? (copiedKind === "link" ? "Link copied." : "Copied.") : status === "failed" ? "Copy failed. Try again." : ""}</span>
    </div>
  );
}
