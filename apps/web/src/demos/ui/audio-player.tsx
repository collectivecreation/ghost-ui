import * as React from "react";
import { AudioPlayer } from "@/components/ui/audio-player";
import { Button } from "@/components/ui/button";
import "./audio-examples.css";

const src = "/audio/voice-timeline.mp3";
export function Player({ variant = "waveform", small = false }: { variant?: "compact" | "waveform"; small?: boolean }) {
  return <div className={small ? "audio-example audio-example--thumbnail" : "audio-example"}>
    <div className="audio-example__heading"><span style={{ fontSize: "var(--font-size-lg)", color: "var(--foreground)" }}>Voiceover · take 02</span><span>Warm, clear narration</span></div>
    <AudioPlayer.Root src={src} label="Voice response" variant={variant}>
      <AudioPlayer.ControlBar><AudioPlayer.PlayPause size="icon-xs" /><AudioPlayer.Seek /><AudioPlayer.Time />{!small && <AudioPlayer.Mute size="icon-xs" />}{!small && <AudioPlayer.Speed />}<AudioPlayer.Download filename="voice-timeline.mp3" /></AudioPlayer.ControlBar>
    </AudioPlayer.Root>
  </div>;
}
export default function Demo() { return <Player />; }
export function Thumbnail() { return <Player small />; }
export function WaveformExample() { return <Player variant="waveform" />; }
export function VoiceMessageExample() { return <div className="audio-example"><p className="audio-example__message">Alex Morgan <span>· Voice note</span></p><AudioPlayer src="/audio/launch-announcement.mp3" label="Alex’s launch feedback" /></div>; }
export function ControlsExample() { return <div className="audio-example"><AudioPlayer.Root src={src} label="Product walkthrough"><AudioPlayer.ControlBar><AudioPlayer.PlayPause /><AudioPlayer.Seek /><AudioPlayer.Time /><AudioPlayer.Mute /><AudioPlayer.Speed /></AudioPlayer.ControlBar></AudioPlayer.Root></div>; }
export function CompactExample() { return <div className="audio-example"><AudioPlayer.Root src={src} label="18px voice response"><AudioPlayer.ControlBar><AudioPlayer.PlayPause size="icon-xs" /><AudioPlayer.Seek size="compact" /><AudioPlayer.Time /><AudioPlayer.Mute size="icon-xs" /></AudioPlayer.ControlBar></AudioPlayer.Root></div>; }
export function SelectionExample({ size = "lg" }: { size?: "lg" | "xl" }) {
  const [selection, setSelection] = React.useState<[number, number]>([8, 32]);
  return <div className="audio-example audio-example--stack"><AudioPlayer.Root src="/audio/voice-timeline.mp3" label="Selected audio" playbackRange={selection}>
    <AudioPlayer.Selection value={selection} onValueChange={setSelection} size={size} />
    <AudioPlayer.ControlBar><AudioPlayer.PlayPause /><AudioPlayer.Seek /><AudioPlayer.Time /><AudioPlayer.Mute /><AudioPlayer.Speed /><AudioPlayer.Download aria-label="Download original audio" filename="voice-timeline.mp3" /></AudioPlayer.ControlBar>
  </AudioPlayer.Root></div>;
}
export function ExtraLargeSelectionExample() { return <SelectionExample size="xl" />; }
export function SourceExample() {
  const [available, setAvailable] = React.useState(false);
  return <div className="audio-example audio-example--stack"><AudioPlayer src={available ? src : "/audio/unavailable.mp3"} label="Voice response" /><Button variant={available ? "subtle" : "solid"} onClick={() => setAvailable(value => !value)}>{available ? "Use unavailable source" : "Use voice response"}</Button></div>;
}

export function CompareTakesExample() {
 const [chosen, setChosen] = React.useState(1);
 return <div className="audio-example audio-example--stack">{[1,2].map(take => <div key={take} className="audio-example--stack">
  <div className="audio-example__compare"><span>Take {String(take).padStart(2,"0")}</span><Button variant={chosen === take ? "subtle" : "ghost"} size="xs" aria-pressed={chosen === take} onClick={() => setChosen(take)}>{chosen === take ? "Selected" : "Use take"}</Button></div>
  <AudioPlayer src={take === 1 ? "/audio/voice-response.mp3" : src} label={`Voiceover take ${take}`} variant="waveform" />
 </div>)}</div>;
}
