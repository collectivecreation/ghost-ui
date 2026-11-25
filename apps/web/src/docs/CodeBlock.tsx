import { Snippet } from "../../../../src/components/ui/snippet";

export interface CodeBlockProps {
  code: string;
  language?: string;
  filename?: string;
  /** Legacy docs options; canonical Snippet owns presentation. */
  showLineNumbers?: boolean;
  maxHeight?: number | string;
  collapsible?: boolean;
  initialLines?: number;
  embedded?: boolean;
}

/** Docs supply source data and prose isolation; Snippet owns all UI. */
export function CodeBlock({ code, language = "tsx", filename, collapsible = false, initialLines = 8, embedded = false }: CodeBlockProps) {
  return <div className="web-codeblock not-typeset"><Snippet value={code} language={language} title={embedded ? undefined : filename} variant={filename && !embedded ? "block" : "basic"} collapsible={collapsible} initialLines={initialLines} /></div>;
}
