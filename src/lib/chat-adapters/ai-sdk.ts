import type {
  ChatController,
  ChatAuthor,
  ChatDelivery,
  ChatMessage,
  ChatPart,
  ComposerSubmission,
  InputRequestPart,
  InputRequestController,
} from "@/components/ui/chat-model";
import type { ChatAdapter } from "../chat-runtime";
import {
  activityFromSideChannel,
  bindController,
  bindCurrentClarification,
  finalizeMessage,
  isRecord,
  mediaPart,
  mergeToolParts,
  normalizeMessageId,
  readString,
  sourceRecordFrom,
  stableId,
  partIdentity,
  sdkRuntimeSnapshot,
  unknownPart,
  validEditTarget,
  type AdapterCommand,
  type AdapterStatus,
  type ToolMergeEntry,
  type ClarificationBinding,
} from "./shared";

/**
 * Structural subset of the official AI SDK UIMessage contract. Keeping this
 * local avoids an `ai` runtime or peer dependency while documenting the exact
 * tested keys. Broader SDK-version compatibility is intentionally not claimed.
 */
export interface AiSdkPart {
  readonly type: string;
  readonly text?: unknown;
  readonly reasoning?: unknown;
  readonly name?: unknown;
  readonly filename?: unknown;
  readonly fileName?: unknown;
  readonly mediaType?: unknown;
  readonly mimeType?: unknown;
  readonly url?: unknown;
  readonly size?: unknown;
  readonly sourceId?: unknown;
  readonly title?: unknown;
  readonly snippet?: unknown;
  readonly page?: unknown;
  readonly location?: unknown;
  readonly id?: unknown;
  readonly toolCallId?: unknown;
  readonly state?: unknown;
  readonly input?: unknown;
  readonly output?: unknown;
  readonly preliminary?: unknown;
  readonly errorText?: unknown;
  readonly error?: unknown;
  readonly approval?: unknown;
  readonly data?: unknown;
  readonly value?: unknown;
  readonly [key: string]: unknown;
}

export interface AiSdkUIMessage {
  readonly id?: unknown;
  readonly role?: unknown;
  readonly parts?: readonly AiSdkPart[];
  readonly metadata?: unknown;
  readonly createdAt?: Date | string;
}

export type AiSdkReasoningDecision = "provider-summary" | "application-summary" | "drop";

export interface AiSdkAdapterOptions {
  readonly mapAuthor?: (message: AiSdkUIMessage) => ChatAuthor | undefined;
  readonly mapDelivery?: (message: AiSdkUIMessage) => ChatDelivery | undefined;
  readonly classifyReasoning?: (part: AiSdkPart, message: AiSdkUIMessage) => AiSdkReasoningDecision;
  readonly mapInputRequest?: (part: AiSdkPart, message: AiSdkUIMessage) => InputRequestPart | undefined;
  readonly mapData?: (part: AiSdkPart, message: AiSdkUIMessage) => { name: string; data: unknown } | undefined;
  readonly activityEvents?: readonly import("@/components/ui/chat-model").ActivityEvent[] | ((message: AiSdkUIMessage) => readonly import("@/components/ui/chat-model").ActivityEvent[]);
}

export interface AiSdkControllerInput {
  readonly status?: unknown;
  readonly error?: unknown;
  readonly sendMessage: (input: { readonly text: string; readonly messageId?: string }) => void | Promise<void>;
  readonly messages?: readonly AiSdkUIMessage[];
  readonly stop?: AdapterCommand;
  readonly regenerate?: (input?: { readonly messageId?: string }) => void | Promise<void>;
  readonly addToolOutput?: (input: { readonly tool: string; readonly toolCallId: string; readonly output: unknown }) => void | PromiseLike<void>;
  readonly addToolApprovalResponse?: (input: { readonly id: string; readonly approved: boolean }) => void | PromiseLike<void>;
}

