import type { ChatActor, ChatMessage, ChatPart, ToolPart } from '@/components/ui/chat-model';
import { isRecord, readString, mediaPart } from './shared';

type RecordValue = Record<string, unknown>;
export interface ChatNormalizeOptions {
  /** Supply stable application IDs only when the upstream record has none. */
  getId?(record: unknown): string;
  /** null deliberately omits a part; undefined uses the default mapping. */
  mapPart?(part: unknown, message: unknown): ChatPart | null | undefined;
  /** Raw reasoning is withheld unless the application explicitly classifies it. */
  classifyReasoning?(part: unknown): 'provider-summary' | 'application-summary' | 'drop';
}
const record = (value: unknown): RecordValue => isRecord(value) ? value : {};
const list = (value: unknown): readonly unknown[] => Array.isArray(value) ? value : [];
function identity(value: unknown, options: ChatNormalizeOptions, field = 'id'): string {
  const id = readString(record(value)[field]) ?? options.getId?.(value);
  if (!id?.trim()) throw new TypeError('A stable upstream or application record ID is required.');
  return id;
}
function unknown(value: unknown, type?: string): ChatPart {
  return { type: 'unknown', originalType: type ?? readString(record(value).type) ?? 'unrecognized', value };
}
function nativeMetadata(value: RecordValue) {
  const { content: _content, parts: _parts, ...native } = value;
  const nativeParts = list(value.parts ?? record(value.content).parts ?? value.content).filter(part => record(part).type !== 'reasoning' && record(part).thought !== true);
  return { native, ...(nativeParts.length ? { nativeParts } : {}) };
}
function message(id: string, actor: ChatActor, parts: readonly ChatPart[], value: RecordValue): ChatMessage {
  return { id, actor, parts, metadata: nativeMetadata(value) };
}
function part(value: unknown, parent: unknown, fallbackId: string, options: ChatNormalizeOptions): ChatPart | undefined {
  const mapped = options.mapPart?.(value, parent);
  if (mapped !== undefined) return mapped ?? undefined;
  const raw = record(value); const type = readString(raw.type);
  if (type === 'reasoning' || raw.thought === true) {
    const classification = options.classifyReasoning?.(value) ?? 'drop';
    return classification !== 'drop' && typeof raw.text === 'string' ? { type: 'reasoning-summary', id: readString(raw.id) ?? fallbackId, text: raw.text, source: classification } : undefined;
  }
  if ((type === 'text' || type === 'output_text' || type === 'input_text' || type === 'summary_text') && typeof raw.text === 'string') return { type: 'text', id: readString(raw.id) ?? fallbackId, text: raw.text };
  if (type === 'file' || type === 'image_url' || type === 'image') return mediaPart(raw, fallbackId);
  return unknown(value);
}
function content(value: unknown, parent: unknown, id: string, options: ChatNormalizeOptions): ChatPart[] {
  if (typeof value === 'string') return [{ type: 'text', id: `${id}:text`, text: value }];
  return list(value).flatMap((value, index) => { const mapped = part(value, parent, `${id}:part:${index}`, options); return mapped ? [mapped] : []; });
}
function tool(id: string, name: string, state: ToolPart['state'], input?: unknown, output?: unknown): ToolPart {
  return { type: 'tool', id, name, state, ...(input !== undefined ? { input } : {}), ...(output !== undefined ? { output } : {}) };
}
/** Replace repeated item IDs without moving their first position. No transcript state is retained. */
export function replaceChatRecordsById<T>(records: readonly T[], getId: (record: T) => string): readonly T[] {
  const entries = new Map<string, T>();
  for (const value of records) { const id = getId(value); if (!id?.trim()) throw new TypeError('A stable record ID is required.'); entries.set(id, value); }
  return [...entries.values()];
}

