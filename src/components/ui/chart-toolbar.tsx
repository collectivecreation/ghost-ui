"use client";

import { useEffect, useRef, useState, type HTMLAttributes } from "react";
import { Tabs } from "./tabs";
import { IconButton } from "./button";
import { ButtonGroup } from "./button-group";
import "./chart.css";
import { TooltipHint } from "./tooltip";

export type ChartToolbarProps = Omit<HTMLAttributes<HTMLDivElement>, "onCopy"> & {
  /** Compose inside the same Tabs.Root as the chart/table panels. */
  onDownload: () => void | Promise<void>;
  onCopy: () => void | Promise<void>;
  /** The caller decides when a graphic is available to export. */
  exportDisabled?: boolean;
  /** Disable graphic download independently from data copy. */
  downloadDisabled?: boolean;
  copyDisabled?: boolean;
};

function GraphicIcon({ kind }: { kind: "chart" | "table" | "download" | "copy" | "check" }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{
    kind === "chart" ? <path d="M4 4v16h16M8 16v-4m5 4V7m5 9v-6" /> :
    kind === "table" ? <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 10h18M3 15h18M10 4v16" /></> :
    kind === "download" ? <path d="M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4" /> :
    kind === "check" ? <path d="m5 12 4 4L19 6" /> :
    <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V4H4v12h4" /></>
  }</svg>;
}

/** Four quiet controls; data, view state and graphic export stay caller-owned. */
export function ChartToolbar({ onDownload, onCopy, exportDisabled = false, downloadDisabled = exportDisabled, copyDisabled = exportDisabled, className = "", ...props }: ChartToolbarProps) {
  const [pending, setPending] = useState<"download" | "copy" | null>(null);
  const [feedback, setFeedback] = useState<{ action: "download" | "copy"; text: string; failed: boolean } | null>(null);
  const mounted = useRef(false);
  const busy = useRef(false);
  const feedbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; if (feedbackTimer.current !== null) clearTimeout(feedbackTimer.current); }; }, []);
  async function run(action: "download" | "copy") {
    if (busy.current || (action === "download" ? downloadDisabled : copyDisabled)) return;
    if (feedbackTimer.current !== null) clearTimeout(feedbackTimer.current);
    busy.current = true; setPending(action); setFeedback(null);
    try {
      await (action === "copy" ? onCopy() : onDownload());
      if (mounted.current) {
        setFeedback({ action, text: action === "copy" ? "Data copied" : "Download started", failed: false });
        feedbackTimer.current = setTimeout(() => { if (mounted.current) setFeedback(null); }, 2000);
      }
    } catch (error) {
      if (mounted.current) setFeedback({ action, text: error instanceof Error ? error.message : "The export could not be completed.", failed: true });
    } finally {
      busy.current = false;
      if (mounted.current) setPending(null);
    }
  }
  return <div {...props} className={`ui-chart-toolbar ${className}`}>
    <Tabs.List aria-label="Data view" className="ui-chart-toolbar-views">
      <TooltipHint content="Chart"><Tabs.Tab value="chart" aria-label="Chart"><GraphicIcon kind="chart" /></Tabs.Tab></TooltipHint>
      <TooltipHint content="Table"><Tabs.Tab value="table" aria-label="Table"><GraphicIcon kind="table" /></Tabs.Tab></TooltipHint>
    </Tabs.List>
    <ButtonGroup aria-label="Export graphic">
      <TooltipHint content={downloadDisabled ? "Open the chart to export" : "Download graphic"}><IconButton size="icon-xs" variant="ghost" aria-label="Download graphic" icon={<GraphicIcon kind="download" />} loading={pending === "download"} disabled={downloadDisabled || pending !== null} onClick={() => void run("download")} /></TooltipHint>
      <TooltipHint content={feedback?.action === "copy" && !feedback.failed ? "Data copied" : "Copy data as CSV"}><IconButton size="icon-xs" variant="ghost" aria-label="Copy data as CSV" icon={<GraphicIcon kind={feedback?.action === "copy" && !feedback.failed ? "check" : "copy"} />} loading={pending === "copy"} disabled={copyDisabled || pending !== null} onClick={() => void run("copy")} /></TooltipHint>
    </ButtonGroup>
    {feedback && <span className={feedback.failed ? "ui-chart-toolbar-feedback" : "ui-sr-only"} role={feedback.failed ? "alert" : "status"}>{feedback.text}</span>}
  </div>;
}
