import { useCallback, useRef, useState } from "react";
import type { ChartRenderContext } from "@tanstack/charts";
import { serializeChartSvg } from "@tanstack/charts/export";

/** Preserve exact cell content, including commas, quotes and multiline values. */
export function chartCsv(rows: readonly (readonly (string | number)[])[]) {
  return rows.map(row => row.map(value => {
    const text = String(value);
    return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
  }).join(",")).join("\r\n");
}

export function copyChartData(rows: readonly (readonly (string | number)[])[]) {
  if (!navigator.clipboard?.writeText) throw new Error("Clipboard access is not available in this browser.");
  return navigator.clipboard.writeText(chartCsv(rows));
}

/** The demo owns the filename, browser permissions and last actual rendered graphic. */
export function useChartGraphic(filename: string) {
  const live = useRef<SVGSVGElement | null>(null);
  const snapshot = useRef<string | null>(null);
  const [ready, setReady] = useState(false);
  const onRender = useCallback(({ svg }: Pick<ChartRenderContext, "svg">) => {
    live.current = svg;
    snapshot.current = serializeChartSvg(svg);
    setReady(true);
  }, []);
  function graphic() {
    if (!snapshot.current) throw new Error("Open the chart before exporting its graphic.");
    if (live.current?.isConnected) snapshot.current = serializeChartSvg(live.current);
    return snapshot.current;
  }
  function download() {
    const url = URL.createObjectURL(new Blob([graphic()], { type: "image/svg+xml;charset=utf-8" }));
    const link = document.createElement("a"); link.href = url; link.download = `${filename}.svg`; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return { onRender, ready, download };
}
