import { VoiceMessageContent } from "../ui/voice-message";
import { AgentProviderMark } from "./agent-provider-mark";
import { CircleCheck } from "lucide-react";
import { useState, type ReactNode } from "react";
import { MessageParts } from "@/components/ui/message-parts";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { MessageSender } from "@/components/ui/message-sender";
import { MessageActions } from "@/components/ui/message-actions";
import { MessageFooterRecipeDemo } from "../ui/emoji-icon-picker";
import { useDemoAssetUrl } from "./demo-source-url";
import { Activity, ActivityContent, ActivityEventRow, ActivityList, ActivityTitle, ActivityTrigger } from "@/components/ui/activity";
import { Marker } from "@/components/ui/marker";
import { Citation, CitationList, CitationProvider } from "@/components/ui/citation";
import { Button } from "@/components/ui/button";
import {
  Message,
  MessageAvatar,
  MessageBody,
  MessageContent,
  MessageFooter,
  MessageExpandButton,
  MessageGroup,
  MessageHeader,
  MessageMeta,
  MessageReactions,
} from "@/components/ui/message";
import "../component-thumbnails.css";

export function PlainMessageDemo() {
  return (
    <Message actor="assistant">
      <MessageBody>
        Staging is stable. Rollout coverage and the support handoff still need
        owners.
      </MessageBody>
    </Message>
  );
}

export function SubtleAltMessageDemo() {
  return <div data-preview-wide style={{ display: "grid", gap: "var(--space-3)" }}>
    <Message actor="user"><MessageBody>I’ll confirm regional coverage before Friday.</MessageBody></Message>
    <Message actor="user" self={false}><MessageBody>Marta will confirm regional coverage before Friday.</MessageBody></Message>
  </div>;
}
export const MutedMessageDemo = SubtleAltMessageDemo;
export const TintedMessageDemo = SubtleAltMessageDemo;

export function SolidMessageDemo() {
  return (
    <Message actor="user">
      <MessageBody appearance="solid">
        I’ll own the support handoff.
      </MessageBody>
    </Message>
  );
}

export function OutlineMessageDemo() {
  return (
    <Message actor="assistant">
      <MessageBody appearance="outline">
        Staging: Priya will confirm the retry fix.
      </MessageBody>
    </Message>
  );
}

export function CriticalMessageDemo() {
  const [state, setState] = useState<"error" | "sent" | "deleted">("error");
  if (state === "deleted") return <span role="status">Unsent message deleted.</span>;
  const failed = state === "error";
  return <Message actor="user" status={failed ? "error" : "complete"} actionsReveal={false} metadataAtRest>
    <MessageContent>
      <MessageBody appearance={failed ? "critical" : "subtle"}>
        Can we move the rollout review to Friday?
        <MessageMeta placement="inline"><span role="status" data-delivery-status={failed ? "failed" : "sent"}>{failed ? "Not sent" : "Sent"}</span></MessageMeta>
      </MessageBody>
      {failed && <MessageFooter><MessageActions text="Can we move the rollout review to Friday?" failed onRetry={() => setState("sent")} onDelete={() => setState("deleted")} /></MessageFooter>}
    </MessageContent>
  </Message>;
}

const footerSources = [{ id: "release-runbook", type: "url" as const, title: "Release runbook", url: "https://example.com/runbook" }];
export function MessageFooterPersistenceDemo() {
  return <CitationProvider sources={footerSources} mode="provided"><div data-preview-wide style={{ display: "grid", gap: "var(--space-4)" }}>
    <MessageFooterRecipeDemo position="inline" actionsReveal={false} metadataAtRest />
    <MessageFooterRecipeDemo position="inline" actionsReveal metadataAtRest />
  </div></CitationProvider>;
}

export function MessageFooterPositionDemo() {
  return <CitationProvider sources={footerSources} mode="provided"><div data-preview-wide style={{ display: "grid", gap: "var(--space-4)" }}>
    <MessageFooterRecipeDemo position="inline" actionsReveal={false} metadataAtRest />
    <MessageFooterRecipeDemo position="floating" actionsReveal={false} metadataAtRest />
  </div></CitationProvider>;
}

