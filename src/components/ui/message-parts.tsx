"use client";

import * as React from "react";
import { Activity, ActivityContent, ActivityDescription, ActivityEventRow, ActivityExplanation, ActivityList, ActivityTrigger, type ActivityEventNode } from "./activity";
import { Attachment } from "./attachment";
import { Button, IconButton } from "./button";
import { Drawer } from "./drawer";
import { Citation, CitationList, CitationProvider } from "./citation";
import type { CitationListVariant } from "./citation";
import type { ChatPart, InputRequestController, InputRequestPart, QuestionnaireResponse, SourceRecord } from "./chat-model";
import { Markdown } from "./markdown";
import { useMessageActor } from "./message";
import { Questionnaire, QuestionnaireRecord } from "./questionnaire";
import { Popover } from "./popover";
import { Tool } from "./tool";
import { X } from "lucide-react";

export interface PartRendererContext {
  index: number;
  parts: readonly ChatPart[];
}

export type PartRenderer = (part: ChatPart, context: PartRendererContext) => React.ReactNode;

export interface MessagePartsProps {
  parts: readonly ChatPart[];
  renderers?: Partial<Record<ChatPart["type"], PartRenderer>>;
  inputRequests?: InputRequestController;
  providedSources?: readonly SourceRecord[];
  sourceList?: boolean;
  sourceListVariant?: CitationListVariant;
  className?: string;
  activityLabel?: React.ReactNode;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function safeText(value: unknown, fallback = "Content unavailable.") {
  return typeof value === "string" && value.trim() ? value : fallback;
}

function partIdentity(part: ChatPart, index: number) {
  if (isRecord(part) && typeof part.id === "string" && part.id.trim()) return part.id;
  if (part.type === "source" && typeof part.id === "string") return part.id;
  return `${part.type}-${index}`;
}

function sourceFromPart(part: ChatPart): SourceRecord | null {
  if (part.type !== "source" || !isRecord(part.source)) return null;
  return part.source as SourceRecord;
}

function mergeSources(parts: readonly ChatPart[], provided: readonly SourceRecord[] | undefined) {
  const records = [...(provided ?? [])];
  for (const part of parts) {
    const source = sourceFromPart(part);
    if (source) records.push(source);
  }
  const seen = new Set<string>();
  return records.filter((source) => {
    if (!source || typeof source.id !== "string" || !source.id || seen.has(source.id)) return false;
    seen.add(source.id);
    return true;
  });
}

function citationOrder(parts: readonly ChatPart[]) {
  const result: string[] = [];
  const seen = new Set<string>();
  for (const part of parts) {
    if (part.type !== "citation-anchor") continue;
    for (const id of part.sourceIds) {
      if (typeof id !== "string" || seen.has(id)) continue;
      seen.add(id);
      result.push(id);
    }
  }
  return result;
}

function safeDataName(part: Extract<ChatPart, { type: "data" }>) {
  return typeof part.name === "string" && part.name.trim() ? part.name.trim() : "Custom data";
}

function safeOriginalType(part: Extract<ChatPart, { type: "unknown" }>) {
  return typeof part.originalType === "string" && part.originalType.trim() ? part.originalType.trim() : "unknown content";
}

const partTypes = new Set<ChatPart["type"]>([
  "text", "file", "source", "citation-anchor", "tool", "reasoning-summary", "activity", "input-request", "data", "error", "unknown",
]);

function normalizeRuntimePart(value: unknown, index: number): ChatPart {
  if (!isRecord(value) || typeof value.type !== "string" || !partTypes.has(value.type as ChatPart["type"])) {
    return { type: "unknown", id: `unknown-${index}`, originalType: isRecord(value) && typeof value.type === "string" ? value.type : "malformed" };
  }
  const type = value.type as ChatPart["type"];
  if (type === "text" && typeof value.text === "string") return value as Extract<ChatPart, { type: "text" }>;
  if (type === "file" && typeof value.name === "string") return { ...(value as unknown as Extract<ChatPart, { type: "file" }>), id: typeof value.id === "string" && value.id ? value.id : `file-${index}` };
  if (type === "source" && isRecord(value.source) && typeof value.source.id === "string") return value as Extract<ChatPart, { type: "source" }>;
  if (type === "citation-anchor" && Array.isArray(value.sourceIds) && value.sourceIds.every((id) => typeof id === "string")) return value as Extract<ChatPart, { type: "citation-anchor" }>;
  if (type === "tool" && typeof value.name === "string" && typeof value.id === "string") return value as unknown as Extract<ChatPart, { type: "tool" }>;
  if (type === "reasoning-summary" && typeof value.text === "string" && (value.source === "provider-summary" || value.source === "application-summary")) return value as Extract<ChatPart, { type: "reasoning-summary" }>;
  if (type === "activity" && typeof value.id === "string" && isRecord(value.event) && typeof value.event.id === "string" && typeof value.event.label === "string") return value as Extract<ChatPart, { type: "activity" }>;
  if (type === "input-request" && typeof value.id === "string" && typeof value.revision === "number" && Number.isSafeInteger(value.revision) && value.revision >= 0 && value.kind === "clarification" && Array.isArray(value.questions)) return value as unknown as Extract<ChatPart, { type: "input-request" }>;
  if (type === "data" && typeof value.name === "string") return value as Extract<ChatPart, { type: "data" }>;
  if (type === "error" && typeof value.message === "string") return value as Extract<ChatPart, { type: "error" }>;
  if (type === "unknown") return { type: "unknown", id: typeof value.id === "string" ? value.id : `unknown-${index}`, originalType: typeof value.originalType === "string" ? value.originalType : "unknown content" };
  return { type: "unknown", id: `unknown-${index}`, originalType: type };
}

function currentRequest(controller: InputRequestController | undefined, request: InputRequestPart) {
  if (!controller?.getCurrent) return undefined;
  const current = controller.getCurrent(request.id);
  if (!current || current.id !== request.id || current.revision !== request.revision) return undefined;
  return current;
}

function requestStatus(request: InputRequestPart): "editing" | "submitting" | "submitted" | "cancelled" | "expired" {
  if (request.state === "submitting") return "submitting";
  if (request.state === "resolved") return "submitted";
  if (request.state === "cancelled") return "cancelled";
  if (request.state === "expired") return "expired";
  return "editing";
}

function ReadableInputRequest({ request, reason }: { request: InputRequestPart; reason: string }) {
  const status = request.state === "resolved" ? "submitted" : request.state === "cancelled" || request.state === "expired" ? request.state : "unavailable";
  return <div className="ui-message-parts-input-request" data-request-state={request.state}><p>{reason}</p><QuestionnaireRecord questions={request.questions} response={request.response} status={status} aria-label={request.title ?? "Questions"} /></div>;
}

function BoundInputRequest({ request, controller }: { request: InputRequestPart; controller?: InputRequestController }) {
  const current = currentRequest(controller, request);
  if (!controller?.getCurrent || !controller.respond || !current) {
    const reason = request.state === "resolved" ? "This response is recorded." : request.state === "cancelled" ? "This request was cancelled." : request.state === "expired" ? "This request has expired." : "Question response is unavailable in this conversation.";
    return <ReadableInputRequest request={request} reason={reason} />;
  }
  const status = requestStatus(current);
  const onSubmit = async (response: QuestionnaireResponse) => {
    const before = currentRequest(controller, request);
    if (!before || before.state !== "pending" || before.revision !== request.revision) return;
    await controller.respond(request.id, request.revision, response);
    // The application owns the resolved snapshot. Re-read only to establish
    // that the request remained current; never write local resolved state.
    currentRequest(controller, request);
  };
  return (
    <Questionnaire
      key={`${current.id}:${current.revision}`}
      questions={current.questions}
      status={status}
      response={current.response}
      error={current.error}
      label={current.title ?? "Questions"}
      onSubmit={onSubmit}
    />
  );
}

function DefaultPart({ part, inputRequests, activityLabel }: { part: ChatPart; inputRequests?: InputRequestController; activityLabel?: React.ReactNode }) {
  switch (part.type) {
    case "text": {
      const text = safeText(part.text, "");
      return <Markdown streaming={part.state === "streaming"}>{text}</Markdown>;
    }
    case "file":
      return <Attachment file={part} />;
    case "source":
      return null;
    case "citation-anchor":
      return <Citation sourceIds={part.sourceIds} label={part.label} />;
    case "tool":
      return <Tool part={part} />;
    case "reasoning-summary":
      return <ActivityExplanation kind="reasoning-summary" source={part.source}>{safeText(part.text)}</ActivityExplanation>;
    case "activity": {
      const event = part.event;
      const details = event as ActivityEventNode;
      const description = typeof event.description === "string" && event.description.trim() ? event.description : undefined;
      const hasChildren = Array.isArray(details.children) && details.children.length > 0;
      const hasDetails = Boolean(description || hasChildren);
      const label = safeText(event.label, "Activity");
      const row = <ActivityEventRow event={event} title={activityLabel} />;
      return <Activity status={event.state} data-activity-id={event.id} data-event-kind={event.kind}>
        {hasDetails ? <>{<ActivityTrigger>{row}</ActivityTrigger>}<ActivityContent>
          {description ? <ActivityDescription>{description}</ActivityDescription> : null}
          {hasChildren ? <ActivityList events={details.children} nested aria-label={`${label} nested operations`} /> : null}
        </ActivityContent></> : row}
      </Activity>;
    }
    case "input-request":
      return <BoundInputRequest request={part} controller={inputRequests} />;
    case "data":
      return <div className="ui-message-parts-data" data-data-name={safeDataName(part)}><strong>{safeDataName(part)}</strong><span>Custom content is available from the caller.</span></div>;
    case "error":
      return <div role="alert" className="ui-message-parts-error">{safeText(part.message, "Message error")}</div>;
    case "unknown":
      return <div className="ui-message-parts-unknown"><strong>Unsupported content</strong><span>{safeOriginalType(part)} is not available here.</span></div>;
    default:
      return <div className="ui-message-parts-unknown"><strong>Unsupported content</strong><span>This content is not available here.</span></div>;
  }
}

class RendererBoundary extends React.Component<{ type: string; id: string; children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) return rendererFailure(this.props.type, this.props.id);
    return this.props.children;
  }
}

