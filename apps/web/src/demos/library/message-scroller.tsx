import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Chat, ChatContent, ChatFooter } from "@/components/ui/chat";
import { CitationList, CitationProvider } from "@/components/ui/citation";
import { Marker } from "@/components/ui/marker";
import { Message, MessageAvatar, MessageBody, MessageHeader } from "@/components/ui/message";
import type { ChatMessage, ChatPart } from "@/components/ui/chat-model";
import { MessageSender } from "@/components/ui/message-sender";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerNavigation,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/ui/message-scroller";
import { ChatComposer } from "./chat-composer";
import { ActionConversationMessageFrame, messageTimestamp } from "./conversation";
import "../component-thumbnails.css";
import "./message-scroller-demo.css";

type Turn = {
  id: string;
  actor: "user" | "assistant";
  author: string;
  authorId?: string;
  text: string;
  anchor?: boolean;
  status?: "streaming" | "stopped";
  sentAt?: string;
};

const summary =
  "Three risks need an owner before Friday: staging stability, rollout coverage, and support handoff.\n\nStaging — Priya will confirm the retry fix.\n\nRollout — Marta will check the staged release.\n\nSupport — Leon will prepare the launch reply.";
const initial: Turn[] = [
  {
    id: "question",
    sentAt: "2026-11-21T09:05:00+07:00",
    actor: "user",
    author: "Rina",
    text: "Summarize the launch risks. Keep the owners visible.",
  },
  { id: "summary", actor: "assistant", author: "Sol 6.1", text: summary },
];
const openingTurns: Turn[] = [
  ...initial,
  {
    id: "next-question",
    sentAt: "2026-11-21T09:08:00+07:00",
    actor: "user",
    author: "Rina",
    text: "What needs to happen before we approve the rollout?",
  },
  {
    id: "next-answer",
    actor: "assistant",
    author: "Sol 6.1",
    text: "Priya needs one clean staging run. Marta needs a named reviewer for each rollout region.\n\nLeon can prepare the support handoff now. Keep the launch decision pending until staging and coverage are confirmed.",
  },
  {
    id: "final-question",
    sentAt: "2026-11-21T09:11:00+07:00",
    actor: "user",
    author: "Rina",
    text: "Turn those risks into a weekly update.",
  },
  {
    id: "final-answer",
    actor: "assistant",
    author: "Sol 6.1",
    text: "Launch update\n\nStaging: Priya is checking the retry fix.\n\nRollout: Marta is confirming regional coverage.\n\nSupport: Leon is preparing the handoff.\n\nNext decision: approve the rollout after the staging run and coverage review pass.",
  },
];

function summarySources(turn: Turn) {
  if (turn.id !== "summary") return;
  const sources = ["Release runbook", "Staging status", "Support handoff", "Coverage review", "Launch checklist"].map((title, index) => ({
    id: `launch-source-${index}`, type: "document" as const, title, document: { name: `${title.toLowerCase().replaceAll(" ", "-")}.md` },
  }));
  return {
    parts: sources.map(source => ({ type: "source" as const, id: source.id, source })),
    content: <CitationProvider sources={sources} mode="provided"><CitationList mode="provided" /></CitationProvider>,
  };
}

function otherSpeaker(turn: Turn) {
  if (turn.actor !== "user" || turn.author === "Rina") return;
  return {
    kind: "human" as const,
    avatar: <MessageAvatar><MessageSender name={turn.author} kind="human" seed={turn.authorId ?? turn.author} showName={false} /></MessageAvatar>,
    header: <MessageHeader>{turn.author}</MessageHeader>,
  };
}

function normalizedMessage(turn: Turn, sourceParts: ChatPart[] = []): ChatMessage {
  return {
    id: turn.id,
    actor: turn.actor,
    createdAt: turn.sentAt,
    author: { id: turn.authorId ?? turn.author, name: turn.author, kind: turn.actor === "user" ? "human" : "agent" },
    parts: [...(turn.actor === "assistant" ? [{ type: "activity" as const, id: `${turn.id}-activity`, event: { id: `${turn.id}-review`, kind: "review", state: turn.status === "streaming" ? "active" as const : turn.status === "stopped" ? "cancelled" as const : "complete" as const, label: "Sol 6.1", description: "Launch planning response" } }] : []), { type: "text", text: turn.text }, ...sourceParts],
    ...(turn.status ? { status: turn.status } : {}),
  };
}