export function MessageFooterMetadataDemo() {
  return <CitationProvider sources={footerSources} mode="provided"><div data-preview-wide style={{ display: "grid", gap: "var(--space-2)" }}>
    <Message actor="user" metadataAtRest><MessageContent><MessageBody appearance="subtle">Can we move the rollout review to Friday?<MessageMeta placement="inline"><time dateTime="2026-11-09T09:42:00+07:00">9:42 AM</time><span>Edited</span></MessageMeta></MessageBody></MessageContent></Message>
    <MessageFooterRecipeDemo position="inline" actionsReveal={false} metadataAtRest deliveryInBubble />
    <Message actor="assistant" metadataAtRest><MessageContent><MessageBody>The staging check passed and Priya owns the coverage review.</MessageBody><MessageFooter><MessageActions text="The staging check passed and Priya owns the coverage review." timestamp="9:46 AM" sources={<CitationList mode="provided" />} /></MessageFooter></MessageContent></Message>
  </div></CitationProvider>;
}

function ReactionButton({
  label,
  emoji,
  count,
  defaultSelected = false,
}: {
  label: string;
  emoji: string;
  count: number;
  defaultSelected?: boolean;
}) {
  const [selected, setSelected] = useState(defaultSelected);
  const total = count + Number(selected);
  return (
    <Button
      variant="ghost"
      size="xs"
      aria-label={`${label}, ${total} reactions`}
      aria-pressed={selected}
      onClick={() => setSelected((value) => !value)}
    >
      <span className="ui-message-reaction-emoji" aria-hidden="true">{emoji}</span><span className="ui-message-reaction-count">{total}</span>
    </Button>
  );
}

export function MessagePreviewDemo() {
  const [vote, setVote] = useState<"up" | "down" | null>(null);
  const [feedback, setFeedback] = useState("");
  const answer = "Staging data is stale across all regions.\nRollout still has no owner. Priya holds staging, support sits with you, and the reply for Marta waits on the final numbers.\nTell me which risk to escalate first.";
  const share = async () => {
    if (!navigator.share) { setFeedback("Sharing is not available in this browser."); return; }
    try { await navigator.share({ title: "Launch review", text: answer }); }
    catch { setFeedback("Sharing was cancelled."); }
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([answer], { type: "text/plain" }));
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = "launch-review.txt"; anchor.click();
    URL.revokeObjectURL(url);
  };
  return (
    <CitationProvider citationOrder={["review", "runbook", "support", "status", "coverage"]} sources={[{ id: "review", type: "document", title: "launch-review.pdf", document: { name: "launch-review.pdf" } }, { id: "runbook", type: "document", title: "Release runbook", document: { name: "release-runbook.md" } }, { id: "support", type: "url", title: "support.acme.co", url: "https://support.acme.co" }, { id: "status", type: "document", title: "Staging status", document: { name: "staging-status.md" } }, { id: "coverage", type: "document", title: "Coverage review", document: { name: "coverage-review.md" } }]}>
      <div data-preview-wide style={{ display: "grid", gap: "var(--space-4)" }}>
        <Message actor="assistant">
          <MessageAvatar><Avatar name="Launch analyst" kind="agent" seed="launch-analyst" /></MessageAvatar>
          <MessageContent>
            <Activity status="complete"><ActivityTrigger><ActivityEventRow event={{ id: "launch-review", kind: "review", state: "complete", label: "Worked for 14s", icon: <CircleCheck size={14} color="var(--color-success)" /> }} title={<MessageHeader render={<ActivityTitle />}>Launch analyst</MessageHeader>} /></ActivityTrigger><ActivityContent><ActivityList events={[{ id: "worker", kind: "model", state: "complete", label: "Release readiness", description: "Compared launch owners, staging status, and the support handoff." }, { id: "status", kind: "source", state: "complete", label: "Staging status", meta: "retry fix needed" }]} /></ActivityContent></Activity>
          <MessageBody><p>Staging data is stale across all regions. <Citation sourceIds={["review"]} /></p><p>Rollout still has no owner. Priya holds staging, support sits with you, and the reply for Marta waits on the final numbers. <Citation sourceIds={["support", "status", "coverage"]} /></p><p>Tell me which risk to escalate first.</p></MessageBody>
          <MessageFooter><MessageActions text={answer} vote={vote} onVote={setVote} onShare={() => void share()} onDownload={download} sources={<CitationList />} /></MessageFooter>
        </MessageContent></Message>
        <span className="ui-sr-only" role="status">{feedback}</span>
      </div>
    </CitationProvider>
  );
}

export function MessageThumbnailDemo() {
  return (
    <CitationProvider sources={footerSources} mode="provided"><div className="thumbnail-message" data-preview-wide><Message actor="assistant"><MessageAvatar><MessageSender name="Launch analyst" kind="agent" showName={false} /></MessageAvatar><MessageContent><MessageHeader>Launch analyst</MessageHeader><MessageBody>The retry check is the remaining launch risk; Priya owns the fix.</MessageBody><MessageFooter><MessageActions text="The retry check is the remaining launch risk; Priya owns the fix." sources={<CitationList mode="provided" />} /></MessageFooter></MessageContent></Message></div></CitationProvider>
  );
}

