import { useId, useRef, useState, type ReactNode } from "react";

import type { AttachmentFile, ChatMessage, ChatPart } from "@/components/ui/chat-model";
import { Composer, ComposerAttachments, ComposerInput, ComposerSubmit, ComposerToolbar } from "@/components/ui/composer";
import { ComposerChatStateDemo } from "./composer-chat-states";
import { Field } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import type { ComposerSubmission } from "@/components/ui/chat-model";
import { ChatComposer } from "./chat-composer";
import { Message, MessageBody } from "@/components/ui/message";
import { MessageParts } from "@/components/ui/message-parts";
import { ApprovalWithComposerDemo } from "./tool";
import { TodoList, type TodoItem } from "@/components/ui/todo-list";
import { Banner } from "@/components/ui/banner";

export { ApprovalWithComposerDemo };

function DemoNote({ children }: { children: ReactNode }) {
  return children ? <p className="ui-caption" role="status" style={{ textAlign: "center", marginBlockStart: "var(--gap-list)" }}>{children}</p> : null;
}

const receipt: AttachmentFile = { id: "receipt", name: "receipt.pdf", mediaType: "application/pdf", status: "ready" };
const invoice: AttachmentFile = { id: "invoice", name: "invoice.csv", mediaType: "text/csv", status: "ready" };

function useSendReceipt() {
  const [message, setMessage] = useState("");
  const onSubmit = ({ text, attachments }: ComposerSubmission) => {
    setMessage(attachments.length ? `Sent ${attachments.length} attachment${attachments.length === 1 ? "" : "s"}${text.trim() ? " with the message" : ""}.` : "Message sent.");
  };
  return { message, onSubmit };
}

export function DefaultComposerDemo() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const messageId = useRef(0);
  const acknowledge = (submission: ComposerSubmission) => {
    const files: ChatPart[] = submission.attachments.map((file) => ({ type: "file", ...file }));
    setMessages((current) => [...current, { id: `user-${messageId.current++}`, actor: "user", parts: [...files, { type: "text", text: submission.text }] }]);
  };
  return <div data-preview-wide style={{ width: "100%", maxInlineSize: 480 }}>
    {messages.map((message) => <Message key={message.id} actor={message.actor}><MessageBody><MessageParts parts={message.parts} /></MessageBody></Message>)}
    <ChatComposer defaultValue="" onSubmit={(submission) => { acknowledge(submission); }} />
  </div>;
}

export function ModelAttachmentComposerDemo() {
  const { message, onSubmit } = useSendReceipt();
  return <div data-preview-wide style={{ width: "100%", maxInlineSize: 480 }}><ChatComposer attachmentSize="default" defaultAttachments={[{ ...receipt, size: 245760 }, { ...invoice, size: 32768 }]} onSubmit={onSubmit} /><DemoNote>{message}</DemoNote></div>;
}

export function AttachmentOnlyComposerDemo() {
  const [files, setFiles] = useState<readonly AttachmentFile[]>([receipt]);
  const { message, onSubmit } = useSendReceipt();
  return <div data-preview-wide style={{ width: "100%", maxInlineSize: 480 }}><Composer attachments={files} onSubmit={onSubmit} onSubmitted={() => setFiles([])} attachmentContent={<ComposerAttachments onRemove={(file) => setFiles((current) => current.filter((item) => item.id !== file.id))} />} /><DemoNote>{message}</DemoNote></div>;
}

export function SendingComposerDemo() { return <ComposerChatStateDemo mode="sending" />; }

export function StopComposerDemo() { return <ComposerChatStateDemo mode="generating" />; }

export function FailedComposerDemo() { return <ComposerChatStateDemo mode="failed" />; }

export function InlineErrorComposerDemo() {
  const attempts = useRef(0);
  const [sent, setSent] = useState("");
  return <div data-preview-wide style={{ width: "100%", maxInlineSize: 480 }}><Composer
    defaultValue="Check whether the totals match."
    description="AI can make mistakes. Check important details."
    onSubmit={() => {
      if (attempts.current++ === 0) return Promise.reject(new Error("The message service did not respond. Check your connection and try again."));
      setSent("Message sent after retry.");
    }}
  ><ComposerInput /><ComposerToolbar><ComposerSubmit /></ComposerToolbar></Composer><DemoNote>{sent}</DemoNote></div>;
}

