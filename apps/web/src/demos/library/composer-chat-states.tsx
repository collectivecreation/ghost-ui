import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Chat, ChatContent, ChatFooter } from "@/components/ui/chat";
import { Conversation, ConversationContent, ConversationItem } from "@/components/ui/conversation";
import type { ChatMessage, ComposerSubmission } from "@/components/ui/chat-model";
import { Message, MessageBody, MessageFooter } from "@/components/ui/message";
import { MessageParts } from "@/components/ui/message-parts";
import { ChatComposer } from "./chat-composer";

type Mode = "failed" | "sending" | "generating";
const request = "Check whether this receipt matches the original order.";

/** Local transport fixture. Message actors and acknowledgements remain real. */
export function ComposerChatStateDemo({ mode }: { mode: Mode }) {
  const [messages, setMessages] = useState<ChatMessage[]>(mode === "failed" ? [
    { id: "failed-request", actor: "user", status: "error", parts: [{ type: "text", text: request }] },
  ] : mode === "generating" ? [
    { id: "request", actor: "user", status: "complete", parts: [{ type: "text", text: request }] },
    { id: "response", actor: "assistant", status: "streaming", parts: [{ type: "text", text: "I found the receipt. I’m checking the delivery details…" }] },
  ] : []);
  const [failure, setFailure] = useState(mode === "failed");
  const [generating, setGenerating] = useState(mode === "generating");
  const chat = useRef<HTMLDivElement>(null);
  const restoreComposerFocus = useRef(false);
  const mounted = useRef(true);
  const sequence = useRef(0);
  const attempts = useRef(new Map<string, number>());
  const generationAttempt = useRef(0);
  const generationTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const timers = useRef(new Map<ReturnType<typeof setTimeout>, () => void>());

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      attempts.current.clear();
      for (const [timer, resolve] of timers.current) { clearTimeout(timer); resolve(); }
      timers.current.clear();
    };
  }, []);

  useEffect(() => {
    if (mode !== "generating") return;
    const attempt = ++generationAttempt.current;
    const append = (text: string) => {
      if (!mounted.current || generationAttempt.current !== attempt) return;
      setMessages((current) => current.map((message) => message.id === "response" ? { ...message, parts: [...message.parts, { type: "text", text }] } : message));
    };
    let started = false;
    const start = () => {
      if (started || !mounted.current || generationAttempt.current !== attempt) return;
      started = true;
      generationTimers.current = [
        setTimeout(() => append(" The item total matches the order."), 1500),
        setTimeout(() => append(" The delivery date needs one more check."), 3000),
        setTimeout(() => {
          if (!mounted.current || generationAttempt.current !== attempt) return;
          setGenerating(false);
          setMessages((current) => current.map((message) => message.id === "response" ? { ...message, status: "complete" } : message));
        }, 45000),
      ];
    };
    // A documentation reader can reach this specimen long after page mount.
    // Start its real local stream only when the conversation enters the viewport.
    const observer = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) { start(); observer?.disconnect(); }
    });
    if (observer && chat.current) observer.observe(chat.current);
    else start();
    return () => {
      observer?.disconnect();
      generationAttempt.current++;
      generationTimers.current.forEach(clearTimeout);
      generationTimers.current = [];
    };
  }, [mode]);

  useEffect(() => {
    if (!failure && restoreComposerFocus.current) {
      restoreComposerFocus.current = false;
      // Restore focus only when the disappearing Retry action owned focus.
      if (document.activeElement === document.body) chat.current?.querySelector("textarea")?.focus();
    }
  }, [failure]);

  const wait = () => new Promise<void>((resolve) => {
    const timer = setTimeout(() => { timers.current.delete(timer); resolve(); }, 650);
    timers.current.set(timer, resolve);
  });

  const retry = async (id: string) => {
    if (attempts.current.has(id)) return;
    const retryOwnedFocus = !!chat.current?.querySelector('[data-message-id="failed-request"] [data-slot="message-footer"]')?.contains(document.activeElement);
    const attempt = ++sequence.current;
    attempts.current.set(id, attempt);
    setMessages((current) => current.map((message) => message.id === id ? { ...message, status: "queued" } : message));
    await wait();
    if (!mounted.current || attempts.current.get(id) !== attempt) return;
    attempts.current.delete(id);
    restoreComposerFocus.current = retryOwnedFocus && (document.activeElement === document.body || !!chat.current?.querySelector('[data-message-id="failed-request"] [data-slot="message-footer"]')?.contains(document.activeElement));
    setFailure(false);
    setMessages((current) => [
      ...current.map((message) => message.id === id ? { ...message, status: "complete" as const } : message),
      { id: `response-${attempt}`, actor: "assistant", status: "complete", parts: [{ type: "text", text: "The receipt total matches the order. The delivery date is one day later than requested." }] },
    ]);
  };

  const submit = async (submission: ComposerSubmission) => {
    const id = `request-${++sequence.current}`;
    setMessages((current) => [...current, { id, actor: "user", status: "queued", parts: [
      ...submission.attachments.map((file) => ({ ...file, type: "file" as const })),
      { type: "text", text: submission.text },
    ] }]);
    await wait();
    if (!mounted.current) return;
    setMessages((current) => [...current.map((message) => message.id === id ? { ...message, status: "complete" as const } : message),
      { id: `${id}-response`, actor: "assistant", status: "complete", parts: [{ type: "text", text: "The request has been received. I can help compare the receipt details." }] },
    ]);
  };

  const stop = () => {
    generationAttempt.current++;
    generationTimers.current.forEach(clearTimeout);
    generationTimers.current = [];
    setGenerating(false);
    setMessages((current) => current.map((message) => message.id === "response" ? { ...message, status: "stopped" } : message));
  };

  return <div data-preview-wide style={{ width: "100%", maxInlineSize: 480 }}>
    <Chat ref={chat} label="Receipt review">
      <ChatContent>
        <Conversation><ConversationContent>
          {messages.map((message) => <ConversationItem key={message.id} id={message.id} message={message} anchor={message.actor === "user"}><Message actor={message.actor} status={message.status} data-message-id={message.id}>
            <MessageBody><MessageParts parts={message.parts} /></MessageBody>
            {message.id === "failed-request" && (message.status === "error" || message.status === "queued") ? <MessageFooter>
              <Button type="button" variant="ghost" size="sm" loading={message.status === "queued"} disabled={message.status === "queued"} onClick={() => void retry(message.id)}>Retry</Button>
            </MessageFooter> : null}
            {message.status === "queued" && message.id !== "failed-request" ? <MessageFooter><span role="status">Sending…</span></MessageFooter> : null}
            {message.status === "streaming" && <span className="ui-sr-only" role="status">Assistant response is in progress.</span>}
          </Message></ConversationItem>)}
          {failure ? <ConversationItem id="failed-request-notice"><Message actor="system" status="error"><MessageBody><span role="status" aria-live="polite">The message could not be sent.</span></MessageBody></Message></ConversationItem> : null}
        </ConversationContent></Conversation>
      </ChatContent>
      <ChatFooter><ChatComposer feedbackPlacement="conversation" defaultValue={mode === "sending" ? request : ""} status={generating ? "streaming" : "ready"} onStop={stop} onSubmit={submit} /></ChatFooter>
    </Chat>
  </div>;
}
