import type {
  ActivityEvent,
  ChatController,
  ChatMessage,
  ChatAuthor,
  ChatDelivery,
  ChatPart,
  ComposerSubmission,
  InputRequestPart,
  InputRequestController,
  QuestionnaireResponse,
  SourceRecord,
  ToolPart,
} from "@/components/ui/chat-model";
import type { ChatCapability, ChatRuntimeFeature, ChatRuntimeInput, ChatRuntimeOptions } from "../chat-runtime";

/** A synchronous or asynchronous command supplied by the host application. */
export type AdapterCommand<TArgs extends readonly unknown[] = readonly []> = (
  ...args: TArgs
) => void | Promise<void>;

export type AdapterStatus = ChatController["status"];

/** Each command is bound to one application request and revision. */
export interface ClarificationBinding {
  readonly requestId: string;
  readonly revision: number;
  readonly getCurrent: (requestId: string) => InputRequestPart | undefined;
}

export function bindCurrentClarification(
  binding: ClarificationBinding,
  invoke: (response: QuestionnaireResponse) => void | PromiseLike<void>,
): InputRequestController["respond"] {
  // A caller can render the same pending request more than once while the
  // provider is reconciling a response. Keep one command in flight for the
  // exact request revision. The application remains responsible for the
  // acknowledgement state; a successful command that is still pending stays
  // locked until a later call observes the terminal/replacement snapshot.
  const inFlight = new Set<string>();
  const current = (requestId: string, revision: number) => {
    if (!binding.getCurrent || requestId !== binding.requestId || revision !== binding.revision || !Number.isSafeInteger(revision) || revision < 0) return undefined;
    const request = binding.getCurrent(requestId);
    return request?.id === requestId && request.revision === revision && request.kind === "clarification" ? request : undefined;
  };
  return async (requestId, revision, response) => {
    const key = `${requestId}:${revision}`;
    const request = current(requestId, revision);
    if (request?.state !== "pending" || inFlight.has(key)) throw new Error("This question is no longer available for an answer.");
    inFlight.add(key);
    try {
      await invoke(response);
    } catch (error) {
      // A late failure belongs to the old request, never its replacement or
      // an application-acknowledged terminal record.
      if (current(requestId, revision)?.state !== "pending") {
        inFlight.delete(key);
        return;
      }
      inFlight.delete(key);
      throw error;
    }
    // Only the application can acknowledge/resolve a request. Re-read the
    // identity without turning command fulfillment into a resolved state.
    if (current(requestId, revision)?.state !== "pending") inFlight.delete(key);
  };
}

export function validEditTarget(
  messages: readonly unknown[],
  messageId: string,
  text: string,
  status: unknown,
  getMessage: (value: unknown) => { id?: unknown; actor?: unknown } | undefined,
): boolean {
  if (!messageId.trim() || !text.trim() || status === "streaming" || status === "submitted" || status === "submitting") return false;
  return messages.some((value) => {
    const message = getMessage(value);
    return message?.id === messageId && message.actor === "user";
  });
}

export interface AdapterControllerInput {
  readonly status?: unknown;
  readonly error?: unknown;
  readonly send?: AdapterCommand<[ComposerSubmission]>;
  readonly stop?: AdapterCommand;
  readonly retry?: AdapterCommand<[string?]>;
  readonly editAndResubmit?: ChatController["editAndResubmit"];
}

/**
 * Bind caller-owned transport commands without creating a second state
 * machine. Optional commands stay absent so a UI cannot advertise a dead
 * action. The canonical send command is required by ChatController.
 */
export function bindController(input: AdapterControllerInput & { send: AdapterCommand<[ComposerSubmission]> }): ChatController {
  const status = normalizeAdapterStatus(input.status);
  const error = toError(input.error);
  return {
    status,
    ...(error ? { error } : {}),
    send: input.send,
    ...(input.stop ? { stop: input.stop } : {}),
    ...(input.retry ? { retry: input.retry } : {}),
    ...(input.editAndResubmit ? { editAndResubmit: input.editAndResubmit } : {}),
  };
}