/** Serialized LangChain messages from useStream or LangGraph SDK state. */
export function normalizeLangChainMessages(values: readonly unknown[], options: ChatNormalizeOptions = {}): readonly ChatMessage[] {
  const messages = new Map<string, ChatMessage>();
  for (const value of values) {
    const original = record(value);
    const kind = typeof original.getType === 'function' ? original.getType.call(value) : original.type;
    const raw: RecordValue = { ...original, type: kind }; const id = identity(value, options);
    if (raw.type === 'remove') { if (id === '__remove_all__') messages.clear(); else messages.delete(id); continue; }
    const actor: ChatActor = raw.type === 'human' ? 'user' : raw.type === 'system' ? 'system' : 'assistant';
    const parts = content(raw.content, value, id, options);
    if (raw.type === 'tool') {
      const callId = readString(raw.tool_call_id);
      messages.set(id, message(id, actor, [callId ? tool(callId, readString(raw.name) ?? 'Tool', raw.status === 'error' ? 'error' : 'output-ready', undefined, raw.content) : unknown(value, 'tool-result-without-id')], raw));
      continue;
    }
    for (const call of list(raw.tool_calls)) {
      const data = record(call); const callId = readString(data.id);
      parts.push(callId ? tool(callId, readString(data.name) ?? 'Tool', 'input-ready', data.args) : unknown(call, 'tool-call-without-id'));
    }
    for (const invalid of list(raw.invalid_tool_calls)) parts.push(unknown(invalid, 'invalid-tool-call'));
    if (!['human', 'ai', 'system', 'function'].includes(String(raw.type))) parts.push(unknown(value, 'langchain-message'));
    messages.set(id, message(id, actor, parts, raw));
  }
  return [...messages.values()];
}

/** Snapshot messages owned and reconstructed by @ag-ui/client. */
export function normalizeAgUiMessages(values: readonly unknown[], options: ChatNormalizeOptions = {}): readonly ChatMessage[] {
  return replaceChatRecordsById(values, value => identity(value, options)).map(value => {
    const raw = record(value); const id = identity(value, options);
    const actor: ChatActor = raw.role === 'user' ? 'user' : raw.role === 'system' || raw.role === 'developer' ? 'system' : 'assistant';
    if (raw.role === 'tool') {
      const callId = readString(raw.toolCallId);
      return message(id, actor, [callId ? tool(callId, readString(raw.name) ?? 'Tool', 'output-ready', undefined, raw.content) : unknown(value, 'tool-result-without-id')], raw);
    }
    const parts = content(raw.content, value, id, options);
    for (const call of list(raw.toolCalls)) {
      const data = record(call); const fn = record(data.function); const callId = readString(data.id);
      parts.push(callId ? tool(callId, readString(fn.name) ?? 'Tool', 'input-ready', fn.arguments) : unknown(call, 'tool-call-without-id'));
    }
    return message(id, actor, parts, raw);
  });
}

/** OpenRouter items are replacement snapshots, never text deltas. */
export function normalizeOpenRouterItems(values: readonly unknown[], options: ChatNormalizeOptions = {}): readonly ChatMessage[] {
  return replaceChatRecordsById(values, value => identity(value, options)).map(value => {
    const raw = record(value); const id = identity(value, options); const callId = readString(raw.callId) ?? readString(raw.call_id);
    let parts: ChatPart[];
    if (raw.type === 'message') parts = content(raw.content, value, id, options);
    else if (raw.type === 'function_call') parts = [callId ? tool(callId, readString(raw.name) ?? 'Tool', raw.status === 'in_progress' ? 'input-streaming' : 'input-ready', raw.arguments) : unknown(value, 'tool-call-without-id')];
    else if (raw.type === 'function_call_output') parts = [callId ? tool(callId, readString(raw.name) ?? 'Tool', raw.isError === true || raw.is_error === true ? 'error' : 'output-ready', undefined, raw.output) : unknown(value, 'tool-result-without-id')];
    else if (raw.type === 'reasoning') parts = list(raw.summary).flatMap((summary, index) => {
      const classified = options.classifyReasoning?.(summary) ?? 'drop'; const text = record(summary).text;
      return classified !== 'drop' && typeof text === 'string' ? [{ type: 'reasoning-summary' as const, id: `${id}:summary:${index}`, text, source: classified }] : [];
    });
    else parts = [unknown(value)];
    return message(id, raw.role === 'user' ? 'user' : raw.role === 'system' ? 'system' : 'assistant', parts, raw);
  });
}