export interface AiSdkClarificationBinding extends ClarificationBinding {
  readonly addToolOutput: NonNullable<AiSdkControllerInput["addToolOutput"]>;
  readonly tool: string;
  readonly toolCallId: string;
}

export interface AiSdkApprovalBinding {
  readonly addToolApprovalResponse: NonNullable<AiSdkControllerInput["addToolApprovalResponse"]>;
  readonly approvalId: string;
  readonly getCurrent?: () => import("@/components/ui/chat-model").ToolPart | undefined;
}

function mapAiSdkToolState(value: unknown, preliminary: boolean): import("@/components/ui/chat-model").ToolPart["state"] | undefined {
  switch (value) {
    case "input-streaming":
      return "input-streaming";
    case "input-available":
      return "input-ready";
    case "approval-requested":
    case "approval-required":
      return "approval-required";
    case "approval-responded":
      return "approval-resolved";
    case "output-available":
      return preliminary ? "running" : "output-ready";
    case "output-error":
    case "error":
      return "error";
    case "cancelled":
      return "cancelled";
    default:
      return undefined;
  }
}

function normalizeAiSdkTool(part: AiSdkPart, options: AiSdkAdapterOptions, message: AiSdkUIMessage): ToolMergeEntry | ChatPart {
  const callId = readString(part.toolCallId) ?? readString(part.id);
  if (!callId) return unknownPart(part.type, "Tool call identity is unavailable.");
  const mapped = options.mapInputRequest?.(part, message);
  if (mapped) return mapped;
  const approval = isRecord(part.approval) ? part.approval : undefined;
  if (part.state === "output-available" && part.preliminary !== undefined && typeof part.preliminary !== "boolean") {
    return unknownPart(part.type, "Tool output finality is unavailable.");
  }
  const state = mapAiSdkToolState(part.state, part.preliminary === true);
  const denied = part.state === "output-denied" || approval?.approved === false;
  if (!state && !denied) return unknownPart(part.type, "Tool state is unavailable.");
  const approvalId = readString(approval?.id);
  if (part.state === "approval-requested" && (!approvalId || approval?.approved !== undefined)) {
    return unknownPart(part.type, "Tool approval identity or state is malformed.");
  }
  const validDecision = part.state === "output-denied"
    ? approval?.approved === false
    : approval?.approved === true || approval?.approved === false;
  const approvalState = part.state === "approval-requested"
    ? "pending"
    : part.state === "output-denied"
      ? "denied"
      : approval?.approved === true
      ? "approved"
      : approval?.approved === false
        ? "denied"
        : undefined;
  return {
    kind: "call",
    part: {
      type: "tool",
      id: callId,
      name: readString(part.toolName) ?? readString(part.name) ?? (part.type === "dynamic-tool" ? "Unknown tool" : part.type.replace(/^tool-/, "")),
      state: denied ? "cancelled" : state!,
      ...(approvalId && approvalState && (part.state === "approval-requested" || validDecision) ? {
        approval: {
          id: approvalId,
          state: approvalState,
          ...(readString(approval?.requestReason) ?? readString(approval?.reason) ? { reason: readString(approval?.requestReason) ?? readString(approval?.reason) } : {}),
          ...(typeof approval?.isAutomatic === "boolean" ? { automatic: approval.isAutomatic } : {}),
        },
      } : {}),
      ...(part.input !== undefined ? { input: part.input } : {}),
      ...(part.output !== undefined ? { output: part.output } : {}),
      ...(readString(part.errorText) ? { error: readString(part.errorText) } : {}),
      ...(denied ? { error: readString(approval?.reason) ?? "Tool approval was declined." } : {}),
    },
  };
}

