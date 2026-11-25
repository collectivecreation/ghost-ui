"use client";
import * as React from "react";
import "./syntax-code.css";

function PlainCode({value}: {value:string}) { return <code className="ui-syntax-code__code">{value}</code>; }
// Highlighting is optional: a failed chunk must leave readable, copyable source.
const SyntaxHighlight = React.lazy(() => import("./syntax-highlight").catch(() => ({default:PlainCode})));

export interface SyntaxCodeProps {
  value: string;
  language?: string;
  inline?: boolean;
  /** Original logical line count when value is a truncated source preview. */
  totalLines?: number;
}

/** Count source lines without letting terminal delimiters create visual lines. */
export function logicalLineCount(value: string): number {
  const withoutTerminalDelimiters = value.replace(/(?:\r\n|\n)+$/, "");
  return withoutTerminalDelimiters.length === 0 ? 0 : withoutTerminalDelimiters.split(/\r\n|\n/).length;
}

export function SyntaxCode({value,language,inline=false,totalLines=logicalLineCount(value)}: SyntaxCodeProps) {
  const container = React.useRef<HTMLElement | null>(null);
  const [visible, setVisible] = React.useState(false);
  const lineNumbers = !inline && totalLines > 1;
  const visibleLines = Math.min(totalLines, value.split(/\r?\n/).length);
  React.useEffect(() => {
    if (!container.current) return;
    if (typeof IntersectionObserver === "undefined") { setVisible(true); return; }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        setVisible(true);
        observer.disconnect();
      }
    }, { rootMargin: "200px" });
    observer.observe(container.current);
    return () => observer.disconnect();
  }, []);

  const content = visible ? <React.Suspense fallback={<PlainCode value={value}/>}><SyntaxHighlight value={value} language={language}/></React.Suspense> : <PlainCode value={value}/>;
  if (inline) return <span ref={node=>{container.current=node;}} className="ui-syntax-code ui-syntax-code--inline">{content}</span>;
  return <pre ref={node=>{container.current=node;}} className="ui-syntax-code">
    {lineNumbers && <span className="ui-syntax-code__numbers" aria-hidden="true">{Array.from({length:visibleLines},(_,index)=><span key={index}>{index+1}</span>)}</span>}
    {content}
  </pre>;
}
