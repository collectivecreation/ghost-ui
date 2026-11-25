"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { LayerCard } from "./layer-card";
import { Snippet } from "./snippet";
import "./snippet-preview.css";

export interface SnippetPreviewProps {
  code: string;
  language?: string;
  filename?: string;
  /** CSS source paired with the example. */
  cssCode?: string;
  /** Filename shown on the CSS source tab. */
  cssFilename?: string;
  /** Link to this example in its source repository. */
  sourceHref?: string;
  /** Download supporting files required by this example, when any. */
  assetsHref?: string;
  /** @deprecated SnippetPreview now discloses all source lengths on demand. */
  initialLines?: number;
  bleed?: boolean;
  /** The demo column width inside the padded stage. */
  maxWidth?: "default" | "wide";
  /** Grow with content by default; opt into a fixed aspect-ratio showcase stage. */
  sizing?: "stage" | "content";
  /** Minimum demo area height. Numbers use pixels. Defaults to the 240px baseline. */
  minHeight?: CSSProperties["minHeight"];
  /** Maximum demo area height. Numbers use pixels. Defaults to no limit. */
  maxHeight?: CSSProperties["maxHeight"];
  className?: string;
  children: ReactNode;
}

export function SnippetPreview({
  code,
  language = "tsx",
  filename,
  cssCode,
  cssFilename,
  sourceHref,
  assetsHref,
  bleed = false,
  maxWidth = "default",
  sizing = "content",
  minHeight = "calc(5 * var(--space-12))",
  maxHeight = "none",
  className = "",
  children,
}: SnippetPreviewProps) {
  const [activeSource, setActiveSource] = useState<"tsx" | "css">("tsx");
  const hasCss = typeof cssCode === "string" && cssCode.trim().length > 0;
  const selectedSource = activeSource === "css" && hasCss ? "css" : "tsx";
  const extensions: Record<string, string> = { typescript: "ts", javascript: "js", bash: "sh", shell: "sh", plaintext: "txt" };
  const sourceFilename = filename || `Component.${extensions[language] ?? language}`;
  const activeFilename = selectedSource === "css" ? (cssFilename || "Component.css") : sourceFilename;
  const activeLanguage = selectedSource === "css" ? "css" : language;
  const cssSourceFilename = cssFilename || "Component.css";
  const sources = [
    {
      id: "tsx",
      label: language.toUpperCase(),
      value: typeof code === "string" ? code : "",
      language,
      filename: sourceFilename,
      copyLabel: "Copy code",
      copiedLabel: "Code copied",
      copyFailedLabel: "Copy failed",
      emptyLabel: "No code to display.",
    },
    ...(hasCss ? [{
      id: "css",
      label: "CSS",
      value: typeof cssCode === "string" ? cssCode : "",
      language: "css",
      filename: cssSourceFilename,
      copyLabel: "Copy CSS",
      copiedLabel: "CSS copied",
      copyFailedLabel: "CSS copy failed",
    }] : []),
  ];
  const classes = [
    "ui-snippet-preview",
    bleed ? "ui-snippet-preview--bleed" : "",
    maxWidth === "wide" ? "ui-snippet-preview--wide" : "",
    className,
  ].filter(Boolean).join(" ");

  return (
    <LayerCard
      variant="basic"
      secondaryPlacement="bottom"
      className={classes}
      data-sizing={sizing}
      style={{
        "--snippet-preview-min-height": typeof minHeight === "number" ? `${minHeight}px` : minHeight,
        "--snippet-preview-max-height": typeof maxHeight === "number" ? `${maxHeight}px` : maxHeight,
      } as CSSProperties}
      data-source-filename={activeFilename || undefined}
      data-source-language={activeLanguage}
    >
      <LayerCard.Primary density="compact" className="ui-snippet-preview-primary">
        <div className="ui-snippet-preview-stage">
          <div className="ui-snippet-preview-demo">{children}</div>
        </div>
      </LayerCard.Primary>
      <LayerCard.Secondary className="ui-snippet-preview-source">
        <Snippet
          variant="block"
          value={typeof code === "string" ? code : ""}
          sources={sources}
          sourceHref={sourceHref}
          assetsHref={assetsHref}
          activeSource={selectedSource}
          onSourceChange={(next) => setActiveSource(next as "tsx" | "css")}
          collapsible
          collapseMode="hide"
          defaultExpanded={false}
          expandLabel="View Code"
          collapseLabel="Collapse"
          headerSeparator={false}
          sourceTabVariant="line"
          sourceTabSize="sm"
          sourceTabsActivateOnFocus
          maxExpandedLines={12}
          className="ui-snippet-preview-source-snippet"
        />
      </LayerCard.Secondary>
    </LayerCard>
  );
}
