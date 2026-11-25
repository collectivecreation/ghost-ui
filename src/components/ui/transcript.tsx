"use client";

import * as React from "react";
import { MessageSender } from "./message-sender";
import { Button } from "./button";
import { Ellipsis } from "./loader";
import "./transcript.css";

export type TranscriptSegmentStatus = "partial" | "final" | "interrupted";
export interface TranscriptWordData {
  id: string;
  text: string;
  start: number;
  end: number;
}
export interface TranscriptSegmentData {
  id: string;
  text: string;
  speaker?: React.ReactNode;
  start?: number;
  end?: number;
  status?: TranscriptSegmentStatus;
  draftText?: string;
  words?: readonly TranscriptWordData[];
}
export type TranscriptVariant = "plain" | "timed" | "captions";
export type TranscriptSeekHandler = (seconds: number, segment: TranscriptSegmentData) => void;
interface TranscriptContextValue { variant: TranscriptVariant; currentTime?: number; activeSegmentId?: string; onSeek?: TranscriptSeekHandler; }
const TranscriptContext = React.createContext<TranscriptContextValue>({ variant: "plain" });

export interface TranscriptRootProps extends React.ComponentPropsWithoutRef<"div"> {
  children?: React.ReactNode;
  segments?: readonly TranscriptSegmentData[];
  variant?: TranscriptVariant;
  currentTime?: number;
  activeSegmentId?: string;
  onSeek?: TranscriptSeekHandler;
  emptyFallback?: React.ReactNode;
}

function validInterval(start: number | undefined, end: number | undefined): start is number {
  return Number.isFinite(start) && start! >= 0 && Number.isFinite(end) && (end as number) > start!;
}

function validSegmentStart(segment: TranscriptSegmentData) {
  return Number.isFinite(segment.start) && segment.start! >= 0 && (segment.end === undefined || validInterval(segment.start, segment.end));
}

