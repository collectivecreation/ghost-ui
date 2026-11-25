"use client";

import * as React from "react";
import WaveSurfer from "wavesurfer.js";
import RecordPlugin from "wavesurfer.js/dist/plugins/record.esm.js";
import { fixParsedWebmDuration } from "@fix-webm-duration/fix";
import { WebmFile } from "@fix-webm-duration/parser";
import { Mic, Pause, Play, Square, Trash2 } from "lucide-react";
import { Button, IconButton } from "./button";
import { Loader } from "./loader";
import { AudioPlayer } from "./audio-player";
import "./audio-recorder.css";

export type AudioRecorderStatus = "idle" | "requesting" | "recording" | "paused" | "stopping" | "ready" | "error";
export type AudioRecorderState = { status: AudioRecorderStatus; duration: number; message: string | null; mimeType: string | null };
export type AudioRecordingDetails = { reason: "stopped" | "device-ended" };
export type AudioRecorderRootProps = Omit<React.ComponentPropsWithoutRef<"div">, "onError"> & {
  label?: string;
  /** Use the host field's surface when composing inside a Composer. */
  appearance?: "standalone" | "embedded";
  mimeType?: string;
  audioBitsPerSecond?: number;
  constraints?: MediaTrackConstraints;
  /** Blob availability is not upload, transcription, or delivery acknowledgment. */
  onRecordingComplete?: (blob: Blob, durationSeconds: number, details: AudioRecordingDetails) => void;
  onStateChange?: (state: AudioRecorderState) => void;
  onError?: (error: Error) => void;
};
type RecorderContext = AudioRecorderState & {
  label: string; previewSrc: string | null;
  record: () => void; cancel: () => void; pauseResume: () => void; stop: () => void; discard: () => void;
};
const Context = React.createContext<RecorderContext | null>(null);
export function useAudioRecorder() {
  const value = React.useContext(Context);
  if (!value) throw new Error("AudioRecorder parts must be inside AudioRecorder.Root.");
  return value;
}
const initial = (): AudioRecorderState => ({ status: "idle", duration: 0, message: null, mimeType: null });
const Root = React.forwardRef<HTMLDivElement, AudioRecorderRootProps>(function AudioRecorderRoot({
  label = "Voice note", appearance = "standalone", mimeType, audioBitsPerSecond, constraints, onRecordingComplete, onStateChange, onError, className, children, ...props
}, ref) {
  const host = React.useRef<HTMLDivElement>(null);
  const engine = React.useRef<WaveSurfer | null>(null);
  const plugin = React.useRef<RecordPlugin | null>(null);
  const subscriptions = React.useRef<Array<() => void>>([]);
  const generation = React.useRef(0);
  const url = React.useRef<string | null>(null);
  const callbacks = React.useRef({ onRecordingComplete, onStateChange, onError });
  callbacks.current = { onRecordingComplete, onStateChange, onError };
  const [state, setState] = React.useState(initial);
  const current = React.useRef(state);
  const publish = React.useCallback((next: AudioRecorderState) => {
    current.current = next;
    setState(next);
    callbacks.current.onStateChange?.(next);
  }, []);
  const releaseURL = React.useCallback(() => {
    if (url.current) URL.revokeObjectURL(url.current);
    url.current = null;
  }, []);
  const destroy = React.useCallback(() => {
    subscriptions.current.splice(0).forEach(unsubscribe => unsubscribe());
    const recorder = plugin.current, player = engine.current;
    plugin.current = null;
    engine.current = null;
    recorder?.stopMic();
    if (player) player.destroy(); else recorder?.destroy();
  }, []);
  const discard = React.useCallback(() => {
    generation.current++;
    destroy();
    releaseURL();
    publish(initial());
  }, [destroy, releaseURL, publish]);
  const fail = React.useCallback((cause: unknown, message: string) => {
    generation.current++;
    destroy();
    const error = cause instanceof Error ? cause : new Error(String(cause));
    publish({ ...current.current, status: "error", message });
    callbacks.current.onError?.(error);
  }, [destroy, publish]);

  const record = React.useCallback(async () => {
    if (!["idle", "error"].includes(current.current.status)) return;
    releaseURL();
    if (!host.current || typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      fail(new Error("Recording is not supported."), "Audio recording is not supported in this browser.");
      return;
    }
    const id = ++generation.current;
    let deviceEnded = false;
    const live = () => generation.current === id;
    publish({ status: "requesting", duration: 0, message: null, mimeType: null });
    try {
      const css = getComputedStyle(host.current);
      const player = WaveSurfer.create({ container: host.current, height: 32, waveColor: css.color, progressColor: css.color,
        barWidth: 2, barGap: 3, barRadius: 1,
        backend: "MediaElement", cursorWidth: 0, interact: false, dragToSeek: false, autoplay: false });
      engine.current = player;
      const recorder = player.registerPlugin(RecordPlugin.create({ renderRecordedAudio: false, scrollingWaveform: true,
        scrollingWaveformWindow: 5, ...(mimeType ? { mimeType } : {}), ...(audioBitsPerSecond ? { audioBitsPerSecond } : {}) }));
      plugin.current = recorder;
      subscriptions.current.push(
        recorder.on("record-start", () => { if (live()) publish({ ...current.current, status: "recording" }); }),
        recorder.on("record-progress", milliseconds => { if (live()) publish({ ...current.current, duration: Math.max(0, milliseconds / 1000) }); }),
        recorder.on("record-ended-externally", () => {
          if (!live()) return;
          deviceEnded = true;
          publish({ ...current.current, status: "stopping" });
        }),
        recorder.on("record-end", async blob => {
          if (!live()) return;
          let seconds = Math.max(0, recorder.getDuration() / 1000);
          destroy();
          if (!blob.size) { fail(new Error("The recording is empty."), "No audio was captured. Try again."); return; }
          publish({ ...current.current, status: "stopping" });
          let completed = blob;
          try {
            const decoded = await new OfflineAudioContext(1, 1, 48000).decodeAudioData(await blob.arrayBuffer());
            if (!live()) return;
            seconds = decoded.duration;
            if (!Number.isFinite(seconds) || seconds <= 0) throw new Error("The recording has no playable audio.");
            if (/\/webm(?:;|$)/i.test(blob.type)) {
              const file = await WebmFile.fromBlob(blob);
              // Recorder metadata may contain a positive placeholder; measured samples own the length.
              file.getSectionById(0x8538067)?.getSectionById(0x549a966)?.getSectionById(0x489)?.setValue(0);
              if (!fixParsedWebmDuration(file, seconds * 1000, { logger: false })) throw new Error("The recording duration could not be finalized.");
              completed = file.toBlob(blob.type);
            }
            if (!live()) return;
            url.current = URL.createObjectURL(completed);
          }
          catch (cause) { if (live()) fail(cause, "The recording could not be opened. Try again."); return; }
          publish({ status: deviceEnded ? "error" : "ready", duration: seconds, mimeType: completed.type || null,
            message: deviceEnded ? "The microphone disconnected. Review the audio captured so far." : null });
          callbacks.current.onRecordingComplete?.(completed, seconds, { reason: deviceEnded ? "device-ended" : "stopped" });
        }),
      );
      await recorder.startRecording(constraints);
      if (!live()) { recorder.stopMic(); recorder.destroy(); }
    } catch (cause) {
      if (!live()) return;
      const denied = cause instanceof Error && /denied|permission|notallowed/i.test(`${cause.name} ${cause.message}`);
      fail(cause, denied ? "Microphone access was denied." : "The microphone is unavailable. Check the device and try again.");
    }
  }, [releaseURL, publish, mimeType, audioBitsPerSecond, constraints, destroy, fail]);
  const stop = React.useCallback(() => {
    if (!plugin.current || !["recording", "paused"].includes(current.current.status)) return;
    publish({ ...current.current, status: "stopping" });
    plugin.current.stopRecording();
  }, [publish]);
  const pauseResume = React.useCallback(() => {
    const recorder = plugin.current;
    if (!recorder) return;
    if (current.current.status === "recording") { recorder.pauseRecording(); publish({ ...current.current, status: "paused" }); }
    else if (current.current.status === "paused") { recorder.resumeRecording(); publish({ ...current.current, status: "recording" }); }
  }, [publish]);
  React.useEffect(() => () => { generation.current++; destroy(); releaseURL(); }, [destroy, releaseURL]);
  React.useEffect(() => {
    if (!host.current || typeof MutationObserver === "undefined") return;
    const observer = new MutationObserver(() => {
      if (host.current) { const color = getComputedStyle(host.current).color; engine.current?.setOptions({ waveColor: color, progressColor: color }); }
    });
    for (let node: HTMLElement | null = host.current.parentElement; node; node = node.parentElement) {
      observer.observe(node, { attributes: true, attributeFilter: ["class", "data-theme", "data-ui-theme", "data-ui-palette", "style"] });
    }
    return () => observer.disconnect();
  }, []);
  const value = React.useMemo(() => ({ ...state, label, previewSrc: url.current, record, cancel: discard, pauseResume, stop, discard }), [state, label, record, discard, pauseResume, stop]);
  return <Context.Provider value={value}><div {...props} ref={ref} role={props.role ?? "group"} aria-label={props["aria-label"] ?? label}
    className={["ui-audio-recorder", className].filter(Boolean).join(" ")} data-state={state.status} data-appearance={appearance}>
    <div ref={host} className="ui-audio-recorder__wave" aria-hidden="true" />
    {children ?? (url.current ? <div className="ui-audio-recorder__review"><span className="ui-audio-recorder__caption">{label}</span><Preview variant="waveform"><AudioPlayer.ControlBar><AudioPlayer.PlayPause /><AudioPlayer.Seek /><AudioPlayer.Time /><AudioPlayer.Mute /><DiscardButton /></AudioPlayer.ControlBar></Preview></div> : <Controls />)}
    {state.message && <p className="ui-audio-recorder__message" role={state.status === "error" ? "alert" : "status"}>{state.message}</p>}
  </div></Context.Provider>;
});
function Controls() {
  const recorder = useAudioRecorder();
  if (recorder.status === "requesting") return <><span className="ui-audio-recorder__waiting"><Loader size={14} />Waiting for microphone</span><Button variant="ghost" onClick={recorder.cancel}>Cancel</Button></>;
  if (["recording", "paused", "stopping"].includes(recorder.status)) return <><Time /><div className="ui-audio-recorder__actions">{recorder.status === "stopping" ? <Loader size={14} label="Finishing recording" /> : <><PauseResume /><StopButton /></>}<DiscardButton /></div></>;
  return <><span className="ui-audio-recorder__label">{recorder.label}</span><RecordButton /></>;
}
function RecordButton(props: Omit<React.ComponentProps<typeof Button>, "onClick">) {
  const recorder = useAudioRecorder();
  return <Button {...props} variant={props.variant ?? "solid"} leadingIcon={<Mic />} disabled={props.disabled || !["idle", "error"].includes(recorder.status)} onClick={recorder.record}>{props.children ?? (recorder.status === "error" ? "Try again" : "Record")}</Button>;
}
function PauseResume() {
  const recorder = useAudioRecorder(), paused = recorder.status === "paused";
  return <IconButton variant="ghost" size="icon-xs" aria-label={paused ? "Resume recording" : "Pause recording"} icon={paused ? <Play /> : <Pause />} disabled={!["recording", "paused"].includes(recorder.status)} onClick={recorder.pauseResume} />;
}
function StopButton() {
  const recorder = useAudioRecorder();
  return <IconButton variant="ghost" size="icon-xs" aria-label="Finish recording" icon={<Square />} disabled={!["recording", "paused"].includes(recorder.status)} onClick={recorder.stop} />;
}
function DiscardButton() {
  const recorder = useAudioRecorder();
  return <IconButton variant="ghost" size="icon-xs" aria-label={`Discard ${recorder.label}`} icon={<Trash2 />} onClick={recorder.discard} />;
}
function Time(props: React.ComponentPropsWithoutRef<"span">) {
  const recorder = useAudioRecorder(), seconds = recorder.duration;
  return <span {...props} className={["ui-audio-recorder__time", props.className].filter(Boolean).join(" ")}>{Math.floor(seconds / 60)}:{String(Math.floor(seconds % 60)).padStart(2, "0")}</span>;
}
function Preview(props: Omit<React.ComponentProps<typeof AudioPlayer.Root>, "src" | "label" | "duration">) {
  const recorder = useAudioRecorder();
  return recorder.previewSrc ? <AudioPlayer.Root {...props} src={recorder.previewSrc} label={`${recorder.label} preview`} duration={recorder.duration > 0 ? recorder.duration : undefined}>{props.children ?? <AudioPlayer.ControlBar><AudioPlayer.PlayPause /><AudioPlayer.Seek /><AudioPlayer.Time /><AudioPlayer.Mute /></AudioPlayer.ControlBar>}</AudioPlayer.Root> : null;
}

export const AudioRecorder = Object.assign(Root, { Root, RecordButton, PauseResume, StopButton, DiscardButton, Time, Preview });
export { Root as AudioRecorderRoot, RecordButton as AudioRecorderRecordButton, PauseResume as AudioRecorderPauseResume, StopButton as AudioRecorderStopButton, DiscardButton as AudioRecorderDiscardButton, Time as AudioRecorderTime, Preview as AudioRecorderPreview };
