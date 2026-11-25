import type { ChatMessage } from "./chat-model";

export type ConversationGroupPosition = "single" | "first" | "middle" | "last";

export interface ConversationGroupItem {
  id: string;
  message?: ChatMessage;
}

export interface ConversationGroupingOptions {
  groupWindowMs: number;
  getGroupKey?: (message: ChatMessage) => string | null;
}

function authorIdentity(message: ChatMessage): string | null {
  if (message.author?.id) return `id:${message.author.id}`;
  return null;
}

function timestamp(value: Date | string | undefined): number | null {
  if (value === undefined) return null;
  const result = value instanceof Date ? value.getTime() : Date.parse(value);
  return Number.isFinite(result) ? result : null;
}

function canGroup(
  previous: ChatMessage | undefined,
  current: ChatMessage | undefined,
  options: ConversationGroupingOptions,
): boolean {
  if (!previous || !current || previous.actor !== current.actor) return false;

  if (options.getGroupKey) {
    const previousKey = options.getGroupKey(previous);
    const currentKey = options.getGroupKey(current);
    if (previousKey === null || currentKey === null || previousKey !== currentKey) return false;
  } else {
    const previousIdentity = authorIdentity(previous);
    const currentIdentity = authorIdentity(current);
    if (!previousIdentity || !currentIdentity || previousIdentity !== currentIdentity) return false;
  }

  const previousTime = timestamp(previous.createdAt);
  const currentTime = timestamp(current.createdAt);
  if (previousTime !== null && currentTime !== null) {
    if (!Number.isFinite(options.groupWindowMs) || options.groupWindowMs < 0) return false;
    if (Math.abs(currentTime - previousTime) > options.groupWindowMs) return false;
  }

  return true;
}

/** Derives positions only for contiguous message-bearing conversation items. */
export function deriveConversationGroups(
  items: readonly ConversationGroupItem[],
  options: ConversationGroupingOptions,
): ReadonlyMap<string, ConversationGroupPosition> {
  const positions = new Map<string, ConversationGroupPosition>();
  let run: ConversationGroupItem[] = [];

  const flush = () => {
    if (run.length === 1) positions.set(run[0].id, "single");
    else if (run.length > 1) {
      run.forEach((item, index) => {
        positions.set(item.id, index === 0 ? "first" : index === run.length - 1 ? "last" : "middle");
      });
    }
    run = [];
  };

  for (const item of items) {
    if (!item.message || !canGroup(run.at(-1)?.message, item.message, options)) {
      flush();
    }
    if (item.message) run.push(item);
    else flush();
  }
  flush();
  return positions;
}

export function conversationMessageIdentity(message: ChatMessage): string {
  return `${message.actor}:${authorIdentity(message) ?? "unknown"}`;
}
