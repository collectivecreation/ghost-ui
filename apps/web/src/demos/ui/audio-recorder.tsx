import * as React from "react";
import { AudioRecorder, useAudioRecorder } from "@/components/ui/audio-recorder";
import { Button } from "@/components/ui/button";
import { Loader } from "@/components/ui/loader";
import "./audio-examples.css";

export default function Demo() { return <div className="audio-example audio-example--recorder"><AudioRecorder label="Voice note" /></div>; }
export function PermissionRecoveryDemo() { return <div className="audio-example audio-example--recorder"><AudioRecorder label="Voice note" /></div>; }
export function Thumbnail() { return <div className="audio-example audio-example--recorder audio-example--thumbnail"><AudioRecorder label="Voice note" /></div>; }
export function FeedbackExample() {
  const [capture, setCapture] = React.useState<{ bytes: number; seconds: number } | null>(null);
  return <div className="audio-example audio-example--recorder audio-example--stack"><AudioRecorder label="Product feedback" onStateChange={state => { if (state.status === "idle") setCapture(null); }} onRecordingComplete={(blob, seconds) => setCapture({ bytes: blob.size, seconds })} />
    {capture && <p className="audio-example__caption" role="status">Captured locally · {Math.round(capture.seconds)}s · {Math.ceil(capture.bytes / 1024)} KB</p>}</div>;
}

export function CustomControlsExample() {
  const recorder = useAudioRecorder();
  const capturing = recorder.status === "recording" || recorder.status === "paused";
  return <div className="audio-example audio-example--recorder">
    <div className="audio-example__controls">
      <AudioRecorder.Time />
      {recorder.status === "requesting" ? <>
        <Loader size={14} label="Waiting for microphone" />
        <Button variant="ghost" onClick={recorder.cancel}>Cancel</Button>
      </> : recorder.status === "stopping" ? <Loader size={14} label="Finishing recording" />
        : capturing ? <><AudioRecorder.PauseResume /><AudioRecorder.StopButton /></>
          : !recorder.previewSrc ? <AudioRecorder.RecordButton>Record note</AudioRecorder.RecordButton> : null}
      {(capturing || recorder.status === "stopping" || recorder.previewSrc) && <AudioRecorder.DiscardButton />}
    </div>
    <AudioRecorder.Preview />
  </div>;
}

export function CustomControlsDemo() {
  return <AudioRecorder.Root label="Voice note"><CustomControlsExample /></AudioRecorder.Root>;
}
