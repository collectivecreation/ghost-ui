import { useEffect, useRef, useState } from "react";
import { MessageActions, MessageActionMenu, MessageDelivery, MessageEdit } from "@/components/ui/message-actions";
import { Message, MessageBody, MessageContent, MessageFooter, MessageMeta } from "@/components/ui/message";
import { MessageParts } from "@/components/ui/message-parts";
import { Attachment } from "@/components/ui/attachment";
import { FileUpload } from "@/components/ui/file-upload";
import { ComposerAction, ComposerAttachments } from "@/components/ui/composer";
import { AudioRecorder } from "@/components/ui/audio-recorder";
import { Loader } from "@/components/ui/loader";
import type { AttachmentFile, ChatMessage, ChatPart } from "@/components/ui/chat-model";
import { Mic, Plus } from "lucide-react";
import { CitationList, CitationProvider } from "@/components/ui/citation";
import "../component-thumbnails.css";

const answer = "Move the rollout to Friday. Staging passed the retry check, and Priya owns the final coverage review.";
const sources = [
  { id: "runbook", type: "url" as const, title: "Release runbook", url: "https://example.com/runbook" },
  { id: "status", type: "url" as const, title: "Staging status", url: "https://example.com/status" },
];
const originalBrief: AttachmentFile = { id: "review-brief", name: "review-brief.pdf", mediaType: "application/pdf", size: 184320, status: "ready" };

export function MessageActionsPreviewDemo() {
  const [vote, setVote] = useState<"up" | "down" | null>(null);
  const [feedback, setFeedback] = useState("");
  const share = async () => {
    if (!navigator.share) { setFeedback("Sharing is not available in this browser."); return; }
    try { await navigator.share({ title: "Rollout plan", text: answer }); }
    catch { setFeedback("Sharing was cancelled."); }
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([answer], { type: "text/plain" }));
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = "rollout-answer.txt"; anchor.click();
    URL.revokeObjectURL(url); setFeedback("Answer downloaded.");
  };
  return <CitationProvider sources={sources} mode="provided"><div data-preview-wide>
      <Message actor="assistant"><MessageContent><MessageBody>{answer}</MessageBody><MessageFooter>
        <MessageActions text={answer} vote={vote} onVote={setVote} onShare={() => void share()} onDownload={download} sources={<CitationList mode="provided" />} />
      </MessageFooter></MessageContent></Message>
    <span className="ui-sr-only" role="status">{feedback}</span>
  </div></CitationProvider>;
}

export function MessageActionsThumbnailDemo() {
  const [vote, setVote] = useState<"up" | "down" | null>(null);
  const text = "The launch brief is ready.";
  return <div className="thumbnail-message-actions"><Message actor="assistant"><MessageContent><MessageBody>{text}</MessageBody><MessageFooter><MessageActions text={text} vote={vote} onVote={setVote} /></MessageFooter></MessageContent></Message></div>;
}
export { MessageActionsThumbnailDemo as Thumbnail };

export function MessageActionsUserDemo() {
  const [text, setText] = useState("Friday works. I’ll confirm with support.");
  const [editing, setEditing] = useState(false);
  return editing ? <MessageEdit defaultValue={text} onCancel={() => setEditing(false)} onSubmit={async (next) => { setText(next); setEditing(false); }} /> :
    <Message actor="user"><MessageContent><MessageBody>{text}</MessageBody><MessageFooter><MessageActions text={text} onEdit={() => setEditing(true)} timestamp="10:44 AM" /></MessageFooter></MessageContent></Message>;
}

export function MessageActionMenuDemo() {
  const [text, setText] = useState("Move the rollout to Friday.");
  const [editing, setEditing] = useState(false);
  return editing ? <MessageEdit defaultValue={text} onCancel={() => setEditing(false)} onSubmit={(next) => { setText(next); setEditing(false); }} /> : <MessageActionMenu text={text} onEdit={() => setEditing(true)}><Message actor="user"><MessageBody>{text}</MessageBody></Message></MessageActionMenu>;
}