/** OpenCode SDK session.messages records; the SDK/application owns its event subscription. */
export function normalizeOpenCodeMessages(values: readonly unknown[], options: ChatNormalizeOptions = {}): readonly ChatMessage[] {
  return replaceChatRecordsById(values, value => identity(record(value).info, options)).map(value => {
    const raw = record(value); const info = record(raw.info); const id = identity(info, options);
    const parts = list(raw.parts).flatMap((value, index) => {
      const data = record(value); const mapped = options.mapPart?.(value, raw);
      if (mapped !== undefined) return mapped ? [mapped] : [];
      if (data.type === 'tool') {
        const state = record(data.state); const callId = readString(data.callID);
        const status = { pending: 'input-ready', running: 'running', completed: 'output-ready', error: 'error' }[String(state.status)] as ToolPart['state'] | undefined;
        if (!callId || !status) return [unknown(value)];
        return [{ ...tool(callId, readString(data.tool) ?? 'Tool', status, state.input, state.output), ...(typeof state.error === 'string' ? { error: state.error } : {}) }];
      }
      const mappedPart = part(value, raw, `${id}:part:${index}`, { ...options, mapPart: undefined });
      return mappedPart ? [mappedPart] : [];
    });
    return { ...message(id, info.role === 'user' ? 'user' : 'assistant', parts, info), ...(info.error ? { status: 'error' as const } : {}) };
  });
}

/** Eve's hook already projects the authoritative event log; reuse that projection. */
export function normalizeEveMessages(values: readonly unknown[], options: ChatNormalizeOptions = {}): readonly ChatMessage[] {
  return replaceChatRecordsById(values, value => identity(value, options)).map(value => {
    const raw = record(value); const id = identity(value, options);
    const parts = list(raw.parts).flatMap((value, index) => {
      const data = record(value); const mapped = options.mapPart?.(value, raw);
      if (mapped !== undefined) return mapped ? [mapped] : [];
      if (data.type === 'tool') {
        const callId = readString(data.callId);
        const state = { streaming: 'input-streaming', requested: 'input-ready', approval: 'input-ready', blocked: 'input-ready', running: 'running', completed: 'output-ready', failed: 'error', rejected: 'cancelled', cancelled: 'cancelled' }[String(data.state)] as ToolPart['state'] | undefined;
        if (!callId || !state) return [unknown(value)];
        const result: ChatPart[] = [tool(callId, readString(data.name) ?? 'Tool', state, data.input ?? data.inputText, data.output)];
        if (data.interaction) result.push({ type: 'data', id: `${callId}:interaction`, name: 'eve-interaction', data: data.interaction });
        return result;
      }
      if (data.type === 'interaction') return [{ type: 'data' as const, id: readString(data.id) ?? `${id}:interaction:${index}`, name: 'eve-interaction', data: value }];
      const mappedPart = part(value, raw, `${id}:part:${index}`, { ...options, mapPart: undefined });
      return mappedPart ? [mappedPart] : [];
    });
    const state = record(raw.metadata).status;
    return { ...message(id, raw.role === 'user' ? 'user' : 'assistant', parts, raw), ...(state === 'streaming' ? { status: 'streaming' as const } : state === 'failed' ? { status: 'error' as const } : {}) };
  });
}

