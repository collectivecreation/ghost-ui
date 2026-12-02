import * as React from "react";
import { ChevronDown } from "lucide-react";
import { AudioPlayer, useAudioPlayer } from "@/components/ui/audio-player";
import { Button } from "@/components/ui/button";
import { Collapsible } from "@/components/ui/collapsible";
import { Message, MessageBody } from "@/components/ui/message";
import { Transcript } from "@/components/ui/transcript";
import "./voice-compositions.css";

export const voiceResponseText = "“The Metal Forest is in the Great Domed Cavern, the largest in all our dominions,” replied Kaliko.";
const source = "/audio/the-metal-forest.mp3";
type TranscriptStatus = "pending" | "ready" | "error";

function RecordedTranscript() {
  const player = useAudioPlayer();
  return <Transcript segments={[{ id: "response", text: voiceResponseText, start: 0, end: player.duration || undefined, status: "final" }]} />;
}
export function VoiceMessageExample({ transcriptStatus = "ready", onRetryTranscript, delivery = "complete", onRetryDelivery }: {
  transcriptStatus?: TranscriptStatus; onRetryTranscript?: () => void;
  delivery?: "queued" | "complete" | "error"; onRetryDelivery?: () => void;
}) {
  return <div className="voice-composition"><Message actor="user" status={delivery} aria-label="Voice note">
    <VoiceMessageContent transcriptStatus={transcriptStatus} onRetryTranscript={onRetryTranscript} delivery={delivery} onRetryDelivery={onRetryDelivery} />
  </Message></div>;
}

export function VoiceMessageContent({ transcriptStatus = "ready", onRetryTranscript, delivery = "complete", onRetryDelivery }: {
  transcriptStatus?: TranscriptStatus; onRetryTranscript?: () => void;
  delivery?: "queued" | "complete" | "error"; onRetryDelivery?: () => void;
}) {
  return <MessageBody>
      <AudioPlayer.Root src={source} label="Voice note">
        <AudioPlayer.ControlBar><AudioPlayer.PlayPause /><AudioPlayer.Seek /><AudioPlayer.Time /><AudioPlayer.Speed /></AudioPlayer.ControlBar>
        <Collapsible.Root variant="plain" defaultOpen={transcriptStatus !== "ready"} style={{ gap: "var(--space-1)" }}>
          <Collapsible.Trigger render={<Button type="button" variant="text" size="xs" className="voice-transcript-trigger" />} indicator={<Collapsible.Indicator><ChevronDown size={12} /></Collapsible.Indicator>}>Transcript</Collapsible.Trigger>
          <Collapsible.Panel>
            {transcriptStatus === "ready" ? <RecordedTranscript /> : transcriptStatus === "pending" ? <p className="voice-composition__draft" role="status">Transcribing…</p> : <div className="voice-composition__feedback" role="alert"><p>Transcript unavailable.</p>{onRetryTranscript && <Button type="button" variant="ghost" size="xs" onClick={onRetryTranscript}>Retry transcript</Button>}</div>}
          </Collapsible.Panel>
        </Collapsible.Root>
      </AudioPlayer.Root>
      {delivery === "queued" && <p className="voice-composition__draft" role="status">Sending…</p>}
      {delivery === "error" && <div className="voice-composition__feedback" role="alert"><p>Message could not be sent.</p>{onRetryDelivery && <Button type="button" variant="ghost" size="xs" onClick={onRetryDelivery}>Retry message</Button>}</div>}
    </MessageBody>;
}
export function TranscriptPendingExample() { return <VoiceMessageExample transcriptStatus="pending" />; }
export function TranscriptErrorExample() {
  const [status, setStatus] = React.useState<TranscriptStatus>("error");
  return <VoiceMessageExample transcriptStatus={status} onRetryTranscript={() => setStatus("ready")} />;
}
export function VoiceDeliveryErrorExample() {
  const [delivery, setDelivery] = React.useState<"complete" | "error">("error");
  return <VoiceMessageExample delivery={delivery} onRetryDelivery={() => setDelivery("complete")} />;
}
export function TimedAudioTranscriptExample() {
  return <div className="voice-composition"><AudioPlayer.Root src={source} label="The Metal Forest"><TimedText /><AudioPlayer.ControlBar><AudioPlayer.PlayPause /><AudioPlayer.Seek /><AudioPlayer.Time /><AudioPlayer.Mute /><AudioPlayer.Speed /></AudioPlayer.ControlBar></AudioPlayer.Root></div>;
}
function TimedText() {
  const player = useAudioPlayer();
  return <Transcript variant="timed" currentTime={player.currentTime} onSeek={player.status === "loading" || player.status === "error" ? undefined : player.seek} segments={[{ id: "metal-forest", speaker: "Narrator", text: voiceResponseText, start: 0, end: player.duration || undefined, status: "final" }]} />;
}
export default VoiceMessageExample;
