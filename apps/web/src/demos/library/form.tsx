import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Fieldset } from "@/components/ui/fieldset";
import { Form } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { ResponsePreferences } from "./fieldset";
import { Checkbox } from "@/components/ui/checkbox";
import { CheckboxGroup } from "@/components/ui/checkbox-group";
import { MascotMedia } from "../../brand/MascotMedia";

type AssistantDraft = { name: string; purpose: string; responseLength: string; instructions: string; showSources: boolean };
type CreateAssistant = (draft: AssistantDraft, signal: AbortSignal) => Promise<string | void>;
const groupsStyle = { display: "grid", gap: "var(--space-8)" };
const fieldsStyle = { display: "grid", gap: "var(--space-4)" };

async function localRequest(_draft: AssistantDraft, signal: AbortSignal) {
  await new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(() => { signal.removeEventListener("abort", cancel); resolve(); }, 250);
    function cancel() { window.clearTimeout(timer); reject(new DOMException("Aborted", "AbortError")); }
    signal.addEventListener("abort", cancel, { once: true });
    if (signal.aborted) cancel();
  });
}

export function AssistantForm({ request = localRequest, compact = false }: { request?: CreateAssistant; compact?: boolean }) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState(false);
  const [created, setCreated] = useState<AssistantDraft>();
  const [opened, setOpened] = useState(false);
  const [animateSuccess, setAnimateSuccess] = useState(false);
  const pointerClick = useRef(false);
  const pointerSubmission = useRef(false);
  const activeRequest = useRef<AbortController | null>(null);
  useEffect(() => () => activeRequest.current?.abort(), []);

  async function submit(values: Record<string, unknown>) {
    if (activeRequest.current) return;
    const animatePointerSuccess = pointerSubmission.current;
    pointerSubmission.current = false;
    const draft = { name: String(values.name ?? "").trim(), purpose: String(values.purpose ?? ""), responseLength: String(values.responseLength ?? "concise"), instructions: String(values.instructions ?? ""), showSources: values.showSources === true };
    if (!draft.name) { setErrors({ name: "Enter an assistant name." }); return; }
    const controller = new AbortController();
    activeRequest.current = controller;
    setPending(true);
    setErrors({});
    setFailure(false);
    try {
      const nameError = await request(draft, controller.signal);
      if (controller.signal.aborted) return;
      if (nameError) setErrors({ name: nameError });
      else { setAnimateSuccess(animatePointerSuccess); setCreated(draft); }
    } catch {
      if (!controller.signal.aborted) setFailure(true);
    } finally {
      if (!controller.signal.aborted) { activeRequest.current = null; setPending(false); }
    }
  }

  if (created) return <div style={{ width: compact ? "min(100%, 312px)" : 400, maxWidth: "100%", display: "grid", gap: "var(--space-6)" }}>
    {!opened && <MascotMedia purpose="success" character="jack" size={72} animate={animateSuccess} />}
    <h3 className="ui-form-title">{opened ? created.name : "Assistant created"}</h3>
    {opened ? <dl style={{ margin: 0, ...fieldsStyle }}>{[
      ["Purpose", created.purpose || "—"], ["Response length", created.responseLength], ["Instructions", created.instructions || "—"], ["Show sources", created.showSources ? "On" : "Off"],
    ].map(([label, value]) => <div key={label}><dt className="ui-caption">{label}</dt><dd style={{ margin: 0, overflowWrap: "anywhere" }}>{value}</dd></div>)}</dl> : <><p role="status" style={{ margin: 0, overflowWrap: "anywhere" }}>{created.name} is ready.</p><div><Button onClick={() => setOpened(true)}>Open assistant</Button></div></>}
  </div>;

  return <Form style={{ width: compact ? "min(100%, 312px)" : 400, maxWidth: "100%" }} errors={errors} aria-busy={pending} onSubmitCapture={() => {pointerSubmission.current = pointerClick.current; pointerClick.current = false}} onInvalidCapture={() => {pointerClick.current = false}} onFormSubmit={submit} onChange={() => setFailure(false)}>
    <h3 className="ui-form-title">New assistant</h3>
    <div style={groupsStyle}>
      <Fieldset.Root disabled={pending} aria-label={compact ? "Assistant details" : undefined}>
        {!compact && <Fieldset.Legend>Assistant details</Fieldset.Legend>}
        <div style={fieldsStyle}>
          <Field.Root name="name"><Field.Label>Assistant name</Field.Label><Input required name="name" defaultValue="Research partner" onChange={() => setErrors({})} /><Field.Error /></Field.Root>
          <Field.Root name="purpose"><Field.Label>Purpose</Field.Label><Input name="purpose" defaultValue="Compare product decisions" /></Field.Root>
        </div>
      </Fieldset.Root>
      {!compact && <ResponsePreferences disabled={pending} />}
    </div>
    {failure && <p role="alert" className="ui-caption" style={{ margin: 0 }}>Couldn’t create the assistant. Your changes are still here. Try again.</p>}
    <Button type="submit" variant="solid" style={{ width: "100%" }} disabled={pending} onClick={event => {pointerClick.current = event.detail > 0}}>{pending ? "Creating…" : failure ? "Try again" : "Create assistant"}</Button>
  </Form>;
}

export default function Demo() { return <AssistantForm />; }
export function Thumbnail() { return <AssistantForm compact />; }

async function checkName(draft: AssistantDraft, signal: AbortSignal) {
  await localRequest(draft, signal);
  return draft.name.toLowerCase() === "research partner" ? "This assistant name is already in use." : undefined;
}
export function ExternalErrorsDemo() { return <AssistantForm request={checkName} />; }

export function RequestFailureDemo() {
  const attempts = useRef(0);
  return <AssistantForm request={async (draft, signal) => { await localRequest(draft, signal); if (attempts.current++ === 0) throw new Error("Temporary failure"); }} />;
}

export function WorkspaceSettingsDemo() {
  const [saved, setSaved] = useState(false);
  const notificationsId = useId();
  return <Form style={{ width: 400, maxWidth: "100%" }} onFormSubmit={() => setSaved(true)} onChange={() => setSaved(false)}>
    <h3 className="ui-form-title">Workspace settings</h3>
    <div style={groupsStyle}>
      <Fieldset.Root><Fieldset.Legend>Workspace details</Fieldset.Legend><div style={fieldsStyle}>
        <Field.Root name="workspace"><Field.Label>Workspace name</Field.Label><Input required defaultValue="Acme design" /><Field.Error /></Field.Root>
        <Field.Root name="website"><Field.Label>Website</Field.Label><Input type="url" defaultValue="https://acme.design" /><Field.Error /></Field.Root>
      </div></Fieldset.Root>
      <Field.Root name="notifications"><Field.Label id={notificationsId} nativeLabel={false} render={<span />}>Email notifications</Field.Label>
        <CheckboxGroup aria-labelledby={notificationsId} defaultValue={["weeklyDigest"]}>
          {[{ value: "weeklyDigest", label: "Weekly digest" }, { value: "productUpdates", label: "Product updates" }].map(item => <Checkbox.Row key={item.value}><Checkbox.Root value={item.value} aria-label={item.label}><Checkbox.Indicator /></Checkbox.Root><span aria-hidden="true">{item.label}</span></Checkbox.Row>)}
        </CheckboxGroup>
      </Field.Root>
    </div>
    <Button type="submit" variant="solid" style={{ width: "100%" }}>Save changes</Button>
    {saved && <p role="status" className="ui-caption" style={{ margin: 0 }}>Changes saved for this demo.</p>}
  </Form>;
}
