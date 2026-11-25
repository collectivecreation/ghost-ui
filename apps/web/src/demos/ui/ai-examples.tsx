import { useState, useRef } from "react";
import { Composer, ComposerInput, ComposerToolbar, ComposerSubmit } from "@/components/ui/composer";
import { Chat, ChatContent, ChatFooter } from "@/components/ui/chat";
import { Message, MessageBody, MessageMeta } from "@/components/ui/message";
import { MessageScrollerProvider, MessageScroller, MessageScrollerViewport, MessageScrollerContent, MessageScrollerItem, MessageScrollerButton, MessageScrollerNavigation } from "@/components/ui/message-scroller";
import { Transcript } from "@/components/ui/transcript";

const transcriptSegment = {
  id: "review-update",
  speaker: "Rina",
  start: 0,
  end: 3.2,
  text: "Keep the launch decision pending until both checks are complete.",
  words: ["Keep ", "the ", "launch ", "decision ", "pending ", "until ", "both ", "checks ", "are ", "complete."].map((text, index) => ({ id: `word-${index}`, text, start: index * .32, end: (index + 1) * .32 })),
};

export function TranscriptPartsExample() {
  const [currentTime, setCurrentTime] = useState(1.6);
  return (
    <Transcript.Root data-preview-wide variant="timed" currentTime={currentTime} onSeek={setCurrentTime} aria-label="Meeting transcript">
      <Transcript.Segment segment={transcriptSegment}>
        <Transcript.Speaker>{transcriptSegment.speaker}</Transcript.Speaker>
        <Transcript.Time seconds={transcriptSegment.start} />
        <Transcript.Text><Transcript.Words words={transcriptSegment.words} segment={transcriptSegment} /></Transcript.Text>
      </Transcript.Segment>
    </Transcript.Root>
  );
}

export function MinimalComposer() {
  const [sent, setSent] = useState("");
  return <div style={{ display: "grid", gap: 12, width: "100%", maxWidth: 480 }}>
    {sent && <Message actor="user"><MessageBody>{sent}</MessageBody></Message>}
    <Composer defaultValue="Summarize the release notes." description="AI can make mistakes. Check important details." onSubmit={({ text }) => setSent(text)}>
      <ComposerInput placeholder="Ask about the release" />
      <ComposerToolbar><ComposerSubmit /></ComposerToolbar>
    </Composer>
  </div>;
}

type ScrollerEntry = { id: string; actor: "user" | "assistant"; text: string; time?: { dateTime: string; label: string } };
const initialEntries: ScrollerEntry[] = [
  { id: "q1", actor: "user", text: "What changed in this release?", time: { dateTime: "2026-11-10T09:07:00+07:00", label: "Nov 10, 9:07 AM" } },
  { id: "a1", actor: "assistant", text: "Search now handles larger collections and keeps your position when results arrive." },
  { id: "q2", actor: "user", text: "Does that affect existing integrations?", time: { dateTime: "2026-11-10T09:11:00+07:00", label: "Nov 10, 9:11 AM" } },
  { id: "a2", actor: "assistant", text: "The data and callback contracts stay the same. Existing integrations can adopt the improvements incrementally." },
  { id: "q3", actor: "user", text: "What should we verify before shipping?", time: { dateTime: "2026-11-10T09:14:00+07:00", label: "Nov 10, 9:14 AM" } },
  { id: "a3", actor: "assistant", text: "Check keyboard navigation, empty results and a response arriving while someone reads earlier messages." },
  { id: "q4", actor: "user", text: "Who owns the final review?", time: { dateTime: "2026-11-10T09:16:00+07:00", label: "Nov 10, 9:16 AM" } },
  { id: "a4", actor: "assistant", text: "Mira owns the release review. Noah will verify the installed consumer." },
];
const historyEntries: ScrollerEntry[] = [
  ...initialEntries,
  ...[
    ["What is the rollout plan?", "Start with internal accounts, then enable the release for one region before expanding."],
    ["How do we measure success?", "Watch search completion, response latency and the number of interrupted sessions."],
    ["What happens if error rates increase?", "Pause the rollout and restore the previous path while the owner investigates."],
    ["What should support tell customers?", "Existing integrations keep working. Ask for the request ID if a search fails."],
    ["When can we remove the old path?", "After every region is stable and the support team has reviewed the incident queue."],
  ].flatMap(([prompt, reply], index): ScrollerEntry[] => [
    { id: `history-q${index}`, actor: "user", text: prompt, time: { dateTime: `2026-11-10T09:${20 + index * 2}:00+07:00`, label: `Nov 10, 9:${20 + index * 2} AM` } },
    { id: `history-a${index}`, actor: "assistant", text: reply },
  ]),
];
export function MinimalMessageScroller({ history = false }: { history?: boolean } = {}) {
  const [entries, setEntries] = useState(history ? historyEntries : initialEntries);
  const id = useRef(0);
  return (
    <Chat label="Release discussion" style={{ inlineSize: "100%", maxInlineSize: 480 }}>
      <ChatContent>
        <MessageScrollerProvider>
          <MessageScroller style={{ blockSize: "20rem" }}>
            <MessageScrollerViewport label="Release discussion">
              <MessageScrollerContent>
                {entries.map((entry) => (
                  <MessageScrollerItem key={entry.id} messageId={entry.id}>
                    <Message actor={entry.actor} metadataAtRest>
                      <MessageBody>
                        {entry.text}
                        {entry.time && <MessageMeta placement="inline"><time dateTime={entry.time.dateTime}>{entry.time.label}</time></MessageMeta>}
                      </MessageBody>
                    </Message>
                  </MessageScrollerItem>
                ))}
              </MessageScrollerContent>
            </MessageScrollerViewport>
            <MessageScrollerNavigation items={entries.flatMap((entry, index) => entry.actor === "user" ? [{
              messageId: entry.id,
              prompt: entry.text,
              reply: entries[index + 1]?.actor === "assistant" ? entries[index + 1].text : undefined,
              metadata: entry.time && <time dateTime={entry.time.dateTime}>{entry.time.label}</time>,
            }] : [])} />
            <MessageScrollerButton />
          </MessageScroller>
        </MessageScrollerProvider>
      </ChatContent>
      <ChatFooter>
        <Composer label="Reply" onSubmit={({ text }) => {
          const next = `reply-${id.current++}`;
          const sentAt = new Date();
          setEntries((current) => [...current, { id: next, actor: "user", text, time: { dateTime: sentAt.toISOString(), label: sentAt.toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) } }]);
        }} />
      </ChatFooter>
    </Chat>
  );
}
