import type { ChatController } from '@/components/ui/chat-model';
import type { ChatAdapter } from '../chat-runtime';
import { normalizeEveMessages, type ChatNormalizeOptions } from './normalize';
import { sdkRuntimeSnapshot, toError } from './shared';

/** Eve 1.0.0-rc.0 hook plus the application's activeTurn(view) observation. */
export interface EveBinding {
  readonly messages: readonly unknown[];
  readonly status: 'idle' | 'busy' | 'resuming';
  readonly error?: unknown;
  readonly canCancel: boolean;
  send(message: string): PromiseLike<unknown>;
  cancel(): PromiseLike<unknown>;
}
export function createEveAdapter(normalizeOptions: ChatNormalizeOptions = {}): ChatAdapter<EveBinding> {
  return {
    getSnapshot(binding, options) {
      if (!['idle', 'busy', 'resuming'].includes(binding.status) || typeof binding.canCancel !== 'boolean') throw new TypeError('Native Eve status and active-turn availability are required.');
      const error = toError(binding.error);
      const controller: ChatController = {
        status: error ? 'error' : binding.status === 'resuming' ? 'submitting' : binding.status === 'busy' ? 'streaming' : 'ready',
        ...(error ? { error } : {}),
        async send({ text }) { await binding.send(text); },
        async stop() { await binding.cancel(); },
      };
      return sdkRuntimeSnapshot(normalizeEveMessages(binding.messages, normalizeOptions), controller, options, 'latest', controller.status, {
        send: binding.status === 'idle', attachments: binding.status === 'idle', stop: binding.canCancel,
      });
    },
  };
}
