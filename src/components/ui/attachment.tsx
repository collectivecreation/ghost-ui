"use client";

import * as React from "react";
import { ArrowUpRight, File, FileCode2, FileImage, FileText, RotateCcw, X } from "lucide-react";

import { Button, IconButton } from "./button";
import { Progress } from "./progress";
import type { AttachmentFile } from "./chat-model";

import "./attachment.css";
import { TooltipHint } from "./tooltip";

type AttachmentAction = (file: AttachmentFile) => void | Promise<void>;
const filenameSegmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });

export interface AttachmentProps extends React.HTMLAttributes<HTMLDivElement> {
  file: AttachmentFile;
  /** Caller-owned thumbnail or preview media. */
  media?: React.ReactNode;
  /** Compact completed rows, 64px file tiles, or the larger Message preview. */
  size?: "default" | "sm" | "tile" | "preview";
  onRemove?: AttachmentAction;
  onRetry?: AttachmentAction;
  onCancel?: AttachmentAction;
  onOpen?: AttachmentAction;
  disabled?: boolean;
  /** Stack preview media above metadata for image attachments. */
  orientation?: "horizontal" | "vertical";
}

export interface AttachmentListProps extends React.HTMLAttributes<HTMLUListElement> {}

export interface AttachmentGroupProps extends React.HTMLAttributes<HTMLDivElement> {}

function formatBytes(size: unknown): string | null {
  if (typeof size !== "number" || !Number.isFinite(size) || size < 0) return null;
  if (size === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const exponent = Math.max(0, Math.min(Math.floor(Math.log(size) / Math.log(1024)), units.length - 1));
  const value = size / 1024 ** exponent;
  const formatted = value >= 100 || exponent === 0 ? String(Math.round(value)) : value.toFixed(1).replace(/\.0$/, "");
  return `${formatted} ${units[exponent]}`;
}

function safeProgress(progress: unknown): number | null {
  if (typeof progress !== "number" || !Number.isFinite(progress)) return null;
  return Math.min(100, Math.max(0, progress));
}

function safeUrl(url: unknown): string | null {
  if (typeof url !== "string" || url.trim() === "") return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol === "blob:" && typeof window !== "undefined" && parsed.origin === window.location.origin && /^https?:$/.test(window.location.protocol)) return parsed.href;
    return parsed.protocol === "http:" || parsed.protocol === "https:" ? parsed.href : null;
  } catch {
    return null;
  }
}

function formatMediaType(mediaType: unknown, filename: string): string | null {
  if (typeof mediaType === "string") {
    const normalized = mediaType.trim().toLowerCase();
    const known: Record<string, string> = {
      "application/pdf": "PDF",
      "application/typescript": "TypeScript",
      "text/typescript": "TypeScript",
      "text/csv": "CSV",
      "text/plain": "Text",
      "application/json": "JSON",
      "application/zip": "ZIP",
    };
    if (known[normalized]) return known[normalized];
    if (normalized.startsWith("image/")) {
      const imageType = normalized.slice("image/".length);
      return imageType === "jpeg" ? "JPG" : imageType.toUpperCase();
    }
  }

  const extension = filename.trim().match(/\.([a-z0-9]+)$/i)?.[1]?.toLowerCase();
  if (extension === "pdf") return "PDF";
  if (extension === "ts" || extension === "tsx") return "TypeScript";
  if (extension === "csv") return "CSV";
  if (extension === "json") return "JSON";
  if (extension === "txt") return "Text";
  if (extension === "zip") return "ZIP";
  if (extension === "jpg" || extension === "jpeg") return "JPG";
  if (extension === "png" || extension === "gif" || extension === "webp") return extension.toUpperCase();
  return null;
}

function safeFilename(name: unknown): string {
  return typeof name === "string" && name.trim() ? name : "Unnamed file";
}

function displayedFilename(filename: string, mediaType: string | null) {
  const trimmed = filename.trim();
  const withoutExtension = mediaType && formatMediaType(null, trimmed) === mediaType
    ? trimmed.replace(/\.[a-z0-9]+$/i, "")
    : trimmed;
  const name = withoutExtension || trimmed;
  const characters = Array.from(filenameSegmenter.segment(name), ({segment}) => segment);
  return characters.length <= 5
    ? [name, ""]
    : [characters.slice(0, -4).join(""), characters.slice(-4).join("")];
}

