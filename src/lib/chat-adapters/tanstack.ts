import type { UIMessage as TanStackUIMessage, MultimodalContent, ToolApprovalInterrupt, ChatInterrupt } from "@tanstack/ai-client";
import type { UseChatReturn } from "@tanstack/ai-react";
import type { ChatAdapter } from "../chat-runtime";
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

/** Exact installed declarations this adapter was tested against. */
export const TANSTACK_TESTED_PINS = {
  "@tanstack/ai": "1.4.0",
  "@tanstack/ai-client": "1.1.0",
  "@tanstack/ai-react": "1.0.2",
} as const;

/** Type-only hook shape, exported to make the tested surface explicit. */
export type TanStackChat = Pick<
  UseChatReturn,
  "messages" | "setMessages" | "sendMessage" | "stop" | "reload" | "addToolResult" | "status" | "error"
> & {
  readonly interrupts: readonly (TanStackToolApproval | Pick<ChatInterrupt, "id" | "kind" | "message" | "reason">)[];
  readonly resuming: boolean;
};

export type ReasoningDecision = "provider-summary" | "application-summary" | "drop";

export interface TanStackAdapterOptions {
  readonly mapAuthor?: (message: TanStackUIMessage) => ChatAuthor | undefined;
  readonly mapDelivery?: (message: TanStackUIMessage) => ChatDelivery | undefined;
  readonly classifyReasoning?: (part: unknown, message: TanStackUIMessage) => ReasoningDecision;
  readonly mapInputRequest?: (part: unknown, message: TanStackUIMessage) => InputRequestPart | undefined;
  readonly mapData?: (part: unknown, message: TanStackUIMessage) => { name: string; data: unknown } | undefined;
  readonly activityEvents?: readonly import("@/components/ui/chat-model").ActivityEvent[] | ((message: TanStackUIMessage) => readonly import("@/components/ui/chat-model").ActivityEvent[]);
}

export interface TanStackControllerInput {
  readonly status?: TanStackChat["status"] | unknown;
  readonly error?: TanStackChat["error"] | unknown;
  readonly sendMessage: TanStackChat["sendMessage"];
  readonly messages?: TanStackChat["messages"];
  readonly setMessages?: TanStackChat["setMessages"];
  readonly stop?: TanStackChat["stop"];
  readonly reload?: TanStackChat["reload"];
  readonly interrupts?: TanStackChat["interrupts"];
  readonly resuming?: TanStackChat["resuming"];
}

export interface TanStackClarificationBinding extends ClarificationBinding {
  readonly addToolResult: TanStackChat["addToolResult"];
  readonly tool: string;
  readonly toolCallId: string;
  readonly state?: "output-available" | "output-error";
  readonly errorText?: string;
}

/** Tool-specific response arguments stay on the native hook; this edge validates a boolean envelope. */
export type TanStackToolApproval = Omit<ToolApprovalInterrupt, "resolveInterrupt"> & {
  readonly resolveInterrupt: unknown;
};

export interface TanStackApprovalBinding {
  readonly interrupt: TanStackToolApproval;
  readonly getCurrent: () => Pick<TanStackChat, "interrupts" | "resuming">;
}

function bindTanStackApproval(binding: TanStackApprovalBinding): AdapterCommand<[boolean]> {
  const expected = binding.interrupt;
  let answered = false;
  return async (approved) => {
    const snapshot = binding.getCurrent();
    const matches = snapshot.interrupts.filter(item => item.id === expected.id);
    const current = matches.length === 1 ? matches[0] : undefined;
    if (answered || typeof approved !== "boolean" || snapshot.resuming || current?.kind !== "tool-approval" || !current.canResolve || typeof current.resolveInterrupt !== "function"
      || current.status !== "pending" || current.errors.length > 0
      || current.interruptId !== expected.interruptId
      || current.threadId !== expected.threadId || current.interruptedRunId !== expected.interruptedRunId
      || current.generation !== expected.generation || current.toolCallId !== expected.toolCallId || current.toolName !== expected.toolName
      || (current.expiresAt !== undefined && !(Date.parse(current.expiresAt) > Date.now()))) {
      throw new Error("This tool approval is no longer available.");
    }
    // Only the native decision envelope is supported here; richer forms keep their native typed resolver.
    const branches = current.responseSchema?.oneOf;
    const branch = Array.isArray(branches) ? branches.find(value => isRecord(value) && isRecord(value.properties)
      && isRecord(value.properties.approved) && value.properties.approved.const === approved) : undefined;
    if (!isRecord(branch) || branch.type !== "object" || branch.additionalProperties !== false
      || !Array.isArray(branch.required) || branch.required.length !== 1 || branch.required[0] !== "approved") {
      throw new Error("This approval requires a native form; a yes/no decision is insufficient.");
    }
    // The checked native schema permits this call without payload/edited arguments.
    (current.resolveInterrupt as (approved: boolean) => void)(approved);
    answered = true;
  };
}

