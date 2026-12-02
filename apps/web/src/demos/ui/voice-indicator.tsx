import * as React from "react";
import { AudioPlayer, useAudioPlayer } from "@/components/ui/audio-player";
import { Select } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { VoiceIndicator, type VoiceIndicatorState } from "@/components/ui/voice-indicator";
import "./voice-indicator-examples.css";

const states: VoiceIndicatorState[] = ["idle", "connecting", "listening", "thinking", "speaking", "muted", "error"];
const sample = { input: 0.38, output: 0.62 };
const title = (value: string) => value[0]!.toUpperCase() + value.slice(1);
function PlayerDrivenIndicator() {
  const player = useAudioPlayer();
  const [audio, setAudio] = React.useState<AudioBuffer | null>(null);
  const [output, setOutput] = React.useState(0);
  const { src, getMediaElement, status } = player;
  React.useEffect(() => {
    const controller = new AbortController();
    let context: AudioContext | undefined;
    setAudio(null);
    async function decode() {
      try {
        const response = await fetch(src, { signal: controller.signal });
        if (!response.ok) return;
        const bytes = await response.arrayBuffer();
        if (controller.signal.aborted) return;
        context = new AudioContext();
        const decoded = await context.decodeAudioData(bytes);
        if (!controller.signal.aborted) setAudio(decoded);
      } catch { /* Playback remains usable when waveform decoding is unavailable. */ }
      finally { void context?.close().catch(() => {}); }
    }
    void decode();
    return () => { controller.abort(); };
  }, [src]);
  React.useEffect(() => {
    setOutput(0);
    if (!audio || status !== "playing") return;
    const channels = Array.from({ length: audio.numberOfChannels }, (_, index) => audio.getChannelData(index));
    let frame: number;
    const measure = () => {
      const media = getMediaElement();
      setOutput(media && !media.paused && !media.muted ? playbackLevel(channels, audio.sampleRate, media.currentTime) * media.volume : 0);
      frame = requestAnimationFrame(measure);
    };
    measure();
    return () => cancelAnimationFrame(frame);
  }, [audio, status, getMediaElement]);
  const state: VoiceIndicatorState = player.status === "playing" ? "speaking" : player.status === "loading" ? "connecting" : player.status === "error" ? "error" : "idle";
  return <VoiceIndicator state={state} outputLevel={output} size="xl" label="Narration playback" description={player.status === "error" ? "The recording could not be loaded." : undefined} />;
}

