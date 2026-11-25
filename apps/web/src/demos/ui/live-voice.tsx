import * as React from "react";
import { Mic, MicOff, PhoneOff, Play, RotateCcw, Square } from "lucide-react";
import { Button, IconButton } from "@/components/ui/button";
import { VoiceIndicator, type VoiceIndicatorState } from "@/components/ui/voice-indicator";
import { MessageSender } from "@/components/ui/message-sender";
import { Transcript, type TranscriptSegmentData } from "@/components/ui/transcript";
import { MessageScroller, MessageScrollerProvider, MessageScrollerViewport, MessageScrollerContent, MessageScrollerItem, MessageScrollerButton } from "@/components/ui/message-scroller";
import "./voice-compositions.css";

const reply = "Keep the first screen focused on one task. Move the optional settings into the next step.".split(" ");
const question = "Can you help me simplify the onboarding flow?";

// The caller supplies these sample speech events. No capture, recognition or TTS service is started.
export function LiveVoiceExample({ layout = "full" }: { layout?: "full" | "focus" | "compact" }) {
  const [time, setTime] = React.useState(0);
  const [running, setRunning] = React.useState(false);
  const [muted, setMuted] = React.useState(false);
  const [ended, setEnded] = React.useState(false);
  const [interruptedAt, setInterruptedAt] = React.useState<number | null>(null);
  const inputAtMute = React.useRef(0);
  React.useEffect(() => {
    if (!running) return;
    let previous = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now(), delta = Math.min(.25, (now - previous) / 1000); previous = now;
      setTime(value => Math.min(22, value + delta));
    }, 80);
    return () => window.clearInterval(timer);
  }, [running]);
  React.useEffect(() => { if (time >= 22) setRunning(false); }, [time]);
  const interrupted = interruptedAt !== null || time >= 15.5;
  const speaking = running && time >= 7 && time < 15.5 && interruptedAt === null;
  const phase: VoiceIndicatorState = !running ? "idle" : speaking ? "speaking" : time >= 5.2 && time < 7 || time >= 19.5 ? "thinking" : muted ? "muted" : "listening";
  const inputTime = muted ? inputAtMute.current : time;
  const input = inputTime < 1.2 ? "" : inputTime < 2.4 ? "Can you help me" : inputTime < 3.6 ? "Can you help me simplify" : inputTime < 5.2 ? "Can you help me simplify the" : question;
  const draft = inputTime >= 1.2 && inputTime < 2.4 ? " simplify" : inputTime >= 2.4 && inputTime < 3.6 ? " the onboarding" : inputTime >= 3.6 && inputTime < 5.2 ? " onboarding flow?" : undefined;
  const spokenTime = Math.min(time, interruptedAt ?? 15.5);
  const count = spokenTime < 7 ? 0 : Math.min(reply.length, Math.floor((spokenTime - 7) / .52) + 1);
  const words = reply.slice(0, count).map((text, index) => ({ id: `reply-word-${index}`, text: `${index ? " " : ""}${text}`, start: 7 + index * .52, end: 7 + (index + 1) * .52 }));
  const segments: TranscriptSegmentData[] = [
    ...(input ? [{ id: "user-1", speaker: "You", start: 1.2, text: input, draftText: draft, status: draft ? "partial" as const : "final" as const }] : []),
    ...(words.length ? [{ id: "reply-1", speaker: <MessageSender name="Assistant" kind="agent" size="xs" />, start: 7, text: words.map(word => word.text).join(""), words, status: interrupted ? "interrupted" as const : undefined }] : []),
    ...(interrupted && time >= 16 ? [{ id: "user-2", speaker: "You", start: 16, text: "Keep the preview", draftText: time >= 18 ? ", though." : undefined, status: "partial" as const }] : []),
  ];
  const activeId = phase === "listening" ? time >= 16 ? "user-2" : "user-1" : speaking ? "reply-1" : undefined;
  const level = running && !ended ? .2 + .5 * Math.sin(time * (speaking ? 6.7 : 4.6)) ** 2 : 0;
  const begin = () => { setTime(0); setEnded(false); setInterruptedAt(null); setMuted(false); setRunning(true); };
  const controls = running ? <>
    <IconButton type="button" variant="ghost" size="icon" aria-label={muted ? "Unmute microphone" : "Mute microphone"} aria-pressed={muted} icon={muted ? <MicOff /> : <Mic />} onClick={() => { if (!muted) inputAtMute.current = time; setMuted(value => !value); }} />
    {speaking && <IconButton type="button" variant="ghost" size="icon" aria-label="Stop reply" icon={<Square />} onClick={() => setInterruptedAt(time)} />}
    <IconButton type="button" variant="ghost" size="icon" aria-label="End voice" icon={<PhoneOff />} onClick={() => { setEnded(true); setRunning(false); }} />
  </> : <Button type="button" variant="outline" size="sm" leadingIcon={time ? <RotateCcw /> : <Play />} onClick={begin}>{time ? "Replay" : "Start voice"}</Button>;

  if (layout === "compact") {
    const current = segments.at(-1);
    return <section data-preview-wide className="voice-call-bar" aria-label="Compact voice call">
      <div className="voice-call-bar__header">
        <VoiceIndicator state={phase} size="sm" orientation="horizontal" label="Design review" inputLevel={phase === "listening" ? level : 0} outputLevel={speaking ? level : 0} />
        <div className="voice-call-bar__controls">{controls}</div>
      </div>
      <div className="voice-call-bar__caption" aria-label="Current caption">
        {current ? <Transcript.Root variant="plain" currentTime={speaking ? time : undefined}><Transcript.Segment segment={{ ...current, start: undefined, status: current.status === "interrupted" ? "interrupted" : undefined }} /></Transcript.Root>
          : <p>Talk through the next step in your design.</p>}
      </div>
    </section>;
  }

  return <section data-preview-wide className="voice-session-demo" data-layout={layout} aria-label="Design review voice chat">
    <header className="voice-session-demo__header"><div><h3>Design review</h3><p>{ended ? "Voice chat ended" : "Voice chat"}</p></div><time className="voice-session-demo__time" dateTime={`PT${Math.floor(time)}S`}>{`00:${String(Math.floor(time)).padStart(2, "0")}`}</time></header>
    <div className="voice-session-demo__body">
      <div className="voice-session-demo__presence"><VoiceIndicator state={phase} size="lg" inputLevel={phase === "listening" ? level : 0} outputLevel={speaking ? level : 0} /></div>
      <div className="voice-session-demo__transcript">
        <MessageScrollerProvider autoScroll defaultScrollPosition="end">
          <MessageScroller className="voice-session-demo__messages">
            <MessageScrollerViewport label="Live transcript"><MessageScrollerContent>
              <Transcript.Root variant="timed" currentTime={time} activeSegmentId={activeId}>
                {segments.length ? segments.map(segment => <MessageScrollerItem key={segment.id} messageId={segment.id}><Transcript.Segment segment={segment} /></MessageScrollerItem>) : <div className="voice-session-demo__empty"><span>Ready when you are</span><p>Ask how to simplify your onboarding flow.</p></div>}
              </Transcript.Root>
            </MessageScrollerContent></MessageScrollerViewport>
            <MessageScrollerButton size="sm">Jump to live</MessageScrollerButton>
          </MessageScroller>
        </MessageScrollerProvider>
      </div>
    </div>
    <footer className="voice-session-demo__footer"><span>{running && muted ? "Microphone off" : ended ? "Transcript kept" : ""}</span><div className="voice-session-demo__controls">{controls}</div></footer>
  </section>;
}
export function FocusVoiceExample() { return <LiveVoiceExample layout="focus" />; }
export function CompactVoiceExample() { return <LiveVoiceExample layout="compact" />; }
export default LiveVoiceExample;
