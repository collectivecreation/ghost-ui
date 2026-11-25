import { useChat as useAiSdkChat } from "@ai-sdk/react";
import { simulateReadableStream, type ChatTransport, type UIMessage, type UIMessageChunk } from "ai";
import type { ConnectionAdapter, UIMessage as TanStackMessage } from "@tanstack/ai-client";
import { EventType, type StreamChunk } from "@tanstack/ai";
import { useChat as useTanStackChat } from "@tanstack/ai-react";

import { Chat, ChatContent, ChatFooter, ChatHeader, ChatStatus } from "@/components/ui/chat";
import { Composer, ComposerInput, ComposerSubmit, ComposerToolbar } from "@/components/ui/composer";
import { Conversation, ConversationContent, ConversationItem, type ConversationParticipant } from "@/components/ui/conversation";
import type { ChatAuthor, ComposerSubmission } from "@/components/ui/chat-model";
import { ActionConversationMessageView, messageTimestamp } from "./conversation";
import { Shimmer } from "@/components/ui/shimmer";
import { useChatAdapter } from "@/lib/chat-runtime-react";
import { createAiSdkAdapter } from "@/lib/chat-adapters/ai-sdk";
import { createTanStackAdapter } from "@/lib/chat-adapters/tanstack";

const initialExchange = [
  { id: "update-request", role: "user" as const, text: "What should I include in this week's product update?" },
  { id: "update-summary", role: "assistant" as const, text: "Lead with the shipped search improvements, then call out the one open rollout risk." },
];
const authors = {
  "update-request": { id: "pm-rina", name: "Rina", kind: "human" },
  "update-summary": { id: "agent-summary", name: "Summary agent", kind: "agent", provider: { id: "local", name: "Local demo" } },
} as const;
const metadataFor = (id: string) => ({
  author: authors[id as keyof typeof authors],
  ...(id === "update-summary" ? { sources: [{ id: "rollout-checklist", type: "document", title: "Rollout checklist", document: { name: "rollout-checklist.md", page: 2 } }] } : {}),
});
const aiSdkMessages: UIMessage[] = initialExchange.map(({ text, ...message }) => ({ ...message, metadata: metadataFor(message.id), parts: [{ type: "text", text }] }));
const tanStackMessages: TanStackMessage[] = initialExchange.map(({ text, ...message }) => ({ ...message, metadata: metadataFor(message.id), parts: [{ type: "text", content: text }] }));
const reply = "This week, we shipped faster search across the project list. The remaining risk is the staged rollout: we are checking error rates before expanding access.";
const deltas = reply.match(/\S+\s*/g) ?? [];
const chatParticipants: readonly ConversationParticipant[] = [
  { id: "pm-rina", name: "Rina", kind: "human" },
  { id: "agent-summary", name: "Summary agent", kind: "agent" },
];

// Local documentation transports emit the installed SDKs' native stream protocols.
// Replace these with your application's server transport for live model output.
const aiSdkTransport: ChatTransport<UIMessage> = {
  async sendMessages() {
    const messageId = crypto.randomUUID();
    const chunks: UIMessageChunk[] = [
      { type: "start", messageId },
      { type: "text-start", id: messageId },
      ...deltas.map((delta): UIMessageChunk => ({ type: "text-delta", id: messageId, delta })),
      { type: "text-end", id: messageId },
      { type: "finish", finishReason: "stop" },
    ];
    return simulateReadableStream({ chunks, chunkDelayInMs: 70 });
  },
  async reconnectToStream() { return null; },
};
const tanStackConnection: ConnectionAdapter = {
  async *connect(_messages, _data, signal, context): AsyncGenerator<StreamChunk> {
    const messageId = crypto.randomUUID();
    const threadId = context?.threadId ?? "weekly-update";
    const runId = context?.runId ?? crypto.randomUUID();
    yield { type: EventType.RUN_STARTED, threadId, runId };
    yield { type: EventType.TEXT_MESSAGE_START, messageId, role: "assistant" };
    for (const delta of deltas) {
      await new Promise((resolve) => setTimeout(resolve, 70));
      if (signal?.aborted) return;
      yield { type: EventType.TEXT_MESSAGE_CONTENT, messageId, delta };
    }
    yield { type: EventType.TEXT_MESSAGE_END, messageId };
    yield { type: EventType.RUN_FINISHED, threadId, runId };
  },
};

const mapAuthor = (message: { metadata?: unknown }): ChatAuthor | undefined => {
  const metadata = message.metadata;
  const candidate = metadata && typeof metadata === "object" ? (metadata as Record<string, unknown>).author : undefined;
  if (!candidate || typeof candidate !== "object") return undefined;
  const author = candidate as Record<string, unknown>;
  const provider = author.provider && typeof author.provider === "object" ? author.provider as Record<string, unknown> : undefined;
  const kind = author.kind === "human" || author.kind === "agent" ? author.kind : undefined;
  return {
    ...(typeof author.id === "string" ? { id: author.id } : {}),
    ...(typeof author.name === "string" ? { name: author.name } : {}),
    ...(kind ? { kind } : {}),
    ...(provider ? { provider: { ...(typeof provider.id === "string" ? { id: provider.id } : {}), ...(typeof provider.name === "string" ? { name: provider.name } : {}) } } : {}),
  };
};
const aiSdkAdapter = createAiSdkAdapter({ mapAuthor });
const tanStackAdapter = createTanStackAdapter({ mapAuthor });

