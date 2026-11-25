import type { ChatController, ChatMessage, ComposerSubmission, InputRequestController, InputRequestPart, ToolPart } from '@/components/ui/chat-model';

export interface ChatRuntimeIdentity {
  readonly threadId: string;
  /** Advance when replacing the conversation/run context, including A→B→A. */
  readonly revision: number;
  readonly runId?: string;
}
export type ChatCapability =
  | { readonly support: 'supported'; readonly available: boolean; readonly reason?: string }
  | { readonly support: 'unsupported' | 'unknown'; readonly reason?: string };
export type ChatRetryCapability =
  | (Extract<ChatCapability, { support: 'supported' }> & { readonly target: 'latest' | 'message' })
  | Exclude<ChatCapability, { support: 'supported' }>;
export interface ChatRuntimeCapabilities {
  readonly send: ChatCapability;
  readonly stop: ChatCapability;
  readonly retry: ChatRetryCapability;
  readonly edit: ChatCapability;
  readonly attachments: ChatCapability;
  readonly toolApproval: ChatCapability;
  readonly clarification: ChatCapability;
}
export type ChatRuntimeFeature = keyof ChatRuntimeCapabilities;
export interface ChatRuntimeCommandContext {
  readonly identity: ChatRuntimeIdentity;
  /** Check scope after asynchronous preparation, before dispatching a host effect. */
  assertCurrent(): void;
}
export interface ChatAttachmentAdapter {
  send(submission: ComposerSubmission, context: ChatRuntimeCommandContext): void | PromiseLike<void>;
}
export interface ChatRuntimeOptions {
  readonly identity: ChatRuntimeIdentity;
  readonly availability?: Partial<Record<ChatRuntimeFeature, boolean>>;
  readonly attachments?: ChatAttachmentAdapter;
  readonly inputRequests?: InputRequestController;
}
export interface ChatRuntimeInput {
  readonly identity: ChatRuntimeIdentity;
  readonly messages: readonly ChatMessage[];
  readonly controller: ChatController;
  /** Omitted features remain unknown, never inferred as authorized. */
  readonly capabilities?: Partial<ChatRuntimeCapabilities>;
  readonly attachments?: ChatAttachmentAdapter;
  readonly inputRequests?: InputRequestController;
}
export interface ChatRuntimeSnapshot {
  readonly identity: ChatRuntimeIdentity;
  readonly messages: readonly ChatMessage[];
  readonly controller: ChatController;
  readonly capabilities: ChatRuntimeCapabilities;
  readonly inputRequests?: InputRequestController;
}
export interface ChatRuntimeSource {
  getSnapshot(): ChatRuntimeInput;
  subscribe(listener: () => void): () => void;
  getServerSnapshot?(): ChatRuntimeInput;
}
export interface ChatRuntimeStore {
  getSnapshot(): ChatRuntimeSnapshot;
  subscribe(listener: () => void): () => void;
  getServerSnapshot?(): ChatRuntimeSnapshot;
}
export interface ChatAdapter<TBinding> {
  getSnapshot(binding: TBinding, options: ChatRuntimeOptions): ChatRuntimeInput;
}
export class ChatRuntimeError extends Error {
  constructor(readonly code: 'invalid' | 'stale' | 'unsupported' | 'unavailable' | 'duplicate', message: string) {
    super(message);
    this.name = 'ChatRuntimeError';
  }
}
const features: readonly ChatRuntimeFeature[] = ['send', 'stop', 'retry', 'edit', 'attachments', 'toolApproval', 'clarification'];
const unknown: ChatCapability = Object.freeze({ support: 'unknown' });
const fail = (code: ChatRuntimeError['code'], message: string): never => { throw new ChatRuntimeError(code, message); };
function sameScope(a: ChatRuntimeIdentity, b: ChatRuntimeIdentity) {
  return a.threadId === b.threadId && a.runId === b.runId && a.revision === b.revision;
}
function validate(input: ChatRuntimeInput) {
  const id = input?.identity;
  if (!id || typeof id.threadId !== 'string' || !id.threadId.trim() || !Number.isSafeInteger(id.revision) || id.revision < 0 || (id.runId !== undefined && (typeof id.runId !== 'string' || !id.runId.trim()))) fail('invalid', 'A stable thread identity and nonnegative revision are required.');
  if (!Array.isArray(input.messages) || typeof input.controller?.send !== 'function') fail('invalid', 'Runtime messages and a send controller are required.');
  if (!['ready', 'submitting', 'streaming', 'error'].includes(input.controller.status)) fail('invalid', 'Runtime status is unavailable.');
}
function capabilities(input: ChatRuntimeInput): ChatRuntimeCapabilities {
  const handlers = { send: input.controller.send, stop: input.controller.stop, retry: input.controller.retry, edit: input.controller.editAndResubmit, attachments: input.attachments?.send, toolApproval: input.controller.respondToToolApproval, clarification: input.inputRequests?.respond };
  const output: Partial<ChatRuntimeCapabilities> = {};
  for (const feature of features) {
    const value = input.capabilities?.[feature] ?? unknown;
    if (!value || !['supported', 'unsupported', 'unknown'].includes(value.support)) fail('invalid', `Invalid ${feature} capability.`);
    if (value.support === 'supported') {
      if (typeof value.available !== 'boolean' || typeof handlers[feature] !== 'function') fail('invalid', `Supported ${feature} requires availability and a command.`);
      if (feature === 'retry' && (!('target' in value) || (value.target !== 'latest' && value.target !== 'message'))) fail('invalid', 'Retry support requires a target scope.');
    }
    Object.assign(output, { [feature]: Object.freeze({ ...value }) });
  }
  return Object.freeze(output) as ChatRuntimeCapabilities;
}
function request(input: ChatRuntimeInput, id: string, revision?: number): InputRequestPart | undefined {
  const matches = (part: InputRequestPart | undefined) => part?.id === id && (revision === undefined || part.revision === revision) ? part : undefined;
  if (input.inputRequests?.getCurrent) return matches(input.inputRequests.getCurrent(id));
  for (let i = input.messages.length - 1; i >= 0; i--) {
    const parts = input.messages[i].parts;
    for (let j = parts.length - 1; j >= 0; j--) if (parts[j].type === 'input-request' && parts[j].id === id) return matches(parts[j] as InputRequestPart);
  }
}
function tool(input: ChatRuntimeInput, messageId: string, callId: string, approvalId: string): ToolPart | undefined {
  for (let i = input.messages.length - 1; i >= 0; i--) {
    const message = input.messages[i];
    if (message.id !== messageId) continue;
    for (let j = message.parts.length - 1; j >= 0; j--) {
      const part = message.parts[j];
      if (part.type === 'tool' && part.id === callId) return part.approval?.id === approvalId ? part : undefined;
    }
    return undefined;
  }
}

