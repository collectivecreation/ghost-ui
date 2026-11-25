"use client";

import * as React from "react";
import { Check, CheckCheck, Copy, Download, Forward, Pencil, RotateCcw, ThumbsDown, ThumbsUp, Trash2 } from "lucide-react";
import { Button, IconButton } from "./button";
import { ButtonGroup } from "./button-group";
import { ContextMenu } from "./context-menu";
import { Composer, ComposerInput, ComposerSubmit, ComposerToolbar } from "./composer";
import { Popover } from "./popover";
import { Toolbar } from "./toolbar";
import { Toggle } from "./toggle";
import { MessageMeta, useMessageToolbar } from "./message";
import { type ChatDelivery, type ComposerSubmission } from "./chat-model";
import { Avatar } from "./avatar";
import { Separator } from "./separator";
import type { ComposerProps } from "./composer";
import "./message-actions.css";

function hasMetadataContent(value: React.ReactNode): boolean {
  if (value === null || value === undefined || typeof value === "boolean") return false;
  if (typeof value === "string") return Boolean(value.trim());
  if (typeof value === "number") return true;
  if (Array.isArray(value)) return value.some(hasMetadataContent);
  return React.isValidElement<{ children?: React.ReactNode }>(value) && value.type === React.Fragment
    ? React.Children.toArray(value.props.children).some(hasMetadataContent)
    : true;
}

export interface MessageActionsProps {
  text: string;
  onEdit?: () => void;
  onRetry?: () => void | Promise<void>;
  onVote?: (vote: "up" | "down") => void;
  onShare?: () => void;
  onDownload?: () => void;
  vote?: "up" | "down" | null;
  timestamp?: Date | string | React.ReactNode;
  sources?: React.ReactNode;
  metadataPlacement?: "inline" | "end";
  failed?: boolean;
  onDelete?: () => void | Promise<void>;
  busy?: boolean;
  className?: string;
}

/** Join Toolbar navigation when composed in MessageToolbar; keep IconButton visuals. */
function MessageActionButton(props: React.ComponentProps<typeof IconButton>) {
  const inToolbar = useMessageToolbar();
  return inToolbar ? <Toolbar.Button render={<IconButton {...props} />} /> : <IconButton {...props} />;
}

function MessageVoteButton({ vote, pressed, disabled, onVote }: { vote: "up" | "down"; pressed: boolean; disabled: boolean; onVote: () => void }) {
  const inToolbar = useMessageToolbar();
  const Icon = vote === "up" ? ThumbsUp : ThumbsDown;
  const toggle = <Toggle size="sm" pressedAppearance="icon" aria-label={vote === "up" ? "Helpful" : "Not helpful"} pressed={pressed} disabled={disabled} onPressedChange={onVote} icon={<Icon />} pressedIcon={<Icon fill="currentColor" />} />;
  return inToolbar ? <Toolbar.Button render={toggle} /> : toggle;
}