function normalizeAiSdkPart(raw: unknown, message: AiSdkUIMessage, options: AiSdkAdapterOptions, messageId: string, textId: (id: unknown) => string, reasoningId: (id: unknown) => string): ToolMergeEntry | ChatPart | undefined {
  if (!isRecord(raw) || typeof raw.type !== "string") return unknownPart("malformed-part", "Unsupported malformed message part.");
  const part = raw as AiSdkPart;
  if (part.type === "text") {
    return typeof part.text === "string"
      ? { type: "text", id: textId(part.id), text: part.text, ...(part.state === "streaming" ? { state: "streaming" as const } : {}) }
      : unknownPart("text", "Text content is unavailable.");
  }
  if (part.type === "reasoning") {
    const id = reasoningId(part.id);
    const candidate = options.classifyReasoning?.(part, message);
    const decision = candidate === "provider-summary" || candidate === "application-summary" ? candidate : "drop";
    const text = readString(part.text) ?? readString(part.reasoning);
    return decision !== "drop" && text
      ? { type: "reasoning-summary", id, text, source: decision }
      : undefined;
  }
  if (part.type === "file") return mediaPart(part, `${messageId}-file`);
  if (part.type === "source-url" || part.type === "source-document") {
    const source = sourceRecordFrom({
      id: part.sourceId ?? part.id,
      type: part.type === "source-document" ? "document" : "url",
      title: part.title ?? part.fileName ?? part.filename,
      url: part.url,
      snippet: part.snippet,
      document: part.type === "source-document" ? { name: part.fileName ?? part.filename ?? part.title, page: part.page, location: part.location } : undefined,
    }, stableId("source", `${messageId}-${part.type}`));
    return source ? { type: "source", id: source.id, source } : unknownPart(part.type, "Source metadata is unavailable.");
  }
  if (part.type === "citation-anchor") {
    const sourceIds = Array.isArray(part.sourceIds) ? part.sourceIds.filter((id): id is string => typeof id === "string") : [];
    return sourceIds.length > 0
      ? { type: "citation-anchor", id: readString(part.id) ?? stableId("anchor", `${messageId}-${sourceIds.join("-")}`), sourceIds, ...(readString(part.title) ? { label: readString(part.title) } : {}) }
      : unknownPart("citation-anchor", "Citation source identities are unavailable.");
  }
  if (part.type.startsWith("tool-") || part.type === "dynamic-tool") {
    return normalizeAiSdkTool(part, options, message);
  }
  if (part.type.startsWith("data-")) {
    const mapped = options.mapData?.(part, message);
    const name = mapped?.name ?? (part.type.slice(5) || "Unsupported data");
    return { type: "data", id: readString(part.id) ?? stableId("data", `${messageId}-${name}`), name, data: mapped?.data ?? part.data ?? part.value };
  }
  if (part.type === "step-start") return unknownPart("step-start", "Step metadata is not visible content.");
  return unknownPart(part.type, "Unsupported message content.");
}

function normalizeAiSdkMessage(raw: AiSdkUIMessage | unknown, options: AiSdkAdapterOptions): ChatMessage {
  const message = isRecord(raw) ? (raw as AiSdkUIMessage) : {};
  const identity = normalizeMessageId(message.id);
  const rawParts = Array.isArray(message.parts) ? message.parts : [];
  const textId = partIdentity(identity.id);
  const reasoningId = partIdentity(identity.id, "reasoning");
  const ordered = rawParts.flatMap(part => {
    const normalized = normalizeAiSdkPart(part, message, options, identity.id, textId, reasoningId);
    return normalized ? [normalized] : [];
  });
  const merged = mergeToolParts(ordered);
  const metadata = isRecord(message.metadata) ? message.metadata : undefined;
  if (metadata && Array.isArray(metadata.sources)) {
    for (const value of metadata.sources) {
      const sourceSeed = isRecord(value) ? value.id ?? value.sourceId ?? value.url ?? value.title ?? value.name : undefined;
      const source = sourceRecordFrom(value, stableId("source", `${identity.id}-${String(sourceSeed ?? "metadata")}`));
      if (source) merged.push({ type: "source", id: source.id, source });
    }
  }
  const activity = typeof options.activityEvents === "function" ? options.activityEvents(message) : options.activityEvents;
  merged.push(...activityFromSideChannel(activity));
  return finalizeMessage(
    message.id,
    message.role,
    merged,
    message.createdAt,
    metadata,
    options.mapAuthor?.(message),
    options.mapDelivery?.(message),
  ).message;
}

