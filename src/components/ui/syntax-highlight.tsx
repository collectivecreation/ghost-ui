"use client";
import * as React from "react";
import type { SyntaxCodeProps } from "./syntax-code";
import { PrismLight as SyntaxHighlighter } from "react-syntax-highlighter";
// react-syntax-highlighter ships these runtime grammar modules without declarations.
// @ts-expect-error The package has no declaration for grammar modules.
import bash from "react-syntax-highlighter/dist/esm/languages/prism/bash.js";
// @ts-expect-error The package has no declaration for grammar modules.
import css from "react-syntax-highlighter/dist/esm/languages/prism/css.js";
// @ts-expect-error The package has no declaration for grammar modules.
import javascript from "react-syntax-highlighter/dist/esm/languages/prism/javascript.js";
// @ts-expect-error The package has no declaration for grammar modules.
import json from "react-syntax-highlighter/dist/esm/languages/prism/json.js";
// @ts-expect-error The package has no declaration for grammar modules.
import markup from "react-syntax-highlighter/dist/esm/languages/prism/markup.js";
// @ts-expect-error The package has no declaration for grammar modules.
import tsx from "react-syntax-highlighter/dist/esm/languages/prism/tsx.js";
// @ts-expect-error The package has no declaration for grammar modules.
import typescript from "react-syntax-highlighter/dist/esm/languages/prism/typescript.js";
// The runtime package requires the explicit ESM extension; its type package omits it.
// @ts-expect-error The package declaration omits the runtime .js subpath.
import oneDark from "react-syntax-highlighter/dist/esm/styles/prism/one-dark.js";
// @ts-expect-error The package declaration omits the runtime .js subpath.
import oneLight from "react-syntax-highlighter/dist/esm/styles/prism/one-light.js";

const grammars = {
  bash,
  css,
  html: markup,
  javascript,
  jsx: tsx,
  json,
  markdown: markup,
  tsx,
  typescript,
} as const;

const aliases: Record<string, keyof typeof grammars> = { js: "javascript", ts: "typescript" };
const registeredLanguages = new Set(Object.keys(grammars));

for (const [language, grammar] of Object.entries(grammars)) {
  SyntaxHighlighter.registerLanguage(language, grammar);
}
SyntaxHighlighter.alias("typescript", "ts");
SyntaxHighlighter.alias("javascript", "js");

function isDarkTheme() {
  if (typeof document === "undefined") return false;
  const root = document.documentElement;
  return root.dataset.theme === "dark" || root.dataset.uiTheme === "dark" || root.classList.contains("dark");
}

function languageId(language: string | undefined) {
  const normalized = (language ?? "").trim().toLowerCase().replace(/^language-/, "");
  return aliases[normalized] ?? normalized;
}

export default function SyntaxHighlight({value,language}: SyntaxCodeProps) {
  const [darkTheme, setDarkTheme] = React.useState(isDarkTheme);
  const normalizedLanguage = languageId(language);
  const highlightLanguage = registeredLanguages.has(normalizedLanguage) ? normalizedLanguage : "text";
  const codeStyle: React.CSSProperties = {
    background: "transparent",
    fontFamily: "var(--font-mono)",
    fontSize: "inherit",
    lineHeight: "var(--leading-copy)",
  };

  React.useEffect(() => {
    if (typeof document === "undefined") return undefined;
    const root = document.documentElement;
    const syncTheme = () => setDarkTheme(isDarkTheme());
    const observer = new MutationObserver(syncTheme);
    observer.observe(root, { attributes: true, attributeFilter: ["class", "data-theme", "data-ui-theme"] });
    syncTheme();
    return () => observer.disconnect();
  }, []);

  const highlighted = (
    <SyntaxHighlighter
      className="ui-syntax-code__highlight"
      language={highlightLanguage}
      style={darkTheme ? oneDark : oneLight}
      customStyle={{
        background: "transparent",
        fontFamily: "var(--font-mono)",
        fontSize: "inherit",
        lineHeight: "var(--leading-copy)",
        color: "inherit",
        margin: 0,
        overflow: "visible",
        padding: 0,
        borderRadius: 0,
      }}
      codeTagProps={{ className: "ui-syntax-code__code", style: codeStyle }}
      showLineNumbers={false}
      PreTag="span"
      CodeTag="code"
    >
      {value}
    </SyntaxHighlighter>
  );

  return highlighted;
}
