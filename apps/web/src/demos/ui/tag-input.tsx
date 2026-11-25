import { useState } from "react";
import { Field } from "@/components/ui/field";
import { TagInput } from "@/components/ui/tag-input";

export default function TagInputPreview() {
  return <Field.Root style={{ width: 392, maxWidth: "100%" }}>
    <Field.Label htmlFor="knowledge-labels">Knowledge labels</Field.Label>
    <TagInput id="knowledge-labels" name="labels" defaultValue={["Product", "Research"]} placeholder="Add a label…" />
  </Field.Root>;
}

export function Thumbnail() {
  return <div style={{ width: 272, maxWidth: "100%" }}><TagInput aria-label="Knowledge labels" defaultValue={["Product", "Research"]} placeholder="Add a label…" /></div>;
}

export function Suggestions() {
  return <Field.Root style={{ width: 392, maxWidth: "100%" }}>
    <Field.Label htmlFor="suggested-labels">Knowledge labels</Field.Label>
    <TagInput id="suggested-labels" defaultValue={["Product"]} suggestions={["Product", "Research", "Engineering", "Design systems", "Roadmap"]} placeholder="Search or create a label…" />
  </Field.Root>;
}

export function SubtleInput() {
  return <Field.Root style={{ width: 392, maxWidth: "100%" }}>
    <Field.Label htmlFor="subtle-labels">Knowledge labels</Field.Label>
    <TagInput id="subtle-labels" surfaceVariant="subtle" defaultValue={["Product", "Research"]} placeholder="Add a label…" />
  </Field.Root>;
}

export function BottomBorderInput() {
  return <Field.Root style={{ width: 392, maxWidth: "100%" }}>
    <Field.Label htmlFor="bottom-border-labels">Knowledge labels</Field.Label>
    <TagInput id="bottom-border-labels" surfaceVariant="underline" defaultValue={["Product", "Research"]} placeholder="Add a label…" />
  </Field.Root>;
}

export function LimitedInput() {
  return <Field.Root style={{ width: 392, maxWidth: "100%" }}>
    <Field.Label htmlFor="limited-labels">Knowledge labels</Field.Label>
    <TagInput id="limited-labels" name="limited-labels" defaultValue={["Product", "Research"]} maxValues={2} placeholder="Add a label…"
      description={<Field.Description>Choose up to 2 labels.</Field.Description>} />
  </Field.Root>;
}

export function ValidatedInput() {
  const [query, setQuery] = useState("");
  return <Field.Root style={{ width: 392, maxWidth: "100%" }}>
    <Field.Label htmlFor="validated-labels">Workspace labels</Field.Label>
    <TagInput id="validated-labels" defaultValue={["Product"]} query={query} onQueryChange={setQuery} invalid={Array.from(query).length > 20} validateValue={(tag) => Array.from(tag).length <= 20} placeholder="Add a label…"
      description={<Field.Description>Up to 20 characters per label.</Field.Description>} />
  </Field.Root>;
}

export function ControlledInput() {
  const [labels, setLabels] = useState(["Product"]);
  const [query, setQuery] = useState("");
  return <Field.Root style={{ width: 392, maxWidth: "100%" }}>
    <Field.Label htmlFor="controlled-labels">Workspace labels</Field.Label>
    <TagInput id="controlled-labels" name="labels" value={labels} onValueChange={setLabels} query={query} onQueryChange={setQuery} placeholder="Add a label…" />
  </Field.Root>;
}

export function DisabledInput() {
  return <Field.Root disabled style={{ width: 392, maxWidth: "100%" }}>
    <Field.Label htmlFor="disabled-labels">Knowledge labels</Field.Label>
    <TagInput id="disabled-labels" defaultValue={["Product", "Research"]} disabled />
  </Field.Root>;
}

export function ReadOnlyInput() {
  return <Field.Root style={{ width: 392, maxWidth: "100%" }}>
    <Field.Label htmlFor="readonly-labels">Knowledge labels</Field.Label>
    <TagInput id="readonly-labels" name="labels" defaultValue={["Product", "Research"]} readOnly />
  </Field.Root>;
}