function rendererFailure(type: string, id: string) {
  return <div role="alert" className="ui-message-parts-renderer-error"><strong>Content unavailable</strong><span>The {type} part could not be displayed.</span><small data-part-id={id}>Part {id}</small></div>;
}

function RenderedPart({ part, index, parts, renderers, inputRequests, activityLabel }: { part: ChatPart; index: number; parts: readonly ChatPart[]; renderers?: MessagePartsProps["renderers"]; inputRequests?: InputRequestController; activityLabel?: React.ReactNode }) {
  const id = partIdentity(part, index);
  return <RendererBoundary type={part.type} id={id}><React.Suspense fallback={rendererFailure(part.type, id)}><RenderedOutput part={part} index={index} parts={parts} renderers={renderers} inputRequests={inputRequests} activityLabel={activityLabel} /></React.Suspense></RendererBoundary>;
}

function RenderedOutput({ part, index, parts, renderers, inputRequests, activityLabel }: { part: ChatPart; index: number; parts: readonly ChatPart[]; renderers?: MessagePartsProps["renderers"]; inputRequests?: InputRequestController; activityLabel?: React.ReactNode }) {
  const renderer = renderers?.[part.type];
  const context = { index, parts };
  if (typeof renderer !== "function") return <DefaultPart part={part} inputRequests={inputRequests} activityLabel={activityLabel} />;
  try {
    return renderer(part, context);
  } catch {
    return rendererFailure(part.type, partIdentity(part, index));
  }
}

