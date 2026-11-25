import { useEffect, useRef, useState } from "react";

import type { ChatMessage, ChatPart, QuestionnaireResponse } from "@/components/ui/chat-model";
import { Button } from "@/components/ui/button";
import { Conversation, ConversationContent, ConversationItem } from "@/components/ui/conversation";
import { Chat, ChatContent, ChatFooter } from "@/components/ui/chat";
import { Message, MessageBody } from "@/components/ui/message";
import { Questionnaire, QuestionnaireRecord } from "@/components/ui/questionnaire";
import { ChatComposer } from "./chat-composer";
import { designQuestions } from "./questionnaire-fixture";

export { designQuestions };

type Mode = "advisory" | "required";
type QuestionnaireStatus = "editing" | "submitted" | "cancelled";

function message(id: string, actor: ChatMessage["actor"], text: string): ChatMessage {
  return { id, actor, parts: [{ type: "text", text }] };
}

export interface QuestionnaireChatDemoProps {
  mode?: Mode;
  controlledAck?: boolean;
  failFirst?: boolean;
}

export function QuestionnaireChatDemo({ mode = "required", controlledAck = false, failFirst = false }: QuestionnaireChatDemoProps = {}) {
  const required = mode === "required";
  const [active, setActive] = useState(true);
  const [requestId, setRequestId] = useState(1);
  const [response, setResponse] = useState<QuestionnaireResponse>();
  const [draft, setDraft] = useState("Start with a UX audit and keep our current design system.");
  const [messages, setMessages] = useState<ChatMessage[]>([
    message("design-request", "assistant", required
      ? "I can tailor the product design. Answer three quick questions first."
      : "I can tailor the product design. The questions are optional; send a message whenever you’re ready."),
  ]);
  const [attempts, setAttempts] = useState(0);
  const [ackStatus, setAckStatus] = useState<QuestionnaireStatus>("editing");
  const composerFormRef = useRef<HTMLFormElement>(null);
  const dockRef = useRef<HTMLDivElement>(null);
  const shouldRestoreFocus = useRef(false);
  const submissionLock = useRef(false);
  const mounted = useRef(true);
  const requestIdentity = useRef(1);
  const messageIdentity = useRef(0);
  const replyIdentity = useRef(0);
  const replyTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; requestIdentity.current += 1; replyIdentity.current += 1; submissionLock.current = false; if (replyTimer.current !== undefined) window.clearTimeout(replyTimer.current); };
  }, []);

  useEffect(() => {
    if (active || !required || !shouldRestoreFocus.current) return;
    shouldRestoreFocus.current = false;
    composerFormRef.current?.querySelector<HTMLTextAreaElement>("textarea")?.focus();
  }, [active, required]);

  useEffect(() => {
    if (!controlledAck || !required || !active || ackStatus !== "submitted" || !response) return;
    const request = requestIdentity.current;
    setMessages((current) => current.some((item) => item.id === `answer-${request}`) ? current : [...current, {
      id: `answer-${request}`,
      actor: "user",
      parts: [{ type: "text", text: "Here are my design choices." }, { type: "data", id: `design-record-${request}`, name: "QuestionnaireRecord", data: response }],
    }]);
    setActive(false);
  }, [ackStatus, active, controlledAck, required, response]);

  const captureDockFocus = () => {
    shouldRestoreFocus.current = Boolean(dockRef.current?.contains(document.activeElement));
  };

  const accept = async (next: QuestionnaireResponse) => {
    if (submissionLock.current) return;
    submissionLock.current = true;
    const request = requestIdentity.current;
    const count = attempts;
    setAttempts((value) => value + 1);
    if (failFirst && count === 0) {
      submissionLock.current = false;
      throw new Error("The answer could not be saved. Try again.");
    }
    await Promise.resolve();
    if (!mounted.current || request !== requestIdentity.current) return;
    captureDockFocus();
    setResponse(next);
    setAckStatus("submitted");
    if (controlledAck) return;
    setActive(false);
    if (required) {
      setMessages((current) => current.some((item) => item.id === `answer-${request}`) ? current : [...current, {
        id: `answer-${request}`,
        actor: "user",
        parts: [{ type: "text", text: "Here are my design choices." }, { type: "data", id: `design-record-${request}`, name: "QuestionnaireRecord", data: next }],
      }]);
    }
  };

  const cancel = () => {
    captureDockFocus();
    requestIdentity.current += 1;
    submissionLock.current = false;
    setRequestId(requestIdentity.current);
    setAckStatus("cancelled");
    setActive(false);
  };

  const submitMessage = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    const id = ++messageIdentity.current;
    const followup = active
      ? "The clarification stays open. I can use your message while it is pending."
      : ackStatus === "cancelled"
        ? "The questionnaire was cancelled. I can use your message."
        : required
          ? "Thanks for answering. I’ll use those choices with your message."
          : "Thanks for sharing those optional details. I’ll use them with your message.";
    if (replyTimer.current !== undefined) window.clearTimeout(replyTimer.current);
    const currentReply = ++replyIdentity.current;
    setMessages((current) => [...current, message(`user-${id}`, "user", clean), { id: `assistant-${id}`, actor: "assistant", status: "streaming", parts: [{ type: "text", text: "" }] }]);
    const words = followup.match(/\S+\s*/g) ?? [];
    let count = 0;
    const next = () => {
      if (!mounted.current || currentReply !== replyIdentity.current) return;
      count = Math.min(words.length, count + 2);
      const done = count === words.length;
      setMessages((current) => current.map((item) => item.id === `assistant-${id}` ? { ...item, status: done ? "complete" : "streaming", parts: [{ type: "text", text: words.slice(0, count).join("") }] } : item));
      if (!done) replyTimer.current = window.setTimeout(next, 55);
    };
    next();
  };

  const renderMessage = (item: ChatMessage) => {
    const record = item.parts.find((part): part is Extract<ChatPart, { type: "data" }> => part.type === "data" && part.name === "QuestionnaireRecord");
    return <ConversationItem key={item.id} id={item.id} message={item}><Message actor={item.actor}><MessageBody>{record
      ? <QuestionnaireRecord questions={designQuestions} response={record.data as QuestionnaireResponse} status={item.id.startsWith("cancel-") ? "cancelled" : "submitted"} />
      : item.parts.map((part) => part.type === "text" ? <span key={part.id ?? part.text}>{part.text}</span> : null)}</MessageBody></Message></ConversationItem>;
  };

  const newRequest = () => {
    requestIdentity.current += 1;
    submissionLock.current = false;
    shouldRestoreFocus.current = false;
    setRequestId(requestIdentity.current);
    setResponse(undefined);
    setAckStatus("editing");
    setAttempts(0);
    setActive(true);
  };

  return (
    <div data-preview-wide>
      <Chat label={required ? "Required design clarification" : "Advisory design clarification"} inputPolicy={required ? "block" : "allow"} pendingInput={required && active} inputMessage="Answer the questions to continue.">
        <ChatContent>
          <Conversation label="Design chat" initialPosition="end">
            <ConversationContent>
              {messages.map(renderMessage)}
              {!required ? <ConversationItem id={`clarification-${requestId}`} message={message(`clarification-${requestId}`, "assistant", "A few optional details can make this answer more useful.")}><Message actor="assistant"><MessageBody>
                {active ? <Questionnaire key={`advisory-${requestId}`} questions={designQuestions} onSubmit={accept} /> : response ? <><p>Thanks. These details will guide the answer.</p><QuestionnaireRecord questions={designQuestions} response={response} status="submitted" /></> : <QuestionnaireRecord questions={designQuestions} status="cancelled" />}
              </MessageBody></Message></ConversationItem> : null}
            </ConversationContent>
          </Conversation>
        </ChatContent>
        <ChatFooter>
          {required && active ? <div ref={dockRef} className="questionnaire-chat__dock" style={{ display: "contents" }}>
            <Questionnaire key={`required-${requestId}`} appearance="composer" questions={designQuestions} status={controlledAck ? ackStatus : undefined} response={controlledAck ? response : undefined} onSubmit={accept} onCancel={controlledAck ? undefined : cancel} />
          </div> : null}
          <div hidden={required && active} style={{ width: "100%", minWidth: 0 }}>
            <ChatComposer ref={composerFormRef} value={draft} onValueChange={setDraft} onSubmit={(submission) => { submitMessage(submission.text); }} />
          </div>
          {!active ? <Button type="button" variant="ghost" onClick={newRequest}>Ask another question</Button> : null}
          {!active && ackStatus === "cancelled" ? <span role="status">Questionnaire cancelled. You can continue messaging.</span> : null}
        </ChatFooter>
      </Chat>
    </div>
  );
}

export function QuestionnaireAdvisoryChatDemo() { return <QuestionnaireChatDemo mode="advisory" />; }
export function QuestionnaireRequiredDockDemo() { return <QuestionnaireChatDemo mode="required" />; }
export function QuestionnaireChatFailureDemo() { return <QuestionnaireChatDemo mode="required" failFirst />; }
export function QuestionnaireChatControlledAckDemo() { return <QuestionnaireChatDemo mode="required" controlledAck />; }