/** SDK v1 protobuf and JSON representations preserve task/context metadata. */
export function normalizeA2aMessages(values: readonly unknown[], options: ChatNormalizeOptions = {}): readonly ChatMessage[] {
  return replaceChatRecordsById(values, value => identity(value, options, 'messageId')).map(value => {
    const raw = record(value); const id = identity(value, options, 'messageId');
    const parts = list(raw.parts).map((value, index) => {
      const mapped = options.mapPart?.(value, raw); if (mapped !== undefined) return mapped;
      const data = record(value); const payload = record(data.content); const kind = payload.$case;
      if (kind === 'text' && typeof payload.value === 'string') return { type: 'text' as const, id: `${id}:part:${index}`, text: payload.value };
      if (typeof data.text === 'string') return { type: 'text' as const, id: `${id}:part:${index}`, text: data.text };
      if (kind === 'data' || data.data !== undefined) return { type: 'data' as const, id: `${id}:part:${index}`, name: 'a2a-data', data: kind === 'data' ? payload.value : data.data };
      return unknown(value, 'a2a-part');
    }).filter((value): value is ChatPart => value !== null);
    return message(id, raw.role === 1 || raw.role === 'ROLE_USER' || raw.role === 'user' ? 'user' : 'assistant', parts, raw);
  });
}

/** Google ADK event snapshots. Partial previews are replaced by the authoritative event. */
export function normalizeAdkEvents(values: readonly unknown[], options: ChatNormalizeOptions = {}): readonly ChatMessage[] {
  const output = new Map<string, ChatMessage>();
  const previews = new Map<string, string>();
  for (const value of replaceChatRecordsById(values, value => identity(value, options))) {
    const raw = record(value); const id = identity(value, options);
    const invocation = readString(raw.invocationId ?? raw.invocation_id);
    const scope = invocation && readString(raw.author) ? JSON.stringify([invocation, raw.author, raw.branch]) : id;
    const previewId = previews.get(scope);
    if (!raw.partial && previewId) { output.delete(previewId); previews.delete(scope); }
    const body = record(raw.content);
    const parts = list(body.parts).flatMap((value, index) => {
      const mapped = options.mapPart?.(value, raw); if (mapped !== undefined) return mapped ? [mapped] : [];
      const data = record(value); const call = record(data.functionCall ?? data.function_call); const response = record(data.functionResponse ?? data.function_response);
      if (data.functionCall || data.function_call) return [readString(call.id) ? tool(String(call.id), readString(call.name) ?? 'Tool', 'input-ready', call.args) : unknown(value, 'function-call-without-id')];
      if (data.functionResponse || data.function_response) return [readString(response.id) ? tool(String(response.id), readString(response.name) ?? 'Tool', 'output-ready', undefined, response.response) : unknown(value, 'function-response-without-id')];
      const mappedPart = part(typeof data.text === 'string' ? { ...data, type: 'text' } : value, raw, `${id}:part:${index}`, { ...options, mapPart: undefined });
      return mappedPart ? [mappedPart] : [];
    });
    const actions = raw.actions;
    if (actions && Object.keys(record(actions)).length) parts.push({ type: 'data', id: `${id}:actions`, name: 'adk-actions', data: actions });
    if (raw.groundingMetadata || raw.grounding_metadata) parts.push({ type: 'data', id: `${id}:grounding`, name: 'adk-grounding', data: raw.groundingMetadata ?? raw.grounding_metadata });
    const errorCode = readString(raw.errorCode ?? raw.error_code);
    const error = readString(raw.errorMessage ?? raw.error_message) ?? (errorCode ? `ADK error: ${errorCode}` : undefined);
    if (error) parts.push({ type: 'error', id: `${id}:error`, message: error });
    if (raw.partial && previewId) {
      const previous = output.get(previewId)!;
      const merged = [...previous.parts];
      for (const next of parts) {
        const last = merged.at(-1);
        if (last?.type === 'text' && next.type === 'text') merged[merged.length - 1] = { ...last, text: last.text + next.text };
        else merged.push(next);
      }
      output.set(previewId, { ...previous, parts: merged, metadata: { ...previous.metadata, nativeEvents: [...list(previous.metadata?.nativeEvents), value] } });
    } else {
      if (raw.partial) previews.set(scope, id);
      output.set(id, { ...message(id, raw.author === 'user' || body.role === 'user' ? 'user' : 'assistant', parts, raw), ...(readString(raw.author) ? { author: { name: String(raw.author), kind: raw.author === 'user' ? 'human' : 'agent' } as const } : {}), ...(error ? { status: 'error' as const } : raw.partial ? { status: 'streaming' as const } : {}) });
    }
  }
  return [...output.values()];
}

