import { Fragment, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import type { ChatMessage } from "@/components/ui/chat-model";
import { Conversation, ConversationContent, ConversationItem, ConversationScrollButton, type ConversationParticipant } from "@/components/ui/conversation";
import { Marker } from "@/components/ui/marker";
import { Message, MessageAvatar, MessageBody, MessageContent, MessageFooter, MessageHeader, MessageMeta } from "@/components/ui/message";
import { ActivityTitle } from "@/components/ui/activity";
import { MessageActions, MessageActionMenu, type MessageActionsProps } from "@/components/ui/message-actions";
import { MessageSender } from "@/components/ui/message-sender";
import { CitationList, CitationProvider } from "@/components/ui/citation";
import { MessageParts } from "@/components/ui/message-parts";
import { useDemoAssetUrl, useDemoSourceUrl } from "./demo-source-url";
import "../component-thumbnails.css";

function message(id: string, actor: ChatMessage["actor"], text: string, minute: number, author?: ChatMessage["author"]): ChatMessage {
  const createdAt = new Date(Date.UTC(2026, 9, 2, 9, minute, 0)).toISOString();
  return { id, actor, author, createdAt, parts: [{ type: "text", text }] };
}

const BASIC_MESSAGES = [
  message("basic-user", "user", "Could you send the latest receipt to my email?", 0, { id: "rina", name: "Rina" }),
  message("basic-assistant", "assistant", "Yes. I found the receipt and can send it to the address on the account.", 1, { id: "support", name: "Support" }),
];

const SUPPORT_PARTICIPANTS: readonly ConversationParticipant[] = [
  { id: "rina", name: "Rina", kind: "human" },
  { id: "support", name: "Support", kind: "agent" },
];
const REVIEW_PARTICIPANTS: readonly ConversationParticipant[] = [
  { id: "rina", name: "Rina", kind: "human" },
  { id: "marta", name: "Marta Chen", kind: "human" },
  { id: "launch-analyst", name: "Launch analyst", kind: "agent" },
];

type MessageIdentity = { kind: "human" | "agent"; avatar: ReactNode; header: ReactNode; activityLabel?: ReactNode };
type MessageFrameProps = {
  item: ChatMessage;
  self?: boolean;
  metadataAtRest?: boolean;
  identity?: MessageIdentity;
  renderTimestamp?: (timestamp: Date, inline?: boolean) => ReactNode;
  editor?: ReactNode;
  pendingIndicator?: ReactNode;
  renderActions?: (text: string, timestamp?: Date) => ReactNode;
  renderMenu?: (text: string, content: ReactNode) => ReactNode;
};

export function ConversationMessageFrame({ item, self, metadataAtRest, identity, editor, pendingIndicator, renderTimestamp, renderActions, renderMenu }: MessageFrameProps) {
  const text = item.parts.flatMap((part) => part.type === "text" ? [part.text] : []).join("\n");
  const inlineHumanText = item.actor === "user" && item.parts.length > 0 && item.parts.every((part) => part.type === "text");
  const timestamp = renderTimestamp && item.createdAt ? new Date(item.createdAt) : undefined;
  const validTimestamp = timestamp && Number.isFinite(timestamp.getTime()) ? timestamp : undefined;
  const canRenderActions = item.status !== "queued" && item.status !== "streaming" && item.status !== "stopped";
  const footerActions = !editor && canRenderActions ? renderActions?.(text, validTimestamp) : null;
  const footerMetadata = !editor && validTimestamp && !footerActions ? renderTimestamp?.(validTimestamp) : null;
  const showFooter = !editor && (item.status === "stopped" || footerMetadata || footerActions);
  const waiting = item.actor === "assistant" && item.status === "streaming" && !item.parts.some((part) => part.type !== "source" && (part.type !== "text" || part.text.trim()));
  const hasActivity = item.parts.some((part) => part.type === "activity");
  const content = <Message actor={item.actor} self={self} metadataAtRest={metadataAtRest} senderId={item.author?.id} status={item.status}>
    {identity?.avatar}
    <MessageContent>
      {!hasActivity && identity?.header}
      {editor ?? <MessageBody>{waiting && pendingIndicator ? pendingIndicator : inlineHumanText ? item.parts.map((part, index) => part.type === "text" ? <Fragment key={part.id ?? `text-${index}`}>{part.text}</Fragment> : null) : <MessageParts parts={item.parts} sourceList={false} activityLabel={identity?.activityLabel} />}{item.status === "streaming" ? <span className="ui-sr-only" role="status" aria-live="polite">Assistant response is in progress.</span> : null}{item.status === "queued" ? <span className="ui-sr-only" role="status" aria-live="polite">Message is being sent.</span> : null}</MessageBody>}
      {showFooter ? <ConversationMessageFooter status={item.status === "stopped" ? <span role="status">Generation stopped.</span> : null} metadata={footerMetadata} actions={footerActions} /> : null}
    </MessageContent>
  </Message>;
  return renderMenu && !editor ? renderMenu(text, content) : content;
}

function ConversationMessageFooter({ status, metadata, actions }: { status: ReactNode; metadata: ReactNode; actions: ReactNode }) {
  return <MessageFooter>{metadata}{status}{actions}</MessageFooter>;
}

export function messageTimestamp(timestamp: Date, inline = false) {
  return <MessageMeta placement={inline ? "inline" : undefined}><time dateTime={timestamp.toISOString()}>{timestamp.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</time></MessageMeta>;
}

type MessageViewProps = MessageFrameProps & { renderActivityLabel?: (label: string) => ReactNode };

function activitySpeaker(label: string) {
  return <MessageHeader render={<ActivityTitle />}>{label}</MessageHeader>;
}

function messageIdentity(item: ChatMessage, renderActivityLabel?: MessageViewProps["renderActivityLabel"]): MessageIdentity | undefined {
  if (!item.author) return;
  const { name, id, avatarUrl } = item.author;
  const kind = item.author.kind ?? (item.actor === "assistant" ? "agent" : "human");
  const label = name ?? (kind === "agent" ? "Agent" : "Unknown speaker");
  return {
    kind,
    avatar: <MessageAvatar><MessageSender name={name} kind={kind} seed={id ?? name ?? "unknown"} avatarUrl={avatarUrl} showName={false} /></MessageAvatar>,
    header: <MessageHeader>{label}</MessageHeader>,
    activityLabel: item.parts.some(part => part.type === "activity") ? renderActivityLabel?.(label) : undefined,
  };
}

export function ConversationMessageView({ renderActivityLabel, ...props }: MessageViewProps) {
  return <ConversationMessageFrame {...props} identity={messageIdentity(props.item, renderActivityLabel)} renderTimestamp={messageTimestamp} />;
}

type ActionProps = { actions?: Omit<MessageActionsProps, "text" | "timestamp" | "sources">; sources?: ReactNode };

export function ActionConversationMessageFrame({ actions, sources, ...props }: MessageFrameProps & ActionProps) {
  return <ConversationMessageFrame {...props}
    renderActions={actions || sources ? (text, timestamp) => <MessageActions text={text} {...actions}
      timestamp={timestamp} metadataPlacement={actions?.metadataPlacement ?? "inline"} sources={sources} /> : undefined}
    renderMenu={actions ? (text, content) => <MessageActionMenu text={text} {...actions}>{content}</MessageActionMenu> : undefined} />;
}

export function ActionConversationMessageView({ item, renderActivityLabel, ...props }: MessageViewProps & Omit<ActionProps, "sources">) {
  const sources = item.parts.flatMap(part => part.type === "source" ? [part.source] : []);
  return <ActionConversationMessageFrame {...props} item={item} identity={messageIdentity(item, renderActivityLabel)}
    sources={sources.length ? <CitationProvider sources={sources} mode="provided"><CitationList mode="provided" /></CitationProvider> : undefined} />;
}

function Transcript({
  items,
  initialPosition = "end",
  follow = "when-at-end",
  children,
  announcement,
}: {
  items: readonly ChatMessage[];
  initialPosition?: "start" | "end";
  follow?: "when-at-end" | "never";
  children?: ReactNode;
  announcement?: string;
}) {
  return (
    <Conversation label="Support conversation" initialPosition={initialPosition} follow={follow} announcement={announcement} currentUserId="rina" participants={SUPPORT_PARTICIPANTS}>
      <ConversationContent>
        {items.map((item) => <ConversationItem key={item.id} id={item.id} message={item}><ConversationMessageView item={item} /></ConversationItem>)}
        {children}
      </ConversationContent>
      <ConversationScrollButton />
    </Conversation>
  );
}

export function BasicConversationDemo() {
  const items: ChatMessage[] = [
    message("review-own", "user", "Can you confirm the retry check before we send the rollout note?", 0, { id: "rina", name: "Rina", kind: "human" }),
    message("review-human", "user", "The patch is in staging. Priya is checking the final run now.", 1, { id: "marta", name: "Marta Chen", kind: "human" }),
    { ...message("review-agent", "assistant", "The retry check is the remaining launch risk. Priya owns the fix; wait for her confirmation before sending the note.", 2, { id: "launch-analyst", name: "Launch analyst", kind: "agent" }), parts: [{ type: "activity", id: "review-work", event: { id: "review-check", kind: "review", state: "complete", label: "Checked the retry status", description: "Staging is ready; the final retry confirmation is still pending." } }, { type: "text", text: "The retry check is the remaining launch risk. Priya owns the fix; wait for her confirmation before sending the note." }] },
  ];
  return <div data-preview-wide><Conversation label="Launch review" currentUserId="rina" participants={REVIEW_PARTICIPANTS}><ConversationContent>{items.map((item) => <ConversationItem key={item.id} id={item.id} message={item}><ConversationMessageView item={item} renderActivityLabel={activitySpeaker} /></ConversationItem>)}</ConversationContent></Conversation></div>;
}

export default BasicConversationDemo;

export function Thumbnail() {
  const items: ChatMessage[] = [
    { id: "thumbnail-user-1", actor: "user", parts: [{ type: "text", text: "Ready to review?" }] },
    { id: "thumbnail-assistant", actor: "assistant", parts: [{ type: "text", text: "The brief is ready." }] },
    { id: "thumbnail-user-2", actor: "user", parts: [{ type: "text", text: "Let’s take a look." }] },
  ];
  return <div className="thumbnail-conversation"><Conversation label="Brief review conversation" initialPosition="start" follow="never" currentUserId="rina" participants={SUPPORT_PARTICIPANTS} style={{ "--conversation-height": "176px" } as CSSProperties}><ConversationContent style={{ paddingBlock: 0, minBlockSize: 0 }}>{items.map((item) => <ConversationItem key={item.id} id={item.id} message={item}><ConversationMessageView item={item} /></ConversationItem>)}</ConversationContent></Conversation></div>;
}

export function ReadOnlyConversationDemo() {
  return <div data-preview-wide><Transcript items={BASIC_MESSAGES} initialPosition="start" follow="never" /></div>;
}

export function StreamStopConversationDemo() {
  const [phase, setPhase] = useState<"idle" | "streaming" | "complete" | "stopped">("idle");
  const [chunkCount, setChunkCount] = useState(0);
  const timer = useRef<number | undefined>(undefined);
  const run = useRef(0);
  const streamChunks = ["I am checking the receipt details", "\nThe total is confirmed now.", "\nThe receipt is ready to send."];
  const streamText = streamChunks.slice(0, chunkCount).join("");
  useEffect(() => () => {
    run.current += 1;
    if (timer.current) window.clearTimeout(timer.current);
  }, []);
  useEffect(() => {
    if (phase !== "streaming" || chunkCount === 0 || chunkCount >= streamChunks.length) return;
    const currentRun = run.current;
    timer.current = window.setTimeout(() => {
      if (currentRun !== run.current) return;
      setChunkCount((value) => {
        const next = Math.min(streamChunks.length, value + 1);
        if (next >= streamChunks.length) setPhase("complete");
        return next;
      });
    }, 420);
    return () => { if (timer.current) window.clearTimeout(timer.current); };
  }, [chunkCount, phase, streamChunks.length]);
  const items = useMemo(() => [...BASIC_MESSAGES, ...(chunkCount > 0 ? [message("streaming", "assistant", streamText, 2, { id: "support" })] : [])], [chunkCount, streamText]);
  return (
    <div data-preview-wide>
      <Transcript items={items.map((item) => item.id === "streaming" ? { ...item, status: phase === "streaming" ? "streaming" : phase === "complete" ? "complete" : "stopped" } : item)} announcement={phase === "streaming" ? "Assistant is checking the receipt." : phase === "complete" ? "Assistant response is ready." : phase === "stopped" ? "Assistant response stopped." : ""} />
      <div className="ui-row">
        <Button onClick={() => { run.current += 1; setChunkCount(1); setPhase("streaming"); }} disabled={phase === "streaming"}>Start response</Button>
        <Button variant="outline" onClick={() => { run.current += 1; if (timer.current) window.clearTimeout(timer.current); setPhase("stopped"); }} disabled={phase !== "streaming"}>Stop</Button>
      </div>
    </div>
  );
}

export function ReadEarlierConversationDemo() {
  const [extra, setExtra] = useState(0);
  const items = [...BASIC_MESSAGES, ...Array.from({ length: 16 + extra }, (_, index) => message(`later-${index}`, index % 2 ? "assistant" : "user", `Later update ${index + 1} is ready.`, index + 3))];
  return (
    <div data-preview-wide>
      <Transcript items={items}>
      </Transcript>
      <div className="ui-row"><Button onClick={() => setExtra((value) => value + 1)}>Add newer reply</Button></div>
    </div>
  );
}

export function LoadEarlierConversationDemo() {
  const [history, setHistory] = useState<ChatMessage[]>(() => Array.from({ length: 16 }, (_, index) => message(`history-${index}`, "assistant", `Earlier note ${index + 1} is already in the transcript.`, index - 16)));
  const current = [...history, ...BASIC_MESSAGES];
  return (
    <div data-preview-wide>
      <Transcript items={current} />
      <div className="ui-row"><Button onClick={() => setHistory((value) => [...Array.from({ length: 3 }, (_, index) => message(`history-${value.length + index}`, "user", `Earlier note ${value.length + index + 1}.`, -(value.length + index + 3))), ...value])}>Load earlier history</Button></div>
    </div>
  );
}

export function GroupedConversationDemo() {
  const [vote, setVote] = useState<"up" | "down" | null>(null);
  const [feedback, setFeedback] = useState("");
  const grouped: ChatMessage[] = [
    message("group-1", "user", "The launch review is ready. I’ve grouped the rollout risks and current owners below.", 10, { id: "marta", name: "Marta Chen", kind: "human" }),
    message("group-2", "user", "Staging still needs the retry check, and support needs the final handoff.", 11, { id: "marta", name: "Marta Chen", kind: "human" }),
    {
      ...message("group-3", "assistant", "I checked the runbook and staging status. The retry check is the remaining launch blocker; Priya owns it, while Leon can prepare the support handoff in parallel.", 12, { id: "launch-analyst", name: "Launch analyst", kind: "agent" }),
      parts: [
        { type: "activity", id: "launch-review-activity", event: { id: "launch-review-check", kind: "review", state: "complete", label: "Checked runbook and staging status" } },
        { type: "text", id: "launch-review-answer", text: "I checked the runbook and staging status. The retry check is the remaining launch blocker; Priya owns it, while Leon can prepare the support handoff in parallel." },
        { type: "source", id: "launch-runbook-source", source: { id: "launch-runbook-source", type: "document", title: "Release runbook", document: { name: "release-runbook.md" } } },
      ],
    },
    message("group-4", "user", "Keep the rollout on hold until Priya confirms the retry check.", 13, { id: "rina", name: "Rina", kind: "human" }),
  ];
  return (
    <div data-preview-wide>
      <Conversation label="Launch review conversation" currentUserId="rina" participants={REVIEW_PARTICIPANTS} initialPosition="start" follow="never">
        <ConversationContent>
          <ConversationItem id={grouped[0].id} message={grouped[0]}><ActionConversationMessageView renderTimestamp={messageTimestamp} item={grouped[0]} actions={{}} /></ConversationItem>
          <ConversationItem id={grouped[1].id} message={grouped[1]}><ActionConversationMessageView renderTimestamp={messageTimestamp} item={grouped[1]} actions={{}} /></ConversationItem>
          <Marker variant="separator">Today</Marker>
          <ConversationItem id={grouped[2].id} message={grouped[2]}><ActionConversationMessageView renderTimestamp={messageTimestamp} item={grouped[2]} renderActivityLabel={activitySpeaker} actions={{ metadataPlacement: "end", vote, onVote: setVote, onShare: async () => { if (!navigator.share) { setFeedback("Sharing is unavailable."); return; } try { await navigator.share({ text: grouped[2].parts.flatMap(part => part.type === "text" ? [part.text] : []).join("\n") }); } catch { setFeedback("Sharing was cancelled."); } }, onDownload: () => { const text = grouped[2].parts.flatMap(part => part.type === "text" ? [part.text] : []).join("\n"); const url = URL.createObjectURL(new Blob([text], { type: "text/plain" })); const link = document.createElement("a"); link.href = url; link.download = "launch-analysis.txt"; link.click(); URL.revokeObjectURL(url); } }} /></ConversationItem>
          <ConversationItem id={grouped[3].id} message={grouped[3]}><ActionConversationMessageView renderTimestamp={messageTimestamp} item={grouped[3]} actions={{}} /></ConversationItem>
        </ConversationContent>
      </Conversation>
      <span className="ui-sr-only" role="status">{feedback}</span>
    </div>
  );
}
export { BasicConversationDemo as ConversationDemo };

function ConversationContextExample({ label, items, currentUserId, participants }: {
  label: string;
  items: readonly ChatMessage[];
  currentUserId?: string;
  participants?: readonly ConversationParticipant[];
}) {
  const [vote, setVote] = useState<"up" | "down" | null>(null);
  const [feedback, setFeedback] = useState("");
  const actionsForAgent = (text: string): Omit<MessageActionsProps, "text" | "timestamp" | "sources"> => ({
    vote,
    onVote: setVote,
    onShare: async () => {
      if (!navigator.share) { setFeedback("Sharing is unavailable."); return; }
      try { await navigator.share({ text }); } catch { setFeedback("Sharing was cancelled."); }
    },
    onDownload: () => {
      const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
      const link = document.createElement("a"); link.href = url; link.download = "conversation-reply.txt"; link.click(); URL.revokeObjectURL(url);
    },
  });
  return <div data-preview-wide><Conversation label={label} currentUserId={currentUserId} participants={participants}>
    <ConversationContent>{items.map(item => <ConversationItem key={item.id} id={item.id} message={item}><ActionConversationMessageView item={item} renderTimestamp={messageTimestamp} actions={item.actor === "assistant" ? actionsForAgent(item.parts.flatMap(part => part.type === "text" ? [part.text] : []).join("\n")) : undefined} /></ConversationItem>)}</ConversationContent>
  </Conversation><span className="ui-sr-only" role="status">{feedback}</span></div>;
}

export function OneToOneConversationDemo() {
  const participants = [{ id: "rina", name: "Rina", kind: "human" as const }, { id: "support", name: "Support agent", kind: "agent" as const }];
  const [vote, setVote] = useState<"up" | "down" | null>(null);
  const [feedback, setFeedback] = useState("");
  const items: ChatMessage[] = [
    message("dm-user", "user", "Can you check the delivery estimate?", 20, participants[0]),
    { ...message("dm-agent", "assistant", "The carrier expects it before 8 PM.", 21, participants[1]), parts: [{ type: "activity", id: "carrier-check", event: { id: "carrier-check", kind: "lookup", state: "complete", label: "Checked carrier updates", meta: "14s", description: "The latest estimate remains before 8 PM." } }, { type: "text", text: "The carrier expects it before 8 PM." }, { type: "source", id: "delivery-policy", source: { id: "delivery-policy", type: "document", title: "Delivery policy", document: { name: "delivery-policy.md" } } }] },
  ];
  const download = () => { const url = URL.createObjectURL(new Blob(["The carrier expects it before 8 PM."], { type: "text/plain" })); const link = document.createElement("a"); link.href = url; link.download = "delivery-estimate.txt"; link.click(); URL.revokeObjectURL(url); };
  const share = async () => { if (!navigator.share) { setFeedback("Sharing is unavailable."); return; } try { await navigator.share({ text: "The carrier expects it before 8 PM." }); } catch { setFeedback("Sharing was cancelled."); } };
  return <div data-preview-wide><Conversation label="One-to-one support conversation" currentUserId="rina" participants={participants}><ConversationContent>{items.map(item => <ConversationItem key={item.id} id={item.id} message={item}><ActionConversationMessageView item={item} renderTimestamp={messageTimestamp} renderActivityLabel={activitySpeaker} actions={item.actor === "assistant" ? { vote, onVote: setVote, onShare: () => void share(), onDownload: download } : undefined} /></ConversationItem>)}</ConversationContent></Conversation><span className="ui-sr-only" role="status">{feedback}</span></div>;
}

export function GroupConversationDemo() {
  const participants = [...REVIEW_PARTICIPANTS, { id: "leon", name: "Leon", kind: "human" as const }];
  const items = [message("group-marta", "user", "I own regional coverage.", 22, participants[1]), message("group-rina", "user", "I will confirm the decision after staging passes.", 23, participants[0]), message("group-leon", "user", "I can prepare the support handoff.", 24, participants[3])];
  return <div data-preview-wide><Conversation label="Launch review group" currentUserId="rina" participants={participants}>
    <ConversationContent>{items.map(item => <ConversationItem key={item.id} id={item.id} message={item}>
      <Message actor="user" senderId={item.author?.id}>
        <MessageAvatar><MessageSender name={item.author?.name} kind="human" seed={item.author?.id} showName={false} /></MessageAvatar>
        <MessageContent>
          <MessageHeader>{item.author?.name}</MessageHeader>
          <MessageBody>{item.parts.map(part => part.type === "text" ? part.text : null)}{messageTimestamp(new Date(item.createdAt!), true)}</MessageBody>
        </MessageContent>
      </Message>
    </ConversationItem>)}</ConversationContent>
  </Conversation></div>;
}

export function MultiHumanAgentConversationDemo() {
  const participants = [
    { id: "rina", name: "Rina", kind: "human" as const },
    { id: "marta", name: "Marta Chen", kind: "human" as const },
    { id: "leon", name: "Leon", kind: "human" as const },
    { id: "launch-analyst", name: "Launch analyst", kind: "agent" as const },
  ];
  const items: ChatMessage[] = [
    message("human-agent-rina", "user", "Keep the rollout paused until regional coverage is confirmed.", 34, participants[0]),
    message("human-agent-marta", "user", "Coverage is confirmed for the first cohort.", 35, participants[1]),
    { ...message("human-agent-launch", "assistant", "The retry check passed; the release runbook is ready.", 36, participants[3]), parts: [{ type: "text", text: "The retry check passed; the release runbook is ready." }, { type: "source", id: "human-agent-runbook", source: { id: "human-agent-runbook", type: "document", title: "Release runbook", document: { name: "release-runbook.md" } } }] },
  ];
  return <ConversationContextExample label="Multi-human review with one agent" currentUserId="rina" participants={participants} items={items} />;
}

export function MultiAgentConversationDemo() {
  const participants = [{ id: "rina", name: "Rina", kind: "human" as const }, { id: "launch-analyst", name: "Launch analyst", kind: "agent" as const }, { id: "risk-reviewer", name: "Risk reviewer", kind: "agent" as const }];
  const items: ChatMessage[] = [
    message("multi-rina", "user", "Review the rollout before we expand access.", 25, participants[0]),
    { ...message("multi-launch", "assistant", "The retry check is the remaining blocker.", 26, participants[1]), parts: [{ type: "text", text: "The retry check is the remaining blocker." }, { type: "source", id: "multi-runbook", source: { id: "multi-runbook", type: "document", title: "Release runbook", document: { name: "release-runbook.md" } } }] },
    { ...message("multi-risk", "assistant", "Keep the rollout paused until the error-rate sample is complete.", 27, participants[2]), parts: [{ type: "text", text: "Keep the rollout paused until the error-rate sample is complete." }, { type: "source", id: "multi-risk-sample", source: { id: "multi-risk-sample", type: "document", title: "Error-rate sample", document: { name: "error-rate-sample.csv" } } }] },
  ];
  return <ConversationContextExample label="Multi-agent launch review" currentUserId="rina" participants={participants} items={items} />;
}

export function MultiPartyConversationDemo() {
  const participants = [
    { id: "rina", name: "Rina", kind: "human" as const },
    { id: "marta", name: "Marta Chen", kind: "human" as const },
    { id: "launch-analyst", name: "Launch analyst", kind: "agent" as const },
    { id: "risk-reviewer", name: "Risk reviewer", kind: "agent" as const },
  ];
  const items: ChatMessage[] = [
    message("multi-party-rina", "user", "Review the rollout and keep staging on hold until the owners confirm.", 30, participants[0]),
    message("multi-party-marta", "user", "I’ll confirm regional coverage before the review.", 31, participants[1]),
    { ...message("multi-party-analyst", "assistant", "The retry check is the remaining blocker; Priya owns the next update.", 32, participants[2]), parts: [{ type: "text", text: "The retry check is the remaining blocker; Priya owns the next update." }, { type: "source", id: "group-runbook", source: { id: "group-runbook", type: "document", title: "Release runbook", document: { name: "release-runbook.md" } } }] },
    { ...message("multi-party-risk", "assistant", "Keep the rollout paused until the error-rate sample is complete.", 33, participants[3]), parts: [{ type: "text", text: "Keep the rollout paused until the error-rate sample is complete." }, { type: "source", id: "group-status", source: { id: "group-status", type: "document", title: "Error-rate sample", document: { name: "error-rate-sample.csv" } } }] },
  ];
  return <ConversationContextExample label="Multi-human, multi-agent launch review" currentUserId="rina" participants={participants} items={items} />;
}

export function UnknownParticipantConversationDemo() {
  const participants = [{ id: "rina", name: "Rina", kind: "human" as const }, { id: "support", name: "Support", kind: "agent" as const }];
  return <ConversationContextExample label="Conversation with an unknown sender" currentUserId="rina" participants={participants} items={[message("unknown-rina", "user", "Please review this handoff.", 28, participants[0]), message("unknown-sender", "assistant", "This sender is not in the supplied roster.", 29, { id: "external-reviewer", name: "External reviewer", kind: "agent" })]} />;
}

export function LegacyConversationDemo() {
  return <ConversationContextExample label="Legacy conversation without roster" items={BASIC_MESSAGES} />;
}

export function NewTurnAnchorConversationDemo() {
  const [turn, setTurn] = useState(0);
  const [growth, setGrowth] = useState(0);
  const items = [...BASIC_MESSAGES, ...(turn ? [message(`turn-${turn}`, "user", `New question ${turn} starts here.`, 4 + turn, { id: "rina", name: "Rina" }), message(`turn-answer-${turn}`, "assistant", `I will keep this turn at the reading edge.${" More detail arrives.".repeat(growth)}`, 5 + turn)] : [])];
  return (
    <div data-preview-wide>
      <Conversation label="Anchored support conversation">
        <ConversationContent>
          {items.map((item) => <ConversationItem key={item.id} id={item.id} message={item} anchor={item.id === `turn-${turn}`}><ConversationMessageView item={item} /></ConversationItem>)}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>
      <div className="ui-row"><Button onClick={() => { setGrowth(0); setTurn((value) => value + 1); }}>Start new turn</Button><Button variant="outline" onClick={() => setGrowth((value) => value + 1)} disabled={!turn}>Add stream detail</Button></div>
    </div>
  );
}

export function LongRichConversationDemo() {
  const workspacePhotoUrl = useDemoAssetUrl("/attachments/workspace.jpg");
  const shippingPolicyUrl = useDemoSourceUrl("receipt-policy.html");
  const receiptMessages: readonly ChatMessage[] = [
    {
      id: "receipt-request",
      actor: "user",
      author: { id: "rina", name: "Rina" },
      createdAt: new Date(Date.UTC(2026, 9, 2, 9, 14, 0)).toISOString(),
      parts: [
        {
          type: "text",
          id: "receipt-request-text",
          text: "Can you confirm when order **R-1048** will arrive? I attached a workspace photo and the receipt for reference.",
        },
        { type: "file", id: "delivery-photo", name: "workspace.jpg", url: workspacePhotoUrl, mediaType: "image/jpeg", status: "ready" },
        { type: "file", id: "order-receipt", name: "order-R-1048.pdf", mediaType: "application/pdf", size: 53248, status: "ready" },
      ],
    },
    {
      id: "receipt-check",
      actor: "assistant",
      author: { id: "support", name: "Support" },
      createdAt: new Date(Date.UTC(2026, 9, 2, 9, 15, 0)).toISOString(),
      parts: [
        {
          type: "text",
          id: "receipt-check-text",
          text: "I found the order and checked the latest carrier scan. It is **out for delivery today**, with an expected arrival before 8:00 PM.",
        },
        {
          type: "activity",
          id: "receipt-activity",
          event: { id: "receipt-activity-event", kind: "lookup", state: "complete", label: "Checked order R-1048", description: "Matched the receipt to the carrier scan." },
        },
        {
          type: "tool",
          id: "carrier-lookup",
          name: "Carrier tracking",
          state: "output-ready",
          input: { orderId: "R-1048" },
          output: { status: "out-for-delivery", eta: "Today before 8:00 PM" },
        },
        { type: "source", id: "shipping-policy", source: { id: "shipping-policy", type: "url", title: "Delivery estimates", url: shippingPolicyUrl, domain: "Support guide", snippet: "Carrier estimates can change during the delivery day." } },
        { type: "citation-anchor", id: "shipping-policy-citation", sourceIds: ["shipping-policy"], label: "Delivery estimate guidance" },
      ],
    },
    {
      id: "receipt-follow-up",
      actor: "user",
      author: { id: "rina", name: "Rina" },
      createdAt: new Date(Date.UTC(2026, 9, 2, 9, 17, 0)).toISOString(),
      parts: [{ type: "text", id: "receipt-follow-up-text", text: "Thanks. Please let me know if the scan changes." }],
    },
    {
      id: "receipt-confirmation",
      actor: "assistant",
      author: { id: "support", name: "Support" },
      createdAt: new Date(Date.UTC(2026, 9, 2, 9, 18, 0)).toISOString(),
      parts: [{ type: "text", id: "receipt-confirmation-text", text: "I will keep the order details here. Your receipt remains available in the attached PDF." }],
    },
  ];
  return (
    <div data-preview-wide>
      <Conversation label="Long rich conversation" currentUserId="rina" participants={SUPPORT_PARTICIPANTS}>
        <ConversationContent>
          {receiptMessages.map((item) => <ConversationItem key={item.id} id={item.id} message={item}>
            <Message actor={item.actor} status={item.status} label={`${item.author?.name ?? item.actor} message`}>
              <MessageBody><MessageParts parts={item.parts} /></MessageBody>
            </Message>
          </ConversationItem>)}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>
    </div>
  );
}
