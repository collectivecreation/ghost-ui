import * as React from "react";
import { Stepper, type StepperProps, type StepperStatus } from "@/components/ui/stepper";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import "../stepper-examples.css";

type Step = { id: string; title: string; description?: string; status?: StepperStatus };
const stages: Step[] = [
  { id: "details", title: "Details" },
  { id: "knowledge", title: "Knowledge" },
  { id: "review", title: "Review" },
];
const initialSteps: Step[] = stages.map(step => ({ ...step, status: step.id === "details" ? "complete" : "incomplete" }));

function Sequence({ steps = initialSteps, value = "knowledge", onValueChange, orientation, labelPlacement, appearance, compact = false, blocked = false, panelId }: {
  steps?: Step[]; value?: string | null; onValueChange?: (id: string) => void;
  orientation?: StepperProps["orientation"]; labelPlacement?: StepperProps["labelPlacement"];
  appearance?: StepperProps["appearance"];
  compact?: boolean; blocked?: boolean;
  panelId?: string;
}) {
  return <Stepper.Root aria-label="Agent setup" value={value} onValueChange={onValueChange} orientation={orientation} appearance={appearance} labelPlacement={compact ? "below" : labelPlacement}>
    {steps.map((step, index) => {
      const content = <><Stepper.Indicator>{index + 1}</Stepper.Indicator><span className={compact ? "stepper-example-hidden" : undefined}>
        <Stepper.Title>{step.title}</Stepper.Title>
        {step.description && <Stepper.Description>{step.description}</Stepper.Description>}
        {step.status === "skipped" && <Stepper.Description>Skipped</Stepper.Description>}
      </span></>;
      return <Stepper.Item key={step.id} value={step.id} status={step.status}>
        {onValueChange
          ? <Stepper.Trigger aria-controls={panelId} disabled={blocked || (step.id !== value && step.status !== "complete")}>
              {content}
            </Stepper.Trigger>
          : <Stepper.Content>{content}</Stepper.Content>}
        <Stepper.Separator />
      </Stepper.Item>;
    })}
  </Stepper.Root>;
}

const narrowQuery = "(max-width: 560px)";
function subscribeWidth(callback: () => void) {
  const query = window.matchMedia(narrowQuery);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}
function isNarrow() { return window.matchMedia(narrowQuery).matches; }
function serverWidth() { return false; }

export default function StepperDemo({ saveSource }: { saveSource?: (url: string) => Promise<void> } = {}) {
  const [value, setValue] = React.useState<string | null>("knowledge");
  const [steps, setSteps] = React.useState(initialSteps);
  const [name, setName] = React.useState("Support agent");
  const [website, setWebsite] = React.useState("https://support.example.com");
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const error = value ? errors[value] ?? "" : "";
  function setError(message: string) {
    if (value) setErrors(current => ({ ...current, [value]: message }));
  }
  const [pending, setPending] = React.useState(false);
  const formRef = React.useRef<HTMLFormElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const request = React.useRef(0);
  const saving = React.useRef(false);
  const mounted = React.useRef(true);
  const focusPanel = React.useRef(false);
  const narrow = React.useSyncExternalStore(subscribeWidth, isNarrow, serverWidth);
  const panelId = React.useId();
  React.useEffect(() => { mounted.current = true; return () => { mounted.current = false; request.current++; }; }, []);
  React.useEffect(() => { if (focusPanel.current) { (inputRef.current ?? formRef.current)?.focus(); focusPanel.current = false; } }, [value]);

  function navigate(id: string | null) {
    if (saving.current) return;
    request.current++;
    focusPanel.current = true;
    setValue(id);
  }
  function mark(id: string, status: StepperStatus) {
    setSteps(current => current.map(step => step.id === id ? { ...step, status } : step));
  }
  function invalid(message: string) {
    setError(message);
    if (value) mark(value, "error");
    inputRef.current?.focus();
  }
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving.current) return;
    if (value === "details") {
      if (!name.trim()) { invalid("Enter an agent name."); return; }
      mark("details", "complete"); navigate("knowledge"); return;
    }
    if (value === "knowledge") {
      try {
        const url = new URL(website);
        if (!["http:", "https:"].includes(url.protocol) || !url.hostname) throw new Error("Invalid website");
      } catch { invalid("Enter a full http:// or https:// website address."); return; }
      const currentRequest = ++request.current;
      saving.current = true;
      setError(""); setPending(true);
      try {
        // The documentation demo saves locally; an app can supply its own async save.
        await saveSource?.(website);
        if (!mounted.current || request.current !== currentRequest) return;
        mark("knowledge", "complete"); focusPanel.current = true; setValue("review");
      } catch {
        if (!mounted.current || request.current !== currentRequest) return;
        mark("knowledge", "error"); setError("Could not save your source. Your changes are kept.");
      } finally {
        if (mounted.current && request.current === currentRequest) { saving.current = false; setPending(false); }
      }
      return;
    }
    if (value === "review") { mark("review", "complete"); navigate(null); }
  }

  return <section className="stepper-example stepper-example-form" data-stepper-example="preview">
    <Sequence steps={steps} value={value} onValueChange={navigate} blocked={pending} panelId={panelId} orientation={narrow ? "vertical" : "horizontal"} />
    <Card.Root style={{ borderRadius: "var(--radius-surface)" }}><form id={panelId} ref={formRef} tabIndex={-1} aria-label={value === "details" ? "Agent details" : value === "knowledge" ? "Add knowledge" : value === "review" ? "Review your agent" : "Agent draft created"} noValidate onSubmit={submit}>
      {value === "details" && <Field.Root invalid={!!error} fullWidth>
        <Field.Label>Agent name</Field.Label>
        <Input ref={inputRef} value={name} required autoComplete="off" onValueChange={next => { setName(next); mark("details", "incomplete"); mark("review", "incomplete"); setError(""); }} />
        {error && <Field.Error match>{error}</Field.Error>}
      </Field.Root>}
      {value === "knowledge" && <Field.Root invalid={!!error} fullWidth>
        <Field.Label>Website</Field.Label>
        <Input ref={inputRef} value={website} type="url" required autoComplete="url" readOnly={pending} onValueChange={next => { setWebsite(next); mark("knowledge", "incomplete"); mark("review", "incomplete"); setError(""); }} />
        {error && <Field.Error match>{error}</Field.Error>}
      </Field.Root>}
      {(value === "review" || value === null) && <dl className="stepper-example-summary"><div><dt>Name</dt><dd>{name}</dd></div><div><dt>Website</dt><dd>{website}</dd></div></dl>}
      {pending && <span className="stepper-example-hidden" role="status">Saving…</span>}
      {value === null && <p className="stepper-example-note" role="status">Draft saved in this preview.</p>}
      <div className="stepper-example-actions">
        <Button variant="ghost" disabled={pending || value === "details"} onClick={() => navigate(value === "review" || value === null ? "knowledge" : "details")}>Back</Button>
        {value !== null && <Button type="submit" variant="solid" loading={pending}>{pending ? "Saving…" : value === "review" ? "Create draft" : error && steps.find(step => step.id === value)?.status === "error" && error.startsWith("Could not save") ? "Try again" : "Continue"}</Button>}
      </div>
    </form></Card.Root>
  </section>;
}