function Transcript({
  turns,
  autoScroll = true,
  position = "end",
  buttonDirection = "end",
  leading,
  getSources,
  getIdentity,
}: {
  turns: Turn[];
  autoScroll?: boolean;
  position?: "start" | "end" | "last-anchor";
  buttonDirection?: "start" | "end";
  leading?: ReactNode;
  getSources?: typeof summarySources;
  getIdentity?: typeof otherSpeaker;
}) {
  const [votes, setVotes] = useState<Record<string, "up" | "down">>({});
  const [feedback, setFeedback] = useState("");
  const share = async (text: string) => {
    if (!navigator.share) { setFeedback("Sharing is not available in this browser."); return; }
    try { await navigator.share({ title: "Launch planning", text }); } catch { setFeedback("Sharing was cancelled."); }
  };
  const download = (text: string) => {
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = "launch-planning.txt"; anchor.click(); URL.revokeObjectURL(url);
  };
  return (
    <ChatContent>
      <MessageScrollerProvider
        autoScroll={autoScroll}
        defaultScrollPosition={position}
      >
        <MessageScroller>
          <MessageScrollerViewport label="Launch planning conversation">
            <MessageScrollerContent>
              {leading}
              {!turns.length && (
                <div className="ui-message-scroller-empty">
                  What should we work on?
                </div>
              )}
              {turns.map((turn) => {
                const sources = getSources?.(turn);
                const item = normalizedMessage(turn, sources?.parts);
                return (
                  <MessageScrollerItem key={turn.id} messageId={turn.id} scrollAnchor={turn.anchor}>
                    <ActionConversationMessageFrame
                      item={item}
                      self={turn.actor === "user" ? turn.author === "Rina" : undefined}
                      metadataAtRest
                      renderTimestamp={turn.actor === "user" ? messageTimestamp : undefined}
                      identity={getIdentity?.(turn)}
                      sources={sources?.content}
                      actions={turn.actor === "assistant" ? {
                        vote: votes[turn.id],
                        onVote: (vote) => setVotes((current) => ({ ...current, [turn.id]: vote })),
                        onShare: () => void share(turn.text),
                        onDownload: () => download(turn.text),
                      } : undefined}
                    />
                  </MessageScrollerItem>
                );
              })}
            </MessageScrollerContent>
            <span className="ui-sr-only" role="status">{feedback}</span>
          </MessageScrollerViewport>
          <MessageScrollerNavigation items={turns.flatMap((turn, index) => turn.actor === "user" ? [{
            messageId: turn.id,
            prompt: turn.text,
            metadata: turn.sentAt && messageTimestamp(new Date(turn.sentAt), true),
            reply: turns[index + 1]?.actor === "assistant" ? turns[index + 1].text : undefined,
          }] : [])} />
          <MessageScrollerButton direction={buttonDirection} />
        </MessageScroller>
      </MessageScrollerProvider>
    </ChatContent>
  );
}