/** Shared command projection for React snapshots and subscribed stores; it owns no messages. */
export function createChatRuntimeBinding(getCurrent: () => ChatRuntimeInput | undefined): (input: ChatRuntimeInput) => ChatRuntimeSnapshot {
  type Lock = { pending: boolean; acknowledged?: (input: ChatRuntimeInput) => boolean; identity: ChatRuntimeIdentity };
  const locks = new Map<string, Lock>();
  return input => {
    validate(input);
    const identity = Object.freeze({ ...input.identity });
    const scope = () => {
      const current = getCurrent();
      if (!current) return fail('stale', 'This runtime command belongs to a replaced conversation or run.');
      validate(current);
      if (!sameScope(identity, current.identity)) return fail('stale', 'This runtime command belongs to a replaced conversation or run.');
      return current;
    };
    const available = (current: ChatRuntimeInput, feature: ChatRuntimeFeature) => {
      const capability = capabilities(current)[feature];
      if (capability.support !== 'supported') return fail('unsupported', capability.reason ?? `${feature} is ${capability.support}.`);
      if (!capability.available) fail('unavailable', capability.reason ?? `${feature} is currently unavailable.`);
    };
    const context: ChatRuntimeCommandContext = Object.freeze({ identity, assertCurrent: () => { scope(); } });
    const run = async (feature: ChatRuntimeFeature, target: string, operation: (current: ChatRuntimeInput) => void | PromiseLike<void>, acknowledged?: (current: ChatRuntimeInput) => boolean) => {
      const current = scope();
      available(current, feature);
      for (const [key, lock] of locks) if (!lock.pending && (!sameScope(lock.identity, current.identity) || lock.acknowledged?.(current))) locks.delete(key);
      const key = JSON.stringify([identity.threadId, identity.runId, identity.revision, feature, target]);
      if (locks.has(key)) fail('duplicate', 'This command is already awaiting completion or acknowledgement.');
      const lock: Lock = { pending: true, acknowledged, identity };
      locks.set(key, lock);
      try {
        await operation(current);
        lock.pending = false;
        const next = getCurrent();
        if (!acknowledged || !next || !sameScope(identity, next.identity) || acknowledged(next)) locks.delete(key);
      } catch (error) {
        locks.delete(key);
        throw error;
      }
    };
    const controller: ChatController = {
      status: input.controller.status,
      ...(input.controller.error ? { error: input.controller.error } : {}),
      send: submission => run('send', '', current => {
        if (!submission || typeof submission.text !== 'string' || !Array.isArray(submission.attachments) || (!submission.text.trim() && submission.attachments.length === 0)) fail('invalid', 'A message needs text or ready attachments.');
        for (const file of submission.attachments) if (!file || typeof file.id !== 'string' || !file.id.trim() || typeof file.name !== 'string' || !file.name.trim() || (file.status !== undefined && file.status !== 'ready')) fail('invalid', 'Only identified, ready attachments can be sent.');
        if (submission.attachments.length) {
          available(current, 'attachments');
          return current.attachments!.send({ ...submission, attachments: [...submission.attachments] }, context);
        }
        return current.controller.send(submission);
      }),
      ...(input.controller.stop ? { stop: () => run('stop', '', current => current.controller.stop!()) } : {}),
      ...(input.controller.retry ? { retry: (messageId?: string) => run('retry', messageId ?? '', current => {
        const capability = capabilities(current).retry;
        if (messageId !== undefined && (capability.support !== 'supported' || capability.target !== 'message')) fail('unsupported', 'This runtime can retry only the latest response.');
        if (messageId !== undefined && (typeof messageId !== 'string' || !messageId.trim() || !current.messages.some(message => message.id === messageId && message.actor === 'assistant'))) fail('invalid', 'The assistant retry target is unavailable.');
        return current.controller.retry!(messageId);
      }) } : {}),
      ...(input.controller.editAndResubmit ? { editAndResubmit: (edit: { messageId: string; text: string }) => run('edit', edit?.messageId ?? '', current => {
        if (typeof edit?.messageId !== 'string' || !edit.messageId.trim() || typeof edit.text !== 'string' || !edit.text.trim() || !current.messages.some(message => message.id === edit.messageId && message.actor === 'user')) fail('invalid', 'The user edit target is unavailable.');
        return current.controller.editAndResubmit!(edit);
      }) } : {}),
      ...(input.controller.respondToToolApproval ? { respondToToolApproval: (decision: Parameters<NonNullable<ChatController['respondToToolApproval']>>[0]) => {
        const pending = (current: ChatRuntimeInput) => {
          const part = tool(current, decision.messageId, decision.toolCallId, decision.approvalId);
          return part?.state === 'approval-required' && part.approval?.state === 'pending' && !part.approval.automatic;
        };
        return run('toolApproval', JSON.stringify([decision?.messageId, decision?.toolCallId, decision?.approvalId]), current => {
          if (typeof decision?.approved !== 'boolean' || !pending(current)) fail('stale', 'This tool approval is no longer pending.');
          return current.controller.respondToToolApproval!(decision);
        }, current => !pending(current));
      } } : {}),
    };
    const inputRequests: InputRequestController | undefined = input.inputRequests ? {
      respond: (id, revision, response) => {
        const pending = (current: ChatRuntimeInput) => request(current, id, revision)?.state === 'pending';
        return run('clarification', JSON.stringify(['respond', id, revision]), current => {
          if (!Number.isSafeInteger(revision) || revision < 0 || !pending(current)) fail('stale', 'This clarification is no longer pending.');
          return current.inputRequests!.respond(id, revision, response);
        }, current => !pending(current));
      },
      ...(input.inputRequests.cancel ? { cancel: (id: string) => run('clarification', JSON.stringify(['cancel', id]), current => {
        const part = request(current, id);
        if (!part || !['pending', 'submitting'].includes(part.state) || !current.inputRequests?.cancel) fail('stale', 'This clarification cannot be cancelled.');
        return current.inputRequests!.cancel!(id);
      }) } : {}),
      getCurrent: id => { const current = getCurrent(); return current && sameScope(identity, current.identity) ? request(current, id) : undefined; },
    } : undefined;
    return Object.freeze({ identity, messages: input.messages, controller: Object.freeze(controller), capabilities: capabilities(input), ...(inputRequests ? { inputRequests: Object.freeze(inputRequests) } : {}) });
  };
}

/** Cache projections and delegate subscriptions; the source remains the state owner. */
export function createChatRuntimeStore(source: ChatRuntimeSource): ChatRuntimeStore {
  if (!source || typeof source.getSnapshot !== 'function' || typeof source.subscribe !== 'function' || (source.getServerSnapshot !== undefined && typeof source.getServerSnapshot !== 'function')) fail('invalid', 'A runtime source needs snapshot and subscription functions.');
  const project = createChatRuntimeBinding(() => source.getSnapshot());
  const reader = (read: () => ChatRuntimeInput) => {
    let previous: ChatRuntimeInput | undefined;
    let snapshot: ChatRuntimeSnapshot;
    return () => {
      const input = read();
      if (input !== previous) { snapshot = project(input); previous = input; }
      return snapshot;
    };
  };
  return {
    getSnapshot: reader(() => source.getSnapshot()),
    subscribe: listener => source.subscribe(listener),
    ...(source.getServerSnapshot ? { getServerSnapshot: reader(() => source.getServerSnapshot!()) } : {}),
  };
}
