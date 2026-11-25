"use client";

import * as React from "react";
import WaveSurfer from "wavesurfer.js";
import { ChevronDown, Download as DownloadIcon, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { Button, IconButton, buttonVariants } from "./button";
import { Loader } from "./loader";
import { Select } from "./select";
import { Slider } from "./slider";
import "./audio-player.css";

export type AudioPlayerStatus = "loading" | "ready" | "playing" | "paused" | "ended" | "error";
export type AudioPlayerState = { status: AudioPlayerStatus; currentTime: number; duration: number; playbackRate: number; muted: boolean; volume: number };
export type AudioPlayerVariant = "compact" | "waveform";
export type AudioPlayerRootProps = Omit<React.ComponentPropsWithoutRef<"div">, "onError"> & {
  src: string;
  label: string;
  variant?: AudioPlayerVariant;
  /** Real precomputed peaks require their measured duration. */
  peaks?: number[][];
  /** Initial measured duration hint in seconds. Required with peaks; native playback can refine it. */
  duration?: number;
  /** Preview this interval in seconds. Omit to play the complete source. */
  playbackRange?: readonly [number, number];
  onStateChange?: (state: AudioPlayerState) => void;
  onError?: (error: Error) => void;
};
type PlayerContext = AudioPlayerState & {
  label: string; src: string; playPause: () => void; retry: () => void;
  seek: (seconds: number) => void; setRate: (rate: number) => void;
  getMediaElement: () => HTMLMediaElement | null;
  toggleMute: () => void; waveform: readonly number[];
  playbackStart: number; playbackEnd: number;
};
const Context = React.createContext<PlayerContext | null>(null);
export function useAudioPlayer() {
  const value = React.useContext(Context);
  if (!value) throw new Error("AudioPlayer parts must be inside AudioPlayer.Root.");
  return value;
}
const initial = (): AudioPlayerState => ({ status: "loading", currentTime: 0, duration: 0, playbackRate: 1, muted: false, volume: 1 });
const time = (seconds: number, digits = 0): string => {
  if (!digits) return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
  const factor = 10 ** digits, ticks = Math.round(seconds * factor);
  return `${time(Math.floor(ticks / factor))}.${String(ticks % factor).padStart(digits, "0")}`;
};
function interval(value: readonly [number, number], duration: number, minimum = .01): [number, number] {
  const gap = Math.min(minimum, duration), start = Math.max(0, Math.min(duration, Number.isFinite(value[0]) ? value[0] : 0));
  const end = Math.max(gap, start, Math.min(duration, Number.isFinite(value[1]) ? value[1] : duration));
  return [Math.min(start, Math.max(0, end - gap)), end];
}
function playbackBounds(range: readonly [number, number] | undefined, duration: number): [number, number] {
  return range ? interval(range, duration, range[1] > range[0] ? Math.min(.01, range[1] - range[0]) : 0) : [0, duration];
}
function colors(host: HTMLElement) {
  const css = getComputedStyle(host);
  // Read resolved token colors: WaveSurfer draws into a canvas, outside CSS inheritance.
  return { waveColor: css.getPropertyValue("--audio-wave-outside").trim() || css.color, progressColor: css.getPropertyValue("--audio-wave-selected").trim() || css.color };
}

const Root = React.forwardRef<HTMLDivElement, AudioPlayerRootProps>(function AudioPlayerRoot({
  src, label, variant = "compact", peaks, duration, playbackRange, onStateChange, onError, className, children, ...props
}, ref) {
  const host = React.useRef<HTMLDivElement>(null);
  const engine = React.useRef<WaveSurfer | null>(null);
  const generation = React.useRef(0);
  const callbacks = React.useRef({ onStateChange, onError });
  callbacks.current = { onStateChange, onError };
  const currentVariant = React.useRef(variant);
  currentVariant.current = variant;
  const [state, setState] = React.useState(initial);
  const current = React.useRef(state);
  const requestedRange = React.useRef(playbackRange);
  requestedRange.current = playbackRange;
  const [playbackStart, playbackEnd] = playbackBounds(playbackRange, state.duration);
  const previousRange = React.useRef(playbackRange !== undefined);
  const [error, setError] = React.useState<Error | null>(null);
  const [retry, setRetry] = React.useState(0);
  const [waveform, setWaveform] = React.useState<readonly number[]>([]);
  const publish = React.useCallback((next: AudioPlayerState) => {
    current.current = next;
    setState(next);
    callbacks.current.onStateChange?.(next);
  }, []);
  const fail = React.useCallback((cause: unknown) => {
    const actual = cause instanceof Error ? cause : new Error(String(cause));
    engine.current?.pause();
    setError(actual);
    publish({ ...current.current, status: "error" });
    callbacks.current.onError?.(actual);
  }, [publish]);

  React.useEffect(() => {
    if (!host.current) return;
    const id = ++generation.current;
    let instance: WaveSurfer | null = null;
    const subscriptions: Array<() => void> = [];
    const live = () => generation.current === id;
    setError(null);
    setWaveform([]);
    publish(initial());
    try {
      if (!src.trim()) throw new Error("An audio source is required.");
      if ((duration !== undefined && (!Number.isFinite(duration) || duration <= 0)) || (peaks !== undefined && (!peaks.length || duration === undefined))) {
        throw new Error("Use a positive measured duration; precomputed peaks require it.");
      }
      instance = WaveSurfer.create({ container: host.current, height: currentVariant.current === "waveform" ? 48 : 1,
        barWidth: 2, barGap: 3, barRadius: 1,
        ...colors(host.current), backend: "MediaElement", cursorWidth: 0, interact: false, dragToSeek: false, mediaControls: false, autoplay: false });
      engine.current = instance;
      const player = instance;
      const media = player.getMediaElement();
      const volumeChange = () => { if (live() && media) publish({ ...current.current, muted: media.muted, volume: media.volume }); };
      media?.addEventListener("volumechange", volumeChange);
      subscriptions.push(() => media?.removeEventListener("volumechange", volumeChange));
      const rateChange = () => {
        if (live() && media && Number.isFinite(media.playbackRate) && media.playbackRate > 0) {
          publish({ ...current.current, playbackRate: media.playbackRate });
        }
      };
      media?.addEventListener("ratechange", rateChange);
      subscriptions.push(() => media?.removeEventListener("ratechange", rateChange));
      subscriptions.push(
        player.on("ready", measured => {
          if (!live()) return;
          setWaveform((player.exportPeaks({ channels: 1, maxLength: 96 })[0] ?? []).map(Math.abs));
          // Recorded WebM metadata can be stale; decoded samples define the waveform timeline.
          const decoded = player.getDecodedData()?.duration;
          const seconds = duration ?? (Number.isFinite(decoded) && decoded! > 0 ? decoded! : measured);
          publish({ status: "ready", currentTime: 0, duration: Number.isFinite(seconds) && seconds > 0 ? seconds : 0, playbackRate: media?.playbackRate ?? 1, muted: media?.muted ?? false, volume: media?.volume ?? 1 });
        }),
        player.on("timeupdate", seconds => { if (live()) publish({ ...current.current, currentTime: seconds }); }),
        player.on("play", () => { if (live()) publish({ ...current.current, status: "playing" }); }),
        player.on("pause", () => { if (live() && current.current.status !== "ended") publish({ ...current.current, status: "paused" }); }),
        player.on("finish", () => {
          if (!live()) return;
          const observed = player.getCurrentTime(), seconds = Number.isFinite(observed) && observed > 0 ? observed : current.current.duration;
          publish({ ...current.current, status: "ended", duration: seconds, currentTime: seconds });
        }),
        player.on("error", cause => { if (live() && cause.name !== "AbortError") fail(cause); }),
      );
      void player.load(src, peaks, peaks ? duration : undefined).catch(cause => { if (live() && cause?.name !== "AbortError" && current.current.status !== "error") fail(cause); });
    } catch (cause) { if (live()) fail(cause); }
    return () => {
      if (live()) generation.current++;
      subscriptions.forEach(unsubscribe => unsubscribe());
      instance?.destroy();
      if (engine.current === instance) engine.current = null;
    };
  }, [src, peaks, duration, retry, publish, fail]);

  React.useEffect(() => { engine.current?.setOptions({ height: variant === "waveform" ? 48 : 1 }); }, [variant]);
  React.useEffect(() => {
    const player = engine.current, hadRange = previousRange.current;
    previousRange.current = playbackRange !== undefined;
    if (!player || state.duration <= 0 || (!playbackRange && !hadRange)) return;
    if (player.isPlaying()) player.pause();
    const position = player.getCurrentTime();
    if (position < playbackStart || position >= playbackEnd) player.setTime(playbackStart);
  }, [playbackStart, playbackEnd, playbackRange !== undefined, state.duration]);
  React.useEffect(() => {
    if (!host.current || typeof MutationObserver === "undefined") return;
    const observer = new MutationObserver(() => { if (host.current) engine.current?.setOptions(colors(host.current)); });
    for (let node: HTMLElement | null = host.current.parentElement; node; node = node.parentElement) {
      observer.observe(node, { attributes: true, attributeFilter: ["class", "data-theme", "data-ui-theme", "data-ui-palette", "style"] });
    }
    return () => observer.disconnect();
  }, []);

  const playPause = React.useCallback(() => {
    const player = engine.current;
    if (!player || current.current.status === "loading" || current.current.status === "error") return;
    if (player.isPlaying()) { player.pause(); return; }
    const range = requestedRange.current, [from, to] = playbackBounds(range, current.current.duration);
    if (to <= from) return;
    const position = player.getCurrentTime();
    if (current.current.status === "ended" && !range) player.setTime(0);
    const start = position < from || position >= to ? from : position;
    const id = generation.current;
    void (range ? player.play(start, to) : player.play()).catch(cause => {
      if (cause?.name === "AbortError") return;
      if (generation.current === id && engine.current === player) fail(cause);
    });
  }, [fail]);
  const seek = React.useCallback((seconds: number) => {
    const player = engine.current;
    if (!player || !Number.isFinite(seconds) || current.current.duration <= 0) return;
    const [from, to] = playbackBounds(requestedRange.current, current.current.duration);
    const next = Math.min(to, Math.max(from, seconds)), media = player.getMediaElement();
    // Use the known timeline when native metadata would clamp a valid seek.
    if (media && Number.isFinite(media.duration) && Math.abs(media.duration - current.current.duration) > .01) media.currentTime = next;
    else player.setTime(next);
  }, []);
  const setRate = React.useCallback((rate: number) => {
    const player = engine.current;
    if (!player || current.current.status === "loading" || current.current.status === "error" || !Number.isFinite(rate) || rate <= 0) return;
    try { player.setPlaybackRate(rate, true); } catch { return; }
    const actual = player.getPlaybackRate();
    if (Number.isFinite(actual) && actual > 0 && actual !== current.current.playbackRate) publish({ ...current.current, playbackRate: actual });
  }, [publish]);
  const toggleMute = React.useCallback(() => {
    const media = engine.current?.getMediaElement();
    if (media) { if (media.volume === 0) { media.volume = 1; media.muted = false; } else media.muted = !media.muted; }
  }, []);
  const value = React.useMemo(() => ({ ...state, label, src, playPause, seek, setRate, toggleMute, waveform, playbackStart, playbackEnd,
    retry: () => setRetry(value => value + 1), getMediaElement: () => engine.current?.getMediaElement() ?? null }), [state, label, src, playPause, seek, setRate, toggleMute, waveform, playbackStart, playbackEnd]);
  return <Context.Provider value={value}><div {...props} ref={ref} role={props.role ?? "group"} aria-label={props["aria-label"] ?? label}
    className={["ui-audio-player", `ui-audio-player--${variant}`, className].filter(Boolean).join(" ")} data-state={state.status}>
    <div ref={host} className={variant === "waveform" ? "ui-audio-player__wave" : "ui-audio-player__engine"} aria-hidden="true" />
    {error && <div className="ui-audio-player__error" role="alert"><span>Audio could not be loaded.</span><Button variant="subtle" onClick={value.retry}>Retry</Button></div>}
    {children ?? (!error && <ControlBar><PlayPause /><Seek /><Time /></ControlBar>)}
  </div></Context.Provider>;
});

function PlayPause(props: Omit<React.ComponentProps<typeof IconButton>, "icon" | "onClick">) {
  const player = useAudioPlayer(), busy = player.status === "loading";
  return <IconButton {...props} variant={props.variant ?? "ghost"} size={props.size ?? "icon-xs"}
    aria-label={props["aria-label"] ?? `${player.status === "playing" ? "Pause" : "Play"} ${player.label}`}
    disabled={props.disabled || busy || player.status === "error" || player.playbackEnd <= player.playbackStart} icon={busy ? <Loader size={14} /> : player.status === "playing" ? <Pause /> : <Play />} onClick={player.playPause} />;
}
function Seek({ className, size = "thin", thumbVariant = "fixed", ...props }: Omit<React.ComponentProps<typeof Slider.Root>, "value" | "onValueChange" | "min" | "max" | "step">) {
  const player = useAudioPlayer(), available = Number.isFinite(player.duration) && player.playbackEnd > player.playbackStart;
  const digits = available && player.playbackEnd - player.playbackStart < 1 ? 2 : 0;
  return <Slider.Root {...props} size={size} thumbVariant={thumbVariant} className={["ui-audio-player__seek", className].filter(Boolean).join(" ")}
    aria-label={props["aria-label"] ?? `Seek ${player.label}`} 
    min={available ? player.playbackStart : 0} max={available ? player.playbackEnd : 1} step={0.01} value={[Math.max(player.playbackStart, Math.min(player.currentTime, player.playbackEnd))]}
    disabled={props.disabled || !available || player.status === "loading" || player.status === "error"}
    onValueChange={value => { const seconds = Array.isArray(value) ? value[0] : value; if (typeof seconds === "number") player.seek(seconds); }}>
    <Slider.Control><Slider.Track><Slider.Indicator /><Slider.Thumb aria-label={props["aria-label"] ?? `Seek ${player.label}`} aria-valuetext={`${time(Math.max(0, player.currentTime - player.playbackStart), digits)} of ${available ? time(player.playbackEnd - player.playbackStart, digits) : "unknown duration"}`} /></Slider.Track></Slider.Control>
  </Slider.Root>;
}
function Time(props: React.ComponentPropsWithoutRef<"span">) {
  const player = useAudioPlayer();
  const length = player.playbackEnd - player.playbackStart, elapsed = Math.max(0, Math.min(length, player.currentTime - player.playbackStart));
  const digits = length > 0 && length < 1 ? 2 : 0;
  return <span {...props} className={["ui-audio-player__time", props.className].filter(Boolean).join(" ")}>{time(elapsed, digits)} / {player.duration > 0 ? time(length, digits) : "--:--"}</span>;
}
export type AudioPlayerDownloadProps = Omit<React.ComponentPropsWithoutRef<"a">, "href"> & { filename?: string; size?: React.ComponentProps<typeof IconButton>["size"] };
function Download({ filename, download, size = "icon-xs", ...props }: AudioPlayerDownloadProps) {
  const player = useAudioPlayer();
  return <a {...props} className={[buttonVariants({ variant: "ghost", size }), props.className].filter(Boolean).join(" ")}
    aria-label={props["aria-label"] ?? `Download ${player.label}`} href={player.src} download={filename ?? download ?? true}><span className="ui-icon-button-icon"><DownloadIcon aria-hidden="true" /></span></a>;
}
function Speed() {
  const player = useAudioPlayer(), items = [0.75, 1, 1.25, 1.5, 2].map(rate => ({ value: String(rate), label: `${rate}×` }));
  return <Select.Root items={items} value={String(player.playbackRate)} onValueChange={value => { if (value) player.setRate(Number(value)); }}>
    <Select.Trigger compact variant="ghost" className="ui-audio-player__speed" aria-label={`Playback speed for ${player.label}`} disabled={player.status === "loading" || player.status === "error"}><Select.Value /><Select.Icon><ChevronDown aria-hidden="true" /></Select.Icon></Select.Trigger>
    <Select.Portal><Select.Positioner align="end"><Select.Popup className="ui-audio-player__speed-popup"><Select.List>{items.map(item => <Select.Item key={item.value} value={item.value}><Select.ItemText>{item.label}</Select.ItemText><Select.ItemIndicator /></Select.Item>)}</Select.List></Select.Popup></Select.Positioner></Select.Portal>
  </Select.Root>;
}
/** The player owns the row; Slider owns only the numeric seek input. */
const ControlBar = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<"div">>(function AudioPlayerControlBar({ className, ...props }, ref) {
  return <div {...props} ref={ref} className={["ui-audio-player__row", className].filter(Boolean).join(" ")} />;
});
function Mute(props: Omit<React.ComponentProps<typeof IconButton>, "icon" | "onClick" | "aria-pressed">) {
  const player = useAudioPlayer(), muted = player.muted || player.volume === 0;
  return <IconButton {...props} variant={props.variant ?? "ghost"} size={props.size ?? "icon-xs"}
    aria-label={props["aria-label"] ?? `${muted ? "Unmute" : "Mute"} ${player.label}`} aria-pressed={muted}
    disabled={props.disabled || player.status === "loading" || player.status === "error"}
    icon={muted ? <VolumeX /> : <Volume2 />} onClick={player.toggleMute} />;
}
export interface AudioPlayerWaveformProps extends React.SVGProps<SVGSVGElement> {
  /** Normalized amplitudes. Without samples, use the current source's decoded peaks. */
  samples?: readonly number[];
}
const Waveform = React.forwardRef<SVGSVGElement, AudioPlayerWaveformProps>(function AudioPlayerWaveform({ samples, className, viewBox, ...props }, ref) {
  const player = React.useContext(Context), values = samples ?? player?.waveform ?? [];
  return <svg {...props} ref={ref} className={["ui-audio-player__waveform", className].filter(Boolean).join(" ")}
    viewBox={viewBox ?? `0 0 ${Math.max(1, values.length * 4)} 24`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
    {values.length > 0 && <path className="ui-audio-player__waveform-baseline" d={`M0 12H${values.length * 4}`} fill="none" stroke="currentColor" strokeWidth={1} vectorEffect="non-scaling-stroke" />}
    {values.map((sample, index) => {
      const height = (Number.isFinite(sample) ? Math.max(0, Math.min(1, sample)) : 0) * 24;
      return <rect key={index} x={index * 4 + 1} y={(24 - height) / 2} width={2} height={height} rx={1} fill="currentColor" />;
    })}
  </svg>;
});
export type AudioPlayerSelectionProps = Omit<React.ComponentPropsWithoutRef<"div">, "onChange"> & {
  value: readonly [number, number];
  onValueChange: (value: [number, number]) => void;
  size?: "lg" | "xl";
  /** Selection precision in seconds. */
  step?: number;
};
/** Chooses bounds only. Playback and encoding remain separate operations. */
const Selection = React.forwardRef<HTMLDivElement, AudioPlayerSelectionProps>(function AudioPlayerSelection({ value, onValueChange, size = "lg", step: requestedStep = .01, className, ...props }, ref) {
  const player = useAudioPlayer(), duration = player.duration, available = duration > 0 && player.status !== "error" && player.status !== "loading";
  const step = Math.min(Number.isFinite(requestedStep) && requestedStep > 0 ? requestedStep : .01, duration > 0 ? duration : 1);
  const digits = Math.min(3, Math.max(0, Math.ceil(-Math.log10(step))));
  const selectionTime = (seconds: number) => time(seconds, digits);
  const [from, to] = interval(value, duration, available ? step : 0);
  const boundaryKey = (index: 0 | 1, event: React.KeyboardEvent) => {
    if (!available || (event.key !== "Home" && event.key !== "End")) return;
    event.preventDefault(); event.stopPropagation();
    onValueChange(index === 0 ? [event.key === "Home" ? 0 : Math.max(0, to - step), to] : [from, event.key === "Home" ? Math.min(duration, from + step) : duration]);
  };
  return <div {...props} ref={ref} className={["ui-audio-player__selection", className].filter(Boolean).join(" ")}>
    <Slider.Root size={size} value={[from, to]} onValueChange={next => onValueChange([next[0] ?? 0, next[1] ?? 0])}
      min={0} max={available ? duration : 1} step={step} thumbAlignment="center" minStepsBetweenValues={1} thumbCollisionBehavior="none" disabled={!available}>
      <div className="ui-audio-player__selection-label"><Slider.Label>{props["aria-label"] ?? "Selected audio"}</Slider.Label><Slider.Value>{(_, values) => values.map(selectionTime).join(" – ")}</Slider.Value></div>
      <Slider.Control><Slider.Track><Slider.Indicator />
        <Slider.Media><Waveform /></Slider.Media>
        {duration > 0 && <span className="ui-audio-player__playhead" aria-hidden="true" style={{ insetInlineStart: `clamp(1px, ${Math.max(0, Math.min(1, player.currentTime / duration)) * 100}%, calc(100% - 2px))` }} />}
        <Slider.Thumb index={0} onKeyDownCapture={event => boundaryKey(0, event)} aria-label="Selection start" getAriaValueText={(_, seconds) => selectionTime(seconds)}><span data-audio-selection-grip="start" aria-hidden="true" /></Slider.Thumb>
        <Slider.Thumb index={1} onKeyDownCapture={event => boundaryKey(1, event)} aria-label="Selection end" getAriaValueText={(_, seconds) => selectionTime(seconds)}><span data-audio-selection-grip="end" aria-hidden="true" /></Slider.Thumb>
      </Slider.Track></Slider.Control>
      <Slider.Ruler><Slider.RulerValue>0:00</Slider.RulerValue><Slider.RulerValue>{duration > 0 ? time(duration) : "--:--"}</Slider.RulerValue></Slider.Ruler>
    </Slider.Root>
  </div>;
});
export const AudioPlayer = Object.assign(Root, { Root, ControlBar, PlayPause, Seek, Time, Mute, Download, Speed, Waveform, Selection });
export { Root as AudioPlayerRoot, ControlBar as AudioPlayerControlBar, PlayPause as AudioPlayerPlayPause, Seek as AudioPlayerSeek, Time as AudioPlayerTime, Mute as AudioPlayerMute, Download as AudioPlayerDownload, Speed as AudioPlayerSpeed, Waveform as AudioPlayerWaveform, Selection as AudioPlayerSelection };
