import { useEffect, useRef, useState } from "react";
import { ChoiceGroup, ChoiceItem } from "@/components/ui/choice-group";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { Fieldset } from "@/components/ui/fieldset";

export default function ChoiceGroupPreview() {
  return <Fieldset.Root style={{ width: 392, maxWidth: "100%" }}>
    <Fieldset.Legend>How should your assistant respond?</Fieldset.Legend>
    <ChoiceGroup aria-label="Response style" name="response-style" defaultValue="concise">
      <ChoiceItem value="concise">Concise</ChoiceItem>
      <ChoiceItem value="detailed">Detailed</ChoiceItem>
      <ChoiceItem value="ask">Ask first</ChoiceItem>
    </ChoiceGroup>
  </Fieldset.Root>;
}

export function Thumbnail() {
  return <ChoiceGroup aria-label="Response style" defaultValue="concise" style={{ width: 272, maxWidth: "100%" }}>
    <ChoiceItem value="concise">Concise</ChoiceItem>
    <ChoiceItem value="detailed">Detailed</ChoiceItem>
    <ChoiceItem value="ask">Ask first</ChoiceItem>
  </ChoiceGroup>;
}

export function SimpleChoices() {
  return <Fieldset.Root style={{ width: 392, maxWidth: "100%" }}>
    <Fieldset.Legend>Which model came first?</Fieldset.Legend>
    <ChoiceGroup aria-label="Earliest GPT model" name="first-model">
      <ChoiceItem value="gpt-1">GPT-1</ChoiceItem>
      <ChoiceItem value="gpt-2">GPT-2</ChoiceItem>
      <ChoiceItem value="gpt-3">GPT-3</ChoiceItem>
    </ChoiceGroup>
  </Fieldset.Root>;
}

export function MultipleChoices() {
  const [tools, setTools] = useState<string[]>(["search"]);
  return <Fieldset.Root style={{ width: 392, maxWidth: "100%" }}>
    <Fieldset.Legend>What can your assistant use?</Fieldset.Legend>
    <ChoiceGroup type="multiple" aria-label="Assistant tools" aria-describedby="tool-limit" name="tools" value={tools} onValueChange={setTools} max={2}>
      <ChoiceItem value="search"><ChoiceGroup.Content><ChoiceGroup.Label>Search the web</ChoiceGroup.Label><ChoiceGroup.Description>Find current sources.</ChoiceGroup.Description></ChoiceGroup.Content></ChoiceItem>
      <ChoiceItem value="files"><ChoiceGroup.Content><ChoiceGroup.Label>Read project files</ChoiceGroup.Label><ChoiceGroup.Description>Use your workspace context.</ChoiceGroup.Description></ChoiceGroup.Content></ChoiceItem>
      <ChoiceItem value="code"><ChoiceGroup.Content><ChoiceGroup.Label>Run code</ChoiceGroup.Label><ChoiceGroup.Description>Execute code in a sandbox.</ChoiceGroup.Description></ChoiceGroup.Content></ChoiceItem>
    </ChoiceGroup>
    <p id="tool-limit" style={{ margin: 0, color: "var(--muted-foreground)", fontSize: "var(--font-size-sm)" }}>Choose up to 2. {tools.length} selected.</p>
  </Fieldset.Root>;
}

export function CardChoices() {
  return <ChoiceGroup aria-label="Review depth" layout="grid" defaultValue="focused" style={{ width: 600, maxWidth: "100%" }}>
    <ChoiceItem value="focused"><ChoiceGroup.Content><ChoiceGroup.Label>Focused review</ChoiceGroup.Label><ChoiceGroup.Description>Check the changed files and direct dependencies.</ChoiceGroup.Description></ChoiceGroup.Content></ChoiceItem>
    <ChoiceItem value="full"><ChoiceGroup.Content><ChoiceGroup.Label>Full review</ChoiceGroup.Label><ChoiceGroup.Description>Review the project before a major release.</ChoiceGroup.Description></ChoiceGroup.Content></ChoiceItem>
  </ChoiceGroup>;
}

