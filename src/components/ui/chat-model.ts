/**
 * Provider-independent data contracts for conversational UI.
 *
 * This file is intentionally pure TypeScript. It has no React, SDK, runtime,
 * transport, or network dependency so callers can use the contracts in
 * server-side data preparation and optional adapters.
 */

export type ChatActor = "user" | "assistant" | "system";

export interface ChatAuthor {
  id?: string;
  name?: string;
  avatarUrl?: string;
  kind?: "human" | "agent";
  provider?: { id?: string; name?: string; iconUrl?: string };
}

export interface ChatDeliveryReceipt {
  readonly id: string;
  readonly name: string;
  readonly avatarUrl?: string;
  readonly initials?: string;
  readonly sentAt?: Date | string;
  readonly deliveredAt?: Date | string;
  readonly readAt?: Date | string;
}

export interface ChatDelivery {
  readonly status: "delivered" | "read";
  readonly recipients: readonly ChatDeliveryReceipt[];
}

export type MessageStatus = "queued" | "streaming" | "complete" | "stopped" | "error";

export interface AttachmentFile {
  id: string;
  name: string;
  mediaType?: string;
  size?: number;
  url?: string;
  status?: "ready" | "uploading" | "error" | "cancelled";
  progress?: number;
  error?: string;
}

export interface ComposerSubmission {
  text: string;
  attachments: readonly AttachmentFile[];
}

export type ActivityState = "pending" | "active" | "complete" | "error" | "cancelled";

export interface ActivityEvent {
  id: string;
  kind: string;
  state: ActivityState;
  label: string;
  /** Adverbial detail beside the title: a count, duration, result, impact, outcome or progress. */
  meta?: string;
  description?: string;
  /** Ordered child operations; runtime data stays independent of React glyphs. */
  children?: readonly ActivityEvent[];
  progress?: {
    value?: number;
    max?: number;
  };
}

export interface SourceRecord {
  id: string;
  type: "url" | "document";
  title: string;
  url?: string;
  domain?: string;
  snippet?: string;
  author?: string;
  publishedAt?: string;
  /** Optional caller supplied connector metadata. No provider SDK is implied. */
  connectorName?: string;
  connectorType?: string;
  mediaType?: string;
  size?: number;
  document?: {
    name: string;
    page?: number;
    location?: string;
  };
}

export interface QuestionOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

/** A typed answer that is not one of the declared option values. */
export interface QuestionCustomAnswer {
  type: "custom";
  /** Stable identity for this question's custom row. The text may change. */
  id: string;
  value: string;
}

export type QuestionnaireCustomAnswer = QuestionCustomAnswer;
export type QuestionnaireAnswer = string | QuestionCustomAnswer;

export interface QuestionCustomDefinition {
  placeholder?: string;
  maxLength?: number;
}

export type QuestionDefinition = {
  id: string;
  title: string;
  description?: string;
  required?: boolean;
  kind: "single" | "multiple" | "text";
  options?: readonly QuestionOption[];
  placeholder?: string;
  maxLength?: number;
  minSelections?: number;
  maxSelections?: number;
  /** Adds an editable final row to a single- or multiple-choice question. */
  custom?: boolean | QuestionCustomDefinition;
};

export type QuestionnaireAnswers = Readonly<Record<string, QuestionnaireAnswer | readonly QuestionnaireAnswer[]>>;

export interface QuestionnaireResponse {
  answers: QuestionnaireAnswers;
  skipped: readonly string[];
}

export interface InputRequestPart {
  type: "input-request";
  id: string;
  revision: number;
  kind: "clarification";
  state: "pending" | "submitting" | "resolved" | "cancelled" | "expired";
  title?: string;
  description?: string;
  questions: readonly QuestionDefinition[];
  response?: QuestionnaireResponse;
  error?: string;
}

export interface ToolPart {
  type: "tool";
  id: string;
  name: string;
  state:
    | "input-streaming"
    | "input-ready"
    | "approval-required"
    | "approval-resolved"
    | "running"
    | "output-ready"
    | "error"
    | "cancelled";
  /** Approval decision metadata, separate from the tool execution lifecycle. */
  approval?: {
    id: string;
    state: "pending" | "approved" | "denied";
    reason?: string;
    automatic?: boolean;
  };
  input?: unknown;
  output?: unknown;
  error?: string;
}

export type ChatPart =
  | { type: "text"; id?: string; text: string; state?: "streaming" | "complete" }
  | ({ type: "file" } & AttachmentFile)
  | { type: "source"; id: string; source: SourceRecord }
  | { type: "citation-anchor"; id?: string; sourceIds: readonly string[]; label?: string }
  | ToolPart
  | {
      type: "reasoning-summary";
      id?: string;
      text: string;
      source: "provider-summary" | "application-summary";
    }
  | { type: "activity"; id: string; event: ActivityEvent }
  | InputRequestPart
  | { type: "data"; id?: string; name: string; data: unknown }
  | { type: "error"; id?: string; message: string }
  | { type: "unknown"; id?: string; originalType: string; value?: unknown };

export interface ChatMessage {
  id: string;
  actor: ChatActor;
  createdAt?: Date | string;
  author?: ChatAuthor;
  delivery?: ChatDelivery;
  parts: readonly ChatPart[];
  status?: MessageStatus;
  metadata?: Readonly<Record<string, unknown>>;
}

export interface InputRequestController {
  respond(requestId: string, revision: number, response: QuestionnaireResponse): Promise<void>;
  cancel?(requestId: string): Promise<void>;
  getCurrent?(requestId: string): InputRequestPart | undefined;
}

export interface ChatController {
  status: "ready" | "submitting" | "streaming" | "error";
  error?: Error;
  send(input: ComposerSubmission): void | Promise<void>;
  stop?(): void | Promise<void>;
  retry?(messageId?: string): void | Promise<void>;
  editAndResubmit?(input: { messageId: string; text: string }): void | Promise<void>;
  respondToToolApproval?(input: ChatToolApprovalResponse): void | Promise<void>;
}

export interface ChatToolApprovalResponse {
  messageId: string;
  toolCallId: string;
  approvalId: string;
  approved: boolean;
}