function parseJson(value: unknown): unknown {
  if (typeof value !== "string" || !value.trim()) return undefined;
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return undefined;
  }
}

function normalizeToolCall(part: Record<string, unknown>, messageId: string, options: TanStackAdapterOptions, message: TanStackUIMessage): ToolMergeEntry | ChatPart {
  const callId = readString(part.id);
  if (!callId) {
    return { kind: "call", part: { type: "tool", id: stableId("invalid-tool", messageId), name: "Unknown tool", state: "error", error: "Tool call identity is unavailable." } };
  }
  const mapped = options.mapInputRequest?.(part, message);
  if (mapped) return mapped;
  const input = part.input !== undefined ? part.input : parseJson(part.arguments);
  const state = mapTanStackToolState(part.state);
  if (!state) return unknownPart("tool-call", "Tool state is unavailable.");
  const approval = isRecord(part.approval) ? part.approval : undefined;
  const approvalId = readString(approval?.id);
  const denied = approval?.approved === false;
  if (part.state === "approval-requested" && (!approvalId || approval?.needsApproval !== true || approval?.approved !== undefined)) {
    return unknownPart("tool-call", "Tool approval identity or state is malformed.");
  }
  const approvalState = part.state === "approval-requested"
    ? "pending"
    : approval?.approved === true ? "approved" : denied ? "denied" : undefined;
  return {
    kind: "call",
    part: {
      type: "tool",
      id: callId,
      name: readString(part.name) ?? "Unknown tool",
      state: denied ? "cancelled"
        : part.output !== undefined && (part.state === "input-complete" || part.state === "approval-responded" || part.state === "complete") ? "output-ready"
        : part.state === "complete" ? "running" : state,
      ...(approvalId && approvalState ? { approval: { id: approvalId, state: approvalState } } : {}),
      ...(input !== undefined ? { input } : {}),
      ...(part.output !== undefined ? { output: part.output } : {}),
      ...(denied ? { error: "Tool approval was declined." } : {}),
    },
  };
}

function mapTanStackToolState(value: unknown): import("@/components/ui/chat-model").ToolPart["state"] | undefined {
  switch (value) {
    case "awaiting-input":
    case "input-streaming":
      return "input-streaming";
    case "input-complete":
      return "input-ready";
    case "approval-requested":
      return "approval-required";
    case "approval-responded":
      return "approval-resolved";
    case "complete":
      return "output-ready";
    case "error":
      return "error";
    case "cancelled":
      return "cancelled";
    default:
      return undefined;
  }
}

