import { useId, useState, type CSSProperties } from "react";
import { Button } from "@/components/ui/button";
import { ChoiceMatrix, type ChoiceMatrixCheckboxValue, type ChoiceMatrixRadioValue } from "@/components/ui/choice-matrix";
import { Field } from "@/components/ui/field";
import "../component-thumbnails.css";

const columns = [
  { id: "hard", label: "Hard" },
  { id: "neutral", label: "Neutral" },
  { id: "easy", label: "Easy" },
] as const;
const rows = [
  { id: "navigation", label: "Navigation" },
  { id: "search", label: "Search" },
  { id: "sharing", label: "Sharing" },
] as const;
const channels = [
  { id: "in-app", label: "In app" },
  { id: "email", label: "Email" },
  { id: "push", label: "Push" },
] as const;
const notifications = [
  { id: "mentions", label: "Mentions" },
  { id: "replies", label: "Replies" },
  { id: "updates", label: "Updates" },
] as const;
const thumbnailColumns = [{ id: "hard", label: "No" }, { id: "easy", label: "Yes" }] as const;
const thumbnailRows = [{ id: "search", label: "Search" }, { id: "sharing", label: "Sharing" }] as const;

export function Thumbnail() {
  const [value, setValue] = useState<ChoiceMatrixRadioValue>({ search: "easy", sharing: "hard" });
  return <div className="thumbnail-choice-matrix"><Field.Root fullWidth><Field.Label>Easy to use?</Field.Label><ChoiceMatrix selection="radio" columns={thumbnailColumns} rows={thumbnailRows} value={value} onValueChange={setValue} aria-label="Ease of use for search and sharing" style={{ "--choice-matrix-label-column": "min(96px, 45cqw)", "--choice-matrix-option-column": "min(64px, 24cqw)", "--choice-matrix-cell-inset": "clamp(4px, 3cqw, 16px)", "--choice-matrix-choice-inset": "clamp(4px, 3cqw, 12px)" } as CSSProperties} /></Field.Root></div>;
}

export function RadioRowsDemo() {
  const [value, setValue] = useState<ChoiceMatrixRadioValue>({ navigation: "easy", search: "easy", sharing: "neutral" });
  return <Field.Root fullWidth data-preview-wide>
    <Field.Label>How easy is each feature to use?</Field.Label>
    <ChoiceMatrix selection="radio" columns={columns} rows={rows} value={value} onValueChange={setValue} aria-label="Ease of use by feature" />
  </Field.Root>;
}

export function CheckboxRowsDemo() {
  const [value, setValue] = useState<ChoiceMatrixCheckboxValue>({ mentions: ["in-app", "email"], replies: ["in-app"], updates: [] });
  const errorId = useId();
  const [attempted, setAttempted] = useState(false);
  const invalid = attempted && notifications.some(row => !value[row.id]?.length);
  const [saved, setSaved] = useState(false);
  return <form data-preview-wide aria-label="Notification settings" style={{ display: "grid", gap: "var(--space-4)", minWidth: 0, width: "100%" }}
    onInvalid={() => setAttempted(true)}
    onSubmit={event => { event.preventDefault(); setAttempted(false); setSaved(true); }}>
    <Field.Root fullWidth invalid={invalid}>
      <Field.Label>Where do you want each notification?</Field.Label>
      <ChoiceMatrix selection="checkbox" columns={channels} rows={notifications} name="notifications" required invalid={invalid} value={value}
        onValueChange={next => { setValue(next); setSaved(false); }} aria-label="Notification channels" aria-describedby={invalid ? errorId : undefined} />
      {invalid ? <p id={errorId} role="alert" style={{ margin: 0, color: "var(--destructive)", fontSize: "var(--font-size-caption)" }}>Select at least one channel for each notification.</p> : null}
    </Field.Root>
    <Button type="submit" style={{ justifySelf: "start" }}>Save notifications</Button>
    {saved ? <p role="status" style={{ margin: 0 }}>Notification settings saved.</p> : null}
  </form>;
}

export type ChoiceMatrixDemoVariant = "radio" | "checkbox";
export default function Demo({ variant = "radio" }: { variant?: ChoiceMatrixDemoVariant }) {
  return variant === "checkbox" ? <CheckboxRowsDemo /> : <RadioRowsDemo />;
}

export function MatrixStatesDemo() {
  const errorId = useId();
  const [value, setValue] = useState<ChoiceMatrixRadioValue>({ navigation: "easy", search: "neutral" });
  const invalid = !value.sharing;
  return <Field.Root fullWidth invalid={invalid} data-preview-wide>
    <Field.Label>How easy is each feature to use?</Field.Label>
    <ChoiceMatrix selection="radio" columns={columns} rows={[...rows, { id: "exports", label: "Exports", description: "Unavailable on this plan", disabled: true }]}
      required invalid={invalid} value={value} onValueChange={setValue} aria-label="Feature ratings with an unavailable row" aria-describedby={invalid ? errorId : undefined} />
    {invalid ? <p id={errorId} role="alert" style={{ margin: 0, color: "var(--destructive)", fontSize: "var(--font-size-caption)" }}>Rate Sharing to complete your feedback.</p> : null}
  </Field.Root>;
}

export function NarrowDemo() {
  return <Field.Root fullWidth style={{ width: "min(100%, 320px)" }}>
    <Field.Label>How easy is Search to use?</Field.Label>
    <ChoiceMatrix selection="radio" columns={[...columns, { id: "very-easy", label: "Very easy" }, { id: "unknown", label: "Not sure" }]}
      rows={[{ id: "search", label: "Search" }]} aria-label="Search feature rating" />
  </Field.Root>;
}

export function EmptyDemo() {
  return <Field.Root fullWidth data-preview-wide>
    <Field.Label>Feature ratings</Field.Label>
    <ChoiceMatrix selection="radio" columns={columns} rows={[]} aria-label="Feature ratings" />
  </Field.Root>;
}