/** Caller-owned, truthful actions for one message. Copy always uses the browser clipboard. */
export function MessageActions({ text, onEdit, onRetry, onDelete, onVote, onShare, onDownload, vote, timestamp, sources, metadataPlacement = "end", failed = false, busy = false, className }: MessageActionsProps) {
  const [copyState, setCopyState] = React.useState<"idle" | "copying" | "success" | "error">("idle");
  const [recovering, setRecovering] = React.useState(false);
  const [recoveryError, setRecoveryError] = React.useState("");
  const recoveryGate = React.useRef(false);
  React.useEffect(() => {
    if (copyState !== "success") return;
    const reset = setTimeout(() => setCopyState("idle"), 1500);
    return () => clearTimeout(reset);
  }, [copyState]);
  const copy = async () => {
    if (!text.trim()) return;
    setCopyState("copying");
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(text);
      setCopyState("success");
    } catch { setCopyState("error"); }
  };
  const voteClick = (next: "up" | "down") => onVote?.(next);
  const recover = async (action?: () => void | Promise<void>) => {
    if (!action || recoveryGate.current) return;
    recoveryGate.current = true; setRecovering(true); setRecoveryError("");
    try { await action(); } catch (error) { setRecoveryError(error instanceof Error ? error.message : "Could not recover this message."); }
    finally { recoveryGate.current = false; setRecovering(false); }
  };
  const isBusy = busy || recovering;
  const timeDate = timestamp instanceof Date ? (Number.isFinite(timestamp.getTime()) ? timestamp : undefined) : typeof timestamp === "string" && /^\d{4}-\d{2}-\d{2}(?:T|$)/.test(timestamp) ? new Date(timestamp) : undefined;
  const validTimeDate = timeDate && Number.isFinite(timeDate.getTime()) ? timeDate : undefined;
  const timeValue = timestamp instanceof Date ? validTimeDate?.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : typeof timestamp === "string" && !timestamp.trim() ? undefined : timestamp;
  const time = timeValue !== undefined && timeValue !== null && timeValue !== false ? <time className="ui-message-actions-time" dateTime={validTimeDate?.toISOString()} aria-label={validTimeDate?.toLocaleString()}>{timeValue}</time> : null;
  const deleteAction = onDelete ? <Button type="button" size="sm" variant="ghost" leadingIcon={<Trash2 size={12} />} aria-label="Delete unsent message" disabled={isBusy} onClick={() => void recover(onDelete)}>Delete</Button> : null;
  const recoveryStatus = isBusy ? <span role="status">{recovering ? "Retrying" : "Sending"}</span> : null;
  const recoveryAlert = recoveryError ? <span role="alert">{recoveryError}</span> : null;
  if (failed) return <div className="ui-message-actions ui-message-actions--recovery" data-busy={isBusy || undefined}>
    {time ? <MessageMeta className="ui-message-actions-metadata"><div className="ui-message-actions-delivery">{time}</div></MessageMeta> : null}
    {recoveryAlert}{recoveryStatus}
    {onRetry ? <Button type="button" size="sm" variant="ghost" leadingIcon={<RotateCcw size={12} />} aria-label="Retry sending message" disabled={isBusy} onClick={() => void recover(onRetry)}>Retry</Button> : null}
    {deleteAction}
  </div>;
  const hasSources = hasMetadataContent(sources);
  const showTime = metadataPlacement === "end" || metadataPlacement === "inline";
  const hasTime = Boolean(showTime && time);
  const hasCommands = Boolean(text.trim() || onEdit || onRetry || onVote || onShare || onDownload);

  return (
    <div className={["ui-message-actions", className].filter(Boolean).join(" ")} data-placement={metadataPlacement} data-busy={busy || undefined}>
      {hasTime ? <MessageMeta className="ui-message-actions-metadata"><div className="ui-message-actions-delivery">{time}</div></MessageMeta> : null}
      {hasCommands ? <div className="ui-message-actions-commands">
        <ButtonGroup aria-label="Message actions">
        {text.trim() ? <MessageActionButton type="button" size="icon-sm" variant="ghost" aria-label={copyState === "success" ? "Copied message" : "Copy message"} icon={copyState === "success" ? <Check /> : <Copy />} loading={copyState === "copying"} disabled={isBusy} onClick={() => void copy()} /> : null}
        {onEdit ? <MessageActionButton type="button" size="icon-sm" variant="ghost" aria-label="Edit message" icon={<Pencil />} disabled={isBusy} onClick={onEdit} /> : null}
        {onRetry ? <MessageActionButton type="button" size="icon-sm" variant="ghost" aria-label="Retry response" icon={<RotateCcw />} disabled={isBusy} onClick={() => void recover(onRetry)} /> : null}
        {onVote ? <><MessageVoteButton vote="up" pressed={vote === "up"} disabled={isBusy} onVote={() => voteClick("up")} /><MessageVoteButton vote="down" pressed={vote === "down"} disabled={isBusy} onVote={() => voteClick("down")} /></> : null}
        {onShare ? <MessageActionButton type="button" size="icon-sm" variant="ghost" aria-label="Share message" icon={<Forward />} disabled={isBusy} onClick={onShare} /> : null}
        {onDownload ? <MessageActionButton type="button" size="icon-sm" variant="ghost" aria-label="Download message" icon={<Download />} disabled={isBusy} onClick={onDownload} /> : null}
      </ButtonGroup></div> : null}
      {hasSources ? <MessageMeta className="ui-message-actions-metadata"><div className="ui-message-actions-evidence">{sources}</div></MessageMeta> : null}
      {recoveryError ? <span role="alert">{recoveryError}</span> : null}
      <span className="ui-sr-only" role={copyState === "error" ? "alert" : "status"} aria-live="polite">{copyState === "success" ? "Message copied." : copyState === "error" ? "Could not copy the message." : copyState === "copying" ? "Copying message." : ""}</span>
    </div>
  );
}