export function AiSdkChatDemo() {
  const { messages, sendMessage, regenerate, stop, status, error } = useAiSdkChat({
    messages: aiSdkMessages,
    transport: aiSdkTransport,
  })
  const runtime = useChatAdapter(aiSdkAdapter, {
    status,
    error,
    sendMessage,
    messages,
    regenerate,
    stop,
  }, { identity: { threadId: "vercel-demo", revision: 0 } })
  const { controller } = runtime
  const normalized = runtime.messages.map((message, index, all) =>
    status === "streaming" && index === all.length - 1 && message.actor === "assistant"
      ? { ...message, status: "streaming" as const }
      : message,
  )
  const busy = controller.status === "streaming" || controller.status === "submitting";
  const lastAssistantId = [...normalized].reverse().find((message) => message.actor === "assistant")?.id;

  return <div data-preview-wide>
    <Chat label="Vercel weekly product update chat">
      <ChatHeader><h2>Weekly product update</h2></ChatHeader>
      <ChatContent><Conversation label="Weekly product update conversation" currentUserId="pm-rina" participants={chatParticipants} style={{ "--conversation-height": "calc(var(--space-16) * 4)" } as React.CSSProperties}><ConversationContent>
        {normalized.map((message) => <ConversationItem key={message.id} id={message.id} message={message}>
          <ActionConversationMessageView item={message} pendingIndicator={<Shimmer>Preparing a response</Shimmer>} actions={{
            busy,
            onRetry: message.id === lastAssistantId && controller.retry ? () => { void controller.retry?.(); } : undefined,
          }} />
        </ConversationItem>)}
      </ConversationContent></Conversation></ChatContent>
      {error ? <ChatStatus kind="error" message={error.message} /> : null}
      <ChatFooter><Composer
        label="Vercel weekly update prompt"
        defaultValue="Draft a short update with those points."
        status={controller.status}
        error={controller.error?.message}
        feedbackPlacement="conversation"
        onSubmit={async (submission: ComposerSubmission) => { await controller.send(submission) }}
        onStop={() => controller.stop?.()}
      >
        <ComposerInput placeholder="Ask about the weekly update" />
        <ComposerToolbar><ComposerSubmit aria-label={controller.status === "streaming" ? "Stop Vercel response" : controller.status === "error" ? "Retry with Vercel" : "Send with Vercel"} /></ComposerToolbar>
      </Composer></ChatFooter>
    </Chat>
  </div>
}

export function TanStackChatDemo() {
  const { messages, setMessages, sendMessage, reload, stop, status, error } = useTanStackChat({
    threadId: "tanstack-demo",
    initialMessages: tanStackMessages,
    connection: tanStackConnection,
  })
  const runtime = useChatAdapter(tanStackAdapter, {
    status,
    error,
    sendMessage,
    messages,
    setMessages,
    stop,
    reload,
  }, { identity: { threadId: "tanstack-demo", revision: 0 } })
  const { controller } = runtime
  const normalized = runtime.messages.map((message, index, all) =>
    status === "streaming" && index === all.length - 1 && message.actor === "assistant"
      ? { ...message, status: "streaming" as const }
      : message,
  )
  const busy = controller.status === "streaming" || controller.status === "submitting";
  const lastAssistantId = [...normalized].reverse().find((message) => message.actor === "assistant")?.id;

  return <div data-preview-wide>
    <Chat label="TanStack weekly product update chat">
      <ChatHeader><h2>Weekly product update</h2></ChatHeader>
      <ChatContent><Conversation label="Weekly product update conversation" currentUserId="pm-rina" participants={chatParticipants} style={{ "--conversation-height": "calc(var(--space-16) * 4)" } as React.CSSProperties}><ConversationContent>
        {normalized.map((message) => <ConversationItem key={message.id} id={message.id} message={message}>
          <ActionConversationMessageView item={message} renderTimestamp={messageTimestamp} pendingIndicator={<Shimmer>Preparing a response</Shimmer>} actions={{
            busy,
            onRetry: message.id === lastAssistantId && controller.retry ? () => { void controller.retry?.(); } : undefined,
          }} />
        </ConversationItem>)}
      </ConversationContent></Conversation></ChatContent>
      {error ? <ChatStatus kind="error" message={error.message} /> : null}
      <ChatFooter><Composer
        label="TanStack weekly update prompt"
        defaultValue="Draft a short update with those points."
        status={controller.status}
        error={controller.error?.message}
        feedbackPlacement="conversation"
        onSubmit={async (submission: ComposerSubmission) => { await controller.send(submission) }}
        onStop={() => controller.stop?.()}
      >
        <ComposerInput placeholder="Ask about the weekly update" />
        <ComposerToolbar><ComposerSubmit aria-label={controller.status === "streaming" ? "Stop TanStack response" : controller.status === "error" ? "Retry with TanStack" : "Send with TanStack"} /></ComposerToolbar>
      </Composer></ChatFooter>
    </Chat>
  </div>
}