export function MessageIdentityDemo() {
  return (
    <div data-preview-wide style={{ display: "grid", gap: "var(--space-4)" }}>
      <Message actor="user" self={false} align="start"><MessageContent><MessageHeader>Marta Chen</MessageHeader><MessageBody>Regional coverage is ready for review.</MessageBody></MessageContent></Message>
      <Message actor="user" self={false} align="start"><MessageAvatar><Avatar name="Marta Chen" kind="human" seed="marta-chen" aria-hidden="true" /></MessageAvatar><MessageContent><MessageHeader>Marta Chen</MessageHeader><MessageBody>I’ll check the final rollout coverage.</MessageBody></MessageContent></Message>
      <Message actor="user" self={false} align="start"><MessageContent><MessageHeader>Marta Chen <Badge variant="subtle">Product manager</Badge></MessageHeader><MessageBody>The owners are listed in the review.</MessageBody></MessageContent></Message>
      <Message actor="user" self={false} align="start"><MessageContent><MessageHeader>Marta Chen <time dateTime="2026-11-09T09:42:00+07:00">9:42 AM</time></MessageHeader><MessageBody>Staging passed. I’ll watch the first cohort.</MessageBody></MessageContent></Message>
    </div>
  );
}

export function GroupedMessageDemo() {
  return (
    <MessageGroup>
      <Message actor="user" self={false} senderId="marta" align="start">
        <MessageAvatar>
          <Avatar name="Marta" initials="M" kind="human" aria-hidden="true" />
        </MessageAvatar>
        <MessageContent>
          <MessageHeader>Marta</MessageHeader>
          <MessageBody>
            The staged release is ready.
          </MessageBody>
        </MessageContent>
      </Message>
      <Message actor="user" self={false} senderId="marta" align="start">
        <MessageBody>The retry fix is merged.</MessageBody>
      </Message>
      <Message actor="user" self={false} senderId="marta" align="start">
        <MessageBody>
          I’ll watch the first cohort after release.
        </MessageBody>
      </Message>
    </MessageGroup>
  );
}

export function MessageReactionsDemo() {
  return (
    <Message actor="user" self={false} align="start">
      <MessageContent>
        <MessageHeader>Marta</MessageHeader>
        <MessageBody>
          The staged rollout is ready for review.
          <MessageReactions side="bottom" align="end">
            <ReactionButton
              label="Thumbs up"
              emoji="👍"
              count={1}
              defaultSelected
            />
          </MessageReactions>
        </MessageBody>
      </MessageContent>
    </Message>
  );
}

export function MessageAlignmentDemo() {
  return (
    <div data-preview-wide>
      <Message actor="user" self={false} align="start" senderId="marta">
        <MessageBody>Marta will confirm the retry check.</MessageBody>
      </Message>
      <Message actor="assistant" align="start" senderId="launch-analyst">
        <MessageBody>The retry fix is merged.</MessageBody>
      </Message>
      <Marker variant="separator">Today</Marker>
      <Message actor="user" align="end">
        <MessageBody>I’ll take the support handoff.</MessageBody>
      </Message>
    </div>
  );
}

export function MultiplayerMessageDemo() {
  return (
    <div data-preview-wide>
      <Message actor="user" self={false} align="start">
        <MessageAvatar>
          <MessageSender name="Marta" showName={false} />
        </MessageAvatar>
        <MessageContent>
          <MessageHeader>Marta</MessageHeader>
          <MessageBody>
            I’ll own rollout coverage.
          </MessageBody>
        </MessageContent>
      </Message>
      <Message actor="assistant" senderId="agent-openai">
        <MessageAvatar>
          <MessageSender showName={false} kind="agent" avatarUrl="/avatars/agent-openai.svg" providerLabel="OpenAI" providerMark={<AgentProviderMark provider="openai" />} />
        </MessageAvatar>
        <MessageContent>
          <MessageHeader>Agent</MessageHeader>
          <MessageBody>
            Rollout now has an owner. Staging and support still need one.
          </MessageBody>
        </MessageContent>
      </Message>
      <Message actor="assistant" senderId="agent-claude">
        <MessageAvatar>
          <MessageSender showName={false} kind="agent" avatarUrl="/avatars/agent-claude.svg" providerLabel="Anthropic Claude" providerMark={<AgentProviderMark provider="anthropic" />} />
        </MessageAvatar>
        <MessageContent>
          <MessageHeader>Agent</MessageHeader>
          <MessageBody>Support is ready to cover the first cohort.</MessageBody>
        </MessageContent>
      </Message>
      <Message actor="user" align="end">
        <MessageBody>I’ll take the support handoff.</MessageBody>
      </Message>
    </div>
  );
}

