import { useEffect, useRef, useState } from "react";
import { Square, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MessageScroller, MessageScrollerContent, MessageScrollerItem, MessageScrollerProvider, MessageScrollerViewport } from "@/components/ui/message-scroller";
import { Message, MessageBody } from "@/components/ui/message";
import { Transcript, type TranscriptSegmentData } from "@/components/ui/transcript";
import { MessageSender } from "@/components/ui/message-sender";

const meeting: readonly TranscriptSegmentData[] = [
  { id: "rina-1", speaker: "Rina", start: 0, end: 2.8, text: "The rollout can move once staging confirms the retry fix.", words: ["The ", "rollout ", "can ", "move ", "once ", "staging ", "confirms ", "the ", "retry ", "fix."].map((text, index) => ({ id: `w${index}`, text, start: [0, .2, .9, 1.15, 1.4, 1.65, 1.9, 2.15, 2.4, 2.6][index], end: [.2, .9, 1.15, 1.4, 1.65, 1.9, 2.15, 2.4, 2.6, 2.8][index] })) },
  { id: "marco-1", speaker: "Marco", start: 3.1, end: 5.6, text: "I’ll confirm coverage with the regional leads today." },
  { id: "rina-2", speaker: "Rina", start: 6.2, end: 8.5, text: "Great. Keep the decision pending until both checks are in." },
];

function TimedSeekingExample() {
  const [currentTime, setCurrentTime] = useState(0);
  return <div style={{ display: "grid", gap: "var(--space-3)" }}>
    <Transcript variant="timed" segments={meeting} currentTime={currentTime} onSeek={(seconds) => setCurrentTime(seconds)} aria-label="Meeting transcript" />
    <div style={{ display: "flex", alignItems: "center", gap: "var(--space-2)" }}><Button size="sm" variant="outline" onClick={() => setCurrentTime((time) => Math.min(time + 1, 8.5))}>Advance time</Button><span aria-live="polite" style={{ color: "var(--muted-foreground)", fontSize: "var(--font-size-xs)" }}>{currentTime.toFixed(1)} seconds</span></div>
  </div>;
}

export function TranscriptPreview() {
  return <div style={{ maxWidth: 560, marginInline: "auto" }}><Transcript variant="timed" segments={meeting} currentTime={3.4} aria-label="Meeting transcript" /></div>;
}

export function TranscriptThumbnail() {
  return <Transcript variant="captions" segments={meeting.slice(0, 2)} currentTime={3.4} aria-label="Meeting captions" />;
}

export function TranscriptTimedSeekingExample() { return <TimedSeekingExample />; }

const readAloudText = "Keep the first screen focused on one task. Move the optional settings into the next step.";
const readAloudWords = Array.from(readAloudText.matchAll(/\S+/g), match => ({ text: match[0], start: match.index, end: match.index + match[0].length }));

export function ReadAloudExample() {
  const [state, setState] = useState<"ready" | "speaking" | "unavailable" | "failed">("ready");
  const [position, setPosition] = useState<number>();
  const utterance = useRef<SpeechSynthesisUtterance | null>(null);
  useEffect(() => {
    if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) setState("unavailable");
    return () => {
      if (utterance.current) {
        utterance.current = null;
        window.speechSynthesis.cancel();
      }
    };
  }, []);
  const stop = () => {
    utterance.current = null;
    window.speechSynthesis.cancel();
    setPosition(undefined);
    setState("ready");
  };
  const read = () => {
    const speech = new SpeechSynthesisUtterance(readAloudText);
    utterance.current = speech;
    speech.lang = "en-US";
    speech.onboundary = event => {
      if (utterance.current === speech) setPosition(event.charIndex);
    };
    const finish = (failed: boolean) => {
      if (utterance.current !== speech) return;
      utterance.current = null;
      setPosition(undefined);
      setState(failed ? "failed" : "ready");
    };
    speech.onend = () => finish(false);
    speech.onerror = () => finish(true);
    setState("speaking");
    try { window.speechSynthesis.speak(speech); } catch { finish(true); }
  };
  const word = position === undefined ? undefined : readAloudWords.find(word => position >= word.start && position < word.end);
  return <div data-preview-wide style={{ display: "grid", gap: "var(--space-3)", width: "min(100%, 560px)" }}>
    <Transcript.Root aria-label="Assistant response"><Transcript.Segment segment={{ id: "answer", text: readAloudText }}>
      <Transcript.Speaker><MessageSender name="Assistant" kind="agent" size="xs" /></Transcript.Speaker>
      <Transcript.Text>{word ? <>{readAloudText.slice(0, word.start)}<span className="ui-transcript-word" data-current="true">{word.text}</span>{readAloudText.slice(word.end)}</> : <span className="ui-transcript-highlight" data-current={state === "speaking" || undefined}>{readAloudText}</span>}</Transcript.Text>
    </Transcript.Segment></Transcript.Root>
    <div><Button size="sm" variant="outline" disabled={state === "unavailable"} leadingIcon={state === "speaking" ? <Square /> : <Volume2 />} onClick={state === "speaking" ? stop : read}>{state === "speaking" ? "Stop reading" : "Read aloud"}</Button></div>
    {(state === "unavailable" || state === "failed") && <p role="status">{state === "unavailable" ? "Read aloud is unavailable in this browser." : "Speech could not start. Try again."}</p>}
  </div>;
}

export function PlainTranscriptExample() {
  return <Transcript segments={[{ id: "note", text: "The team agreed to keep the rollout on hold until staging and regional coverage are confirmed." }]} />;
}

export function LiveDraftExample() {
  return <Transcript variant="captions" segments={[{ id: "draft", speaker: "Rina", text: "Let’s keep the launch decision", draftText: " pending until…", status: "partial" }, { id: "finished", speaker: "Marco", text: "I’ll share the coverage review this afternoon.", status: "final" }, { id: "interrupted", speaker: "Rina", text: "Before we close, one more item", status: "interrupted" }]} />;
}

export function ConversationTranscriptExample() {
  return <MessageScrollerProvider defaultScrollPosition="start"><MessageScroller style={{ blockSize: "18rem" }}><MessageScrollerViewport label="Launch planning conversation"><MessageScrollerContent>
    <MessageScrollerItem messageId="assistant-transcript"><Message actor="assistant"><MessageBody><p>The rollout remains on hold until staging and regional coverage are confirmed.</p><Transcript variant="captions" segments={meeting} aria-label="Meeting transcript" /></MessageBody></Message></MessageScrollerItem>
    <MessageScrollerItem messageId="user-reply"><Message actor="user"><MessageBody>Share the final coverage review when it’s ready.</MessageBody></Message></MessageScrollerItem>
  </MessageScrollerContent></MessageScrollerViewport></MessageScroller></MessageScrollerProvider>;
}

export function Thumbnail() { return <TranscriptThumbnail />; }
export default function TranscriptDemo() { return <TranscriptPreview />; }