export function Thumbnail() { return <div className="stepper-example stepper-example-thumbnail"><Sequence labelPlacement="below" /></div>; }
export function BasicStepperDemo() { return <div className="stepper-example"><Sequence /></div>; }
export function SubtleStepperDemo() { return <div className="stepper-example"><Sequence appearance="subtle" /></div>; }
export function OutlineStepperDemo() { return <div className="stepper-example"><Sequence appearance="outline" /></div>; }
export function LabelsBelowStepperDemo() { return <div className="stepper-example"><Sequence labelPlacement="below" /></div>; }
export function VerticalStepperDemo() { return <div className="stepper-example stepper-example-vertical"><Sequence orientation="vertical" /></div>; }
export function DescriptionsStepperDemo() { return <div className="stepper-example stepper-example-vertical"><Sequence orientation="vertical" steps={initialSteps.map((step, index) => ({ ...step, description: ["Name and purpose", "Websites and documents", "Check settings before you create"][index] }))} /></div>; }
export function CompactStepperDemo() {
  const current = initialSteps[1];
  return <div className="stepper-example stepper-example-compact"><div><span className="stepper-example-note">Step 2 of {initialSteps.length}</span><p>{current.title}</p></div><Sequence value={current.id} compact /></div>;
}
export function OptionalStepperDemo() { return <div className="stepper-example stepper-example-vertical"><Sequence orientation="vertical" steps={initialSteps.map(step => ({ ...step, description: step.id === "knowledge" ? "Optional" : undefined }))} /></div>; }
export function SkippedStepperDemo() { return <div className="stepper-example stepper-example-vertical"><Sequence orientation="vertical" value="review" steps={initialSteps.map(step => ({ ...step, status: step.id === "knowledge" ? "skipped" : step.status }))} /></div>; }
export function RevisitStepperDemo() {
  const [value, setValue] = React.useState("details");
  return <div className="stepper-example"><Sequence value={value} onValueChange={setValue} steps={[{ id: "details", title: "Details", status: "complete" }, { id: "knowledge", title: "Knowledge", description: "Not started" }, { id: "tools", title: "Tools", status: "complete" }]} /></div>;
}
export function LongLabelsStepperDemo() { return <div className="stepper-example stepper-example-compact"><Sequence orientation="vertical" steps={initialSteps.map((step, index) => ({ ...step, title: ["Connect your knowledge sources", "Set agent behavior and safeguards", "Review access and instructions"][index] }))} /></div>; }