export interface MessageActionMenuProps extends Omit<MessageActionsProps, "vote" | "timestamp" | "sources" | "className" | "failed" | "onDelete"> { children: React.ReactNode; }
/** Adds the same supported actions to the platform context-menu gesture. */
export function MessageActionMenu({ children, text, onEdit, onRetry, onVote, onShare, onDownload, busy = false }: MessageActionMenuProps) {
  const [copyState, setCopyState] = React.useState<"idle" | "success" | "error">("idle");
  const [actionError, setActionError] = React.useState("");
  const run = async (action: (() => void | Promise<void>) | undefined) => { if (!action) return; setActionError(""); try { await action(); } catch (error) { setActionError(error instanceof Error ? error.message : "Could not complete this message action."); } };
  const copy = async () => {
    if (!text.trim()) return;
    try { if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable"); await navigator.clipboard.writeText(text); setCopyState("success"); }
    catch { setCopyState("error"); }
  };
  return <><ContextMenu.Root><ContextMenu.Trigger className="ui-message-action-target">{children}</ContextMenu.Trigger><ContextMenu.Portal><ContextMenu.Positioner><ContextMenu.Popup aria-label="Message actions">
    {text.trim() ? <ContextMenu.Item disabled={busy} onClick={() => void copy()}>Copy message</ContextMenu.Item> : null}
    {onEdit ? <ContextMenu.Item disabled={busy} onClick={() => void run(onEdit)}>Edit message</ContextMenu.Item> : null}
    {onRetry ? <ContextMenu.Item disabled={busy} onClick={() => void run(onRetry)}>Retry response</ContextMenu.Item> : null}
    {onVote ? <><ContextMenu.Separator /><ContextMenu.Item disabled={busy} onClick={() => void run(() => onVote("up"))}>Mark as helpful</ContextMenu.Item><ContextMenu.Item disabled={busy} onClick={() => void run(() => onVote("down"))}>Mark as not helpful</ContextMenu.Item></> : null}
    {onShare ? <ContextMenu.Item disabled={busy} onClick={() => void run(onShare)}>Share message</ContextMenu.Item> : null}
    {onDownload ? <ContextMenu.Item disabled={busy} onClick={() => void run(onDownload)}>Download message</ContextMenu.Item> : null}
  </ContextMenu.Popup></ContextMenu.Positioner></ContextMenu.Portal></ContextMenu.Root><span className="ui-sr-only" role={actionError || copyState === "error" ? "alert" : "status"} aria-live="polite">{actionError || (copyState === "success" ? "Message copied." : copyState === "error" ? "Could not copy the message." : "")}</span></>;
}

export interface MessageEditProps extends Omit<ComposerProps, "onSubmit" | "defaultValue" | "value" | "onValueChange" | "secondary" | "secondaryVisible" | "children" | "label" | "status" | "error"> {
  defaultValue: string;
  onSubmit: (text: string, submission?: ComposerSubmission) => void | Promise<void>;
  onCancel: () => void;
  value?: string;
  onValueChange?: (text: string) => void;
  originalText?: string;
  originalAuthor?: string;
  toolbarStart?: React.ReactNode;
  toolbarEnd?: React.ReactNode;
  submitLabel?: string;
  targetKey?: string;
}
/** Local edit draft only; the host owns the transcript and closes after success. */
export function MessageEdit({ defaultValue, onSubmit, onCancel, value: controlledValue, onValueChange, originalText = defaultValue, originalAuthor, toolbarStart, toolbarEnd, submitLabel = "Save changes", targetKey, attachments, ...composerProps }: MessageEditProps) {
  const [value, setValue] = React.useState(defaultValue);
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState("");
  const gate = React.useRef(false);
  const generation = React.useRef(0);
  const session = React.useRef({ defaultValue, targetKey });
  if (session.current.defaultValue !== defaultValue || session.current.targetKey !== targetKey) {
    session.current = { defaultValue, targetKey };
    generation.current += 1;
    gate.current = false;
  }
  React.useEffect(() => {
    generation.current += 1; gate.current = false; setPending(false); setError(""); setValue(defaultValue);
  }, [defaultValue, targetKey]);
  const draft = controlledValue ?? value;
  const submit = async (submission: ComposerSubmission) => {
    if (gate.current || !submission.text.trim() && submission.attachments.length === 0) return;
    const request = generation.current;
    gate.current = true; setPending(true); setError("");
    try { await onSubmit(submission.text, submission); }
    catch (reason) { if (request === generation.current) setError(reason instanceof Error ? reason.message : "Could not save this message."); throw reason; }
    finally { if (request === generation.current) { gate.current = false; setPending(false); } }
  };
  const secondary = <div className="ui-message-edit-original"><span>{originalAuthor ?? "Original message"}</span><blockquote title={originalText}>{originalText}</blockquote></div>;
  return <div className="ui-message-edit"><Composer key={`${targetKey ?? ""}:${defaultValue}`} {...composerProps} attachments={attachments} secondary={secondary} className={["ui-message-edit-form", composerProps.className].filter(Boolean).join(" ")} value={draft} onValueChange={(next) => { if (controlledValue === undefined) setValue(next); onValueChange?.(next); }} onSubmit={submit} status={pending ? "submitting" : error ? "error" : "ready"} error={error} label="Edit message"><ComposerInput aria-label="Edit message" /><ComposerToolbar><ComposerToolbar.Start>{toolbarStart}</ComposerToolbar.Start><ComposerToolbar.End>{toolbarEnd}<Button type="button" variant="ghost" size="base" disabled={pending} onClick={onCancel}>Cancel</Button><ComposerSubmit aria-label={submitLabel}>{pending ? "Saving…" : submitLabel}</ComposerSubmit></ComposerToolbar.End></ComposerToolbar></Composer></div>;
}

export interface MessageDeliveryProps { delivery: ChatDelivery; }
/** Truthful multiplayer delivery state supplied by the runtime owner. */
export function MessageDelivery({ delivery }: MessageDeliveryProps) {
  const validDate = (value?: Date | string) => {
    if (!value) return undefined;
    const date = value instanceof Date ? value : new Date(value);
    return Number.isFinite(date.getTime()) ? date : undefined;
  };
  const relative = (date: Date) => {
    const seconds = Math.round((date.getTime() - Date.now()) / 1000);
    const units: [Intl.RelativeTimeFormatUnit, number][] = [["year", 31536000], ["month", 2592000], ["week", 604800], ["day", 86400], ["hour", 3600], ["minute", 60]];
    const formatter = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
    for (const [unit, size] of units) if (Math.abs(seconds) >= size) return formatter.format(Math.round(seconds / size), unit);
    return formatter.format(seconds, "second");
  };
  const readById = new Map<string, { recipient: ChatDelivery["recipients"][number]; date: Date }>();
  const deliveredById = new Map<string, { recipient: ChatDelivery["recipients"][number]; date: Date }>();
  for (const recipient of delivery.recipients) { const date = validDate(recipient.readAt); if (date && !readById.has(recipient.id)) readById.set(recipient.id, { recipient, date }); }
  for (const recipient of delivery.recipients) { const date = validDate(recipient.deliveredAt); if (date && !readById.has(recipient.id) && !deliveredById.has(recipient.id)) deliveredById.set(recipient.id, { recipient, date }); }
  const read = [...readById.values()];
  const delivered = [...deliveredById.values()];
  if (!read.length && !delivered.length) return null;
  const DeliveryIcon = delivery.status === "read" ? CheckCheck : Check;
  const group = (label: string, Icon: typeof Check, rows: typeof read) => rows.length ? <section className="ui-message-delivery-group"><h3>{label}<Icon size={10} aria-hidden="true" /></h3>{rows.map(({ recipient, date }) => <div className="ui-message-delivery-recipient" key={recipient.id}><Avatar name={recipient.name} initials={recipient.initials} src={recipient.avatarUrl} kind="human" /><span><strong>{recipient.name}</strong><time dateTime={date.toISOString()} title={date.toLocaleString()} aria-label={`${recipient.name}, ${date.toLocaleString()}`}>{relative(date)}</time></span></div>)}</section> : null;
  return <Popover.Root><Popover.Trigger render={<IconButton type="button" variant="ghost" size="icon-xs" className="ui-message-delivery" aria-label="Delivery receipts" icon={<DeliveryIcon size={10} aria-hidden="true" />} />} /><Popover.Portal><Popover.Positioner><Popover.Popup aria-label="Delivery receipts"><Popover.Arrow /><div className="ui-message-delivery-list">{group("Read by", CheckCheck, read)}{read.length && delivered.length ? <Separator className="ui-message-delivery-separator" /> : null}{group("Delivered to", Check, delivered)}</div></Popover.Popup></Popover.Positioner></Popover.Portal></Popover.Root>;
}
