import source from "../library/textarea.tsx?raw";

/** Copy the exact rendered composition, with only its needed imports. */
export function textareaExample(name: string) {
  const start = source.indexOf(`export function ${name}(`);
  if (start < 0) throw new Error(`Unknown textarea example: ${name}`);
  const next = source.indexOf("\nexport ", start + 1);
  const body = source.slice(start, next < 0 ? undefined : next).trim().replace("export function", "export default function").replace(" data-preview-wide", "");
  return `${body.includes("useState(") ? 'import { useState } from "react";\n' : ""}import { Field } from "@/components/ui/field";\nimport { Textarea } from "@/components/ui/textarea";\n\n${body}`;
}
