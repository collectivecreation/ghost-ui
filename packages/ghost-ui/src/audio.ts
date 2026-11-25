// Optional audio capabilities; requires wavesurfer.js.
export { AudioPlayer, AudioPlayerRoot, AudioPlayerPlayPause, AudioPlayerSeek, AudioPlayerTime, AudioPlayerDownload, AudioPlayerSpeed, AudioPlayerControlBar, AudioPlayerMute, AudioPlayerWaveform, AudioPlayerSelection, useAudioPlayer } from "../../../src/components/ui/audio-player";
export type { AudioPlayerStatus, AudioPlayerState, AudioPlayerVariant, AudioPlayerRootProps, AudioPlayerDownloadProps, AudioPlayerWaveformProps, AudioPlayerSelectionProps } from "../../../src/components/ui/audio-player";
export { AudioRecorder, AudioRecorderRoot, AudioRecorderRecordButton, AudioRecorderPauseResume, AudioRecorderStopButton, AudioRecorderDiscardButton, AudioRecorderTime, AudioRecorderPreview, useAudioRecorder } from "../../../src/components/ui/audio-recorder";
export type { AudioRecorderStatus, AudioRecorderState, AudioRecordingDetails, AudioRecorderRootProps } from "../../../src/components/ui/audio-recorder";