export function PersistentErrorComposerDemo() {
  return <div data-preview-wide style={{ width: "100%", maxInlineSize: 480 }}><Composer
    defaultValue="Compare the April receipts."
    description="AI can make mistakes. Check important details."
    secondary={<Banner tone="warning" role="alert" width="fill" title="Rate limit reached">You can send again at 14:40. Your draft is kept.</Banner>}
    onSubmit={() => undefined}
  ><ComposerInput /><ComposerToolbar><ComposerSubmit disabled /></ComposerToolbar></Composer></div>;
}

export function DisabledComposerDemo() {
  return <div data-preview-wide style={{ width: "100%", maxInlineSize: 480 }}><Composer defaultValue="This draft is unavailable" disabled onSubmit={() => undefined} /></div>;
}

export function LongComposerDemo() {
  const { message, onSubmit } = useSendReceipt();
  return <div data-preview-wide style={{ width: "100%", maxInlineSize: 480 }}><ChatComposer defaultValue="Summarize the Thursday launch review for the mobile team. Keep the three open risks at the top, list owners for staging, rollout and support, and draft a short reply I can send to Marta before 16:00. Keep it calm and direct, with no extra introduction." onSubmit={onSubmit} /><DemoNote>{message}</DemoNote></div>;
}

export function ReadOnlyComposerDemo() {
  return <div data-preview-wide style={{ width: "100%", maxInlineSize: 480 }}><Composer defaultValue="This archived draft stays readable." readOnly onSubmit={() => undefined} /></div>;
}

export function FieldComposerDemo() {
  const { message, onSubmit } = useSendReceipt();
  return <div data-preview-wide style={{ width: "100%", maxInlineSize: 480 }}><Field.Root><Composer onSubmit={onSubmit}><Field.Label>Support request</Field.Label><Field.Control render={<ComposerInput placeholder="Describe what you need." />} /><ComposerToolbar><ComposerSubmit /></ComposerToolbar></Composer></Field.Root><DemoNote>{message}</DemoNote></div>;
}

export function LabeledComposerDemo() {
  const inputId = useId();
  const { message, onSubmit } = useSendReceipt();
  return <div data-preview-wide style={{ width: "100%", maxInlineSize: 480 }}><Composer onSubmit={onSubmit}>
    <Label style={{ color: "var(--muted-foreground)", fontSize: "var(--font-size-2xs)", lineHeight: "var(--space-4)" }} htmlFor={inputId}>What should the assistant consider?</Label>
    <ComposerInput style={{ fontSize: "var(--font-size-sm)", lineHeight: "22px" }} id={inputId} placeholder="Add the key details…" />
    <ComposerToolbar><ComposerSubmit /></ComposerToolbar>
  </Composer><DemoNote>{message}</DemoNote></div>;
}

export function BlockedAttachmentComposerDemo() {
  const [files, setFiles] = useState<readonly AttachmentFile[]>([{ ...receipt, status: "error", error: "Remove the failed receipt before sending." }]);
  const { message, onSubmit } = useSendReceipt();
  return <div data-preview-wide style={{ width: "100%", maxInlineSize: 480 }}><Composer defaultValue="Review this receipt" attachments={files} onSubmit={onSubmit} attachmentContent={<ComposerAttachments onRemove={() => setFiles([])} />}>
    <ComposerInput /><ComposerToolbar><ComposerSubmit /></ComposerToolbar>
  </Composer><DemoNote>{message || (files.length ? null : "Attachment removed. The draft is ready to send.")}</DemoNote></div>;
}

export function PreparedRequestComposerDemo() {
  const { message, onSubmit } = useSendReceipt();
  return <div data-preview-wide style={{ width: "100%", maxInlineSize: 480 }}><ChatComposer
    defaultValue="Summarize the April receipt and flag any delivery mismatch."
    defaultAttachments={[{ ...receipt, id: "prepared-receipt", name: "april-receipt.pdf", size: 24576 }]}
    initialRows={2}
    maxRows={4}
    onSubmit={onSubmit}
  /><DemoNote>{message}</DemoNote></div>;
}

const weeklyTasks: TodoItem[] = [
  { id: "gather", label: "Gather changes", status: "complete" },
  { id: "draft", label: "Draft summary", status: "active" },
  { id: "review", label: "Review next steps", status: "pending" },
];

/** A caller-owned plan attached to a prepared Composer draft. */
export function TaskProgressComposerDemo() {
  return <div data-preview-wide style={{ width: "100%", maxInlineSize: 480 }}>
    <ChatComposer
      defaultValue="Draft a concise weekly update from the latest team changes."
      onSubmit={() => undefined}
      secondary={<TodoList title="Weekly update" items={weeklyTasks} />}
    />
  </div>;
}

export default function ComposerDemo() {
  return <DefaultComposerDemo />;
}