export function MessageParts({ parts, renderers, inputRequests, providedSources, sourceList = true, sourceListVariant = "grouped", className, activityLabel }: MessagePartsProps) {
  const actor = useMessageActor();
  const safeParts = Array.isArray(parts) ? parts.map(normalizeRuntimePart) : [];
  const usedKeys = new Map<string, number>();
  const entries = safeParts.map((part, index) => {
    const identity = partIdentity(part, index);
    const occurrence = usedKeys.get(identity) ?? 0;
    usedKeys.set(identity, occurrence + 1);
    return { part, index, key: occurrence === 0 ? identity : `${identity}-${occurrence}` };
  });
  const sources = mergeSources(safeParts, providedSources);
  const order = citationOrder(safeParts);
  const groupFiles = actor !== undefined && typeof renderers?.file !== "function";
  const renderEntry = ({ part, index, key }: typeof entries[number]) => {
    if ((part.type === "source" && typeof renderers?.source !== "function") || (part.type === "text" && !part.text.trim() && typeof renderers?.text !== "function")) return null;
    return <div className="ui-message-part" data-part-type={part.type} key={key}><RenderedPart part={part} index={index} parts={safeParts} renderers={renderers} inputRequests={inputRequests} activityLabel={part.type === "activity" && index === safeParts.findIndex(entry => entry.type === "activity") ? activityLabel : undefined} /></div>;
  };
  const content: React.ReactNode[] = [];
  for (let index = 0; index < entries.length;) {
    const entry = entries[index];
    if (groupFiles && entry.part.type === "file") {
      const run: typeof entries = [];
      while (index < entries.length && entries[index].part.type === "file") run.push(entries[index++]);
      content.push(<SentAttachments key={`file-run-${entry.key}`} entries={run} />);
    } else {
      const rendered = renderEntry(entry);
      if (rendered) content.push(rendered);
      index++;
    }
  }
  const body = (
    <div className={["ui-message-parts", className].filter(Boolean).join(" ")}>
      {content}
      {sourceList && sources.length > 0 ? <CitationList mode={order.length > 0 ? "citations" : "provided"} title={order.length > 0 ? undefined : "Sources provided"} variant={sourceListVariant} /> : null}
    </div>
  );
  if (sources.length === 0) return body;
  return order.length > 0
    ? <CitationProvider sources={sources} mode="citations" citationOrder={order}>{body}</CitationProvider>
    : <CitationProvider sources={sources} mode="provided">{body}</CitationProvider>;
}

