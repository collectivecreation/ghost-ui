"use client";

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useSyncExternalStore, type ReactNode } from 'react';
import { createChatRuntimeBinding, type ChatAdapter, type ChatRuntimeInput, type ChatRuntimeOptions, type ChatRuntimeSnapshot, type ChatRuntimeStore } from './chat-runtime';

const RuntimeContext = createContext<ChatRuntimeSnapshot | null>(null);
const useCommitEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** Consume native hook state directly; only committed inputs may receive commands. */
export function useChatAdapter<TBinding>(adapter: ChatAdapter<TBinding>, binding: TBinding, options: ChatRuntimeOptions): ChatRuntimeSnapshot {
  const current = useMemo(() => ({ value: undefined as ChatRuntimeInput | undefined }), [adapter]);
  const project = useMemo(() => createChatRuntimeBinding(() => current.value), [current]);
  const input = useMemo(() => adapter.getSnapshot(binding, options), [adapter, binding, options]);
  const snapshot = useMemo(() => project(input), [input, project]);
  useCommitEffect(() => {
    current.value = input;
    return () => { if (current.value === input) current.value = undefined; };
  }, [input, current]);
  return snapshot;
}

export function useChatRuntimeStore(store: ChatRuntimeStore): ChatRuntimeSnapshot {
  const subscribe = useCallback((listener: () => void) => store.subscribe(listener), [store]);
  const read = useCallback(() => store.getSnapshot(), [store]);
  const server = useMemo(() => store.getServerSnapshot ? () => store.getServerSnapshot!() : undefined, [store]);
  return useSyncExternalStore(subscribe, read, server);
}

type ChatRuntimeProviderProps = { children?: ReactNode } & (
  | { value: ChatRuntimeSnapshot; store?: never }
  | { store: ChatRuntimeStore; value?: never }
);
function StoreProvider({ store, children }: { store: ChatRuntimeStore; children?: ReactNode }) {
  const value = useChatRuntimeStore(store);
  return <RuntimeContext.Provider value={value}>{children}</RuntimeContext.Provider>;
}
/** Optional composition context. Existing views continue to accept explicit props. */
export function ChatRuntimeProvider({ value, store, children }: ChatRuntimeProviderProps) {
  if (value && store) throw new Error('ChatRuntimeProvider accepts either a snapshot or a store.');
  if (store) return <StoreProvider store={store}>{children}</StoreProvider>;
  if (!value) throw new Error('ChatRuntimeProvider needs a snapshot or a store.');
  return <RuntimeContext.Provider value={value}>{children}</RuntimeContext.Provider>;
}
export function useChatRuntime(): ChatRuntimeSnapshot {
  const value = useContext(RuntimeContext);
  if (!value) throw new Error('useChatRuntime must be inside ChatRuntimeProvider.');
  return value;
}
export type { ChatRuntimeProviderProps };
