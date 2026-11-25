import * as React from "react";
import { AudioRecorder, useAudioRecorder, type AudioRecorderState } from "@/components/ui/audio-recorder";
import { AudioPlayer } from "@/components/ui/audio-player";
import { IconButton } from "@/components/ui/button";
import { Loader } from "@/components/ui/loader";
import { Mic, X } from "lucide-react";
import { Composer, ComposerInput, ComposerSubmit, ComposerToolbar } from "@/components/ui/composer";
import { Message, MessageBody } from "@/components/ui/message";
import "../ui/voice-compositions.css";

export interface VoiceComposerDemoProps {
  /** The application acknowledges delivery. Rejection retains the complete draft. */
  onSend?: (audio: Blob, text: string) => void | Promise<void>;
  onSendText?: (text: string) => void | Promise<void>;
}
type Clip = { blob: Blob; seconds: number; url: string };

/** Example policy only: AudioRecorder owns capture, Composer owns submission, AudioPlayer owns playback. */
export function VoiceComposerDemo({ onSend, onSendText }: VoiceComposerDemoProps) {
  const [draft, setDraft] = React.useState("");
  const [capture, setCapture] = React.useState<Clip | null>(null);
  const [recordingState, setRecordingState] = React.useState<AudioRecorderState["status"]>("idle");
  const [sending, setSending] = React.useState(false);
  const mounted = React.useRef(false);
  const submitted = React.useRef<Clip | null>(null);
  React.useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const [sent, setSent] = React.useState<Array<{ id: number; text: string; clip: Clip | null }>>([]);
  const urls = React.useRef(new Set<string>());
  const captureRef = React.useRef(capture); captureRef.current = capture;
  const nextId = React.useRef(0);
  React.useEffect(() => () => { for (const url of urls.current) URL.revokeObjectURL(url); urls.current.clear(); }, []);
  const releaseDraft = () => {
    const previous = captureRef.current;
    if (previous) { URL.revokeObjectURL(previous.url); urls.current.delete(previous.url); }
    captureRef.current = null; setCapture(null);
  };
  const capturing = ["requesting", "recording", "paused", "stopping"].includes(recordingState);
  return <div className="voice-composition voice-composition--composer">
    {sent.map(message => <Message key={message.id} actor="user" aria-label={message.clip ? "Sent voice note" : "Sent message"} style={message.clip ? { gridTemplateColumns: "minmax(0, 360px)" } : undefined}><MessageBody>
      {message.text && <p>{message.text}</p>}
      {message.clip && <AudioPlayer src={message.clip.url} duration={message.clip.seconds} label="Voice note" />}
    </MessageBody></Message>)}
    <AudioRecorder label="Voice note" appearance="embedded" className="voice-composition__capture"
      onStateChange={state => { setRecordingState(state.status); if (state.status === "idle") releaseDraft(); }}
      onRecordingComplete={(blob, seconds) => {
        releaseDraft(); const url = URL.createObjectURL(blob); urls.current.add(url);
        const clip = { blob, seconds, url }; captureRef.current = clip; setCapture(clip);
      }}>
    <Composer label="Message" value={draft} onValueChange={setDraft} readOnly={capturing}
      attachments={capture ? [{ id: "voice-draft", name: "Voice note", mediaType: capture.blob.type || "audio/webm", url: capture.url, size: capture.blob.size, status: "ready" }] : []}
      attachmentContent={null}
      onSubmit={async submission => {
        const clip = captureRef.current;
        submitted.current = clip; setSending(true);
        try { if (clip) await onSend?.(clip.blob, submission.text); else await onSendText?.(submission.text); } finally { if (mounted.current) setSending(false); }
        if (!mounted.current) return;
        // Local example acknowledgment; production delivery remains caller-owned.
        setSent(items => [...items, { clip, text: submission.text, id: ++nextId.current }]);
      }}
      onSubmitted={() => {
        const snapshot = submitted.current;
        submitted.current = null;
        if (!snapshot || snapshot !== captureRef.current) return;
        captureRef.current = null; setCapture(null); setRecordingState("idle");
      }}>
      <VoiceCaptureControls hasCapture={Boolean(capture)} sending={sending} />
      <ComposerInput placeholder="Add context…" />
      <ComposerToolbar>
        <ComposerToolbar.Start><VoiceToolbarRecordAction disabled={sending} /></ComposerToolbar.Start>
        <ComposerToolbar.End>
          <ComposerSubmit disabled={capturing} />
        </ComposerToolbar.End>
      </ComposerToolbar>
    </Composer>
    </AudioRecorder>
  </div>;
}
export default VoiceComposerDemo;

function VoiceCaptureControls({ hasCapture, sending }: { hasCapture: boolean; sending: boolean }) {
  const recorder = useAudioRecorder();
  React.useEffect(() => {
    if (!hasCapture && recorder.status === "ready") recorder.discard();
  }, [hasCapture, recorder.discard, recorder.status]);
  let controls: React.ReactNode = null;
  if (recorder.status === "ready") {
    controls = <div className="ui-audio-recorder__preview"><AudioRecorder.Preview variant="waveform"><AudioPlayer.ControlBar><AudioPlayer.PlayPause size="icon-xs" /><AudioPlayer.Seek /><AudioPlayer.Time /><AudioPlayer.Mute size="icon-xs" /></AudioPlayer.ControlBar></AudioRecorder.Preview><AudioRecorder.DiscardButton /></div>;
  } else if (recorder.status === "requesting") {
    controls = <><span className="ui-audio-recorder__waiting"><Loader size={14} />Waiting for microphone</span><IconButton type="button" variant="ghost" icon={<X />} aria-label="Cancel recording" onClick={recorder.cancel} /></>;
  } else if (["recording", "paused", "stopping"].includes(recorder.status)) {
    controls = <><AudioRecorder.Time /><div className="ui-audio-recorder__actions">{recorder.status === "stopping" ? <Loader size={14} label="Finishing recording" /> : <><AudioRecorder.PauseResume /><AudioRecorder.StopButton /></>}<AudioRecorder.DiscardButton /></div></>;
  }
  return controls ? <div className="voice-composition__capture-controls" inert={sending || undefined}>{controls}</div> : null;
}

function VoiceToolbarRecordAction({ disabled }: { disabled: boolean }) {
  const recorder = useAudioRecorder();
  if (recorder.status !== "idle" && recorder.status !== "error") return null;
  return <IconButton type="button" size="icon-xs" variant="ghost" disabled={disabled} aria-label={recorder.status === "error" ? "Try recording again" : "Record voice note"} icon={<Mic size={14} aria-hidden="true" />} onClick={recorder.record} />;
}
