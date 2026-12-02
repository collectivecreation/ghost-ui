import * as React from "react";
import { AudioPlayer } from "@/components/ui/audio-player";
import { Button } from "@/components/ui/button";
import "./audio-examples.css";

const src = "/audio/daffodils-jacqueline-pulliam.mp3";
export function Player({ variant = "waveform", small = false }: { variant?: "compact" | "waveform"; small?: boolean }) {
  return <div className={small ? "audio-example audio-example--thumbnail" : "audio-example"}>
    <div className="audio-example__heading"><span style={{ fontSize: "var(--font-size-lg)", color: "var(--foreground)" }}>I Wandered Lonely as a Cloud</span><span>William Wordsworth · Read by Jacqueline Pulliam</span></div>
    <AudioPlayer.Root src={src} label="I Wandered Lonely as a Cloud" variant={variant}>
      <AudioPlayer.ControlBar><AudioPlayer.PlayPause size="icon-xs" /><AudioPlayer.Seek /><AudioPlayer.Time />{!small && <AudioPlayer.Mute size="icon-xs" />}{!small && <AudioPlayer.Speed />}<AudioPlayer.Download /></AudioPlayer.ControlBar>
    </AudioPlayer.Root>
  </div>;
}
export default function Demo() { return <Player />; }
export function Thumbnail() { return <Player small />; }
export function WaveformExample() { return <Player variant="waveform" />; }
export function VoiceMessageExample() { return <div className="audio-example"><p className="audio-example__message">Alex Morgan <span>· Shared a reading</span></p><AudioPlayer src="/audio/the-metal-forest.mp3" label="The Metal Forest" /></div>; }
export function ControlsExample() { return <div className="audio-example"><AudioPlayer.Root src={src} label="I Wandered Lonely as a Cloud"><AudioPlayer.ControlBar><AudioPlayer.PlayPause /><AudioPlayer.Seek /><AudioPlayer.Time /><AudioPlayer.Mute /><AudioPlayer.Speed /></AudioPlayer.ControlBar></AudioPlayer.Root></div>; }
export function CompactExample() { return <div className="audio-example"><AudioPlayer.Root src={src} label="I Wandered Lonely as a Cloud"><AudioPlayer.ControlBar><AudioPlayer.PlayPause size="icon-xs" /><AudioPlayer.Seek size="compact" /><AudioPlayer.Time /><AudioPlayer.Mute size="icon-xs" /></AudioPlayer.ControlBar></AudioPlayer.Root></div>; }
export function SelectionExample({ size = "lg" }: { size?: "lg" | "xl" }) {
  const [selection, setSelection] = React.useState<[number, number]>([8, 32]);
  return <div className="audio-example audio-example--stack"><AudioPlayer.Root src={src} label="Selected audio" playbackRange={selection}>
    <AudioPlayer.Selection value={selection} onValueChange={setSelection} size={size} />
    <AudioPlayer.ControlBar><AudioPlayer.PlayPause /><AudioPlayer.Seek /><AudioPlayer.Time /><AudioPlayer.Mute /><AudioPlayer.Speed /><AudioPlayer.Download aria-label="Download original audio" /></AudioPlayer.ControlBar>
  </AudioPlayer.Root></div>;
}
export function ExtraLargeSelectionExample() { return <SelectionExample size="xl" />; }
export function SourceExample() {
  const [available, setAvailable] = React.useState(false);
  return <div className="audio-example audio-example--stack"><AudioPlayer src={available ? src : "/audio/unavailable.mp3"} label="I Wandered Lonely as a Cloud" /><Button variant={available ? "subtle" : "solid"} onClick={() => setAvailable(value => !value)}>{available ? "Use unavailable source" : "Use poem recording"}</Button></div>;
}

export function CompareTakesExample() {
  const [chosen, setChosen] = React.useState(src);
  return <div className="audio-example audio-example--stack">{[
    { reader: "Jacqueline Pulliam", source: src },
    { reader: "Martin Clifton", source: "/audio/daffodils-martin-clifton.mp3" },
  ].map(({ reader, source }) => <div key={source} className="audio-example--stack">
    <div className="audio-example__compare"><span>{reader}</span><Button variant={chosen === source ? "subtle" : "ghost"} size="xs" aria-pressed={chosen === source} onClick={() => setChosen(source)}>{chosen === source ? "Selected" : "Use reading"}</Button></div>
    <AudioPlayer src={source} label={`Reading by ${reader}`} variant="waveform" />
  </div>)}</div>;
}
