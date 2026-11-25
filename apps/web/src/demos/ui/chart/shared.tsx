import type { ReactNode } from "react";
import metadata from "./metadata.json";
import { models } from "./data";
import "./examples.css";

export const chartTheme = { foreground: "var(--foreground)", muted: "var(--muted-foreground)", grid: "var(--border)" };
export const colors = [1,2,3,4,5,6].map(n => `var(--ts-chart-${n}, var(--chart-${n}, var(--color-data-${["sky","emerald","indigo","amber","rose","slate"][n-1]}-strong)))`);
// Product accents checked against current Brandfetch records, 4 November 2026.
export const labColors = ["var(--chart-openai, var(--foreground))", "var(--chart-claude, #D97757)", "var(--chart-gemini, #3186FF)"] as const;
export function modelColor(model: string): string {
  const accent = labColors[model.startsWith("Claude") ? 1 : model.startsWith("Gemini") ? 2 : 0];
  return /\b(mini|Haiku|Lite)\b/.test(model) ? `color-mix(in srgb, ${accent} 72%, var(--background-primary))` : accent;
}
export const modelColors = models.map(row => modelColor(row.model));
export const modelColorScale = { domain: models.map(row => row.model), range: modelColors };
export const benchmarkNote = "Illustrative evaluation data";

export function ChartFrame({ slug, children, note = benchmarkNote, subtitle, toolbar, className = "" }: {
  slug: string; children: ReactNode; note?: ReactNode; subtitle?: string; toolbar?: ReactNode; className?: string;
}) {
  const example = metadata.find(item => item.slug === slug);
  if (!example) throw new Error(`Unknown Chart example: ${slug}`);
  return <section className={`chart-example ${className}`} data-chart-example={slug}>
    <header className={`chart-example-header${toolbar ? " chart-example-header-with-toolbar" : ""}`}>
      {toolbar ? <><div className="chart-example-heading"><h3>{example.title}</h3><p>{subtitle ?? example.subtitle}</p></div>{toolbar}</> : <><h3>{example.title}</h3><p>{subtitle ?? example.subtitle}</p></>}
    </header>
    {children}
    {note && <p className="chart-example-note">{note}</p>}
  </section>;
}

export function Legend({ items }: { items: readonly { label: string; color: string; dashed?: boolean }[] }) {
  return <div className="chart-example-legend">{items.map(item => <span key={item.label}>
    <i style={{ background: item.color, ...(item.dashed ? { background: "transparent", borderTop: `2px dashed ${item.color}` } : {}) }} />{item.label}
  </span>)}</div>;
}
