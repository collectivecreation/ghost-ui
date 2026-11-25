import type { ChatController, ChatMessage } from '@/components/ui/chat-model';
import { createChatRuntimeStore, type ChatRuntimeInput, type ChatRuntimeOptions, type ChatRuntimeStore } from '../chat-runtime';
import { normalizeAgUiMessages, type ChatNormalizeOptions } from './normalize';
import { sdkRuntimeSnapshot } from './shared';

/** SDK-free structural contract for the native AG-UI HttpAgent. */
export interface AgUiClient {
  readonly threadId: string;
  readonly messages: readonly unknown[];
  readonly isRunning: boolean;
  addMessage(message: { id: string; role: 'user'; content: string }): void;
  runAgent(): PromiseLike<unknown>;
  abortRun(): void;
  subscribe(subscriber: {
    onMessagesChanged?(): void;
    onStateChanged?(): void;
    onRunInitialized?(): void;
    onRunFinalized?(): void;
    onRunFailed?(input: { error: Error }): void;
    onRunErrorEvent?(input: { event: { message: string; code?: string } }): void;
  }): { unsubscribe(): void };
}
export interface AgUiRuntimeOptions<TClient extends AgUiClient = AgUiClient> extends ChatRuntimeOptions, ChatNormalizeOptions {
  /** Application-owned run configuration; tool definitions/execution remain outside Ghost. */
  run?(client: TClient): void | PromiseLike<unknown>;
}

/** Project an existing AG-UI client's state; its maintained reducer remains the only owner. */
export function createAgUiRuntime<TClient extends AgUiClient>(client: TClient, options: AgUiRuntimeOptions<TClient>): ChatRuntimeStore {
  if (!client || !Array.isArray(client.messages) || typeof client.isRunning !== 'boolean' || ['addMessage', 'runAgent', 'abortRun', 'subscribe'].some(method => typeof (client as unknown as Record<string, unknown>)[method] !== 'function')) throw new TypeError('A native AG-UI client with messages,run state and commands is required.');
  const boundThread = options.identity.threadId;
  if (client.threadId !== boundThread) throw new TypeError('AG-UI and Ghost must identify the same thread.');
  let error: Error | undefined;
  let stopped = false;
  let revision = 0;
  let observedRevision = -1;
  let previousMessages: readonly unknown[] | undefined;
  let previousRunning: boolean | undefined;
  let snapshot: ChatRuntimeInput;
  const listeners = new Set<() => void>();
  let subscription: { unsubscribe(): void } | undefined;
  const publish = () => { revision++; for (const listener of listeners) listener(); };
  const assertThread = () => { if (client.threadId !== boundThread) throw new Error('Create a new runtime and context revision when replacing an AG-UI thread.'); };
  const cancelled = (value: unknown) => stopped || (value instanceof Error && value.name === 'AbortError');
  const read = (): ChatRuntimeInput => {
    assertThread();
    if (observedRevision === revision && previousMessages === client.messages && previousRunning === client.isRunning) return snapshot;
    previousMessages = client.messages; previousRunning = client.isRunning; observedRevision = revision;
    const controller: ChatController = {
      status: error ? 'error' : client.isRunning ? 'streaming' : 'ready',
      ...(error ? { error } : {}),
      async send({ text }) {
        assertThread(); stopped = false; error = undefined;
        client.addMessage({ id: crypto.randomUUID(), role: 'user', content: text });
        publish();
        try { await (options.run ? options.run(client) : client.runAgent()); }
        catch (value) {
          if (cancelled(value)) return;
          error = value instanceof Error ? value : new Error('AG-UI run failed.'); publish(); throw value;
        }
      },
      stop() { assertThread(); stopped = true; client.abortRun(); publish(); },
    };
    const messages: readonly ChatMessage[] = normalizeAgUiMessages(client.messages, options);
    snapshot = sdkRuntimeSnapshot(messages, controller, options, 'latest', controller.status, { send: !client.isRunning, attachments: !client.isRunning, stop: client.isRunning });
    return snapshot;
  };
  const initial = read();
  return createChatRuntimeStore({
    getSnapshot: read,
    getServerSnapshot: () => initial,
    subscribe(listener) {
      const notify = () => listener();
      listeners.add(notify);
      subscription ??= client.subscribe({
        onMessagesChanged: publish,
        onStateChanged: publish,
        onRunInitialized() { error = undefined; stopped = false; publish(); },
        onRunFinalized: publish,
        onRunFailed({ error: value }) { if (!cancelled(value)) error = value; publish(); },
        onRunErrorEvent({ event }) { if (!stopped) error = new Error(event.message, { cause: event }); publish(); },
      });
      return () => { listeners.delete(notify); if (!listeners.size) { subscription?.unsubscribe(); subscription = undefined; } };
    },
  });
}