/** Read a 20ms loudness window at the media clock, including after a seek. */
export function playbackLevel(channels: readonly Float32Array[], sampleRate: number, seconds: number) {
  const start = Math.max(0, Math.floor(seconds * sampleRate));
  const length = Math.max(1, Math.floor(sampleRate * .02));
  let energy = 0, count = 0;
  for (const channel of channels) {
    for (let index = start; index < Math.min(channel.length, start + length); index++) {
      energy += channel[index]! ** 2;
      count++;
    }
  }
  return count ? Math.min(1, Math.sqrt(energy / count) * 3) : 0;
}
export default function Demo() {
  return <section aria-label="Sample narration" style={{ width: "min(100%, 440px)", marginInline: "auto", padding: 16 }}>
    <AudioPlayer.Root src="/audio/the-metal-forest.mp3" label="Sample narration">
      <div style={{ display: "grid", justifyItems: "center", paddingBlockEnd: 16 }}><PlayerDrivenIndicator /></div>
      <AudioPlayer.ControlBar><AudioPlayer.PlayPause /><AudioPlayer.Seek /><AudioPlayer.Time /></AudioPlayer.ControlBar>
    </AudioPlayer.Root>
  </section>;
}
export function Thumbnail() { return <div style={{ display: "grid", placeItems: "center", padding: 8 }}><VoiceIndicator state="speaking" outputLevel={sample.output} size={164} /></div>; }
function StateGrid({ values }: { values: readonly VoiceIndicatorState[] }) {
  return <div data-preview-wide className="voice-example"><div className="voice-example__grid">{values.map(state => <VoiceIndicator key={state} state={state} inputLevel={sample.input} outputLevel={sample.output} size="lg" />)}</div></div>;
}
export function MainStatesExample() { return <StateGrid values={["idle", "listening", "thinking", "speaking"]} />; }
export function SupportStatesExample() { return <StateGrid values={["connecting", "muted", "error"]} />; }
export function StateExamples() { return <><MainStatesExample /><SupportStatesExample /></>; }
export function SizeExamples() {
  return <div data-preview-wide className="voice-example"><div className="voice-example__sizes">{([['sm',48],['base',96],['lg',160],['xl',240]] as const).map(([size,px]) => <div className="voice-example__size" key={size}><VoiceIndicator state="listening" inputLevel={sample.input} size={size} /><span>{size} · {px}px</span></div>)}</div></div>;
}
export function NumericSizeExample() {
  return <div className="voice-example__custom"><VoiceIndicator state="thinking" size={72} /><div><strong>Ask about this page</strong><p>Preparing a reply about your onboarding flow.</p></div></div>;
}
function StateSelect({ state, onChange, name }: { state: VoiceIndicatorState; onChange: (value: VoiceIndicatorState) => void; name: string }) {
  return <label className="voice-example__field"><span>Voice state</span><Select.Root value={state} items={states.map(value => ({ value, label: title(value) }))} onValueChange={value => { if(value) onChange(value as VoiceIndicatorState); }}>
    <Select.Trigger aria-label={name}><Select.Value /><Select.Icon /></Select.Trigger>
    <Select.Portal><Select.Positioner><Select.Popup><Select.List>{states.map(value => <Select.Item key={value} value={value}><Select.ItemText>{title(value)}</Select.ItemText><Select.ItemIndicator /></Select.Item>)}</Select.List></Select.Popup></Select.Positioner></Select.Portal>
  </Select.Root></label>;
}
function Level({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return <Slider.Root min={0} max={1} step={0.01} value={value} onValueChange={next => onChange(Array.isArray(next) ? next[0] ?? 0 : next)} valuePlacement="label" size="compact">
    <div className="voice-example__level-label"><Slider.Label>{label}</Slider.Label><Slider.Value>{(_, values) => `${Math.round((values[0] ?? 0)*100)}%`}</Slider.Value></div>
    <Slider.Control><Slider.Track><Slider.Indicator /><Slider.Thumb aria-label={label} /></Slider.Track></Slider.Control>
  </Slider.Root>;
}
export function InteractiveFixtureExample() {
  const [state,setState] = React.useState<VoiceIndicatorState>('listening');
  const [input,setInput] = React.useState(.38),[output,setOutput] = React.useState(.62);
  return <div data-preview-wide className="voice-example"><div className="voice-example__settings">
    <VoiceIndicator state={state} inputLevel={input} outputLevel={output} size="lg" />
    <div className="voice-example__fields"><StateSelect state={state} onChange={setState} name="Sample voice state" /><Level label="Input level" value={input} onChange={setInput} /><Level label="Output level" value={output} onChange={setOutput} /></div>
  </div></div>;
}
export function ReducedMotionExample() {
  const [state,setState] = React.useState<VoiceIndicatorState>('speaking'),[reduced,setReduced] = React.useState(true);
  return <div data-preview-wide className="voice-example" style={{display:'grid',justifyItems:'center'}}><VoiceIndicator state={state} inputLevel={sample.input} outputLevel={sample.output} size="lg" reducedMotion={reduced} />
    <div className="voice-example__controls"><StateSelect state={state} onChange={setState} name="State shown with reduced motion" /><label className="voice-example__motion-switch"><Switch.Root checked={reduced} onCheckedChange={setReduced} aria-label="Reduce motion"><Switch.Thumb /></Switch.Root><span>Reduce motion</span></label></div>
  </div>;
}
