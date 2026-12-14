import { asMarkdown } from "fumadocs-core/server";
import { isValidElement, type ReactNode } from "react";
import type { MDXComponents } from "mdx/types";
import type { ApiTableRow } from "./ApiTable";
import { SITE_ORIGIN } from "../site";
import { changelogMarkdown } from "./changelog-data";
import { installSources } from "./install-sources";
import { characters, type Character } from "../brand/model";
import { canonicalCatalogHref } from "../lib/catalog-paths";

type MarkdownPage = {
  data: {
    title?: string;
    lede?: string;
    description?: string;
    getText: (type: "raw" | "processed", options?: { components?: MDXComponents }) => Promise<string>;
    load?: () => Promise<{ _exports?: MarkdownTreePage["data"]["_exports"] }>;
  };
};

function fence(code: string, language = "text") {
  const runs = code.match(/`+/g) ?? [];
  const marker = "`".repeat(Math.max(3, ...runs.map(run => run.length + 1)));
  return `\n${marker}${language}\n${code}\n${marker}\n\n`;
}
function Code({ code, value, language }: { code?: string; value?: string; language?: string }) { asMarkdown(); return fence(code ?? value ?? "", language); }
function Snippet({ code, value, sources, contentType, language }: { code?: string; value?: string; sources?: { label: string; value: string; language?: string }[]; contentType?: string; language?: string }) {
  asMarkdown();
  return sources?.length ? sources.map(source => `${source.label}\n${fence(source.value, source.language ?? "sh")}`).join("\n") : fence(code ?? value ?? "", language ?? (contentType === "text" ? "text" : "sh"));
}
function Preview({ code, cssCode, filename, cssFilename, language = "tsx" }: { code?: string; cssCode?: string; filename?: string; cssFilename?: string; language?: string }) {
  asMarkdown();
  return `${filename ?? "Example"}\n${code ? fence(code, language) : ""}${cssCode ? `${cssFilename ?? "Styles"}\n${fence(cssCode, "css")}` : ""}`;
}
function RegistryInstall({ item }: { item?: string }) {
  asMarkdown();
  return installSources(SITE_ORIGIN, item).map(source => `**${source.label}**\n${fence(source.value, source.language)}`).join("\n");
}
function Structure({ items, value }: { items?: { label: ReactNode; children?: any[] }[]; value?: string }) {
  asMarkdown();
  function lines(rows: NonNullable<typeof items>, depth = 0): string { return rows.map(item => `${"  ".repeat(depth)}- ${String(item.label)}\n${item.children ? lines(item.children, depth + 1) : ""}`).join(""); }
  return `\n${items ? lines(items) : fence(value ?? "")}\n`;
}
function cell(value: string) { return value.replace(/\|/g, "\\|").replace(/\n/g, " "); }
function ApiTable({ rows = [], caption }: { rows?: ApiTableRow[]; caption?: string }) {
  asMarkdown();
  return `\n${caption ? `${caption}\n\n` : ""}| Prop | Type | Default | Description |\n| --- | --- | --- | --- |\n${rows.map(row => `| ${cell(row.name)}${row.required ? " (required)" : ""} | ${cell(row.type)} | ${cell(row.default ?? "—")} | ${cell(row.description)} |`).join("\n")}\n\n`;
}
function tableFromMdx(value: string): string {
  const rows = [...value.matchAll(/<Table\.Row>([\s\S]*?)<\/Table\.Row>/g)].map((match) => {
    const cells = [...match[1].matchAll(/<Table\.(?:Head|Cell)[^>]*>([\s\S]*?)<\/Table\.(?:Head|Cell)>/g)]
      .map((cell) => cell[1].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim());
    return cells.length ? `| ${cells.join(" | ")} |` : "";
  }).filter(Boolean);
  if (rows.length === 0) return value;
  const columns = (rows[0].match(/\|/g)?.length ?? 1) - 1;
  return `${rows[0]}\n| ${Array.from({ length: columns }, () => "---").join(" | ")} |\n${rows.slice(1).join("\n")}\n\n`;
}

function Pass({ children }: { children?: ReactNode }) {
  asMarkdown();
  return typeof children === "string" && children.includes("<Table.") ? tableFromMdx(children) : children;
}
function CharacterLegend({ character, title, children }: { character: Character; title?: string; children?: ReactNode }) {
  asMarkdown();
  return [`**${title ?? characters[character].legendLabel}**\n\n`, children];
}
function Changelog() { return changelogMarkdown(); }
export const markdownComponents = { Changelog, CodeBlock: Code, Snippet, Preview, RegistryInstall, Structure, ApiTable, Table: Pass, CharacterLegend };
export { fence as markdownFence };

type MarkdownTreePage = MarkdownPage & {
  data: MarkdownPage["data"] & { _exports?: { default?: (props: { components: typeof markdownComponents }) => ReactNode; _markdown?: (props: { components: typeof markdownComponents }) => ReactNode } };
};
type MarkdownElementProps = { children?: ReactNode; [key: string]: unknown };

async function renderTable(node: ReactNode): Promise<string> {
  if (!isValidElement(node)) return "";
  const rows = ReactChildren((node.props as MarkdownElementProps).children).flatMap(child =>
    isValidElement(child) && ["thead", "tbody", "tfoot"].includes(String(child.type))
      ? ReactChildren((child.props as MarkdownElementProps).children)
      : [child]);
  const rendered = [];
  for (const row of rows) {
    if (!isValidElement(row)) continue;
    const cells = ReactChildren((row.props as MarkdownElementProps).children).filter(isValidElement);
    const values = [];
    for (const entry of cells) values.push(cell(await renderMarkdownNode((entry.props as MarkdownElementProps).children)).trim());
    if (values.length > 0) rendered.push(values);
  }
  if (rendered.length === 0) return "";
  const row = (values: string[]) => `| ${values.join(" | ")} |`;
  return `${row(rendered[0])}\n${row(rendered[0].map(() => "---"))}\n${rendered.slice(1).map(row).join("\n")}\n\n`;
}

function ReactChildren(value: ReactNode): ReactNode[] {
  if (Array.isArray(value)) return value.flatMap(ReactChildren);
  return value == null || typeof value === "boolean" ? [] : [value];
}

async function renderMarkdownNode(node: ReactNode): Promise<string> {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number" || typeof node === "bigint") return String(node);
  if (Array.isArray(node)) return (await Promise.all(node.map(renderMarkdownNode))).join("");
  if (node instanceof Promise) return renderMarkdownNode(await node);
  if (!isValidElement(node)) return "";
  const props = node.props as MarkdownElementProps;
  if (typeof node.type === "function") {
    const name = (node.type as { displayName?: string; name?: string }).displayName
      ?? (node.type as { name?: string }).name
      ?? "";
    const override = markdownComponents[name as keyof typeof markdownComponents] as
      | ((props: MarkdownElementProps) => ReactNode)
      | undefined;
    if (override) return renderMarkdownNode(await override(props));
    if (name === "Code") return renderMarkdownNode(await markdownComponents.CodeBlock(props as { code?: string; language?: string }));
    // Unknown imported MDX components are presentation wrappers. Keep their
    // children and props out of the public projection without invoking hooks
    // from a browser-only UI component.
    return renderMarkdownNode(props.children);
  }
  if (typeof node.type !== "string") return renderMarkdownNode(props.children);

  const tag = node.type;
  if (tag === "table") return renderTable(node);
  const content = await renderMarkdownNode(props.children);
  if (tag.match(/^h[1-6]$/)) return `${"#".repeat(Number(tag[1]))} ${content.trim()}\n\n`;
  if (tag === "p") return `${content.trim()}\n\n`;
  if (tag === "a") return `[${content.trim()}](${canonicalCatalogHref(String(props.href ?? ""))})`;
  if (tag === "li") return `- ${content.trim()}\n`;
  if (tag === "ul" || tag === "ol") return `${content}\n`;
  if (tag === "br") return "\n";
  if (tag === "blockquote") return `${content.split("\n").map(line => line ? `> ${line}` : ">").join("\n")}\n\n`;
  if (tag === "hr") return "\n---\n\n";
  return content;
}

function stripCompilerArtifacts(value: string): string {
  const lines = value.replace(/\r\n?/g, "\n").split("\n");
  let fenceState: { marker: "`" | "~"; length: number } | undefined;
  const kept: string[] = [];
  for (const line of lines) {
    const fenceMatch = line.match(/^\s*(`{3,}|~{3,})/);
    if (fenceMatch) {
      const marker = fenceMatch[1][0] as "`" | "~";
      const length = fenceMatch[1].length;
      if (!fenceState) {
        fenceState = { marker, length };
      } else if (fenceState.marker === marker && length >= fenceState.length) {
        fenceState = undefined;
      }
      kept.push(line);
      continue;
    }
    if (!fenceState && (/^\s*(?:import|export)\s/.test(line) || /^\s*\/\/\s/.test(line) || /^\s*<!--/.test(line) || /^\s*<\/?[A-Z][A-Za-z0-9.-]*(?:\s[^>]*)?\/?>(?:\s*)$/.test(line))) continue;
    kept.push(line);
  }
  return kept.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

/**
 * Produce the one public projection shared by the markdown endpoint and the
 * CopyPageActions helper. Fumadocs owns processed MDX serialization; this wrapper
 * adds frontmatter and removes only compiler/development lines outside code.
 */
export async function getPublicMarkdown(page: MarkdownPage): Promise<string> {
  const title = typeof page.data.title === "string" ? page.data.title.trim() : "";
  const description = typeof page.data.lede === "string" && page.data.lede.trim()
    ? page.data.lede.trim()
    : typeof page.data.description === "string" ? page.data.description.trim() : "";
  const exports = page.data.load
    ? (await page.data.load())._exports
    : (page as MarkdownTreePage).data._exports;
  const markdownComponent = exports?.default ?? exports?._markdown;
  const processed = typeof markdownComponent === "function"
    ? await renderMarkdownNode(markdownComponent({ components: markdownComponents }))
    : await page.data.getText("processed", { components: markdownComponents });
  const body = stripCompilerArtifacts(processed);
  const sections = [title ? `# ${title}` : "", description, body].filter(Boolean);
  return `${sections.join("\n\n")}\n`;
}

export function fallbackMarkdown(title: string, description: string, source?: string): string {
  const lines = [`# ${title.trim()}`, description.trim(), source ? `Source: \`${source}\`` : ""].filter(Boolean);
  return `${lines.join("\n\n")}\n`;
}