function actionLabel(action: "remove" | "retry" | "cancel" | "open", name: string): string {
  const labels = { remove: "Remove", retry: "Retry upload for", cancel: "Cancel upload for", open: "Open" };
  return `${labels[action]} ${name}`;
}

function mediaIcon(file: AttachmentFile) {
  const type = typeof file.mediaType === "string" ? file.mediaType.toLowerCase() : "";
  if (type.startsWith("image/")) return <FileImage />;
  if (type.includes("typescript") || /\.(ts|tsx)$/i.test(file.name)) return <FileCode2 />;
  if (type === "application/pdf" || /\.pdf$/i.test(file.name)) return <FileText />;
  return <File />;
}

function isImageFile(file: AttachmentFile): boolean {
  const mediaType = typeof file.mediaType === "string" ? file.mediaType.trim().toLowerCase() : "";
  return mediaType.startsWith("image/") || /\.(?:avif|gif|jpe?g|png|webp)$/i.test(file.name);
}

function AttachmentProgress({ file, progress }: { file: AttachmentFile; progress: number | null }) {
  if (file.status !== "uploading") return null;
  return <Progress.Background value={progress} max={100} label={`Upload progress for ${safeFilename(file.name)}`} style={{ "--ui-progress-background-duration": "100ms" } as React.CSSProperties} />;
}