export function MessageEditDemo() {
  const [draftFiles, setDraftFiles] = useState<AttachmentFile[]>([originalBrief]);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: "request-17", actor: "user", author: { id: "rina", name: "Rina", kind: "human" }, parts: [{ type: "text", id: "request-text", text: "Move the rollout review to Friday." }, { type: "file", ...originalBrief }] },
    { id: "reply-18", actor: "assistant", author: { id: "analyst", name: "Launch analyst", kind: "agent" }, parts: [{ type: "text", id: "reply-text", text: "I’ll update the review plan and notify the owners." }, { type: "file", id: "updated-plan", name: "review-plan.pdf", mediaType: "application/pdf", size: 92160, status: "ready" }] },
    { id: "later-19", actor: "assistant", author: { id: "analyst", name: "Launch analyst", kind: "agent" }, parts: [{ type: "text", id: "later-text", text: "The staging check is still due before the review." }] },
    { id: "later-human-20", actor: "user", author: { id: "rina", name: "Rina", kind: "human" }, parts: [{ type: "text", id: "later-human-text", text: "I’ll keep the regional coverage review on the calendar." }, { type: "file", id: "coverage-sheet", name: "regional-coverage.xlsx", mediaType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", size: 53248, status: "ready" }] },
    { id: "later-agent-21", actor: "assistant", author: { id: "analyst", name: "Launch analyst", kind: "agent" }, parts: [{ type: "text", id: "later-agent-text", text: "The existing coverage owners and follow-up date are unchanged." }, { type: "file", id: "coverage-summary", name: "coverage-summary.pdf", mediaType: "application/pdf", size: 65536, status: "ready" }] },
  ]);
  const [editing, setEditing] = useState(true);
  const [phase, setPhase] = useState<"idle" | "generating" | "updated">("idle");
  const [recordError, setRecordError] = useState("");
  const run = useRef(0);
  const activeTarget = useRef<string | null>(null);
  const messagesRef = useRef(messages);
  messagesRef.current = messages;
  const objectUrls = useRef(new Map<string, string>());
  const files = useRef(new Map<string, File>());
  const draftOnlyIds = useRef(new Set<string>());
  const discardDraftFiles = () => {
    draftOnlyIds.current.forEach(id => { const url = objectUrls.current.get(id); if (url) URL.revokeObjectURL(url); objectUrls.current.delete(id); files.current.delete(id); });
    draftOnlyIds.current.clear();
  };
  useEffect(() => () => { run.current += 1; objectUrls.current.forEach(url => URL.revokeObjectURL(url)); objectUrls.current.clear(); files.current.clear(); }, []);
  const userMessage = messages.find(message => message.id === "request-17")!;
  const replyMessage = messages.find(message => message.id === "reply-18")!;
  const laterMessage = messages.find(message => message.id === "later-19")!;
  const laterHumanMessage = messages.find(message => message.id === "later-human-20")!;
  const laterAgentMessage = messages.find(message => message.id === "later-agent-21")!;
  const userText = userMessage.parts.filter((part): part is Extract<ChatPart, { type: "text" }> => part.type === "text").map(part => part.text).join("\n");
  const userFiles = userMessage.parts.filter((part): part is Extract<ChatPart, { type: "file" }> => part.type === "file").map(({ type: _type, ...file }) => file);
  const submitEdit = async (text: string, submission?: { attachments: readonly AttachmentFile[] }) => {
    const target = "request-17";
    const linkedReply = "reply-18";
    if (activeTarget.current || !messagesRef.current.some(message => message.id === target) || !messagesRef.current.some(message => message.id === linkedReply)) return;
    const generation = ++run.current;
    activeTarget.current = target;
    await new Promise(resolve => window.setTimeout(resolve, 350));
    if (run.current !== generation || activeTarget.current !== target || !messagesRef.current.some(message => message.id === target)) { activeTarget.current = null; return; }
    const nextFiles = (submission?.attachments ?? draftFiles).map(attachment => {
      const file = files.current.get(attachment.id);
      return file ? { ...attachment, name: file.name, mediaType: file.type || attachment.mediaType, size: file.size } : attachment;
    });
    setMessages(current => current.map(message => {
      if (message.id !== target) return message;
      const pendingFiles = new Map(nextFiles.map(file => [file.id, file]));
      let textWritten = false;
      const parts: ChatPart[] = [];
      for (const part of message.parts) {
        if (part.type === "text") {
          if (textWritten) continue;
          textWritten = true;
          parts.push({ ...part, text });
          continue;
        }
        if (part.type !== "file") { parts.push(part); continue; }
        const replacement = pendingFiles.get(part.id);
        if (!replacement) continue;
        pendingFiles.delete(part.id);
        parts.push({ type: "file", ...replacement });
      }
      if (!textWritten) parts.push({ type: "text", id: "request-text", text });
      parts.push(...[...pendingFiles.values()].map(file => ({ type: "file" as const, ...file })));
      return { ...message, parts };
    }));
    draftOnlyIds.current.forEach(id => files.current.delete(id));
    draftOnlyIds.current.clear();
    setPhase("generating");
    setEditing(false);
    window.setTimeout(() => {
      if (run.current !== generation || activeTarget.current !== target || !messagesRef.current.some(message => message.id === target) || !messagesRef.current.some(message => message.id === linkedReply)) return;
      setMessages(current => current.map(message => {
        if (message.id !== linkedReply) return message;
        let textWritten = false;
        const parts: ChatPart[] = [];
        for (const part of message.parts) {
          if (part.type !== "text") { parts.push(part); continue; }
          if (textWritten) continue;
          textWritten = true;
          parts.push({ ...part, text: "I moved the rollout review to Friday and kept the staging check with its existing owner." });
        }
        if (!textWritten) parts.push({ type: "text", id: "reply-text", text: "I moved the rollout review to Friday and kept the staging check with its existing owner." });
        return { ...message, status: "complete", parts };
      }));
      setPhase("updated");
      activeTarget.current = null;
    }, 700);
  };
  const recordFile = (file: File) => {
    const id = crypto.randomUUID();
    const url = URL.createObjectURL(file);
    files.current.set(id, file);
    objectUrls.current.set(id, url);
    draftOnlyIds.current.add(id);
    return { type: "file" as const, id, name: file.name, mediaType: file.type || "application/octet-stream", size: file.size, url, status: "ready" as const };
  };
  const removeDraftFile = (attachment: AttachmentFile) => {
    const url = objectUrls.current.get(attachment.id);
    if (url) URL.revokeObjectURL(url);
    objectUrls.current.delete(attachment.id);
    files.current.delete(attachment.id);
    draftOnlyIds.current.delete(attachment.id);
    setDraftFiles(current => current.filter(file => file.id !== attachment.id));
  };
  const partText = (message: ChatMessage) => message.parts.filter((part): part is Extract<ChatPart, { type: "text" }> => part.type === "text").map(part => part.text).join("\n");
  const compactFile = (part: ChatPart) => part.type === "file" ? <Attachment file={part} size="sm" /> : null;
  return <div data-preview-wide style={{ display: "grid", gap: "var(--space-3)" }}>
    <Message actor="user" senderId="rina" data-message-id={userMessage.id}><MessageContent><MessageBody><MessageParts parts={userMessage.parts} renderers={{ file: compactFile }} /></MessageBody><MessageFooter><MessageActions text={partText(userMessage)} busy={phase === "generating"} onEdit={() => { activeTarget.current = null; setDraftFiles(userFiles); setEditing(true); setPhase("idle"); }} /></MessageFooter></MessageContent></Message>
    <Message actor="assistant" senderId="analyst" status={phase === "generating" ? "streaming" : "complete"} data-message-id={replyMessage.id}><MessageBody><MessageParts parts={replyMessage.parts} renderers={{ file: compactFile }} />{phase === "generating" && <span role="status"><Loader size={14} /> Regenerating the linked reply…</span>}</MessageBody></Message>
    <Message actor="assistant" senderId="analyst" data-message-id={laterMessage.id}><MessageBody><MessageParts parts={laterMessage.parts} renderers={{ file: compactFile }} /></MessageBody></Message>
    <Message actor="user" senderId="rina" data-message-id={laterHumanMessage.id}><MessageBody><MessageParts parts={laterHumanMessage.parts} renderers={{ file: compactFile }} /></MessageBody></Message>
    <Message actor="assistant" senderId="analyst" data-message-id={laterAgentMessage.id}><MessageBody><MessageParts parts={laterAgentMessage.parts} renderers={{ file: compactFile }} /></MessageBody></Message>
    {phase === "updated" && <span role="status" aria-live="polite">Updated reply for Friday.</span>}
    {recordError && <span role="alert">{recordError}</span>}
    {editing && <FileUpload.Root multiple maxFiles={4} selectedCount={draftFiles.length} aria-label="Edit message attachments" onFilesSelect={({ accepted }) => setDraftFiles(current => [...current, ...accepted.map(recordFile)])}>
      <FileUpload.Input />
      <MessageEdit
        key={userMessage.id}
        defaultValue={userText}
        originalText={userText}
        originalAuthor="Original message"
        targetKey={userMessage.id}
        attachments={draftFiles}
        attachmentContent={<ComposerAttachments onRemove={removeDraftFile} />}
        submitLabel="Save & regenerate"
        onCancel={() => { discardDraftFiles(); setDraftFiles(userFiles); setEditing(false); }}
        onSubmit={submitEdit}
        toolbarStart={<FileUpload.Trigger render={<ComposerAction aria-label="Add files" icon={<Plus size={14} aria-hidden="true" />} />} />}
        toolbarEnd={<AudioRecorder label="Voice note" appearance="embedded" onRecordingComplete={blob => { const file = new File([blob], "Voice note.webm", { type: blob.type || "audio/webm" }); setDraftFiles(current => [...current, recordFile(file)]); }} onError={error => setRecordError(error.message)}><AudioRecorder.RecordButton variant="ghost" nativeButton asChild><ComposerAction aria-label="Record voice" icon={<Mic size={14} aria-hidden="true" />} /></AudioRecorder.RecordButton></AudioRecorder>}
      />
    </FileUpload.Root>}
  </div>;
}