export function MediaChoices() {
  return <ChoiceGroup aria-label="Workspace starter" layout="grid" defaultValue="research" style={{ width: 600, maxWidth: "100%" }}>
    <ChoiceItem value="research"><ChoiceGroup.Content>
      <ChoiceGroup.Media><img alt="Research notes and a source list" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='320' height='160' viewBox='0 0 320 160'%3E%3Crect width='320' height='160' fill='%23f1f4f4'/%3E%3Crect x='64' y='24' width='192' height='112' rx='8' fill='white' stroke='%23c9d1d2'/%3E%3Cpath d='M84 50h96M84 70h152M84 90h152M84 110h112' stroke='%23818e90' stroke-width='5'/%3E%3C/svg%3E" /></ChoiceGroup.Media>
      <ChoiceGroup.Label>Research</ChoiceGroup.Label><ChoiceGroup.Description>Collect sources and insights.</ChoiceGroup.Description>
    </ChoiceGroup.Content></ChoiceItem>
    <ChoiceItem value="writing"><ChoiceGroup.Content>
      <ChoiceGroup.Media><img alt="A document outline with a draft" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='320' height='160' viewBox='0 0 320 160'%3E%3Crect width='320' height='160' fill='%23edf1f7'/%3E%3Crect x='64' y='24' width='192' height='112' rx='8' fill='white' stroke='%23c9d1d2'/%3E%3Cpath d='M84 50h70M84 70h152M84 90h120M84 110h140' stroke='%237d8ba3' stroke-width='5'/%3E%3C/svg%3E" /></ChoiceGroup.Media>
      <ChoiceGroup.Label>Writing</ChoiceGroup.Label><ChoiceGroup.Description>Draft and refine your work.</ChoiceGroup.Description>
    </ChoiceGroup.Content></ChoiceItem>
  </ChoiceGroup>;
}

export function WithoutKeys() {
  return <ChoiceGroup aria-label="Answer length" showKeys={false} defaultValue="short" style={{ width: 392, maxWidth: "100%" }}>
    <ChoiceItem value="short">Short</ChoiceItem><ChoiceItem value="long">Long</ChoiceItem>
  </ChoiceGroup>;
}

export function DisabledChoices() {
  return <ChoiceGroup aria-label="Model availability" defaultValue="standard" style={{ width: 392, maxWidth: "100%" }}>
    <ChoiceItem value="standard">Standard</ChoiceItem><ChoiceItem value="advanced" disabled>Advanced · unavailable</ChoiceItem>
  </ChoiceGroup>;
}

export function InvalidChoices() {
  return <div style={{ display: "grid", gap: 8, width: 392, maxWidth: "100%" }}>
    <ChoiceGroup aria-label="Response style required" aria-invalid="true" aria-describedby="choice-error" name="required-style">
      <ChoiceItem value="concise">Concise</ChoiceItem><ChoiceItem value="detailed">Detailed</ChoiceItem>
    </ChoiceGroup>
    <p id="choice-error" style={{ margin: 0, color: "var(--destructive)", fontSize: "var(--font-size-sm)" }}>Choose a response style to continue.</p>
  </div>;
}

