import type { ChatController } from '@/components/ui/chat-model';
import type { ChatAdapter } from '../chat-runtime';
import { normalizeLangChainMessages, type ChatNormalizeOptions } from './normalize';
import { sdkRuntimeSnapshot, toError } from './shared';

/** Native useStream surface; submit accepts LangChain's serialized message input. */
export interface LangChainBinding {
  readonly messages: readonly unknown[];
  readonly isLoading: boolean;
  readonly isThreadLoading?: boolean;
  readonly error?: unknown;
  submit(input: { messages: { type: 'human'; id: string; content: string }[] }): void | PromiseLike<void>;
  stop(): void | PromiseLike<void>;
}
/** Keep checkpoints, branches, interrupts and custom graph state with the native stream. */
export function createLangChainAdapter(normalizeOptions: ChatNormalizeOptions = {}): ChatAdapter<LangChainBinding> {
  return {
    getSnapshot(binding, options) {
      if (typeof binding.isLoading !== 'boolean') throw new TypeError('A native LangChain loading state is required.');
      const error = toError(binding.error);
      const controller: ChatController = {
        status: error ? 'error' : binding.isThreadLoading ? 'submitting' : binding.isLoading ? 'streaming' : 'ready',
        ...(error ? { error } : {}),
        async send({ text }) { await binding.submit({ messages: [{ type: 'human', id: crypto.randomUUID(), content: text }] }); },
        async stop() { await binding.stop(); },
      };
      return sdkRuntimeSnapshot(normalizeLangChainMessages(binding.messages, normalizeOptions), controller, options, 'latest', controller.status, {
        send: !binding.isLoading && !binding.isThreadLoading,
        attachments: !binding.isLoading && !binding.isThreadLoading,
        stop: binding.isLoading,
      });
    },
  };
}