export type AiSdkRuntimeBinding = AiSdkControllerInput & { readonly messages: NonNullable<AiSdkControllerInput["messages"]>; readonly status: unknown };
export interface AiSdkAdapter extends ChatAdapter<AiSdkRuntimeBinding> {
  readonly normalizeMessage: (message: AiSdkUIMessage | unknown) => ChatMessage;
  readonly normalizeMessages: (messages: readonly (AiSdkUIMessage | unknown)[]) => readonly ChatMessage[];
  readonly bindController: (input: AiSdkControllerInput) => ChatController;
  readonly bindClarification: (binding: AiSdkClarificationBinding) => InputRequestController["respond"];
  readonly bindApproval: (binding: AiSdkApprovalBinding) => AdapterCommand<[boolean]>;
  readonly capabilities: { readonly activity: false; readonly nativeReasoning: false; readonly attachments: false };
}

export function bindAiSdkController(input: AiSdkControllerInput): ChatController {
  const send = async (submission: ComposerSubmission): Promise<void> => {
    if (submission.attachments.length > 0) {
      throw new Error("AI SDK attachment conversion is application-owned; provide an explicit sendMessage conversion.");
    }
    await input.sendMessage({ text: submission.text });
  };
  const editAndResubmit = input.messages && input.sendMessage
    ? async ({ messageId, text }: { messageId: string; text: string }) => {
        if (!validEditTarget(input.messages ?? [], messageId, text, input.status, (value) => {
          if (!isRecord(value)) return undefined;
          return { id: value.id, actor: value.role };
        })) throw new Error("This message cannot be edited while unavailable or a response is running.");
        await input.sendMessage({ text, messageId });
      }
    : undefined;
  const retry = input.regenerate
    ? async (messageId?: string) => {
        await input.regenerate!(messageId ? { messageId } : undefined);
      }
    : undefined;
  return bindController({ status: input.status, error: input.error, send, stop: input.stop, retry, editAndResubmit });
}

export function createAiSdkAdapter(options: AiSdkAdapterOptions = {}): AiSdkAdapter {
  return {
    normalizeMessage: (message) => normalizeAiSdkMessage(message, options),
    normalizeMessages: (messages) => messages.map((message) => normalizeAiSdkMessage(message, options)),
    bindController: bindAiSdkController,
    getSnapshot: (binding, runtimeOptions) => sdkRuntimeSnapshot(
      binding.messages.map(message => normalizeAiSdkMessage(message, options)),
      {
        ...bindAiSdkController(binding),
        ...(binding.addToolApprovalResponse ? { respondToToolApproval: async (decision: import("@/components/ui/chat-model").ChatToolApprovalResponse) => { await binding.addToolApprovalResponse!({ id: decision.approvalId, approved: decision.approved }); } } : {}),
      }, runtimeOptions, "message", binding.status,
    ),
    bindClarification: (binding) => bindCurrentClarification(binding, response => binding.addToolOutput({ tool: binding.tool, toolCallId: binding.toolCallId, output: response })),
    bindApproval: (binding) => async (approved) => {
      const current = binding.getCurrent?.();
      if (binding.getCurrent && (current?.state !== "approval-required" || current.approval?.id !== binding.approvalId || current.approval.state !== "pending" || current.approval.automatic)) {
        throw new Error("This tool approval is no longer available.");
      }
      await binding.addToolApprovalResponse({ id: binding.approvalId, approved });
    },
    capabilities: { activity: false, nativeReasoning: false, attachments: false },
  };
}

export function aiSdkStatus(value: unknown): AdapterStatus {
  switch (value) {
    case "submitted":
      return "submitting";
    case "streaming":
      return "streaming";
    case "error":
      return "error";
    default:
      return "ready";
  }
}
