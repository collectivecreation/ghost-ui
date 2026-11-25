import { useEffect, useRef, useState } from "react";

import { Chat, ChatContent, ChatFooter, ChatHeader } from "@/components/ui/chat";
import type { ChatMessage, ChatPart, ComposerSubmission } from "@/components/ui/chat-model";
import { Conversation, ConversationContent, ConversationItem } from "@/components/ui/conversation";
import { Message, MessageBody, MessageFooter } from "@/components/ui/message";
import { MessageParts } from "@/components/ui/message-parts";
import { Shimmer } from "@/components/ui/shimmer";
import { Table } from "@/components/ui/table";
import { useDemoSourceUrl } from "./demo-source-url";
import { ChatComposer, type ChatComposerContext } from "./chat-composer";
import { QuestionnaireChatDemo } from "./questionnaire-chat";
import { Composer, ComposerInput, ComposerSubmit, ComposerToolbar } from "@/components/ui/composer";
import { ConversationMessageView } from "./conversation";
import "../component-thumbnails.css";

function localReply(submission: ComposerSubmission, context: ChatComposerContext) {
  const model = context.model === "chatgpt-sol-6-1" ? "ChatGPT Sol 6.1" : context.model;
  const contextParts = [...context.skills, ...context.projects];
  const subject = submission.text.toLowerCase().includes("receipt") ? "the receipt" : "this receipt task";
  return contextParts.length
    ? `I’ll use ${model} to help with ${subject}. I also kept ${contextParts.join(" and ")} in the request.`
    : `I’ll use ${model} to help with ${subject}. The local support fixture has the receipt context ready.`;
}

function userMessage(id: string, submission: ComposerSubmission): ChatMessage {
  const files: ChatPart[] = submission.attachments.map((file) => ({ type: "file", ...file }));
  return { id, actor: "user", parts: [...files, { type: "text", text: submission.text }] };
}

function streamWords(text: string, onText: (text: string, done: boolean) => void) {
  const words = text.match(/\S+\s*/g) ?? [];
  let index = 0;
  let timer = 0;
  const next = () => {
    index = Math.min(words.length, index + 2);
    onText(words.slice(0, index).join(""), index === words.length);
    if (index < words.length) timer = window.setTimeout(next, 55);
  };
  next();
  return () => window.clearTimeout(timer);
}

export default function ChatDemo() {
  const [items, setItems] = useState<ChatMessage[]>([
    { id: "welcome-user", actor: "user", parts: [{ type: "text", text: "Can you check the April receipt?" }] },
    { id: "welcome-answer", actor: "assistant", parts: [{ type: "text", text: "I found the April receipt. Ask about its total or delivery." }] },
  ]);
  const run = useRef(0);
  const cancelStream = useRef<() => void>(() => {});
  useEffect(() => () => { run.current += 1; cancelStream.current(); }, []);
  return <div data-preview-wide><Chat label="Receipt support chat"><ChatHeader><h2>Receipt support</h2></ChatHeader><ChatContent><Conversation label="Receipt conversation"><ConversationContent>
    {items.map((item) => {
      return <ConversationItem key={item.id} id={item.id} message={item}><Message actor={item.actor} status={item.status}><MessageBody><MessageParts parts={item.parts} /></MessageBody></Message></ConversationItem>;
    })}
  </ConversationContent></Conversation></ChatContent><ChatFooter><ChatComposer defaultValue="Keep the receipt context in the answer." onSubmit={(submission, context) => {
    cancelStream.current();
    const currentRun = ++run.current;
    const assistantId = `assistant-${currentRun}`;
    setItems((current) => [...current.map(item => item.status === "streaming" ? { ...item, status: "stopped" as const } : item), userMessage(`user-${current.length}`, submission), { id: assistantId, actor: "assistant", status: "streaming", parts: [{ type: "text", text: "" }] }]);
    cancelStream.current = streamWords(localReply(submission, context), (text, done) => {
      if (currentRun !== run.current) return;
      setItems((current) => current.map((item) => item.id === assistantId ? { ...item, status: done ? "complete" : "streaming", parts: [{ type: "text", text }] } : item));
    });
  }} /></ChatFooter></Chat></div>;
}

export const SupportChatDemo = ChatDemo;