export function SubmitWithButton() {
  const [draft, setDraft] = useState<string | null>(null);
  const [answer, setAnswer] = useState<string | null>(null);
  const [nextAnswer, setNextAnswer] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [attempted, setAttempted] = useState(false);
  const firstGroupRef = useRef<HTMLDivElement>(null);
  const nextGroupRef = useRef<HTMLDivElement>(null);
  const previousStep = useRef(step);
  const invalid = attempted && !draft;

  useEffect(() => {
    if (previousStep.current === step) return;
    previousStep.current = step;
    const group = (step === 0 ? firstGroupRef : nextGroupRef).current;
    (group?.querySelector<HTMLElement>('[role="radio"][aria-checked="true"]') ?? group?.querySelector<HTMLElement>('[role="radio"]'))?.focus();
  }, [step]);

  return <Form noValidate onFormSubmit={() => {
    setAttempted(true);
    if (!draft) return;
    setAnswer(draft);
    setStep(1);
  }} style={{ display: "grid", gap: "var(--space-3)", width: 392, maxWidth: "100%" }}>
    {step === 0 ? <Fieldset.Root>
      <Fieldset.Legend>How should the assistant handle uncertainty?</Fieldset.Legend>
      <ChoiceGroup ref={firstGroupRef} aria-label="Uncertainty response" name="uncertainty-response" value={draft} onValueChange={setDraft} aria-invalid={invalid || undefined} aria-describedby={invalid ? "detached-choice-error" : undefined}>
        <ChoiceItem value="ask">Ask me first</ChoiceItem>
        <ChoiceItem value="best-judgment">Use best judgment</ChoiceItem>
        <ChoiceItem value="show-options">Show the options</ChoiceItem>
      </ChoiceGroup>
      {invalid && <p id="detached-choice-error" role="alert" style={{ margin: 0, color: "var(--destructive)", fontSize: "var(--font-size-sm)" }}>Choose a response before continuing.</p>}
      <div><Button type="submit">Continue</Button></div>
    </Fieldset.Root> : <>
      <Fieldset.Root>
        <Fieldset.Legend>What should the answer include?</Fieldset.Legend>
        <ChoiceGroup ref={nextGroupRef} aria-label="Answer detail" value={nextAnswer} onValueChange={setNextAnswer}>
          <ChoiceItem value="summary">A short summary</ChoiceItem>
          <ChoiceItem value="sources">A summary with sources</ChoiceItem>
        </ChoiceGroup>
      </Fieldset.Root>
      <p role="status" style={{ margin: 0, color: "var(--muted-foreground)", fontSize: "var(--font-size-sm)" }}>Saved response: {answer === "ask" ? "Ask me first" : answer === "best-judgment" ? "Use best judgment" : "Show the options"}</p>
      <div style={{ display: "flex", gap: "var(--space-2)" }}>
        <Button type="button" variant="outline" onClick={() => setStep(0)}>Back</Button>
        <Button type="button" variant="ghost" onClick={() => { setDraft(null); setAnswer(null); setNextAnswer(null); setAttempted(false); setStep(0); }}>Restart</Button>
      </div>
    </>}
  </Form>;
}

export function SubmitOnSelection() {
  const [answer, setAnswer] = useState<string | null>(null);
  const [nextAnswer, setNextAnswer] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const firstGroupRef = useRef<HTMLDivElement>(null);
  const nextGroupRef = useRef<HTMLDivElement>(null);
  const previousStep = useRef(step);

  useEffect(() => {
    if (previousStep.current === step) return;
    previousStep.current = step;
    const group = (step === 0 ? firstGroupRef : nextGroupRef).current;
    (group?.querySelector<HTMLElement>('[role="radio"][aria-checked="true"]') ?? group?.querySelector<HTMLElement>('[role="radio"]'))?.focus();
  }, [step]);

  return <div style={{ display: "grid", gap: "var(--space-3)", width: 392, maxWidth: "100%" }}>
    {step === 0 ? <Fieldset.Root>
      <Fieldset.Legend>How should the assistant handle uncertainty?</Fieldset.Legend>
      <p style={{ margin: "0 0 var(--space-2)", color: "var(--muted-foreground)", fontSize: "var(--font-size-sm)" }}>Selecting an answer saves it and moves to the next question immediately.</p>
      <ChoiceGroup ref={firstGroupRef} aria-label="Uncertainty response" value={answer} onValueChange={value => { if (value === null) return; setAnswer(value); setStep(1); }}>
        {[["ask", "Ask me first"], ["best-judgment", "Use best judgment"], ["show-options", "Show the options"]].map(([value, label]) => <ChoiceItem key={value} value={value} onClick={() => { if (answer === value) setStep(1); }}>{label}</ChoiceItem>)}
      </ChoiceGroup>
    </Fieldset.Root> : <>
      <Fieldset.Root>
        <Fieldset.Legend>What should the answer include?</Fieldset.Legend>
        <ChoiceGroup ref={nextGroupRef} aria-label="Answer detail" value={nextAnswer} onValueChange={setNextAnswer}>
          <ChoiceItem value="summary">A short summary</ChoiceItem>
          <ChoiceItem value="sources">A summary with sources</ChoiceItem>
        </ChoiceGroup>
      </Fieldset.Root>
      <p role="status" style={{ margin: 0, color: "var(--muted-foreground)", fontSize: "var(--font-size-sm)" }}>Saved response: {answer === "ask" ? "Ask me first" : answer === "best-judgment" ? "Use best judgment" : "Show the options"}</p>
      <div style={{ display: "flex", gap: "var(--space-2)" }}>
        <Button type="button" variant="outline" onClick={() => setStep(0)}>Back</Button>
        <Button type="button" variant="ghost" onClick={() => { setAnswer(null); setNextAnswer(null); setStep(0); }}>Restart</Button>
      </div>
    </>}
  </div>;
}