export const Attachment = React.forwardRef<HTMLDivElement, AttachmentProps>(function Attachment(
  {
    file,
    media,
    size = "default",
    onRemove,
    onRetry,
    onCancel,
    onOpen,
    disabled = false,
    orientation = "horizontal",
    className,
    children,
    ...props
  },
  ref,
) {
  const [actionError, setActionError] = React.useState<string | null>(null);
  const [pendingAction, setPendingAction] = React.useState<string | null>(null);
  const [announcement, setAnnouncement] = React.useState("");
  const actionToken = React.useRef(0);
  const actionPending = React.useRef(false);
  const status = file.status ?? "ready";
  const previousStatus = React.useRef(status);
  const filename = safeFilename(file.name);
  const errorDetail = typeof file.error === "string" ? file.error.trim() : "";
  const url = safeUrl(file.url);
  const [mediaFailed, setMediaFailed] = React.useState(false);
  const formattedBytes = formatBytes(file.size);
  const mediaType = formatMediaType(file.mediaType, filename);
  const [filenameStart, filenameEnd] = displayedFilename(filename, mediaType);
  const metadata = [mediaType, formattedBytes].filter(Boolean).join(" · ");
  const progress = safeProgress(file.progress);
  const compactSafe = status === "ready" && (children == null || children === false) && !onRemove && !onRetry && !onCancel && !onOpen && actionError === null;
  const effectiveSize = size === "sm" ? orientation === "horizontal" ? "sm" : "default" : size === "default" || compactSafe ? size : "default";
  const effectiveOrientation = effectiveSize === "tile" ? "horizontal" : effectiveSize === "preview" ? "vertical" : orientation;
  const operationKey = [file.id, status, filename, url ?? "", errorDetail].join("\u0000");
  const operationRef = React.useRef(operationKey);

  // A caller may replace a file object while keeping its id (for example when
  // a retry starts). Invalidate callbacks when the operation identity changes,
  // while equivalent immutable rerenders retain pending/error state.
  if (operationRef.current !== operationKey) {
    operationRef.current = operationKey;
    actionToken.current += 1;
    actionPending.current = false;
  }

  React.useEffect(() => {
    setPendingAction(null);
    setActionError(null);
  }, [operationKey]);

  React.useEffect(() => {
    setMediaFailed(false);
  }, [file.id, url]);

  React.useEffect(() => {
    actionToken.current += 1;
    actionPending.current = false;
    setPendingAction(null);
    setActionError(null);
    previousStatus.current = status;
    setAnnouncement("");
    return () => { actionToken.current += 1; actionPending.current = false; };
  }, [file.id]);

  React.useEffect(() => {
    if (previousStatus.current === "uploading" && status === "ready") {
      setAnnouncement(`${filename} upload complete.`);
    } else if (previousStatus.current !== status) {
      setAnnouncement("");
    }
    previousStatus.current = status;
  }, [filename, status]);

  const runAction = (name: string, action: AttachmentAction | undefined) => {
    if (!action || disabled || actionPending.current) return;
    const token = ++actionToken.current;
    actionPending.current = true;
    setActionError(null);
    setPendingAction(name);
    try {
      Promise.resolve(action(file)).catch((error: unknown) => {
        if (token !== actionToken.current) return;
        setActionError(error instanceof Error ? error.message : "Action failed");
      }).finally(() => {
        if (token !== actionToken.current) return;
        actionPending.current = false;
        setPendingAction(null);
      });
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Action failed");
      actionPending.current = false;
      setPendingAction(null);
    }
  };

  const hasDetails = status !== "ready" || (children != null && children !== false) || actionError !== null;
  const canOpen = status === "ready" && !disabled && Boolean(onOpen || url);
  const opensInNewTab = canOpen && !onOpen && Boolean(url);
  const mediaActionProps = effectiveOrientation === "vertical" ? { className: "ui-button-on-media", "data-appearance": "glass" } : {};
  const automaticMedia = url && isImageFile(file) && !mediaFailed ? (
    <img src={url} alt="" onError={() => setMediaFailed(true)} />
  ) : null;
  const mediaOnlyTile = effectiveSize === "tile" && status === "ready" && Boolean(media ?? automaticMedia);
  const tileDocument = effectiveSize === "tile" && !mediaOnlyTile;
  const openTarget = canOpen && onOpen ? (
    <Button className="ui-attachment__primary" type="button" variant="ghost" aria-label={actionLabel("open", filename)} disabled={pendingAction !== null} onClick={() => runAction("open", onOpen)} />
  ) : opensInNewTab && url ? (
    <Button asChild variant="ghost" className="ui-attachment__primary"><a href={url} target="_blank" rel="noreferrer" aria-label={actionLabel("open", filename)} /></Button>
  ) : null;
  return <TooltipHint content={errorDetail ? <>{filename}<br />{errorDetail}</> : filename}>
    <div
      ref={ref}
      className={["ui-attachment", effectiveOrientation === "vertical" && "ui-radius-container", className].filter(Boolean).join(" ")}
      data-status={status}
      data-orientation={effectiveOrientation}
      data-size={effectiveSize}
      data-requested-size={size}
      data-has-details={hasDetails || undefined}
      data-openable={canOpen ? "true" : undefined}
      data-disabled={disabled ? "true" : undefined}
      data-media-tile={mediaOnlyTile || undefined}
      aria-busy={status === "uploading" || pendingAction === "open" || undefined}
      {...props}
    >
      <AttachmentProgress file={file} progress={progress} />
      {openTarget}
      <span className={effectiveOrientation === "vertical" ? "ui-attachment__media ui-radius-inset" : "ui-attachment__media"} aria-hidden={status === "uploading" || media || automaticMedia ? undefined : "true"}>
        {status === "uploading" ? <span className="ui-attachment__media-progress" aria-hidden="true">{progress === null ? "…" : `${progress}%`}</span> : media ?? automaticMedia ?? mediaIcon(file)}
      </span>
      <div className="ui-attachment__body">
        {tileDocument && metadata ? <span className="ui-attachment__metadata">{metadata}</span> : null}
        <div className="ui-attachment__heading">
          <strong className="ui-attachment__name">
            <span className="ui-sr-only">{filename}</span>
            <span className="ui-attachment__name-start" aria-hidden="true">{filenameStart}</span>
            {filenameEnd && <span className="ui-attachment__name-end" aria-hidden="true">{filenameEnd}</span>}
          </strong>
        </div>
        {!tileDocument && metadata ? <span className="ui-attachment__metadata">{metadata}</span> : null}
        {status === "error" ? (
          <span
            className="ui-attachment__status ui-attachment__status--error"
            role="alert"
            aria-label={errorDetail || "Upload failed"}
          >
            {errorDetail || "Upload failed"}
          </span>
        ) : null}
        {status === "cancelled" ? <span className="ui-attachment__status">Upload cancelled</span> : null}
        {children}
        {actionError ? <span className="ui-attachment__action-error" role="alert">{actionError}</span> : null}
      </div>
      <div className={`ui-attachment__actions${status === "error" ? " ui-button-tone" : ""}`}>
        {opensInNewTab ? <span {...mediaActionProps} className={`ui-attachment__open-indicator${orientation === "vertical" ? " ui-button-on-media" : ""}`} aria-hidden="true"><ArrowUpRight /></span> : null}
        {status === "uploading" && onCancel ? (
          <IconButton {...mediaActionProps} type="button" variant="ghost" size="icon-sm" icon={<X />} aria-label={actionLabel("cancel", filename)} disabled={disabled || pendingAction !== null} loading={pendingAction === "cancel"} onClick={() => runAction("cancel", onCancel)} />
        ) : null}
        {status === "error" && onRetry ? (
          <IconButton {...mediaActionProps} type="button" variant="ghost" size="icon-sm" icon={<RotateCcw />} aria-label={actionLabel("retry", filename)} disabled={disabled || pendingAction !== null} loading={pendingAction === "retry"} onClick={() => runAction("retry", onRetry)} />
        ) : null}
        {(status === "ready" || status === "error" || status === "cancelled") && onRemove ? (
          <IconButton {...mediaActionProps} type="button" variant="ghost" size="icon-sm" icon={<X />} aria-label={actionLabel("remove", filename)} disabled={disabled || pendingAction !== null} loading={pendingAction === "remove"} onClick={() => runAction("remove", onRemove)} />
        ) : null}
      </div>
      {announcement ? <span className="ui-sr-only" role="status" aria-live="polite">{announcement}</span> : null}
    </div>
  </TooltipHint>;
});

