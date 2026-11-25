import { useEffect, useId, useState, type CSSProperties, type ReactNode } from "react";
import { Activity, ActivityLine, ActivityTitle } from "@/components/ui/activity";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import type { ChatMessage, ChatPart } from "@/components/ui/chat-model";
import { Conversation, ConversationContent, ConversationItem, type ConversationParticipant } from "@/components/ui/conversation";
import { Ellipsis } from "@/components/ui/loader";
import { Message, MessageAvatar, MessageBody, MessageContent, MessageFooter, MessageHeader } from "@/components/ui/message";
import { MessageParts, type MessagePartsProps } from "@/components/ui/message-parts";

const user = { id: "user", name: "You", kind: "human" } as const;
export const activityAgent = { id: "release-assistant", name: "Release assistant", kind: "agent" } as const;
const participants = [user, activityAgent];

export function ThinkingActivity() {
  return <Activity status="active"><ActivityLine state="active"><ActivityTitle>Thinking<Ellipsis /></ActivityTitle></ActivityLine></Activity>;
}

/** Demo composition only. Runtime snapshots render immediately, without a playback clock. */
export function ActivityConversationTurn({ prompt, response, children, composer, footer, renderers, onReplay, pendingIndicator, participants: roster = participants }: {
  prompt: string;
  response: ChatMessage;
  children?: ReactNode;
  composer?: ReactNode;
  footer?: ReactNode;
  renderers?: MessagePartsProps["renderers"];
  pendingIndicator?: ReactNode;
  onReplay: () => void;
  participants?: readonly ConversationParticipant[];
}) {
  const turnId = useId();
  const request: ChatMessage = { id: `${turnId}-prompt`, actor: "user", author: user, parts: [{ type: "text", text: prompt }] };
  const hasActivity = response.parts.some(part => part.type === "activity");
  const thinking = response.status === "streaming" && !children && !response.parts.some(part => part.type !== "text" || part.text.length > 0);
  return (
    <div data-preview-wide style={{ display: "grid", gap: "var(--space-4)", width: 560, maxWidth: "100%" }}>
      <Conversation label="Activity conversation" currentUserId={user.id} participants={roster} initialPosition="start" follow="never" style={{ "--conversation-height": "auto" } as CSSProperties}>
        <ConversationContent>
          <ConversationItem id={request.id} message={request}>
            <Message actor="user"><MessageBody><MessageParts parts={request.parts} /></MessageBody></Message>
          </ConversationItem>
          <ConversationItem id={`${turnId}-response`} message={response}>
            <Message actor="assistant" status={response.status} className="ui-activity-demo-message">
              <MessageAvatar style={hasActivity ? { marginBlockStart: "calc((var(--space-8) - var(--space-6)) / 2)" } : undefined}><Avatar name={response.author?.name ?? activityAgent.name} kind="agent" seed={response.author?.id ?? activityAgent.id} aria-hidden="true" /></MessageAvatar>
              <MessageContent>
                {!hasActivity ? <MessageHeader>{response.author?.name ?? activityAgent.name}</MessageHeader> : null}
                <MessageBody>
                  <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "var(--space-2)" }}>
                    {thinking ? pendingIndicator : null}
                    {children}
                    <MessageParts parts={response.parts} renderers={renderers} activityLabel={hasActivity && roster.length > 2 ? <MessageHeader render={<ActivityTitle />}>{response.author?.name ?? activityAgent.name}</MessageHeader> : undefined} />
                  </div>
                </MessageBody>
                <MessageFooter>{footer}<Button type="button" variant="outline" size="sm" onClick={onReplay}>Replay</Button></MessageFooter>
              </MessageContent>
            </Message>
          </ConversationItem>
        </ConversationContent>
      </Conversation>
      {composer}
    </div>
  );
}

/** Sample timing belongs to the docs; MessageParts consumes the same incremental data as runtime views. */
export function ActivityPlayback({ prompt, answer, children, composer, footer, renderers, workDuration = 1200, onReplay, participants, parts = [], pendingIndicator }: {
  prompt: string;
  answer: string;
  children: ReactNode | ((progress: number) => ReactNode);
  composer?: ReactNode;
  footer?: ReactNode;
  renderers?: MessagePartsProps["renderers"];
  workDuration?: number;
  onReplay?: () => void;
  participants?: readonly ConversationParticipant[];
  parts?: readonly ChatPart[];
  pendingIndicator?: ReactNode;
}) {
  const [run, setRun] = useState(0);
  const [tick, setTick] = useState(0);
  const [reduced, setReduced] = useState(false);
  const thinkingTicks = 15;
  const answerAt = thinkingTicks + Math.ceil(workDuration / 40);
  const end = answerAt + Math.ceil(answer.length / 2);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    if (reduced || tick >= end) return;
    const timer = window.setTimeout(() => setTick(value => value + 1), 40);
    return () => window.clearTimeout(timer);
  }, [tick, end, reduced]);
  const thinking = !reduced && tick < thinkingTicks;
  const text = reduced ? answer : answer.slice(0, Math.max(0, (tick - answerAt) * 2));
  const done = reduced || tick >= end;
  const progress = reduced ? 1 : Math.min(1, Math.max(0, (tick - thinkingTicks) / Math.max(1, answerAt - thinkingTicks)));
  const inlineActivity = parts.some(part => part.type === "activity");
  const visibleParts = thinking ? parts.filter(part => part.type === "activity").map(part => ({ ...part, event: { ...part.event, state: "active" as const, label: "is thinking", meta: undefined, description: undefined, children: undefined } })) : parts;
  const response: ChatMessage = {
    id: "activity-response", actor: "assistant", author: activityAgent, status: done ? "complete" : "streaming",
    parts: [...visibleParts, { type: "text", id: "answer", text, state: done ? "complete" : "streaming" }],
  };
  return <div data-activity-playback={thinking ? "thinking" : done ? "complete" : "streaming"}>
    <ActivityConversationTurn prompt={prompt} response={response} composer={composer} footer={done ? footer : null} renderers={renderers} participants={participants} onReplay={() => { onReplay?.(); setRun(value => value + 1); setTick(0); }}>
      {thinking && !inlineActivity ? pendingIndicator : null}
      <div key={run} hidden={thinking}>{typeof children === "function" ? children(progress) : children}</div>
    </ActivityConversationTurn>
  </div>;
}

export function ActivityDemoTurn(props: Omit<Parameters<typeof ActivityPlayback>[0], "pendingIndicator">) {
  return <ActivityPlayback {...props} pendingIndicator={<ThinkingActivity />} />;
}
