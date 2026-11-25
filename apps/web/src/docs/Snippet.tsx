import { Terminal } from "lucide-react";
import { Snippet as LibrarySnippet, type SnippetProps as LibrarySnippetProps } from "../../../../src/components/ui/snippet";

export interface SnippetProps extends LibrarySnippetProps {
  label?: string;
  /** Decorative terminal prompts are omitted from copied source. */
  prompt?: string;
}

export function Snippet({ label, prompt: _prompt, variant, language = "bash", ...props }: SnippetProps) {
  return <div className="web-snippet not-typeset"><LibrarySnippet {...props} language={language} variant={variant ?? "block"} title={props.title ?? label ?? "Install"} icon={props.icon ?? <Terminal />} /></div>;
}
