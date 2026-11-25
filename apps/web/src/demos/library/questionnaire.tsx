import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Questionnaire, QuestionnaireActions, QuestionnaireItem, QuestionnaireRecord, type QuestionDefinition, type QuestionnaireAnswers, type QuestionnaireResponse } from "@/components/ui/questionnaire";
import { designQuestions } from "./questionnaire-fixture";
import "../component-thumbnails.css";

const thumbnailQuestions: readonly QuestionDefinition[] = [
  { id: "work", title: "What’s next?", kind: "single", required: true, options: [{ value: "explore", label: "Explore" }, { value: "refine", label: "Refine" }] },
  { id: "next", title: "How to check?", kind: "single", required: true, options: [{ value: "share", label: "Share" }, { value: "test", label: "Test" }] },
];

export function Thumbnail() {
  const [status, setStatus] = useState<"editing" | "submitted">("editing");
  const [response, setResponse] = useState<QuestionnaireResponse>();
  return <div className="thumbnail-questionnaire"><Questionnaire questions={thumbnailQuestions} status={status} response={response} onSubmit={async (next) => { setResponse(next); setStatus("submitted"); }} /></div>;
}

const deliveryQuestions: readonly QuestionDefinition[] = [
  {
    id: "delivery",
    title: "How should we deliver the replacement?",
    kind: "single",
    custom: { placeholder: "Type a delivery option…", maxLength: 120 },
    required: true,
    options: [
      { value: "standard", label: "Standard delivery", description: "Arrives in 3–5 business days." },
      { value: "express", label: "Express delivery", description: "Arrives tomorrow." },
    ],
  },
  { id: "details", title: "What else should we know?", kind: "text", placeholder: "Add a short note", maxLength: 160 },
];

const preferencesQuestions: readonly QuestionDefinition[] = [{
  id: "updates",
  title: "Which updates should we send?",
  kind: "multiple",
  custom: { placeholder: "Type another update…", maxLength: 120 },
  required: true,
  minSelections: 1,
  options: [{ value: "email", label: "Email" }, { value: "sms", label: "SMS" }, { value: "push", label: "Push notification" }],
}];

const freeformQuestions: readonly QuestionDefinition[] = [{ id: "note", title: "Tell us what changed.", kind: "text", required: true, maxLength: 240 }];

function Preview({ children }: { children: React.ReactNode }) {
  return <div data-preview-wide>{children}</div>;
}

export function DesignIntakeQuestionnaireDemo() {
  return <Preview><Questionnaire questions={designQuestions} onSubmit={() => undefined} /></Preview>;
}

export function RenderQuestionDemo() {
  const [answers, setAnswers] = useState<QuestionnaireAnswers>({ location: "" });
  const questions: readonly QuestionDefinition[] = [{ id: "location", title: "Where should we deliver the replacement?", kind: "text", required: true }];
  return <Preview><Questionnaire questions={questions} value={answers} onValueChange={setAnswers} onSubmit={() => undefined}>
    <QuestionnaireItem id="location">{question => <Field.Root><Field.Label>{question.title}</Field.Label><Field.Control render={<Input variant="ghost" required value={String(answers[question.id] ?? "")} onChange={event => setAnswers(current => ({ ...current, [question.id]: event.target.value }))} />} /></Field.Root>}</QuestionnaireItem>
    <QuestionnaireActions />
  </Questionnaire></Preview>;
}

export function RequiredSingleQuestionnaireDemo() {
  return <Preview><Questionnaire questions={deliveryQuestions} onSubmit={() => undefined} /></Preview>;
}

export function MultipleChoicesQuestionnaireDemo() {
  return <Preview><Questionnaire questions={preferencesQuestions} onSubmit={() => undefined} /></Preview>;
}

export function FreeformQuestionnaireDemo() {
  return <Preview><Questionnaire questions={freeformQuestions} onSubmit={() => undefined} /></Preview>;
}

export function OptionalSkipQuestionnaireDemo() {
  const questions: readonly QuestionDefinition[] = [
    { id: "required", title: "What is your order number?", kind: "text", required: true, placeholder: "Order number" },
    { id: "optional", title: "Add a delivery note?", kind: "text", placeholder: "Optional note" },
  ];
  return <Preview><Questionnaire questions={questions} onSubmit={() => undefined} /></Preview>;
}

export function ValidationQuestionnaireDemo() {
  return <Preview><Questionnaire questions={preferencesQuestions} onSubmit={() => undefined} /></Preview>;
}

export function FailedRetryAckQuestionnaireDemo() {
  const [attempts, setAttempts] = useState(0);
  const [status, setStatus] = useState<"editing" | "submitted">("editing");
  const [lastResponse, setLastResponse] = useState<QuestionnaireResponse>();
  const submit = (next: QuestionnaireResponse) => {
    setLastResponse(next);
    setAttempts((count) => count + 1);
    if (attempts === 0) return Promise.reject(new Error("The response could not be sent. Try again."));
    return Promise.resolve();
  };
  return <Preview>
    <Questionnaire questions={deliveryQuestions} status={status} response={lastResponse} onSubmit={submit} />
    {lastResponse && status === "editing" && attempts > 1 ? <Button type="button" onClick={() => setStatus("submitted")}>Confirm received response</Button> : null}
  </Preview>;
}

export function SubmittedQuestionnaireDemo() {
  const response: QuestionnaireResponse = { answers: { delivery: "express", details: "Please leave it with reception." }, skipped: [] };
  return <Preview><Questionnaire questions={deliveryQuestions} status="submitted" response={response} onSubmit={() => undefined} /></Preview>;
}

export function ExpiredQuestionnaireDemo() {
  return <Preview><Questionnaire questions={deliveryQuestions} status="expired" response={{ answers: {}, skipped: ["delivery", "details"] }} onSubmit={() => undefined} /></Preview>;
}

export function CancelledQuestionnaireDemo() {
  const response: QuestionnaireResponse = { answers: { delivery: "express", details: "Please leave it with reception." }, skipped: [] };
  return <Preview><Questionnaire questions={deliveryQuestions} status="cancelled" response={response} onSubmit={() => undefined} /></Preview>;
}

export function LongNarrowQuestionnaireDemo() {
  const questions: readonly QuestionDefinition[] = [{
    id: "context",
    title: "Which translated delivery instruction best describes where the replacement package should be left?",
    description: "Long labels remain readable and controls keep distinct targets on narrow screens.",
    kind: "single",
    required: true,
    options: [
      { value: "front", label: "At the front entrance, behind the planter near the intercom." },
      { value: "desk", label: "With the reception desk during the building's published opening hours." },
    ],
  }, { id: "note", title: "Anything else for the courier?", kind: "text", maxLength: 500, placeholder: "Optional delivery note" }];
  return <Preview><Questionnaire questions={questions} onSubmit={() => undefined} /></Preview>;
}

export default function QuestionnaireDemo() {
  return <Preview><Questionnaire questions={[deliveryQuestions[0]]} onSubmit={() => undefined} /></Preview>;
}

export function UnavailableQuestionnaireDemo() {
  return <Preview><QuestionnaireRecord questions={deliveryQuestions} status="unavailable" /></Preview>;
}