// Local example data owns response generation. The scroller only reads its rows.
function ChatExample({
  seed = initial,
  draft = "",
  className = "",
  position = "end",
  anchorNewTurn = true,
  getSources,
}: {
  seed?: Turn[];
  draft?: string;
  className?: string;
  position?: "start" | "end" | "last-anchor";
  anchorNewTurn?: boolean;
  getSources?: typeof summarySources;
}) {
  const [turns, setTurns] = useState(seed);
  const [stream, setStream] = useState<{
    id: string;
    words: string[];
    count: number;
  } | null>(null);
  const serial = useRef(0);
  useEffect(() => {
    if (!stream) return;
    const timer = window.setTimeout(() => {
      const count = Math.min(stream.count + 4, stream.words.length);
      const finished = count === stream.words.length;
      setTurns((current) =>
        current.map((turn) =>
          turn.id === stream.id
            ? {
                ...turn,
                text: stream.words.slice(0, count).join(" "),
                status: finished ? undefined : "streaming",
              }
            : turn,
        ),
      );
      setStream(finished ? null : { ...stream, count });
    }, 280);
    return () => window.clearTimeout(timer);
  }, [stream]);
  return (
    <Chat className={`ui-message-scroller-demo ${className}`} label="Launch planning chat">
      <Transcript turns={turns} position={position} getSources={getSources} />
      <ChatFooter>
        <ChatComposer
          defaultValue={draft}
          status={stream ? "streaming" : "ready"}
          onSubmit={({ text, attachments }) => {
            const id = `reply-${++serial.current}`;
            const words =
              "Launch update: Priya is confirming the staging retry fix. Marta is reviewing rollout coverage. Leon is preparing the support handoff. Keep the launch decision pending until the staging run and coverage review pass. I will keep each owner visible in the update so the team can act before Friday.".split(
                " ",
              );
            setTurns((current) => [
              ...current,
              {
                id: `${id}-question`,
                actor: "user",
                author: "Rina",
                text: text || attachments.map((file) => file.name).join(", "),
                anchor: anchorNewTurn,
                sentAt: new Date().toISOString(),
              },
              {
                id,
                actor: "assistant",
                author: "Sol 6.1",
                text: words.slice(0, 4).join(" "),
                status: "streaming",
                sentAt: new Date().toISOString(),
              },
            ]);
            setStream({ id, words, count: 4 });
          }}
          onStop={() => {
            if (stream)
              setTurns((current) =>
                current.map((turn) =>
                  turn.id === stream.id ? { ...turn, status: "stopped" } : turn,
                ),
              );
            setStream(null);
          }}
        />
      </ChatFooter>
    </Chat>
  );
}

export function MessageScrollerPreview() {
  return (
    <ChatExample
      seed={openingTurns.slice(0, 4)}
      position="start"
      getSources={summarySources}
      className="ui-message-scroller-demo--preview"
    />
  );
}
export function MessageScrollerThumbnail() {
  const thumbnailHistory: Turn[] = [
    { id: "thumbnail-1", actor: "user", author: "Rina", text: "What should we review first?" },
    { id: "thumbnail-2", actor: "assistant", author: "Sol 6.1", text: "Start with the first-run flow." },
    { id: "thumbnail-3", actor: "user", author: "Rina", text: "Where do people get stuck?" },
    { id: "thumbnail-4", actor: "assistant", author: "Sol 6.1", text: "Source setup takes the most time." },
    { id: "thumbnail-5", actor: "user", author: "Rina", text: "What should we change?" },
    { id: "thumbnail-6", actor: "assistant", author: "Sol 6.1", text: "Let people explore with sample data before connecting a source." },
  ];
  return (
    <Chat className="thumbnail-scroller" label="Launch planning history" style={{ blockSize: "196px" }}>
      <ChatContent>
        <MessageScrollerProvider autoScroll={false} defaultScrollPosition="start">
          <MessageScroller>
            <MessageScrollerViewport label="Launch planning history">
              <MessageScrollerContent>
                {thumbnailHistory.map((turn) => (
                  <MessageScrollerItem key={turn.id} messageId={turn.id}>
                    <Message actor={turn.actor}><MessageBody>{turn.text}</MessageBody></Message>
                  </MessageScrollerItem>
                ))}
              </MessageScrollerContent>
            </MessageScrollerViewport>
            <MessageScrollerNavigation items={thumbnailHistory.flatMap((turn, index) => turn.actor === "user" ? [{
              messageId: turn.id,
              prompt: turn.text,
              reply: thumbnailHistory[index + 1]?.actor === "assistant" ? thumbnailHistory[index + 1].text : undefined,
            }] : [])} />
            <MessageScrollerButton />
          </MessageScroller>
        </MessageScrollerProvider>
      </ChatContent>
    </Chat>
  );
}
export { MessageScrollerThumbnail as Thumbnail };
export default function Demo() {
  return <Chat label="Launch planning chat" className="ui-message-scroller-demo ui-message-scroller-demo--thumbnail"><Transcript turns={initial} autoScroll={false} position="start" getSources={summarySources} /></Chat>;
}
export function MessageScrollerStartDemo() {
  return (
    <Chat label="Launch planning chat" className="ui-message-scroller-demo">
      <Transcript turns={openingTurns} autoScroll={false} position="start" getSources={summarySources} />
    </Chat>
  );
}
export function MessageScrollerStartButtonDemo() {
  return (
    <Chat label="Launch planning chat" className="ui-message-scroller-demo">
      <Transcript
        turns={openingTurns}
        autoScroll={false}
        buttonDirection="start"
        getSources={summarySources}
      />
    </Chat>
  );
}
export function MessageScrollerNewTurnDemo() {
  return <ChatExample draft="What changed since the last update?" getSources={summarySources} />;
}
export function MessageScrollerReadingDemo() {
  return (
    <ChatExample
      seed={openingTurns}
      draft="Write the next launch update."
      anchorNewTurn={false}
      getSources={summarySources}
    />
  );
}