export function Thumbnail() {
  const [items, setItems] = useState<ChatMessage[]>([
    { id: "thumbnail-prompt", actor: "user", author: { id: "rina", name: "Rina", kind: "human" }, parts: [{ type: "text", text: "Summarize." }] },
    { id: "thumbnail-answer", actor: "assistant", author: { id: "sol", name: "Sol 6.1", kind: "agent" }, parts: [{ type: "text", text: "Three themes." }] },
  ]);
  const run = useRef(0);
  const cancelStream = useRef<() => void>(() => {});
  useEffect(() => () => { run.current += 1; cancelStream.current(); }, []);
  return (
    <Chat className="thumbnail-chat" label="Design summary chat">
      <ChatHeader className="thumbnail-chat-header">Design summary</ChatHeader>
      <ChatContent className="thumbnail-chat-content">
        <Conversation label="Design summary exchange" initialPosition="end" currentUserId="rina" participants={[{ id: "rina", kind: "human" }, { id: "sol", kind: "agent" }]}>
          <ConversationContent>{items.slice(-2).map((item) => <ConversationItem key={item.id} id={item.id} message={item}><ConversationMessageView item={item} /></ConversationItem>)}</ConversationContent>
        </Conversation>
      </ChatContent>
      <ChatFooter className="thumbnail-chat-footer">
        <Composer className="thumbnail-chat-composer" label="Ask a follow-up" initialRows={1} maxRows={1} onSubmit={({ text }) => {
          const prompt = text.trim();
          if (!prompt) return;
          cancelStream.current();
          const currentRun = ++run.current;
          const answerId = `thumbnail-answer-${currentRun}`;
          setItems((current) => [...current, { id: `thumbnail-user-${current.length}`, actor: "user", author: { id: "rina", name: "Rina", kind: "human" }, parts: [{ type: "text", text: prompt }] }, { id: answerId, actor: "assistant", author: { id: "sol", name: "Sol 6.1", kind: "agent" }, status: "streaming", parts: [{ type: "text", text: "" }] }]);
          cancelStream.current = streamWords("Start with setup.", (text, done) => {
            if (currentRun !== run.current) return;
            setItems((current) => current.map((item) => item.id === answerId ? { ...item, status: done ? "complete" : "streaming", parts: [{ type: "text", text }] } : item));
          });
        }}>
          <ComposerInput placeholder="Ask a follow-up…" />
          <ComposerToolbar><ComposerSubmit aria-label="Send follow-up" /></ComposerToolbar>
        </Composer>
      </ChatFooter>
    </Chat>
  );
}

export function AssistantStreamChatDemo() {
  const [state, setState] = useState<"ready" | "streaming" | "stopped">("ready");
  const [items, setItems] = useState<ChatMessage[]>([
    { id: "stream-user", actor: "user", parts: [{ type: "text", text: "Can you check the April receipt?" }] },
    { id: "stream-answer", actor: "assistant", parts: [{ type: "text", text: "I found it. Ask about its total or delivery." }] },
  ]);
  const timer = useRef<number | undefined>(undefined);
  const run = useRef(0);
  const reply = "I checked the April receipt. The total is $48.20. It was paid by card and is ready to share.";
  const words = reply.match(/\S+\s*/g) ?? [];

  useEffect(() => () => { run.current += 1; if (timer.current) window.clearTimeout(timer.current); }, []);

  const start = (submission: ComposerSubmission) => {
    run.current += 1;
    const currentRun = run.current;
    const responseId = `stream-answer-${currentRun}`;
    let index = 0;
    setState("streaming");
    setItems((current) => [...current, userMessage(`stream-user-${currentRun}`, submission), { id: responseId, actor: "assistant", status: "streaming", parts: [{ type: "text", text: "" }] }]);
    const next = () => {
      if (currentRun !== run.current) return;
      index = Math.min(words.length, index + 2);
      const text = words.slice(0, index).join("");
      setItems((current) => current.map((item) => item.id === responseId ? { ...item, status: index === words.length ? "complete" : "streaming", parts: [{ type: "text", text }] } : item));
      if (index < words.length) timer.current = window.setTimeout(next, 55);
      else setState("ready");
    };
    timer.current = window.setTimeout(next, 55);
  };

  const stop = () => {
    if (state !== "streaming") return;
    const responseId = `stream-answer-${run.current}`;
    run.current += 1;
    if (timer.current) window.clearTimeout(timer.current);
    setState("stopped");
    setItems((current) => current.map((item) => item.id === responseId ? { ...item, status: "stopped" } : item));
  };

  return <div data-preview-wide><Chat label="Receipt support chat"><ChatHeader><h2>Receipt support</h2></ChatHeader><ChatContent><Conversation label="Receipt conversation"><ConversationContent>
    {items.map((item) => {
      const waiting = item.actor === "assistant" && item.status === "streaming" && !item.parts.some((part) => part.type !== "source" && (part.type !== "text" || part.text.trim()));
      return <ConversationItem key={item.id} id={item.id} message={item}><Message actor={item.actor} status={item.status}><MessageBody>{waiting ? <Shimmer>Checking the receipt</Shimmer> : <MessageParts parts={item.parts} />}{item.actor === "assistant" && item.status === "streaming" ? <span className="ui-sr-only" role="status" aria-live="polite">Assistant response is in progress.</span> : null}</MessageBody>{item.status === "stopped" ? <MessageFooter><span role="status">Generation stopped.</span></MessageFooter> : null}</Message></ConversationItem>;
    })}
  </ConversationContent></Conversation></ChatContent><ChatFooter><ChatComposer defaultValue="What is the receipt total?" feedbackPlacement="conversation" status={state === "streaming" ? "streaming" : "ready"} onStop={stop} onSubmit={start} /></ChatFooter></Chat></div>;
}

