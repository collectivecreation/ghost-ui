import { createContext, useContext, useId, type ReactNode } from "react";
import {
  SnippetPreview as LibrarySnippetPreview,
  type SnippetPreviewProps,
} from "../../../../src/components/ui/snippet-preview";
import { Snippet as LibrarySnippet } from "../../../../src/components/ui/snippet";
import "./preview.css";
import { githubSourceHref } from "./source";
import { DeferredPreview } from "../website/DeferredPreview";
import {DocHeading} from "./DocHeading";

// Docs add prose isolation only. The canonical SnippetPreview owns all source controls,
// disclosure, syntax and stage layout.
export interface PreviewProps {
  exampleId?: string;
  exampleLegacyId?: string;
  exampleLabel?: string;
  exampleHeadingDepth?: number;
  exampleLabelHidden?: boolean;
  code: string;
  language?: string;
  filename?: string;
  cssCode?: string;
  cssFilename?: string;
  sourcePath?: string;
  assetsHref?: string;
  /** @deprecated Preview source now stays hidden until View Code, regardless of this value. */
  initialLines?: number;
  /** Preserve the demo's full-bleed presentation styling while retaining the
      Preview stage's shared padding and sizing contract. */
  bleed?: boolean;
  maxWidth?: SnippetPreviewProps["maxWidth"];
  sizing?: SnippetPreviewProps["sizing"];
  minHeight?: SnippetPreviewProps["minHeight"];
  maxHeight?: SnippetPreviewProps["maxHeight"];
  /** The stage can render this example before hydration when its initial output is deterministic. */
  serverRender?: boolean;
  children: ReactNode;
}
export const PreviewReaderContext = createContext<
  "inline" | "reference" | null
>(null);
export const NativePreviewContext = createContext(false);

export function Preview({
  code,
  language = "tsx",
  filename,
  cssCode,
  cssFilename,
  sourcePath,
  assetsHref,
  initialLines,
  bleed = false,
  maxWidth = "default",
  sizing = "content",
  minHeight,
  maxHeight,
  children,
  exampleId,
  exampleLegacyId,
  exampleLabel,
  exampleLabelHidden,
  exampleHeadingDepth = 3,
}: PreviewProps) {
  const reader = useContext(PreviewReaderContext);
  const nativePreview = useContext(NativePreviewContext);
  const Heading = (["h2", "h3", "h4", "h5", "h6"] as const)[Math.max(0, Math.min(4, exampleHeadingDepth - 2))] ?? "h3";
  const fallbackId = useId();
  const extensions: Record<string, string> = { typescript: "ts", javascript: "js", bash: "sh", shell: "sh", plaintext: "txt" };
  const sourceHref = githubSourceHref(sourcePath);
  const specimen = (
    <LibrarySnippetPreview
      code={code}
      language={language}
      filename={filename}
      cssCode={cssCode}
      cssFilename={cssFilename}
      sourceHref={sourceHref}
      assetsHref={assetsHref}
      initialLines={initialLines}
      bleed={bleed}
      maxWidth={maxWidth}
      sizing={sizing}
      minHeight={minHeight}
      maxHeight={maxHeight}
      className="web-preview not-typeset"
    >
      {reader === "inline" ? nativePreview
        ? <div style={{ width: "100%", minWidth: 0 }}>{children}</div>
        : <DeferredPreview>{children}</DeferredPreview> : children}
    </LibrarySnippetPreview>
  );
  if (reader === null) return specimen;
  const source = reader === "reference" ? (
    <LibrarySnippet
      value={code}
      variant="block"
      sourceHref={sourceHref}
      assetsHref={assetsHref}
      sources={[
        {
          id: "tsx",
          label: language.toUpperCase(),
          value: code,
          language,
          filename: filename ?? `Component.${extensions[language] ?? language}`,
          copyLabel: "Copy code",
          copiedLabel: "Code copied",
          copyFailedLabel: "Copy failed",
          emptyLabel: "No code to display.",
        },
        ...(cssCode?.trim() ? [{
          id: "css",
          label: "CSS",
          value: cssCode ?? "",
          language: "css",
          filename: cssFilename ?? "Component.css",
          copyLabel: "Copy CSS",
          copiedLabel: "CSS copied",
          copyFailedLabel: "CSS copy failed",
        }] : []),
      ]}
      collapsible
      initialLines={1}
      maxExpandedLines={12}
      expandLabel="Show code"
      collapseLabel="Hide code"
      headerSeparator={false}
      sourceTabVariant="line"
      sourceTabSize="sm"
      sourceTabsActivateOnFocus
      className="workspace-example-source not-typeset"
    />
  ) : null;
  return (
    <section
      className="workspace-example"
      id={exampleLegacyId ?? exampleId ?? fallbackId}
      data-example-id={exampleId}
      tabIndex={-1}
    >
      {exampleLabel && !exampleLabelHidden && <DocHeading as={Heading} id={exampleLegacyId ? exampleId : undefined} anchorId={exampleId}>{exampleLabel}</DocHeading>}
      {reader === "inline" && (code || cssCode ? specimen : children)}
      {source}
    </section>
  );
}