const earlier: Turn[] = [
  {
    id: "prior-priya",
    sentAt: "2026-11-21T09:00:00+07:00",
    actor: "user",
    author: "Priya",
    text: "The staging retry failed once overnight. I’m checking the fix before Friday.",
  },
  {
    id: "prior-sol",
    actor: "assistant",
    author: "Sol 6.1",
    text: "I’ve kept staging open in the launch checklist. Priya owns the next verification run.",
  },
];
export function MessageScrollerHistoryDemo() {
  const [loaded, setLoaded] = useState(false);
  return (
    <Chat label="Launch planning chat" className="ui-message-scroller-demo">
      <Transcript
        turns={[...(loaded ? earlier : []), ...openingTurns]}
        autoScroll={false}
        position="start"
        getSources={summarySources}
        getIdentity={otherSpeaker}
        leading={
          <div>
            <Button
              variant="ghost"
              size="sm"
              disabled={loaded}
              onClick={() => setLoaded(true)}
            >
              {loaded ? "Start of conversation" : "Load earlier messages"}
            </Button>
          </div>
        }
      />
    </Chat>
  );
}
export function MessageScrollerLastAnchorDemo() {
  return (
    <Chat label="Launch planning chat" className="ui-message-scroller-demo">
      <Transcript
        turns={openingTurns.map((turn) => ({
          ...turn,
          anchor: turn.id === "next-question",
        }))}
        autoScroll={false}
        position="last-anchor"
        getSources={summarySources}
      />
    </Chat>
  );
}
export function MessageScrollerMultiplayerDemo() {
  const turns: Turn[] = [
    {
      id: "marta",
    sentAt: "2026-11-21T09:13:00+07:00",
      actor: "user",
      author: "Marta",
      authorId: "human-marta",
      text: "I’ll own rollout coverage.",
    },
    {
      id: "sol",
      actor: "assistant",
      author: "Sol 6.1",
      authorId: "agent-sol-61",
      text: "Marta owns rollout coverage. Staging and support still need an owner.",
    },
    {
      id: "rina",
    sentAt: "2026-11-21T09:15:00+07:00",
      actor: "user",
      author: "Rina",
      authorId: "human-rina",
      text: "I’ll ask Priya to take staging.",
    },
  ];
  return (
    <Chat label="Launch planning chat" className="ui-message-scroller-demo">
      <Transcript
        turns={turns}
        autoScroll={false}
        position="start"
        getIdentity={otherSpeaker}
        leading={
          <MessageScrollerItem messageId="joined">
            <Marker variant="separator" kind="person-joined">
              Marta joined
            </Marker>
          </MessageScrollerItem>
        }
      />
    </Chat>
  );
}
export function MessageScrollerEmptyDemo() {
  return <ChatExample seed={[]} className="ui-message-scroller-demo--empty" />;
}