export function ReadOnlyChatDemo() {
  const items: readonly ChatMessage[] = [{ id: "readonly-user", actor: "user", parts: [{ type: "text", text: "Show the receipt details." }] }, { id: "readonly-answer", actor: "assistant", parts: [{ type: "text", text: "Order R-1048 · $48.20 · paid by card." }] }];
  return <div data-preview-wide><Chat label="Receipt support chat"><ChatHeader><h2>Receipt support</h2></ChatHeader><ChatContent><Conversation label="Receipt conversation"><ConversationContent>
    {items.map((item) => {
      return <ConversationItem key={item.id} id={item.id} message={item}><Message actor={item.actor} status={item.status}><MessageBody><MessageParts parts={item.parts} /></MessageBody></Message></ConversationItem>;
    })}
  </ConversationContent></Conversation></ChatContent></Chat></div>;
}

export function ClarificationChatDemo() { return <QuestionnaireChatDemo />; }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function primitiveText(value: unknown) {
  if (typeof value === "string") return value.trim() ? value : null;
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : null;
  if (typeof value === "boolean" || typeof value === "bigint") return String(value);
  return null;
}

function fieldLabel(key: string) {
  const label = key.replace(/[-_]+/g, " ").trim();
  return label ? label.replace(/\b\w/g, (character) => character.toUpperCase()) : "Field";
}

function artifactRenderer(part: ChatPart) {
  if (part.type !== "data") return null;
  const title = typeof part.name === "string" && part.name.trim() ? part.name : "Receipt details";
  const rows = isRecord(part.data)
    ? Object.entries(part.data).flatMap(([key, value]) => {
        const text = primitiveText(value);
        return text === null ? [] : [{ key, text }];
      })
    : [];
  return <Table layout="wrap" aria-label={title}>
    <Table.Header><Table.Row><Table.Head scope="col">Detail</Table.Head><Table.Head scope="col">Value</Table.Head></Table.Row></Table.Header>
    <Table.Body>{rows.length ? rows.map(({ key, text }) => <Table.Row key={key}><Table.Head scope="row">{fieldLabel(key)}</Table.Head><Table.Cell>{text}</Table.Cell></Table.Row>) : <Table.EmptyRow colSpan={2}>Receipt details are unavailable.</Table.EmptyRow>}</Table.Body>
  </Table>;
}

export function RichResponseChatDemo() {
  const receiptUrl = useDemoSourceUrl("receipt-policy.html");
  const parts: ChatPart[] = [
    { type: "text", text: "The receipt is ready. The policy explains the delivery window." },
    ...(receiptUrl ? [{ type: "source", id: "receipt-policy", source: { id: "receipt-policy", type: "url", title: "Receipt policy", url: receiptUrl } } as ChatPart, { type: "citation-anchor", id: "receipt-anchor", sourceIds: ["receipt-policy"] } as ChatPart] : []),
    { type: "file", id: "receipt-file", name: "receipt.pdf", mediaType: "application/pdf", size: 24576, status: "ready" },
    { type: "data", id: "receipt-artifact", name: "Receipt details", data: { order: "R-1048", total: "$48.20" } },
  ];
  return <div data-preview-wide><Chat label="Receipt support chat"><ChatHeader><h2>Receipt details</h2></ChatHeader><ChatContent><Conversation label="Receipt conversation"><ConversationContent>
    {[{ id: "rich-response", actor: "assistant", parts } as ChatMessage].map((item) => {
      return <ConversationItem key={item.id} id={item.id} message={item}><Message actor={item.actor}><MessageBody><MessageParts parts={item.parts} renderers={{ data: artifactRenderer }} /></MessageBody></Message></ConversationItem>;
    })}
  </ConversationContent></Conversation></ChatContent></Chat></div>;
}