/** SDK-specific conversion stays at the edge; command availability is shared. */
export function sdkRuntimeSnapshot(messages: readonly ChatMessage[], controller: ChatController, options: ChatRuntimeOptions, retryTarget: "latest" | "message", nativeStatus: unknown, nativeAvailability: Partial<Record<ChatRuntimeFeature, boolean>> = {}): ChatRuntimeInput {
  const known = typeof nativeStatus === "string" && ["ready", "submitted", "submitting", "streaming", "error"].includes(nativeStatus);
  const busy = controller.status === "submitting" || controller.status === "streaming";
  const capability = (feature: ChatRuntimeFeature, bound: boolean, available = true): ChatCapability => !known
    ? { support: "unknown", reason: "SDK status is unavailable." }
    : !bound ? { support: "unsupported", reason: `No ${feature} integration is bound.` }
    : { support: "supported", available: (nativeAvailability[feature] ?? available) && options.availability?.[feature] !== false };
  const retry = capability("retry", Boolean(controller.retry), !busy);
  return {
    identity: options.identity,
    messages,
    controller: known ? controller : { ...controller, status: "error", error: new Error("SDK status is unavailable.") },
    capabilities: {
      send: capability("send", true, !busy),
      stop: capability("stop", Boolean(controller.stop), busy),
      retry: retry.support === "supported" ? { ...retry, target: retryTarget } : retry,
      edit: capability("edit", Boolean(controller.editAndResubmit), !busy),
      attachments: capability("attachments", Boolean(options.attachments), !busy),
      toolApproval: capability("toolApproval", Boolean(controller.respondToToolApproval)),
      clarification: capability("clarification", Boolean(options.inputRequests)),
    },
    ...(options.attachments ? { attachments: options.attachments } : {}),
    ...(options.inputRequests ? { inputRequests: options.inputRequests } : {}),
  };
}

export function normalizeAdapterStatus(value: unknown): AdapterStatus {
  switch (value) {
    case "submitted":
    case "submitting":
      return "submitting";
    case "streaming":
      return "streaming";
    case "error":
      return "error";
    case "ready":
    default:
      return "ready";
  }
}