export function MessageEditSurfaceDemo() {
  const [attachments, setAttachments] = useState<AttachmentFile[]>([originalBrief]);
  const [saved, setSaved] = useState<{ text: string; files: readonly AttachmentFile[] }>();
  const [editing, setEditing] = useState(true);
  const files = useRef(new Map<string, File>());
  const urls = useRef(new Map<string, string>());
  const addFile = (file: File): AttachmentFile => {
    const id = crypto.randomUUID();
    const url = URL.createObjectURL(file);
    files.current.set(id, file);
    urls.current.set(id, url);
    return { id, name: file.name, mediaType: file.type || "application/octet-stream", size: file.size, url, status: "ready" };
  };
  useEffect(() => () => { urls.current.forEach(url => URL.revokeObjectURL(url)); urls.current.clear(); files.current.clear(); }, []);
  if (saved) return <Message actor="user"><MessageContent><MessageBody><MessageParts parts={[{ type: "text", id: "surface-saved-text", text: saved.text }, ...saved.files.map(file => ({ type: "file" as const, ...file }))]} /></MessageBody></MessageContent></Message>;
  if (!editing) return <Message actor="user"><MessageContent><MessageBody><MessageParts parts={[{ type: "text", id: "surface-original-text", text: "Move the review to Thursday." }, { type: "file", ...originalBrief }]} /></MessageBody></MessageContent></Message>;
  const removeAttachment = (attachment: AttachmentFile) => {
    const url = urls.current.get(attachment.id);
    if (url) URL.revokeObjectURL(url);
    urls.current.delete(attachment.id);
    files.current.delete(attachment.id);
    setAttachments(current => current.filter(item => item.id !== attachment.id));
  };
  const attachmentContent = <ComposerAttachments onRemove={removeAttachment} />;
  return <FileUpload.Root multiple maxFiles={4} selectedCount={attachments.length} aria-label="Edit message attachments" onFilesSelect={({ accepted }) => setAttachments(current => [...current, ...accepted.map(addFile)])}>
    <FileUpload.Input />
    <MessageEdit
      defaultValue="Move the review to Friday and keep the original brief attached."
      originalText="Move the review to Thursday."
      originalAuthor="Rina"
      attachments={attachments}
      attachmentContent={attachmentContent}
      submitLabel="Save changes"
      onCancel={() => { attachments.forEach(removeAttachment); setEditing(false); }}
      onSubmit={(text, submission) => { setSaved({ text, files: submission?.attachments ?? attachments }); setEditing(false); }}
      toolbarStart={<FileUpload.Trigger render={<ComposerAction aria-label="Add files" icon={<Plus size={14} aria-hidden="true" />} />} />}
    />
  </FileUpload.Root>;
}