function normalizeTanStackPart(
  raw: unknown,
  message: TanStackUIMessage,
  options: TanStackAdapterOptions,
  messageId: string,
  textId: (id: unknown) => string,
  reasoningId: (id: unknown) => string,
): ToolMergeEntry | ChatPart | undefined {
  if (!isRecord(raw) || typeof raw.type !== "string") return unknownPart("malformed-part", "Unsupported malformed message part.");
  switch (raw.type) {
    case "text":
      return typeof raw.content === "string"
        ? { type: "text", id: textId(raw.id), text: raw.content, ...(raw.state === "streaming" ? { state: "streaming" as const } : {}) }
        : unknownPart("text", "Text content is unavailable.");
    case "thinking": {
      const id = reasoningId(undefined);
      const candidate = options.classifyReasoning?.(raw, message);
      const decision = candidate === "provider-summary" || candidate === "application-summary" ? candidate : "drop";
      if (decision === "drop") return undefined;
      const text = readString(raw.content);
      return text ? { type: "reasoning-summary", id, text, source: decision } : undefined;
    }
    case "image":
    case "audio":
    case "video":
    case "document":
      return mediaPart(raw, `${messageId}-${raw.type}`);
    case "tool-call":
      return normalizeToolCall(raw, messageId, options, message);
    case "tool-result": {
      const callId = readString(raw.toolCallId);
      if (!callId) return unknownPart("tool-result", "Tool result identity is unavailable.");
      if (raw.state !== "streaming" && raw.state !== "complete" && raw.state !== "error") return unknownPart("tool-result", "Tool result state is unavailable.");
      if (raw.outcome !== undefined && (raw.state !== "error" || (raw.outcome !== "cancelled" && raw.outcome !== "denied"))) return unknownPart("tool-result", "Tool result outcome is unavailable.");
      return {
        kind: "result",
        callId,
        output: raw.content,
        hasOutput: raw.content !== undefined,
        ...(raw.state === "error" ? {
          state: "error" as const,
          error: readString(raw.error) ?? (raw.outcome === "denied" ? "Tool approval was declined." : raw.outcome === "cancelled" ? "Tool execution was cancelled." : "Tool result failed."),
          ...(raw.outcome === "cancelled" || raw.outcome === "denied" ? { outcome: raw.outcome } : {}),
        } : { state: raw.state === "streaming" ? "streaming" as const : "complete" as const }),
      };
    }
    case "structured-output": {
      const name = readString(raw.name) ?? "Structured output";
      const mapped = options.mapData?.(raw, message);
      return mapped
        ? { type: "data", id: readString(raw.id) ?? stableId("data", `${messageId}-${mapped.name}`), name: mapped.name, data: mapped.data }
        : { type: "data", id: readString(raw.id) ?? stableId("data", `${messageId}-${name}`), name, data: raw.data };
    }
    case "ui-resource":
      return unknownPart("ui-resource", "Embedded UI content is unavailable in this adapter.");
    case "source-url":
    case "source-document": {
      const source = sourceRecordFrom(raw, stableId("source", `${messageId}-${raw.type}`));
      return source ? { type: "source", id: source.id, source } : unknownPart(raw.type, "Source metadata is unavailable.");
    }
    case "citation-anchor": {
      const sourceIds = Array.isArray(raw.sourceIds) ? raw.sourceIds.filter((id): id is string => typeof id === "string") : [];
      return sourceIds.length > 0
        ? { type: "citation-anchor", id: readString(raw.id) ?? stableId("anchor", `${messageId}-${sourceIds.join("-")}`), sourceIds, ...(readString(raw.label) ? { label: readString(raw.label) } : {}) }
        : unknownPart("citation-anchor", "Citation source identities are unavailable.");
    }
    default:
      return unknownPart(raw.type, "Unsupported message content.");
  }
}

function normalizeTanStackMessage(raw: TanStackUIMessage | unknown, options: TanStackAdapterOptions): ChatMessage {
  const message = isRecord(raw) ? raw : {};
  const typed = raw as TanStackUIMessage;
  const identity = normalizeMessageId(message.id);
  const parts = Array.isArray(message.parts) ? message.parts : [];
  // Tool entries and ordinary parts share one ordered stream. The helper
  // receives tagged entries so result patches cannot reorder intervening text.
  const ordered: Array<ToolMergeEntry | ChatPart> = [];
  const textId = partIdentity(identity.id);
  const reasoningId = partIdentity(identity.id, "reasoning");
  for (const part of parts) {
    const normalized = normalizeTanStackPart(part, typed, options, identity.id, textId, reasoningId);
    if (!normalized) continue;
    ordered.push(normalized);
  }
  const merged = mergeToolParts(ordered);
  // Source metadata carried outside parts is provided metadata. It is not an
  // invented inline anchor and does not alter the ordered transcript.
  if (isRecord(message.metadata) && Array.isArray(message.metadata.sources)) {
    for (const value of message.metadata.sources) {
      const sourceSeed = isRecord(value) ? value.id ?? value.sourceId ?? value.url ?? value.title ?? value.name : undefined;
      const source = sourceRecordFrom(value, stableId("source", `${identity.id}-${String(sourceSeed ?? "metadata")}`));
      if (source) merged.push({ type: "source", id: source.id, source });
    }
  }
  const activity = typeof options.activityEvents === "function" ? options.activityEvents(typed) : options.activityEvents;
  merged.push(...activityFromSideChannel(activity));
  const result = finalizeMessage(
    message.id,
    message.role,
    merged,
    message.createdAt,
    message.metadata,
    options.mapAuthor?.(typed),
    options.mapDelivery?.(typed),
  );
  return result.message;
}