function SentAttachments({ entries }: {
  entries: { part: ChatPart; index: number; key: string }[];
}) {
  const files = entries.map(entry => ({ ...entry, part: entry.part as Extract<ChatPart, { type: "file" }> }));
  const ready = files.every(({ part }) => (part.status ?? "ready") === "ready");
  const renderFile = ({ part: file, key }: typeof files[number], size: "default" | "tile" | "preview" = "default") => <Attachment key={key} file={file} size={size} orientation={size === "preview" ? "vertical" : "horizontal"} />;
  if (!ready) return <div className="ui-message-sent-files" role="group" aria-label="Attachments">{files.map(entry => <div className="ui-message-part" data-part-type="file" key={entry.key}>{renderFile(entry)}</div>)}</div>;
  if (files.length === 1) return <div className="ui-message-sent-files" role="group" aria-label="Attachments"><div className="ui-message-part" data-part-type="file" key={files[0].key}>{renderFile(files[0], "preview")}</div></div>;
  if (files.length <= 3) return <div className="ui-message-sent-files" role="group" aria-label="Attachments">
    <div className="ui-message-sent-file-grid">{files.map(entry => <div className="ui-message-part" data-part-type="file" key={entry.key}>{renderFile(entry, "tile")}</div>)}</div>
  </div>;
  return <div className="ui-message-sent-files" role="group" aria-label="Attachments">
    <div className="ui-message-sent-file-grid">
      {files.slice(0, 2).map(entry => <div className="ui-message-part" data-part-type="file" key={entry.key}>{renderFile(entry, "tile")}</div>)}
      <AttachmentOverflow entries={files} />
    </div>
  </div>;
}

function AttachmentOverflow({ entries }: { entries: readonly { part: Extract<ChatPart, { type: "file" }>; key: string }[] }) {
  const [open, setOpen] = React.useState(false);
  const [narrow, setNarrow] = React.useState(false);
  const titleId = React.useId();
  const files = entries.map(({ part }) => part);
  React.useEffect(() => {
    const query = window.matchMedia?.("(max-width: 639px)");
    if (!query) return;
    const update = () => { if (!open) setNarrow(query.matches); };
    update();
    query.addEventListener?.("change", update);
    return () => query.removeEventListener?.("change", update);
  }, [open]);
  const trigger = <Button className="ui-message-sent-file-overflow" type="button" variant="solid" aria-label={`Show all ${files.length} attachments`}>+{files.length - 2}</Button>;
  const rows = <div className="ui-message-file-rows">{entries.map(({ part, key }) => <div className="ui-message-file-row" data-part-type="file" key={key}><Attachment file={part} /></div>)}</div>;
  if (narrow) return <Drawer.Root open={open} onOpenChange={setOpen} swipeDirection="down">
    <Drawer.Trigger render={trigger} /><Drawer.Portal><Drawer.Viewport><Drawer.Backdrop /><Drawer.Popup className="ui-message-file-drawer" aria-labelledby={titleId}><Drawer.Header><Drawer.Title id={titleId}>Attachments · {files.length}</Drawer.Title><Drawer.Close render={<IconButton type="button" variant="ghost" size="icon-xs" icon={<X />} aria-label="Close attachments" />} /></Drawer.Header><Drawer.Core>{rows}</Drawer.Core></Drawer.Popup></Drawer.Viewport></Drawer.Portal>
  </Drawer.Root>;
  return <Popover.Root open={open} onOpenChange={setOpen}>
    <Popover.Trigger render={trigger} /><Popover.Portal><Popover.Positioner><Popover.Popup className="ui-message-file-popover" aria-labelledby={titleId}><Popover.Arrow /><Popover.Header><Popover.Title id={titleId}>Attachments · {files.length}</Popover.Title><Popover.Close aria-label="Close attachments" /></Popover.Header><Popover.Core>{rows}</Popover.Core></Popover.Popup></Popover.Positioner></Popover.Portal>
  </Popover.Root>;
}

export type { ChatPart, InputRequestController, InputRequestPart, SourceRecord } from "./chat-model";