export function MessageDeliveryDemo() {
  const sentAt = new Date(Date.now() - 8 * 60_000);
  const sent = sentAt.toISOString();
  return <Message actor="user"><MessageContent><MessageBody>Friday works for the rollout.</MessageBody><MessageFooter><MessageMeta><time dateTime={sent}>{sentAt.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</time><MessageDelivery delivery={{ status: "read", recipients: [{ id: "marta", name: "Marta Chen, Director of Product Design and Research", sentAt: sent, deliveredAt: new Date(sentAt.getTime() + 2_000).toISOString(), readAt: new Date(sentAt.getTime() + 3 * 60_000).toISOString() }, { id: "priya", name: "Priya Nair", initials: "PN", sentAt: sent, deliveredAt: new Date(sentAt.getTime() + 4_000).toISOString() }] }} /></MessageMeta></MessageFooter></MessageContent></Message>;
}

export function MessageEditErrorDemo() {
  const [attempts, setAttempts] = useState(0);
  const [saved, setSaved] = useState<{ text: string; attachments: readonly AttachmentFile[] }>();
  if (saved) return <Message actor="user"><MessageContent><MessageBody><MessageParts parts={[{ type: "text", id: "saved-edit", text: saved.text }, ...saved.attachments.map(file => ({ type: "file" as const, ...file }))]} /></MessageBody></MessageContent></Message>;
  return <MessageEdit defaultValue="Move the rollout review to Friday." originalText="Move the rollout review to Thursday." originalAuthor="Rina" attachments={[originalBrief]} attachmentContent={<ComposerAttachments />} submitLabel="Save changes" onCancel={() => setAttempts(0)} onSubmit={async (text, submission) => { if (attempts === 0) { setAttempts(1); throw new Error("Could not save. Check the time and try again."); } setSaved({ text, attachments: submission?.attachments ?? [originalBrief] }); }} />;
}

export function FailedMessageRecoveryDemo() {
  const [deleted, setDeleted] = useState(false);
  const [sendState, setSendState] = useState<"error" | "queued" | "complete">("error");
  const [attempts, setAttempts] = useState(0);
  const messageId = "failed-outgoing-17";
  const text = "Move the rollout review to Friday.";
  if (deleted) return <span role="status">Unsent message deleted.</span>;
  return <Message actor="user" status={sendState} senderId={messageId} data-message-id={messageId} metadataAtRest><MessageContent>
    <MessageBody appearance={sendState === "error" ? "critical" : undefined}><MessageParts parts={[{ type: "text", id: "failed-text", text }, { type: "file", id: "failed-file", name: "rollout-plan.pdf", mediaType: "application/pdf", size: 245760, status: "ready" }]} /></MessageBody>
    <MessageFooter>{sendState === "complete" ? <MessageMeta><span role="status" data-delivery-status="sent">Sent</span></MessageMeta> : <><MessageActions text={text} failed busy={sendState === "queued"} onRetry={async () => { setSendState("queued"); await new Promise((resolve) => window.setTimeout(resolve, 400)); if (attempts === 0) { setAttempts(1); setSendState("error"); throw new Error("The server is still unavailable. Retry this message again."); } setSendState("complete"); }} onDelete={() => setDeleted(true)} /><MessageMeta><span role="status" data-delivery-status={sendState === "queued" ? "pending" : "failed"}>{sendState === "queued" ? "Sending" : "Not sent"}</span></MessageMeta></>}</MessageFooter>
  </MessageContent></Message>;
}

export default function MessageActionsDemo() { return <MessageActionsPreviewDemo />; }