/** Buffered Managed Agents facts are authoritative; replay and live tails use this same projection. */
export function normalizeManagedAgentEvents(values: readonly unknown[], options: ChatNormalizeOptions = {}): readonly ChatMessage[] {
  const events = replaceChatRecordsById(values, value => identity(value, options));
  const output = new Map<string, ChatMessage>();
  const tools = new Map<string, { messageId: string; part: ToolPart; kind: string }>();
  const updateTool = (id: string, update: (value: ToolPart) => ToolPart, fact?: unknown) => {
    const current = tools.get(id); if (!current) return false;
    const next = update(current.part); current.part = next;
    const owner = output.get(current.messageId)!;
    output.set(owner.id, { ...owner, parts: owner.parts.map(part => part.type === 'tool' && part.id === id ? next : part), metadata: { ...owner.metadata, nativeEvents: [...list(owner.metadata?.nativeEvents), ...(fact ? [fact] : [])] } });
    return true;
  };
  for (const value of events) {
    const raw = record(value); const id = identity(value, options); const type = String(raw.type);
    if (type === 'agent.message' || type === 'user.message') {
      output.set(id, message(id, type === 'user.message' ? 'user' : 'assistant', content(raw.content, raw, id, options), raw)); continue;
    }
    if (['agent.tool_use', 'agent.mcp_tool_use', 'agent.custom_tool_use'].includes(type)) {
      const permission = type === 'agent.custom_tool_use' ? undefined : raw.evaluated_permission;
      const data = tool(id, readString(raw.name) ?? 'Tool', permission === 'deny' ? 'cancelled' : permission === 'ask' ? 'approval-required' : 'input-ready', raw.input);
      if (permission === 'ask') data.approval = { id, state: 'pending' };
      tools.set(id, { messageId: id, part: data, kind: type }); output.set(id, message(id, 'assistant', [data], raw)); continue;
    }
    if (type === 'session.status_idle' && record(raw.stop_reason).type === 'requires_action') {
      let unmatched = false;
      for (const blocked of list(record(raw.stop_reason).event_ids)) {
        if (typeof blocked !== 'string') continue;
        if (!tools.has(blocked)) { unmatched = true; continue; }
        if (tools.get(blocked)?.kind === 'agent.custom_tool_use') {
          const owner = output.get(blocked)!;
          output.set(blocked, { ...owner, parts: [...owner.parts, { type: 'data', id: `${blocked}:result-request`, name: 'managed-client-tool-request', data: value }] });
        } else updateTool(blocked, current => ({ ...current, state: 'approval-required', approval: { id: blocked, state: 'pending' } }), value);
      }
      if (unmatched) output.set(id, message(id, 'assistant', [{ type: 'data', id, name: 'managed-agent-event', data: value }], raw));
    } else if (type === 'user.tool_confirmation') {
      if (!updateTool(String(raw.tool_use_id), current => ({ ...current, state: raw.result === 'deny' ? 'cancelled' : 'approval-resolved', approval: { id: current.id, state: raw.result === 'deny' ? 'denied' : 'approved' } }), value)) output.set(id, message(id, 'assistant', [unknown(value, 'unmatched-tool-confirmation')], raw));
    } else if (['agent.tool_result', 'agent.mcp_tool_result', 'user.custom_tool_result'].includes(type)) {
      if (!updateTool(String(raw.tool_use_id ?? raw.mcp_tool_use_id ?? raw.custom_tool_use_id), current => ({ ...current, state: raw.is_error ? 'error' : 'output-ready', output: raw.content }), value)) output.set(id, message(id, 'assistant', [unknown(value, 'unmatched-tool-result')], raw));
    } else if (type === 'agent.thinking') {
      output.set(id, message(id, 'assistant', [{ type: 'data', id, name: 'agent-progress', data: { thinking: true } }], raw));
    } else if (type === 'event_start' || type === 'event_delta') {
      // Previews are optional and can be dropped by the server; buffered facts remain authoritative.
      const targetId = readString(raw.event_id) ?? readString(record(raw.event).id);
      if (targetId && events.some(event => record(event).id === targetId && record(event).type === 'agent.message')) continue;
      output.set(id, message(id, 'assistant', [{ type: 'data', id, name: 'managed-agent-preview', data: value }], raw));
    } else {
      output.set(id, message(id, 'assistant', [{ type: 'data', id, name: 'managed-agent-event', data: value }], raw));
    }
  }
  return [...output.values()];
}