export type TanStackRuntimeBinding = TanStackControllerInput & { readonly messages: NonNullable<TanStackControllerInput["messages"]>; readonly status: unknown };
export interface TanStackAdapter extends ChatAdapter<TanStackRuntimeBinding> {
  readonly normalizeMessage: (message: TanStackUIMessage | unknown) => ChatMessage;
  readonly normalizeMessages: (messages: readonly (TanStackUIMessage | unknown)[]) => readonly ChatMessage[];
  readonly bindController: (input: TanStackControllerInput) => ChatController;
  readonly bindClarification: (binding: TanStackClarificationBinding) => InputRequestController["respond"];
  readonly bindApproval: (binding: TanStackApprovalBinding) => AdapterCommand<[boolean]>;
  readonly capabilities: { readonly activity: false; readonly nativeReasoning: false; readonly attachments: false };
}

export function bindTanStackController(input: TanStackControllerInput): ChatController {
  const send = async (submission: ComposerSubmission): Promise<void> => {
    if (submission.attachments.length > 0) {
      throw new Error("TanStack attachment conversion is application-owned; provide an explicit MultimodalContent conversion.");
    }
    await input.sendMessage(submission.text);
  };
  const editAndResubmit = input.messages && input.setMessages
    ? async ({ messageId, text }: { messageId: string; text: string }) => {
        if (!validEditTarget(input.messages ?? [], messageId, text, input.status, (value) => {
          if (!isRecord(value)) return undefined;
          return { id: value.id, actor: value.role };
        })) throw new Error("This message cannot be edited while it is unavailable or a response is running.");
        const index = input.messages!.findIndex((message) => message.id === messageId && message.role === "user");
        if (index < 0) throw new Error("This message is no longer available for editing.");
        input.setMessages!(input.messages!.slice(0, index));
        await input.sendMessage(text);
      }
    : undefined;
  const retry = input.reload
    ? async (messageId?: string) => {
        if (messageId) throw new Error("TanStack AI can reload only the latest assistant response.");
        await input.reload!();
      }
    : undefined;
  return bindController({ status: input.status, error: input.error, send, stop: input.stop, retry, editAndResubmit });
}

export function createTanStackAdapter(options: TanStackAdapterOptions = {}): TanStackAdapter {
  return {
    normalizeMessage: (message) => normalizeTanStackMessage(message, options),
    normalizeMessages: (messages) => messages.map((message) => normalizeTanStackMessage(message, options)),
    bindController: bindTanStackController,
    getSnapshot: (binding, runtimeOptions) => sdkRuntimeSnapshot(
      binding.messages.map(message => normalizeTanStackMessage(message, options)),
      {
        ...bindTanStackController(binding),
        ...(binding.interrupts && typeof binding.resuming === "boolean" ? { respondToToolApproval: async (decision: import("@/components/ui/chat-model").ChatToolApprovalResponse) => {
          const message = binding.messages.find(item => item.id === decision.messageId);
          const tool = message && normalizeTanStackMessage(message, options).parts.find(part => part.type === "tool" && part.id === decision.toolCallId);
          const interrupts = binding.interrupts!;
          const interrupt = interrupts.find(item => item.kind === "tool-approval" && item.id === decision.approvalId && item.toolCallId === decision.toolCallId);
          if (tool?.type !== "tool" || tool.state !== "approval-required" || tool.approval?.state !== "pending" || tool.approval.id !== decision.approvalId || interrupt?.kind !== "tool-approval") {
            throw new Error("This tool approval is no longer available.");
          }
          await bindTanStackApproval({ interrupt, getCurrent: () => ({ interrupts, resuming: binding.resuming! }) })(decision.approved);
        } } : {}),
      }, runtimeOptions, "latest", binding.status,
    ),
    bindClarification: (binding) => bindCurrentClarification(binding, response => binding.addToolResult({ toolCallId: binding.toolCallId, tool: binding.tool, output: response, state: binding.state, errorText: binding.errorText })),
    bindApproval: bindTanStackApproval,
    capabilities: { activity: false, nativeReasoning: false, attachments: false },
  };
}

export function tanStackStatus(value: unknown): AdapterStatus {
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

export type TanStackMultimodalContent = MultimodalContent;