export const AttachmentList = React.forwardRef<HTMLUListElement, AttachmentListProps>(function AttachmentList(
  { className, ...props },
  ref,
) {
  return <ul ref={ref} className={["ui-attachment-list", className].filter(Boolean).join(" ")} {...props} />;
});

export const AttachmentGroup = React.forwardRef<HTMLDivElement, AttachmentGroupProps>(function AttachmentGroup(
  { className, onScroll, children, role, ...props },
  forwardedRef,
) {
  const scrollerRef = React.useRef<HTMLDivElement | null>(null);
  const [edges, setEdges] = React.useState({ start: false, end: false });

  const updateEdges = React.useCallback(() => {
    const element = scrollerRef.current;
    if (!element) return;
    const maxScroll = Math.max(0, element.scrollWidth - element.clientWidth);
    const scroll = element.ownerDocument.defaultView?.getComputedStyle(element).direction === "rtl" ? Math.abs(element.scrollLeft) : element.scrollLeft;
    setEdges({
      start: scroll > 1,
      end: maxScroll - scroll > 1,
    });
  }, []);

  React.useLayoutEffect(() => {
    updateEdges();
    const element = scrollerRef.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(updateEdges);
    observer.observe(element);
    for (const child of element.children) observer.observe(child);
    return () => observer.disconnect();
  }, [children, updateEdges]);

  return (
    <div
      ref={forwardedRef}
      role={role ?? "group"}
      className={["ui-attachment-group", className].filter(Boolean).join(" ")}
      data-overflow-start={edges.start ? "true" : undefined}
      data-overflow-end={edges.end ? "true" : undefined}
      {...props}
    >
      <div
        ref={scrollerRef}
        className="ui-attachment-group__scroller"
        tabIndex={0}
        role="region"
        aria-label={props["aria-label"] ? `${props["aria-label"]} scroll` : "Attachment scroll"}
        onScroll={(event) => { updateEdges(); onScroll?.(event); }}
      >
        {children}
      </div>
    </div>
  );
});

export type { AttachmentFile } from "./chat-model";