function formatTime(seconds: number) {
  const safe = Math.max(0, Math.floor(seconds));
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, "0")}`;
}

function highlightText(text: string, className: string, current?: boolean) {
  // Keep inter-word whitespace outside the painted background.
  const [, leading, content, trailing] = text.match(/^(\s*)([\s\S]*?)(\s*)$/)!;
  return <>{leading}<span className={className} data-current={current || undefined}>{content}</span>{trailing}</>;
}

export const TranscriptRoot = React.forwardRef<HTMLDivElement, TranscriptRootProps>(function TranscriptRoot(
  { segments = [], variant = "plain", currentTime, activeSegmentId, onSeek, emptyFallback = "No transcript available.", children, className, ...props }, ref,
) {
  const currentValid = Number.isFinite(currentTime) && (currentTime as number) >= 0;
  return (
    <div ref={ref} className={["ui-transcript", className].filter(Boolean).join(" ")} data-variant={variant} {...props}>
      <TranscriptContext.Provider value={{ variant, currentTime: currentValid ? currentTime : undefined, activeSegmentId, onSeek }}>
        {children ?? (segments.length ? segments.map((segment) => (
          <TranscriptSegment key={segment.id} segment={segment} variant={variant} currentTime={currentValid ? currentTime : undefined} active={activeSegmentId === segment.id} onSeek={onSeek} />
        )) : <div className="ui-transcript-empty">{emptyFallback}</div>)}
      </TranscriptContext.Provider>
    </div>
  );
});

export interface TranscriptSegmentProps extends React.ComponentPropsWithoutRef<"div"> {
  segment: TranscriptSegmentData;
  variant?: TranscriptVariant;
  currentTime?: number;
  active?: boolean;
  onSeek?: TranscriptSeekHandler;
}

export const TranscriptSegment = React.forwardRef<HTMLDivElement, TranscriptSegmentProps>(function TranscriptSegment(
  { segment, variant, currentTime, active, onSeek, className, children, ...props }, ref,
) {
  const context = React.useContext(TranscriptContext);
  variant ??= context.variant;
  currentTime ??= context.currentTime;
  onSeek ??= context.onSeek;
  const interval = validInterval(segment.start, segment.end);
  const activeRequested = active ?? context.activeSegmentId === segment.id;
  const isExplicitCurrent = activeRequested && ((segment.start === undefined && segment.end === undefined) || interval);
  const isCurrent = isExplicitCurrent || (interval && Number.isFinite(currentTime) && currentTime! >= segment.start! && currentTime! < segment.end!);
  const hasStart = validSegmentStart(segment);
  const canSeek = variant !== "plain" && hasStart && Boolean(onSeek);
  return (
    <div ref={ref} className={["ui-transcript-segment", className].filter(Boolean).join(" ")} data-variant={variant} data-has-time={validSegmentStart(segment) || undefined} data-segment-id={segment.id} data-current={isCurrent || undefined} data-status={segment.status} {...props}>
      {children ?? <>
        {segment.speaker != null && <TranscriptSpeaker>{segment.speaker}</TranscriptSpeaker>}
        <div className="ui-transcript-line">
          {variant !== "plain" && hasStart && (canSeek ? (
            <Button type="button" className="ui-transcript-time" variant="ghost" size="xs" aria-label={`Seek to ${formatTime(segment.start!)}`} onClick={() => onSeek?.(segment.start!, segment)}>{formatTime(segment.start!)}</Button>
          ) : <time className="ui-transcript-time" dateTime={`PT${segment.start}S`}>{formatTime(segment.start!)}</time>)}
          <TranscriptText>
            {segment.words?.length ? <TranscriptWords words={segment.words} segment={segment} currentTime={currentTime} onSeek={onSeek} enabled={variant !== "plain"} /> : highlightText(segment.text, "ui-transcript-highlight", isCurrent || (segment.status === "partial" && !segment.draftText))}
            {segment.draftText && highlightText(segment.draftText, "ui-transcript-draft")}
            {segment.status === "partial" && <Ellipsis className="ui-transcript-pending" />}
          </TranscriptText>
        </div>
        {segment.status === "partial" && <span className="ui-transcript-state">Draft</span>}
        {segment.status === "interrupted" && <span className="ui-transcript-state">Interrupted</span>}
      </>}
    </div>
  );
});

export interface TranscriptTextProps extends React.ComponentPropsWithoutRef<"span"> { children?: React.ReactNode; }
export const TranscriptText = React.forwardRef<HTMLSpanElement, TranscriptTextProps>(function TranscriptText({ className, children, ...props }, ref) {
  return <span ref={ref} className={["ui-transcript-text", className].filter(Boolean).join(" ")} {...props}>{children}</span>;
});

export interface TranscriptSpeakerProps extends React.ComponentPropsWithoutRef<"span"> { children?: React.ReactNode; }
export const TranscriptSpeaker = React.forwardRef<HTMLSpanElement, TranscriptSpeakerProps>(function TranscriptSpeaker({ className, children, ...props }, ref) {
  return <span ref={ref} className={["ui-transcript-speaker", className].filter(Boolean).join(" ")} {...props}>{typeof children === "string" ? <MessageSender name={children} size="xs" /> : children}</span>;
});

export interface TranscriptTimeProps extends React.ComponentPropsWithoutRef<"time"> { seconds: number; }
export const TranscriptTime = React.forwardRef<HTMLTimeElement, TranscriptTimeProps>(function TranscriptTime({ seconds, className, children, ...props }, ref) {
  return <time ref={ref} className={["ui-transcript-time", className].filter(Boolean).join(" ")} dateTime={Number.isFinite(seconds) && seconds >= 0 ? `PT${seconds}S` : undefined} {...props}>{children ?? (Number.isFinite(seconds) && seconds >= 0 ? formatTime(seconds) : "")}</time>;
});

export interface TranscriptWordsProps extends React.ComponentPropsWithoutRef<"span"> {
  words: readonly TranscriptWordData[];
  segment: TranscriptSegmentData;
  currentTime?: number;
  onSeek?: TranscriptSeekHandler;
  enabled?: boolean;
}
export const TranscriptWords = React.forwardRef<HTMLSpanElement, TranscriptWordsProps>(function TranscriptWords({ words, segment, currentTime, onSeek, enabled = true, className, children, ...props }, ref) {
  const context = React.useContext(TranscriptContext);
  currentTime ??= context.currentTime;
  onSeek ??= context.onSeek;
  return <span ref={ref} className={["ui-transcript-words", className].filter(Boolean).join(" ")} {...props}>{children ?? words.map((word) => {
    const valid = validInterval(word.start, word.end);
    const highlighted = Number.isFinite(currentTime) && valid && currentTime! >= word.start && currentTime! < word.end;
    const content = highlightText(word.text, "ui-transcript-word", highlighted);
    return enabled && valid && onSeek
      ? <Button key={word.id} type="button" className="ui-transcript-word-button" variant="ghost" size="xs" aria-label={`Seek to ${formatTime(word.start)}`} onClick={() => onSeek(word.start, segment)}>{content}</Button>
      : <React.Fragment key={word.id}>{content}</React.Fragment>;
  })}</span>;
});

export const Transcript = Object.assign(TranscriptRoot, {
  Root: TranscriptRoot,
  Segment: TranscriptSegment,
  Speaker: TranscriptSpeaker,
  Time: TranscriptTime,
  Text: TranscriptText,
  Words: TranscriptWords,
});
