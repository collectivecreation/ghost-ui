"use client";

import * as React from "react";
import MarkdownRenderer, { type Components, type ExtraProps } from "react-markdown";
import remarkGfm from "remark-gfm";

import { Link } from "./link";
import { Snippet } from "./snippet";
import { Table } from "./table";
import "./markdown.css";

export interface MarkdownProps {
  /** Markdown text supplied by the caller. Raw HTML is always omitted. */
  children: string;
  /** Partial output keeps external links and code copying unavailable. */
  streaming?: boolean;
  className?: string;
}

function isAllowedUrl(value: string, allowAnchor = true) {
  if (allowAnchor && value.startsWith("#")) return true;
  try {
    const url = new URL(value);
    return (url.protocol === "http:" || url.protocol === "https:") && url.username === "" && url.password === "";
  } catch {
    return false;
  }
}

const MarkdownState = React.createContext({ streaming: false, footnotePrefix: "" });

function transformUrl(value: string, key: string) {
  if (key === "href" || key === "src") return isAllowedUrl(value) ? value : undefined;
  return value;
}

function readableText(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(readableText).join("");
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) return readableText(node.props.children);
  return "";
}

function MarkdownLink({ children, href, node: _node, "aria-describedby": describedBy, ...props }: React.ComponentProps<"a"> & ExtraProps) {
  const { streaming, footnotePrefix } = React.useContext(MarkdownState);
  const value = typeof href === "string" ? href : "";
  const external = !value.startsWith("#");
  const description = describedBy === "footnote-label" ? `${footnotePrefix}footnote-label` : describedBy;
  if (!isAllowedUrl(value) || (streaming && external)) {
    return <span className="ui-markdown__link-disabled" {...props}>{children}</span>;
  }
  if (!external) return <Link {...props} href={value} aria-describedby={description}>{children}</Link>;
  return <Link {...props} href={value} target="_blank" rel="noreferrer noopener" aria-describedby={description}>{children}</Link>;
}

function MarkdownImage({ alt }: React.ComponentProps<"img">) {
  return <span className="ui-markdown__image-alt" role="img" aria-label={alt || "Image"}>{alt || "Image"}</span>;
}

function MarkdownPre({ children }: React.ComponentProps<"pre">) {
  const { streaming } = React.useContext(MarkdownState);
  const code = readableText(children);
  const child = React.Children.toArray(children)[0];
  const language = React.isValidElement<{ className?: string }>(child) && typeof child.props.className === "string" ? child.props.className.match(/(?:^|\s)language-([^\s]+)/)?.[1] : undefined;
  const label = language ? `Language: ${language}` : "Code block";
  return <div className="ui-markdown__codeblock"><Snippet value={code} variant="block" title={label} language={language ?? "text"} disabled={streaming} /><span className="ui-markdown__code-status" role="status" aria-live="polite">{streaming ? "Copy unavailable for partial code." : ""}</span></div>;
}

function MarkdownHeading({ node: _node, id, ...props }: React.ComponentProps<"h2"> & ExtraProps) {
  const { footnotePrefix } = React.useContext(MarkdownState);
  return <h2 {...props} id={id === "footnote-label" ? `${footnotePrefix}footnote-label` : id} />;
}

function MarkdownTable({ node: _node, ...props }: React.ComponentProps<"table"> & ExtraProps) {
  return <Table.Root layout="scroll" aria-label="Table">{props.children}</Table.Root>;
}

const components: Components = { a: MarkdownLink, h2: MarkdownHeading, img: MarkdownImage, pre: MarkdownPre, table: MarkdownTable };

export function Markdown({ children, streaming = false, className }: MarkdownProps) {
  const id = React.useId();
  const footnotePrefix = `ui-markdown-${id.replace(/[^a-zA-Z0-9_-]/g, "")}-`;
  const state = React.useMemo(() => ({ streaming, footnotePrefix }), [streaming, footnotePrefix]);
  return (
    <MarkdownState.Provider value={state}>
      <div className={["ui-markdown", "typeset", className].filter(Boolean).join(" ")}>
        <MarkdownRenderer skipHtml remarkPlugins={[remarkGfm]} remarkRehypeOptions={{ clobberPrefix: footnotePrefix }} urlTransform={transformUrl} components={components}>{children}</MarkdownRenderer>
      </div>
    </MarkdownState.Provider>
  );
}

Markdown.displayName = "Markdown";