/** Messages assembled by assistant-stream's maintained accumulators, including legacy data streams. */
export function normalizeAssistantStreamMessage(id: string, value: unknown, options: ChatNormalizeOptions = {}): ChatMessage {
  if (!id?.trim()) throw new TypeError('An application-owned assistant message ID is required.');
  const raw = record(value);
  const parts = list(raw.content).flatMap((value, index) => {
    const mapped = options.mapPart?.(value, raw); if (mapped !== undefined) return mapped ? [mapped] : [];
    const data = record(value);
    if (data.type === 'tool-call') {
      const callId = readString(data.toolCallId);
      if (!callId) return [unknown(value, 'tool-call-without-id')];
      const complete = data.state === 'result' && data.isPreliminary !== true;
      const result: ChatPart[] = [tool(callId, readString(data.toolName) ?? 'Tool', complete ? data.isError ? 'error' : 'output-ready' : data.state === 'partial-call' ? 'input-streaming' : 'input-ready', data.args, complete ? data.result : undefined)];
      if (data.isPreliminary === true) result.push({ type: 'data', id: `${callId}:preliminary`, name: 'preliminary-tool-result', data: data.result });
      return result;
    }
    if (data.type === 'data') return [{ type: 'data' as const, id: `${id}:part:${index}`, name: readString(data.name) ?? 'stream-data', data: data.data }];
    const mappedPart = part(value, raw, `${id}:part:${index}`, { ...options, mapPart: undefined });
    return mappedPart ? [mappedPart] : [];
  });
  const status = record(raw.status);
  return { ...message(id, 'assistant', parts, raw), ...(status.type === 'running' ? { status: 'streaming' as const } : status.type === 'incomplete' ? { status: status.reason === 'cancelled' ? 'stopped' as const : 'error' as const } : status.type === 'complete' && status.reason !== 'unknown' ? { status: 'complete' as const } : {}) };
}

/** A2A task status/artifacts stay explicit; input/auth requirements are not tool approvals. */
export function normalizeA2aTask(value: unknown, options: ChatNormalizeOptions = {}): readonly ChatMessage[] {
  const task = record(value); const id = identity(value, options); const status = record(task.status);
  const messages = [...normalizeA2aMessages([...list(task.history), ...(status.message ? [status.message] : [])], options)];
  const taskPart: ChatPart = { type: 'data', id: `a2a-task:${id}`, name: 'a2a-task', data: { id, contextId: task.contextId, status: task.status, artifacts: task.artifacts, metadata: task.metadata } };
  const last = messages.at(-1);
  if (last?.actor === 'assistant') messages[messages.length - 1] = { ...last, parts: [...last.parts, taskPart] };
  else messages.push({ id: `a2a-task:${id}`, actor: 'assistant', parts: [taskPart], metadata: { nativeTask: task } });
  return messages;
}