export function toError(value: unknown): Error | undefined {
  if (value instanceof Error) return value;
  if (typeof value === "string" && value.trim()) return new Error(value);
  return undefined;
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function readString(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

export function readFiniteNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

/** Only links a caller can safely hand to an anchor. No fetch or media load occurs. */
export function safeUrl(value: unknown): string | undefined {
  if (typeof value !== "string" || !value.trim()) return undefined;
  try {
    const url = new URL(value);
    return (url.protocol === "https:" || url.protocol === "http:") && url.username === "" && url.password === "" ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

export function safeFileName(value: unknown, fallback = "Unnamed file"): string {
  if (typeof value !== "string" || !value.trim()) return fallback;
  return value.replace(/[\u0000-\u001f\u007f]/g, "").trim() || fallback;
}

/**
 * Stable ids use provider identities or semantic content. They never use an
 * array index, so inserting a streamed part does not move an interactive id.
 */
export function stableId(prefix: string, value: unknown, fallback = "unknown"): string {
  const input = typeof value === "string" && value.trim() ? value.trim() : fallback;
  const token = input
    .normalize("NFKC")
    .replace(/[^a-zA-Z0-9._:-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 96);
  return `${prefix}-${token || fallback}`;
}

/** shortcut: anonymous part IDs assume append order within their category; supply durable IDs for inserted/reordered parts. */
export function partIdentity(messageId: string, category: "text" | "reasoning" = "text"): (id: unknown) => string {
  let count = 0;
  return (id) => {
    count += 1;
    return readString(id) ?? `${stableId(category, messageId)}${count === 1 ? "" : `-${count}`}`;
  };
}

export function normalizeActor(value: unknown): ChatMessage["actor"] {
  return value === "user" || value === "system" || value === "assistant" ? value : "assistant";
}

export function normalizeMessageId(value: unknown): { id: string; invalid: boolean } {
  const id = readString(value);
  return id ? { id, invalid: false } : { id: "invalid-message", invalid: true };
}

export function validationPart(message: string, id = "invalid-message") : ChatPart {
  return { type: "error", id: stableId("error", id), message };
}

export function unknownPart(originalType: string, message?: string): ChatPart {
  return {
    type: "unknown",
    id: stableId("unknown", originalType),
    originalType,
    ...(message ? { value: message } : {}),
  };
}

export function sourceRecordFrom(value: unknown, fallbackId: string): SourceRecord | undefined {
  if (!isRecord(value)) return undefined;
  const title = readString(value.title) ?? readString(value.name) ?? "Untitled source";
  const id = readString(value.id) ?? readString(value.sourceId) ?? fallbackId;
  const url = safeUrl(value.url);
  const type = value.type === "document" || value.document ? "document" : "url";
  const document = isRecord(value.document)
    ? {
        name: safeFileName(value.document.name ?? value.name),
        ...(readFiniteNumber(value.document.page) !== undefined
          ? { page: readFiniteNumber(value.document.page) }
          : {}),
        ...(readString(value.document.location) ? { location: readString(value.document.location) } : {}),
      }
    : type === "document"
      ? { name: safeFileName(value.name ?? title) }
      : undefined;
  return {
    id,
    type,
    title,
    ...(url ? { url } : {}),
    ...(readString(value.domain) ? { domain: readString(value.domain) } : {}),
    ...(readString(value.snippet) ? { snippet: readString(value.snippet) } : {}),
    ...(readString(value.author) ? { author: readString(value.author) } : {}),
    ...(readString(value.publishedAt) ? { publishedAt: readString(value.publishedAt) } : {}),
    ...(document ? { document } : {}),
  };
}

export function mediaPart(
  value: Record<string, unknown>,
  fallbackId: string,
): ChatPart {
  const source = value.source;
  const sourceRecord = isRecord(source) ? source : undefined;
  const metadata = isRecord(value.metadata) ? value.metadata : undefined;
  const url = safeUrl(
    value.url ??
      (sourceRecord?.type === "url" ? sourceRecord.value : undefined),
  );
  const name = safeFileName(value.name ?? value.filename ?? value.fileName ?? value.title ?? metadata?.name ?? metadata?.filename);
  const mediaType = readString(value.mediaType) ?? readString(value.mimeType) ?? readString(sourceRecord?.mimeType) ?? readString(metadata?.mediaType) ?? readString(metadata?.mimeType);
  const id = readString(value.id) ?? stableId("file", `${fallbackId}-${name}`);
  return {
    type: "file",
    id,
    name,
    ...(mediaType ? { mediaType } : {}),
    ...(readFiniteNumber(value.size) !== undefined ? { size: readFiniteNumber(value.size) } : {}),
    ...(url ? { url } : {}),
  };
}

export type ToolMergeEntry =
  | { kind: "call"; part: ToolPart }
  | { kind: "result"; callId: string; output?: unknown; hasOutput: boolean; error?: string; state?: "complete" | "error" | "streaming"; outcome?: "cancelled" | "denied" };

export function isToolMergeEntry(value: ToolMergeEntry | ChatPart): value is ToolMergeEntry {
  return isRecord(value) && "kind" in value && (value.kind === "call" || value.kind === "result");
}

/** Merge a tool result into the first matching call while retaining all other order. */
export function mergeToolParts(entries: readonly (ToolMergeEntry | ChatPart)[]): ChatPart[] {
  const output: ChatPart[] = [];
  const calls = new Map<string, ToolPart>();
  const requests = new Map<string, InputRequestPart>();
  for (const entry of entries) {
    if (!isToolMergeEntry(entry)) {
      if (entry.type === "input-request") {
        const key = `${entry.id}:${entry.revision}`;
        const existing = requests.get(key);
        if (existing) Object.assign(existing, entry);
        else { const copy = { ...entry }; requests.set(key, copy); output.push(copy); }
      } else output.push(entry);
      continue;
    }
    if (entry.kind === "call") {
      const copy: ToolPart = { ...entry.part };
      const existing = calls.get(copy.id);
      if (existing) Object.assign(existing, copy);
      else {
        output.push(copy);
        calls.set(copy.id, copy);
      }
      continue;
    }
    const call = calls.get(entry.callId);
    if (!call) {
      output.push(unknownPart("tool-result", `Tool result unavailable for ${entry.callId || "unknown call"}.`));
      continue;
    }
    if (entry.error) {
      call.state = entry.outcome ? "cancelled" : "error";
      call.error = entry.error;
      if (entry.outcome === "denied" && call.approval) call.approval = { ...call.approval, state: "denied" };
      delete call.output;
    } else if (!entry.hasOutput && entry.state !== "streaming") {
      output.push(unknownPart("tool-result", `Tool result output unavailable for ${entry.callId}.`));
    } else {
      call.state = entry.state === "streaming" ? "running" : "output-ready";
      delete call.error;
      if (entry.hasOutput) call.output = entry.output;
    }
  }
  return output;
}

export function mapToolState(value: unknown): ToolPart["state"] | undefined {
  switch (value) {
    case "awaiting-input":
    case "input-streaming":
      return value === "awaiting-input" ? "input-streaming" : "input-streaming";
    case "input-complete":
      return "input-ready";
    case "approval-requested":
      return "approval-required";
    case "approval-responded":
      return "input-ready";
    case "complete":
    case "output-available":
      return "output-ready";
    case "error":
    case "output-error":
      return "error";
    case "cancelled":
      return "cancelled";
    case "running":
    case "input-available":
      return "running";
    default:
      return undefined;
  }
}

export function activityFromSideChannel(events: readonly ActivityEvent[] | undefined): ChatPart[] {
  return events?.map((event) => ({ type: "activity", id: event.id, event })) ?? [];
}

export interface NormalizedMessageResult {
  readonly message: ChatMessage;
  readonly activityGap?: string;
}

export function finalizeMessage(
  idValue: unknown,
  actorValue: unknown,
  parts: readonly ChatPart[],
  createdAt: unknown,
  metadata: unknown,
  author?: ChatAuthor,
  delivery?: ChatDelivery,
): NormalizedMessageResult {
  const identity = normalizeMessageId(idValue);
  const actorIsKnown = actorValue === "user" || actorValue === "assistant" || actorValue === "system";
  const inertParts = identity.invalid
    ? parts.map((part) =>
        part.type === "tool" || part.type === "input-request"
          ? unknownPart(part.type, "Interactive content is unavailable without a message identity.")
          : part,
      )
    : parts;
  const diagnostics: ChatPart[] = [];
  if (identity.invalid) diagnostics.push(validationPart("Message identity is unavailable; this record is read-only.", identity.id));
  if (!actorIsKnown) diagnostics.push(validationPart("Message role is unavailable; this record is shown as assistant content.", identity.id));
  const summaryIds = new Set<string>();
  const identifiedParts = inertParts.map((part, index) => {
    if (part.type !== "reasoning-summary" || !part.id) return part;
    if (summaryIds.has(part.id)) return { ...unknownPart("reasoning-summary", "Summary identity is duplicated."), id: `${stableId("invalid-summary", identity.id)}-${index}` };
    summaryIds.add(part.id);
    return part;
  });
  const finalParts = diagnostics.length > 0 ? [...diagnostics, ...identifiedParts] : identifiedParts;
  const date = createdAt instanceof Date || typeof createdAt === "string" ? createdAt : undefined;
  return {
    message: {
      id: identity.id,
      actor: normalizeActor(actorValue),
      ...(date ? { createdAt: date } : {}),
      ...(author ? { author } : {}),
      ...(delivery ? { delivery } : {}),
      parts: finalParts,
      ...(isRecord(metadata) ? { metadata } : {}),
    },
  };
}
