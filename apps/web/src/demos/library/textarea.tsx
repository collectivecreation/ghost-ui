import { useState } from "react";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";

export function DefaultTextareaDemo() {
  return <div data-preview-wide style={{ width: 480, maxWidth: "100%" }}><Field.Root><Field.Label>Agent instructions</Field.Label><Field.Control render={<Textarea defaultValue="Use concise language. Ask one question at a time. Cite the source when a claim needs evidence." />} /></Field.Root></div>;
}

export function GhostTextareaDemo() {
  return <div data-preview-wide style={{ width: 480, maxWidth: "100%" }}><Field.Root><Field.Label>Agent instructions</Field.Label><Field.Control render={<Textarea variant="ghost" placeholder="Summarize the key decision in one sentence." />} /></Field.Root></div>;
}

export function SubtleTextareaDemo() {
  return <div data-preview-wide style={{ width: 480, maxWidth: "100%" }}><Field.Root><Field.Label>Agent instructions</Field.Label><Field.Control render={<Textarea variant="subtle" placeholder="Summarize the key decision in one sentence." />} /></Field.Root></div>;
}

export function NoGripTextareaDemo() {
  return <div data-preview-wide style={{ width: 480, maxWidth: "100%" }}><Field.Root><Field.Label>Agent instructions</Field.Label><Field.Control render={<Textarea resizeGrip="none" placeholder="The native field can still resize from its corner." />} /></Field.Root></div>;
}

export function RelativeWidthTextareaDemo() {
  return <div data-preview-wide style={{ width: 480, maxWidth: "100%" }}><Field.Root><Field.Label>Agent instructions</Field.Label><Field.Control render={<Textarea style={{ width: "50%" }} placeholder="Half the host width." />} /></Field.Root></div>;
}

export function ShortTextareaDemo() {
  return <div data-preview-wide style={{ width: 480, maxWidth: "100%" }}><Field.Root><Field.Label>Response feedback</Field.Label><Field.Control render={<Textarea rows={2} placeholder="Make the recommendation more specific." />} /></Field.Root></div>;
}

export function LongTextareaDemo() {
  const [value, setValue] = useState("Compare onboarding tools for a small product team.\n\nFocus on setup effort, feedback collection, and export options. Include sources and call out uncertain claims.");
  return <div data-preview-wide style={{ width: 480, maxWidth: "100%" }}><Field.Root><Field.Label>Research brief</Field.Label><Field.Control value={value} onValueChange={setValue} render={<Textarea rows={8} />} /></Field.Root></div>;
}

export function FixedTextareaDemo() {
  return <div data-preview-wide style={{ width: 480, maxWidth: "100%" }}><Field.Root><Field.Label>Response format</Field.Label><Field.Control render={<Textarea style={{ resize: "none" }} defaultValue="Return a title, summary, and three next steps." />} /></Field.Root></div>;
}

export function InvalidTextareaDemo() {
  return <div data-preview-wide style={{ width: 480, maxWidth: "100%" }}><Field.Root invalid><Field.Label>Review reason</Field.Label><Field.Control required render={<Textarea aria-invalid placeholder="Explain why this response needs review." />} /><Field.Error match={true}>Add a reason before requesting a review.</Field.Error></Field.Root></div>;
}

export function DisabledTextareaDemo() {
  return <div data-preview-wide style={{ width: 480, maxWidth: "100%" }}><Field.Root><Field.Label>Archived instructions</Field.Label><Field.Control disabled defaultValue="This assistant has been archived." render={<Textarea />} /></Field.Root></div>;
}

export function InsetTextareaDemo() {
  return <div data-preview-wide style={{ width: 480, maxWidth: "100%" }}><Field.Root><Field.Label>Escalation details</Field.Label><Field.Control render={<Textarea resizeGrip="inset" placeholder="Add the decision and next step." />} /></Field.Root></div>;
}

export function ReadonlyTextareaDemo() {
  return <div data-preview-wide style={{ width: 480, maxWidth: "100%" }}><Field.Root><Field.Label>Workspace policy</Field.Label><Field.Control readOnly defaultValue="Do not include personal data in shared summaries." render={<Textarea />} /></Field.Root></div>;
}

export function Thumbnail() {
  return <div style={{ width: 300, maxWidth: "100%" }}><Field.Root><Field.Label htmlFor="thumbnail-instructions">Agent instructions</Field.Label><Textarea id="thumbnail-instructions" defaultValue="Use concise language. Cite the source when a claim needs evidence." /></Field.Root></div>;
}

export default DefaultTextareaDemo;