export function SenderFooterMessageDemo() {
  const files = ["launch-review.pdf", "owner-checklist.pdf", "staging-notes.txt", "support-handoff.md"].map((name, index) => ({ type: "file" as const, id: `pack-${index}`, name, mediaType: "application/pdf", size: 245760, status: "ready" as const }));
  return <div data-preview-wide style={{ display: "grid", gap: "var(--space-4)" }}>
    <Message actor="user"><MessageContent><MessageBody><MessageParts parts={[{ type: "text", id: "request", text: "Can you check the owners in this rollout plan?" }, ...files]} /></MessageBody><MessageFooter><MessageMeta><time dateTime="2026-11-09T09:42:00+07:00">9:42 AM</time></MessageMeta></MessageFooter></MessageContent></Message>
    <Message actor="user" self={false} senderId="marta"><MessageAvatar><Avatar name="Marta Chen" kind="human" seed="marta" aria-hidden="true" /></MessageAvatar><MessageContent><MessageHeader>Marta Chen</MessageHeader><MessageBody><MessageParts parts={[{ type: "text", id: "remote-file-text", text: "The signed rollout plan is ready." }, { type: "file", id: "remote-plan", name: "signed-rollout-plan.pdf", mediaType: "application/pdf", size: 245760, status: "ready" }]} /></MessageBody><MessageFooter><MessageActions text="The signed rollout plan is ready." /></MessageFooter></MessageContent></Message>
    <Message actor="assistant" senderId="launch-analyst"><MessageAvatar><Avatar name="Launch analyst" kind="agent" seed="launch-analyst" aria-hidden="true" /></MessageAvatar><MessageContent><MessageHeader>Launch analyst</MessageHeader><MessageBody><MessageParts parts={[{ type: "text", id: "agent-file-text", text: "The evidence pack is ready." }, { type: "file", id: "agent-runbook", name: "release-runbook.md", mediaType: "text/plain", size: 8192, status: "ready" }]} /></MessageBody></MessageContent></Message>
  </div>;
}

export function MixedAttachmentMessageDemo() {
  const workspacePhotoUrl = useDemoAssetUrl("/attachments/workspace.jpg");
  const files = [
    { type: "file" as const, id: "mixed-photo", name: "staging-photo.jpg", mediaType: "image/jpeg", size: 438272, url: workspacePhotoUrl, status: "ready" as const },
    { type: "file" as const, id: "mixed-plan", name: "rollout-plan.pdf", mediaType: "application/pdf", size: 245760, status: "ready" as const },
    { type: "file" as const, id: "mixed-checklist", name: "owner-checklist.pdf", mediaType: "application/pdf", size: 122880, status: "ready" as const },
    { type: "file" as const, id: "mixed-notes", name: "staging-notes.txt", mediaType: "text/plain", size: 8192, status: "ready" as const },
  ];
  return <ContentSenderRows><MessageParts parts={[{ type: "text", id: "mixed-content", text: "Here is the launch review pack." }, ...files]} /></ContentSenderRows>;
}

export function AttachmentCountMessageDemo() {
  const workspacePhotoUrl = useDemoAssetUrl("/attachments/workspace.jpg");
  const files = [
    { type: "file" as const, id: "count-photo", name: "workspace.jpg", mediaType: "image/jpeg", size: 438272, url: workspacePhotoUrl, status: "ready" as const },
    { type: "file" as const, id: "count-plan", name: "rollout-plan.pdf", mediaType: "application/pdf", size: 245760, status: "ready" as const },
    { type: "file" as const, id: "count-checklist", name: "owner-checklist.pdf", mediaType: "application/pdf", size: 122880, status: "ready" as const },
    { type: "file" as const, id: "count-notes", name: "staging-notes.txt", mediaType: "text/plain", size: 8192, status: "ready" as const },
  ];
  return <div data-preview-wide style={{ display: "grid", gap: "var(--space-3)" }}>
    {[1, 2, 3, 4].map(count => <Message actor="user" key={count}><MessageContent><MessageBody><MessageParts parts={[{ type: "text", id: `count-label-${count}`, text: ["Could you review this photo before the launch?", "The photo and release plan are ready for handoff.", "I’m adding the owner checklist for today’s rollout.", "Here’s the full launch review pack."][count - 1] }, ...files.slice(0, count)]} /></MessageBody></MessageContent></Message>)}
  </div>;
}

