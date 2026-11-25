import { Terminal } from "lucide-react";
import { Snippet } from "@/components/ui/snippet";
import "./snippet-examples.css";

export type SnippetDemoVariant = "basic" | "block" | "inline" | "text" | "sources" | "empty" | "hide";

export function SnippetBasicDemo() {
  return <Snippet value="npm run design-tokens" language="bash" className="snippet-basic-demo" />;
}

export function SnippetBlockDemo() {
  return <Snippet variant="block" value={'const tokens = await loadDesignTokens();\napplyTheme(tokens);'} language="tsx" />;
}

export function SnippetInlineButtonDemo() {
  return <p>Run <Snippet variant="inline" inlineCopy="inline" value="npm run typecheck" language="bash" /> before opening a pull request.</p>;
}

export function SnippetInlineFloatingDemo() {
  return <p>Run <Snippet variant="inline" inlineCopy="floating" copyVisibility="hover" value="npm run typecheck" language="bash" /> before opening a pull request.</p>;
}

export function SnippetHoverCopyDemo() {
  return <Snippet value="npm run design-tokens" language="bash" copyVisibility="hover" className="snippet-basic-demo" />;
}

export function SnippetTextDemo() {
  return <Snippet variant="block" contentType="text" title="Release note" value="The component is ready for review.\nCheck the narrow layout before merge." />;
}

export function SnippetLongContentDemo() {
  return <Snippet variant="block" title="Response payload" value={'{\n  "task": "Review onboarding flow",\n  "status": "backlog",\n  "assignee": null,\n  "labels": ["product", "design"],\n  "createdAt": "2026-10-09T09:00:00Z"\n}'} language="json" collapsible initialLines={3} maxExpandedLines={8} />;
}

export function SnippetHideDemo() {
  return <Snippet variant="block" title="Deploy preview" value={'await deployPreview({\n  branch: "feature/settings",\n  region: "us-west"\n});'} language="typescript" collapsible collapseMode="hide" expandLabel="View Code" collapseLabel="Collapse" />;
}

export function SnippetSourcesDemo() {
  return <Snippet variant="block" title="API request" icon={<Terminal size={14} />} sources={[{ id: "curl", label: "cURL", value: "curl https://api.example.com/tasks", language: "bash" }, { id: "javascript", label: "JavaScript", value: 'await fetch("https://api.example.com/tasks");', language: "javascript" }]} value="" language="bash" />;
}

export function SnippetInstallDemo() {
  return <Snippet variant="block" title="Install" sources={[{ id: "npm", label: "npm", value: "npm install @base-ui/react", language: "bash" }, { id: "pnpm", label: "pnpm", value: "pnpm add @base-ui/react", language: "bash" }, { id: "bun", label: "bun", value: "bun add @base-ui/react", language: "bash" }, { id: "yarn", label: "yarn", value: "yarn add @base-ui/react", language: "bash" }]} value="" language="bash" />;
}

export function SnippetEmptyDemo() {
  return <Snippet variant="block" title="No source" value="" />;
}

export function SnippetCopyFailureDemo() {
  return <Snippet variant="block" title="Deployment command" value="npm run deploy:preview" language="bash" onCopy={async () => { throw new Error("Clipboard unavailable"); }} />;
}

export default function Demo({ variant = "basic" }: { variant?: SnippetDemoVariant }) {
  if (variant === "block") return <SnippetBlockDemo />;
  if (variant === "inline") return <SnippetInlineButtonDemo />;
  if (variant === "text") return <SnippetTextDemo />;
  if (variant === "sources") return <SnippetSourcesDemo />;
  if (variant === "empty") return <SnippetEmptyDemo />;
  if (variant === "hide") return <SnippetHideDemo />;
  return <SnippetBasicDemo />;
}

export function SnippetOutlineDemo() {
  return <Snippet variant="block" appearance="outline" title="Terminal · ghost-ui" value="npm run typecheck" language="bash" />;
}