export function LongMessageDemo() {
  const text = "Staging passed the retry check this morning. Priya will confirm the deployment window by 15:00, and Marta will watch the first cohort after release. Leon is preparing a support reply with the rollback steps. The rollout stays on hold until all three owners confirm their handoff. The current checklist records each follow-up and the evidence needed before expanding the first cohort.";
  const example = (actor: "user" | "assistant", self: boolean, name: string, time: string) => <Message actor={actor} self={self} key={name}>
    {!self && <MessageAvatar><Avatar name={name} kind={actor === "assistant" ? "agent" : "human"} seed={actor === "assistant" ? "gaze" : "dylan"} aria-hidden="true" /></MessageAvatar>}
    <MessageContent>
      {!self ? <MessageHeader>{name}</MessageHeader> : null}
      <MessageBody><MessageContent maxLines={actor === "user" ? 6 : undefined}>{text}</MessageContent><MessageFooter>{actor === "user" ? <MessageMeta><time dateTime="2026-11-09T09:42:00+07:00">{time}</time></MessageMeta> : null}{actor === "user" ? <MessageExpandButton /> : null}</MessageFooter></MessageBody>
    </MessageContent>
  </Message>;
  return <div data-preview-wide style={{ display: "grid", gap: "var(--space-4)" }}>
    {example("user", true, "You", "9:42 AM")}
    {example("user", false, "Marta Chen", "9:44 AM")}
    {example("assistant", false, "Launch analyst", "9:45 AM")}
  </div>;
}

function ContentSenderRows({ children }: { children: ReactNode }) {
  return <div data-preview-wide style={{ display: "grid", gap: "var(--space-4)" }}>
    <Message actor="user" senderId="rina"><MessageContent><MessageBody>{children}</MessageBody></MessageContent></Message>
    <Message actor="user" self={false} senderId="marta"><MessageAvatar><Avatar name="Marta Chen" kind="human" seed="marta" aria-hidden="true" /></MessageAvatar><MessageContent><MessageHeader>Marta Chen</MessageHeader><MessageBody>{children}</MessageBody></MessageContent></Message>
    <Message actor="assistant" senderId="launch-analyst"><MessageAvatar><Avatar name="Launch analyst" kind="agent" seed="launch-analyst" aria-hidden="true" /></MessageAvatar><MessageContent><MessageHeader>Launch analyst</MessageHeader><MessageBody>{children}</MessageBody></MessageContent></Message>
  </div>;
}

export function ImageMessageDemo() { const workspacePhotoUrl = useDemoAssetUrl("/attachments/workspace.jpg"); return <ContentSenderRows><MessageParts parts={[{ type: "text", id: "image-caption", text: "The release checklist is ready for review." }, { type: "file", id: "workspace-photo", name: "workspace.jpg", mediaType: "image/jpeg", size: 438272, url: workspacePhotoUrl, status: "ready" }]} /></ContentSenderRows>; }

export function ReplyMessageDemo() {
  return <ContentSenderRows><><blockquote><span>Marta Chen</span><br />Can we start the first cohort before support is ready?</blockquote><p>Keep the rollout on hold until Leon confirms the support handoff.</p></></ContentSenderRows>;
}

export function VoiceTranscriptDemo() { return <div data-preview-wide style={{ display: "grid", gap: "var(--space-4)" }}>
  <Message actor="user"><MessageContent><VoiceMessageContent /></MessageContent></Message>
  <Message actor="user" self={false} senderId="marta"><MessageAvatar><Avatar name="Marta Chen" kind="human" seed="marta" aria-hidden="true" /></MessageAvatar><MessageContent><MessageHeader>Marta Chen</MessageHeader><VoiceMessageContent /></MessageContent></Message>
  <Message actor="assistant" senderId="launch-analyst"><MessageAvatar><Avatar name="Launch analyst" kind="agent" seed="launch-analyst" aria-hidden="true" /></MessageAvatar><MessageContent><MessageHeader>Launch analyst</MessageHeader><VoiceMessageContent /></MessageContent></Message>
</div>; }

export function StreamingMessageDemo() {
  const [streaming, setStreaming] = useState(true);
  return (
    <div style={{ display: "grid", gap: "var(--space-2)", minWidth: 0 }}>
      <Message actor="assistant" status={streaming ? "streaming" : "stopped"}>
        <MessageBody>Checking the staged release…</MessageBody>
      </Message>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setStreaming((value) => !value)}
      >
        {streaming ? "Stop" : "Continue"}
      </Button>
    </div>
  );
}

export default function MessageDemo() {
  return <MessagePreviewDemo />;
}
