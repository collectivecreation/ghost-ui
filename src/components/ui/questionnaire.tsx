"use client";

import * as React from "react";
import { ArrowLeft, ArrowRight, OctagonAlert, X } from "lucide-react";

import { Button } from "./button";
import { IconButton } from "./button";
import { Checkbox } from "./checkbox";
import { CheckboxGroup } from "./checkbox-group";
import { Field } from "./field";
import { Fieldset } from "./fieldset";
import { Input } from "./input";
import { Kbd } from "./kbd";
import { RadioGroup } from "./radio-group";
import { Textarea } from "./textarea";
import { LayerCard } from "./layer-card";
import type {
  QuestionCustomAnswer,
  QuestionDefinition,
  QuestionOption,
  QuestionnaireAnswer,
  QuestionnaireAnswers,
  QuestionnaireResponse,
} from "./chat-model";

export type { QuestionCustomAnswer, QuestionCustomDefinition, QuestionDefinition, QuestionOption, QuestionnaireAnswer, QuestionnaireAnswers, QuestionnaireCustomAnswer, QuestionnaireResponse } from "./chat-model";
import "./questionnaire.css";
import "./composer.css";

export type QuestionnaireStatus = "editing" | "submitting" | "submitted" | "cancelled" | "expired";

export interface QuestionnaireProps extends Omit<React.FormHTMLAttributes<HTMLFormElement>, "onSubmit" | "defaultValue" | "onChange"> {
  appearance?: "standalone" | "composer";
  questions: readonly QuestionDefinition[];
  value?: QuestionnaireAnswers;
  defaultValue?: QuestionnaireAnswers;
  onValueChange?: (value: QuestionnaireAnswers) => void;
  onSubmit: (response: QuestionnaireResponse) => void | Promise<void>;
  onCancel?: () => void;
  status?: QuestionnaireStatus;
  response?: QuestionnaireResponse;
  error?: string;
  label?: string;
  disabled?: boolean;
  children?: React.ReactNode;
}

type ValidationErrors = Readonly<Record<string, string>>;

interface SchemaResult {
  error?: string;
}

interface QuestionnaireContextValue {
  questions: readonly QuestionDefinition[];
  currentQuestion?: QuestionDefinition;
  currentIndex: number;
  total: number;
  completed: number;
  answers: QuestionnaireAnswers;
  skipped: ReadonlySet<string>;
  errors: ValidationErrors;
  busy: boolean;
  terminal: boolean;
  waiting: boolean;
  updateAnswer: (id: string, value: QuestionnaireAnswer | readonly QuestionnaireAnswer[]) => void;
  toggleSkip: () => void;
  goBack: () => void;
  goNext: () => void;
  submit: (answerOverride?: QuestionnaireAnswers, skippedOverride?: ReadonlySet<string>) => void;
  onCancel?: () => void;
  renderQuestion: (question: QuestionDefinition, region?: "all" | "prompt" | "response") => React.ReactNode;
  firstQuestionRef: (id: string, node: HTMLElement | null) => void;
}

const QuestionnaireContext = React.createContext<QuestionnaireContextValue | null>(null);

function useQuestionnaire() {
  const context = React.useContext(QuestionnaireContext);
  if (!context) throw new Error("Questionnaire parts must be used inside Questionnaire.");
  return context;
}

function asAnswerArray(value: QuestionnaireAnswer | readonly QuestionnaireAnswer[] | undefined): readonly QuestionnaireAnswer[] {
  return Array.isArray(value) ? [...value] : value === undefined ? [] : [value as QuestionnaireAnswer];
}

const hasOwn = (value: object, key: string) => Object.prototype.hasOwnProperty.call(value, key);

function ownValue<T>(value: object | undefined, key: string): T | undefined {
  return value && hasOwn(value, key) ? (value as Record<string, T>)[key] : undefined;
}

function setOwn<T extends object>(target: T, key: string, value: unknown) {
  Object.defineProperty(target, key, { configurable: true, enumerable: true, writable: true, value });
  return target;
}

function customEnabled(question: QuestionDefinition) {
  return Boolean(question.custom);
}

function customDefinition(question: QuestionDefinition) {
  return typeof question.custom === "object" ? question.custom : undefined;
}

function customAnswerId(question: QuestionDefinition) {
  return `custom:${question.id}`;
}

function isCustomAnswer(value: unknown): value is QuestionCustomAnswer {
  return Boolean(value && typeof value === "object" && (value as Partial<QuestionCustomAnswer>).type === "custom" && typeof (value as Partial<QuestionCustomAnswer>).value === "string");
}

function createCustomAnswer(question: QuestionDefinition, value: string): QuestionCustomAnswer {
  return { type: "custom", id: customAnswerId(question), value };
}

function canonicalAnswer(question: QuestionDefinition, value: unknown): QuestionnaireAnswer | undefined {
  if (typeof value === "string") {
    if (question.kind === "text" || question.options?.some((option) => option.value === value)) return value;
    return undefined;
  }
  if (customEnabled(question) && isCustomAnswer(value)) {
    if (!value.value) return undefined;
    return createCustomAnswer(question, value.value);
  }
  return undefined;
}

function normalizeAnswers(questions: readonly QuestionDefinition[], answers: QuestionnaireAnswers | undefined): QuestionnaireAnswers {
  if (!answers) return {};
  const known = new Map(questions.map((question) => [question.id, question]));
  const next: Record<string, QuestionnaireAnswer | readonly QuestionnaireAnswer[]> = {};
  for (const id of Object.keys(answers)) {
    const raw = ownValue<QuestionnaireAnswer | readonly QuestionnaireAnswer[]>(answers, id);
    const question = known.get(id);
    if (!question) continue;
    if (question.kind === "multiple") {
      if (Array.isArray(raw)) {
        const values = raw.map((value) => canonicalAnswer(question, value)).filter((value): value is QuestionnaireAnswer => value !== undefined);
        if (values.length) setOwn(next, id, values);
      }
      continue;
    }
    const value = canonicalAnswer(question, raw);
    if (value !== undefined) setOwn(next, id, value);
  }
  return next;
}

function reconcileAnswers(
  questions: readonly QuestionDefinition[],
  answers: QuestionnaireAnswers | undefined,
  previousQuestions: readonly QuestionDefinition[] | undefined,
  droppedKinds: ReadonlySet<string>,
) {
  const previousKinds = new Map((previousQuestions ?? []).map((question) => [question.id, question.kind]));
  const next: Record<string, QuestionnaireAnswer | readonly QuestionnaireAnswer[]> = {};
  for (const question of questions) {
    if (droppedKinds.has(question.id) || previousKinds.get(question.id) !== undefined && previousKinds.get(question.id) !== question.kind) continue;
    const raw = ownValue<QuestionnaireAnswer | readonly QuestionnaireAnswer[]>(answers, question.id);
    if (question.kind === "multiple" && Array.isArray(raw)) {
      const values = raw.map((value) => canonicalAnswer(question, value)).filter((value): value is QuestionnaireAnswer => value !== undefined);
      if (values.length) setOwn(next, question.id, values);
    }
    if (question.kind !== "multiple") {
      const value = canonicalAnswer(question, raw);
      if (value !== undefined) setOwn(next, question.id, value);
    }
  }
  return next;
}

function answerEqual(left: QuestionnaireAnswer | readonly QuestionnaireAnswer[] | undefined, right: QuestionnaireAnswer | readonly QuestionnaireAnswer[] | undefined): boolean {
  if (Array.isArray(left) || Array.isArray(right)) {
    if (!Array.isArray(left) || !Array.isArray(right) || left.length !== right.length) return false;
    return left.every((value, index) => answerEqual(value, right[index]));
  }
  const leftAnswer = left as QuestionnaireAnswer | undefined;
  const rightAnswer = right as QuestionnaireAnswer | undefined;
  if (isCustomAnswer(leftAnswer) || isCustomAnswer(rightAnswer)) {
    return isCustomAnswer(leftAnswer) && isCustomAnswer(rightAnswer) && leftAnswer.id === rightAnswer.id && leftAnswer.value === rightAnswer.value;
  }
  return left === right;
}

function answersEqual(questions: readonly QuestionDefinition[], left: QuestionnaireAnswers, right: QuestionnaireAnswers) {
  return questions.every((question) => hasOwn(left, question.id) === hasOwn(right, question.id)
    && answerEqual(ownValue(left, question.id), ownValue(right, question.id)));
}

function questionsSignature(questions: readonly QuestionDefinition[]) {
  return JSON.stringify(questions.map((question) => ({
    id: question.id,
    title: question.title,
    description: question.description,
    required: question.required,
    kind: question.kind,
    options: question.options?.map((option) => ({ value: option.value, label: option.label, description: option.description, disabled: option.disabled })),
    placeholder: question.placeholder,
    maxLength: question.maxLength,
    minSelections: question.minSelections,
    maxSelections: question.maxSelections,
    custom: question.custom,
  })));
}

function schemaError(questions: readonly QuestionDefinition[]): SchemaResult {
  const ids = new Set<string>();
  for (const question of questions) {
    if (!question.id || ids.has(question.id)) return { error: "Question ids must be unique." };
    ids.add(question.id);
    if (!question.title || !question.kind) return { error: "Each question needs a title and kind." };
    if (question.kind !== "single" && question.kind !== "multiple" && question.kind !== "text") return { error: `Question “${question.title}” has an unsupported kind.` };
    if (question.kind === "text") {
      if (question.options?.length) return { error: `Text question “${question.title}” cannot define options.` };
      if (question.custom) return { error: `Custom choice answers belong only to single- and multiple-choice questions.` };
      if (question.minSelections !== undefined || question.maxSelections !== undefined) {
        return { error: `Selection limits belong only to multiple-choice questions.` };
      }
      if (question.maxLength !== undefined && (!Number.isInteger(question.maxLength) || question.maxLength < 0 || question.required && question.maxLength === 0)) {
        return { error: `The maximum length for “${question.title}” is invalid.` };
      }
      continue;
    }
    const customMaxLength = customDefinition(question)?.maxLength;
    if (customMaxLength !== undefined && (!Number.isInteger(customMaxLength) || customMaxLength < 0)) {
      return { error: `The custom answer length for “${question.title}” is invalid.` };
    }
    if (!question.options?.length) return { error: `Question “${question.title}” needs at least one option.` };
    const optionValues = new Set<string>();
    for (const option of question.options) {
      if (!option.value || optionValues.has(option.value)) return { error: `Option values for “${question.title}” must be unique.` };
      optionValues.add(option.value);
    }
    if (question.required && question.options.every((option) => option.disabled)) return { error: `Question “${question.title}” has no selectable options.` };
    if (question.kind === "single" && (question.minSelections !== undefined || question.maxSelections !== undefined)) {
      return { error: `Selection limits belong only to multiple-choice questions.` };
    }
    const enabledCount = question.options.filter((option) => !option.disabled).length;
    if (question.maxSelections === 0 || question.minSelections !== undefined && question.minSelections > enabledCount) {
      return { error: `Selection limits for “${question.title}” are impossible.` };
    }
    const min = question.minSelections ?? 0;
    const max = question.maxSelections ?? question.options.length;
    if (!Number.isInteger(min) || !Number.isInteger(max) || min < 0 || max < 0 || min > max || max > question.options.length) {
      return { error: `Selection limits for “${question.title}” are impossible.` };
    }
  }
  return {};
}

function optionValues(question: QuestionDefinition) {
  return new Set((question.options ?? []).map((option) => option.value));
}

function questionError(question: QuestionDefinition, raw: QuestionnaireAnswer | readonly QuestionnaireAnswer[] | undefined, skipped: boolean) {
  if (skipped && !question.required) return undefined;
  const validOptions = optionValues(question);
  if (question.kind === "text") {
    const value = typeof raw === "string" ? raw : "";
    if (question.required && !value.trim()) return "Enter an answer.";
    if (question.maxLength !== undefined && value.length > question.maxLength) return `Use ${question.maxLength} characters or fewer.`;
    return undefined;
  }
  if (question.kind === "single") {
    if (isCustomAnswer(raw)) {
      if (!customEnabled(question)) return "Choose a valid option.";
      const maxLength = customDefinition(question)?.maxLength;
      if (question.required && !raw.value.trim()) return "Enter an answer.";
      if (maxLength !== undefined && raw.value.length > maxLength) return `Use ${maxLength} characters or fewer.`;
      return undefined;
    }
    if (typeof raw !== "string" || !raw) return question.required ? "Choose an option." : undefined;
    if (!validOptions.has(raw)) return "Choose a valid option.";
    if (question.options?.some((option) => option.value === raw && option.disabled)) return "Choose an available option.";
    return undefined;
  }
  const values = Array.isArray(raw) ? raw : [];
  const customValues = values.filter(isCustomAnswer);
  if (customValues.length > 1) return "Choose each option once.";
  if (customValues.length && !customEnabled(question)) return "Choose valid options.";
  const maxLength = customDefinition(question)?.maxLength;
  if (customValues.some((value) => question.required && !value.value.trim())) return "Enter an answer.";
  if (maxLength !== undefined && customValues.some((value) => value.value.length > maxLength)) return `Use ${maxLength} characters or fewer.`;
  const knownValues = values.filter((value): value is string => typeof value === "string");
  if (knownValues.some((value) => !validOptions.has(value))) return "Choose valid options.";
  if (new Set(knownValues).size !== knownValues.length) return "Choose each option once.";
  if (knownValues.some((value) => question.options?.some((option) => option.value === value && option.disabled))) return "Choose available options.";
  const min = Math.max(question.minSelections ?? 0, question.required ? 1 : 0);
  const max = question.maxSelections ?? question.options?.length ?? 0;
  if (values.length < min) return `Choose at least ${min} option${min === 1 ? "" : "s"}.`;
  if (values.length > max) return `Choose no more than ${max} option${max === 1 ? "" : "s"}.`;
  return undefined;
}

function validationFor(questions: readonly QuestionDefinition[], answers: QuestionnaireAnswers, skipped: ReadonlySet<string>, only?: QuestionDefinition) {
  const result: Record<string, string> = {};
  for (const question of only ? [only] : questions) {
    const message = questionError(question, ownValue(answers, question.id), skipped.has(question.id));
    if (message) setOwn(result, question.id, message);
  }
  return result;
}

function displayAnswer(question: QuestionDefinition, value: QuestionnaireAnswer | readonly QuestionnaireAnswer[] | undefined) {
  if (question.kind === "text") return typeof value === "string" && value ? value : "No answer";
  const values = asAnswerArray(value);
  const labels = new Map((question.options ?? []).map((option) => [option.value, option.label]));
  const result = values.map((item) => isCustomAnswer(item) ? item.value : labels.get(item) ?? item);
  return result.length ? result.join(", ") : "No answer";
}

function progressCount(
  questions: readonly QuestionDefinition[],
  answers: QuestionnaireAnswers,
  skipped: ReadonlySet<string>,
  acknowledged = false,
) {
  return questions.reduce((count, question) => {
    if (skipped.has(question.id)) return question.required ? count : count + 1;
    if (!hasOwn(answers, question.id)) return count;
    const value = ownValue<QuestionnaireAnswer | readonly QuestionnaireAnswer[]>(answers, question.id);
    if (questionError(question, value, false)) return count;
    if (question.kind === "text" && typeof value === "string" && !acknowledged && !value.trim()) return count;
    if (question.kind === "multiple" && Array.isArray(value) && !acknowledged && value.length === 0) return count;
    return count + 1;
  }, 0);
}

export const QuestionnaireProgress = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  function QuestionnaireProgress({ className, ...props }, ref) {
    const context = useQuestionnaire();
    return (
      <div {...props} ref={ref} className={["ui-questionnaire__progress", className].filter(Boolean).join(" ")} aria-label={`Question ${Math.min(context.currentIndex + 1, context.total)} of ${context.total}`}>
        {context.total ? `${Math.min(context.currentIndex + 1, context.total)}/${context.total}` : "0/0"}
      </div>
    );
  },
);

export interface QuestionnaireItemProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  id: string;
  children?: React.ReactNode | ((question: QuestionDefinition) => React.ReactNode);
}

export const QuestionnaireItem = React.forwardRef<HTMLDivElement, QuestionnaireItemProps>(function QuestionnaireItem(
  { id, children, className, ...props },
  ref,
) {
  const context = useQuestionnaire();
  const question = context.currentQuestion?.id === id ? context.currentQuestion : undefined;
  if (!question) return null;
  return (
    <div {...props} ref={ref} className={["ui-questionnaire__item", className].filter(Boolean).join(" ")}>
      {typeof children === "function" ? children(question) : children ?? context.renderQuestion(question)}
    </div>
  );
});

export const QuestionnaireActions = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(function QuestionnaireActions(
  { className, ...props },
  ref,
) {
  const context = useQuestionnaire();
  const current = context.currentQuestion;
  if (!current || context.terminal) return null;
  const last = context.currentIndex === context.total - 1;
  return (
    <div aria-label="Question navigation" {...props} ref={ref} className={["ui-questionnaire__actions", className].filter(Boolean).join(" ")}>
      <div className="ui-questionnaire__back">
        {context.onCancel ? <IconButton type="button" variant="ghost" shape="circle" size="icon" aria-label="Close questionnaire" icon={<X aria-hidden="true" />} onClick={context.onCancel} /> : null}
        <IconButton type="button" variant="ghost" shape="circle" size="icon" aria-label="Go back" icon={<ArrowLeft aria-hidden="true" />} onClick={context.goBack} disabled={context.currentIndex === 0 || context.busy} />
        <QuestionnaireProgress />
        {!current.required ? <Button type="button" variant="ghost" onClick={context.toggleSkip} disabled={context.busy}>Skip</Button> : null}
      </div>
      {last ? (
        <IconButton key="submit" type="submit" variant="solid" shape="circle" size="icon" aria-label="Submit answers" icon={<ArrowRight aria-hidden="true" />} disabled={context.busy} loading={context.busy} />
      ) : (
        <IconButton key="next" type="button" variant="solid" shape="circle" size="icon" aria-label="Next question" icon={<ArrowRight aria-hidden="true" />} onClick={(event) => { event.preventDefault(); context.goNext(); }} disabled={context.busy} />
      )}
    </div>
  );
});

export const Questionnaire = React.forwardRef<HTMLFormElement, QuestionnaireProps>(function Questionnaire(
  {
    appearance = "standalone",
    questions,
    value,
    defaultValue,
    onValueChange,
    onSubmit,
    onCancel,
    status,
    response,
    error,
    label = "Questionnaire",
    disabled = false,
    children,
    className,
    onReset,
    ...props
  },
  ref,
) {
  const schema = React.useMemo(() => schemaError(questions), [questions]);
  const controlled = value !== undefined;
  const [uncontrolledAnswers, setUncontrolledAnswers] = React.useState<QuestionnaireAnswers>(() => normalizeAnswers(questions, defaultValue));
  const [customDrafts, setCustomDrafts] = React.useState<Record<string, string>>(() => {
    const seed = normalizeAnswers(questions, defaultValue ?? value);
    const init: Record<string, string> = {};
    for (const question of questions) {
      const raw = ownValue<QuestionnaireAnswer | readonly QuestionnaireAnswer[]>(seed, question.id);
      const custom = question.kind === "multiple" && Array.isArray(raw) ? raw.find(isCustomAnswer) : isCustomAnswer(raw) ? raw : undefined;
      if (custom) init[question.id] = custom.value;
    }
    return init;
  });
  const [skipped, setSkipped] = React.useState<ReadonlySet<string>>(new Set());
  const [currentIndex, setCurrentIndex] = React.useState(0);
  const [validation, setValidation] = React.useState<ValidationErrors>({});
  const [formError, setFormError] = React.useState<string | undefined>();
  const [submitting, setSubmitting] = React.useState(false);
  const [localStatus, setLocalStatus] = React.useState<QuestionnaireStatus>("editing");
  const [localResponse, setLocalResponse] = React.useState<QuestionnaireResponse | undefined>();
  const [waiting, setWaiting] = React.useState(false);
  const token = React.useRef(0);
  const submissionLock = React.useRef(false);
  const mounted = React.useRef(true);
  const activeQuestionId = React.useRef<string | undefined>(questions[0]?.id);
  const instanceId = React.useId().replace(/:/g, "");
  const questionRefs = React.useRef<Record<string, HTMLElement | null>>(Object.create(null));
  const previousQuestions = React.useRef(questions);
  const previousQuestionSignature = React.useRef(questionsSignature(questions));
  const droppedKinds = React.useRef<Set<string>>(new Set());
  const previousControlled = React.useRef(controlled);
  const previousControlledAnswers = React.useRef(normalizeAnswers(questions, value));
  const currentQuestionSignature = questionsSignature(questions);
  const previousControlledQuestionSignature = React.useRef(currentQuestionSignature);
  const answerInput = controlled ? value : uncontrolledAnswers;
  const answers = reconcileAnswers(questions, answerInput, previousQuestions.current, droppedKinds.current);
  const controlledStatus = status !== undefined;
  const currentQuestion = questions[currentIndex];
  const formStatus = controlledStatus ? status! : localStatus;
  const terminalStatus = formStatus === "submitted" || formStatus === "cancelled" || formStatus === "expired";
  const externallySubmitting = status === "submitting";
  const busy = disabled || submitting || externallySubmitting || waiting;
  const terminal = disabled || terminalStatus;
  const effectiveResponse = response ?? (!controlledStatus && formStatus === "submitted" ? localResponse : undefined);
  const isSubmitted = formStatus === "submitted";
  const readOnlyResponse = isSubmitted ? effectiveResponse : undefined;

  React.useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      token.current += 1;
      submissionLock.current = false;
    };
  }, []);

  React.useEffect(() => {
    if (previousQuestionSignature.current === currentQuestionSignature) return;
    const prior = previousQuestions.current;
    const changedKinds = new Set<string>();
    for (const question of questions) {
      if (prior.find((candidate) => candidate.id === question.id)?.kind !== undefined
        && prior.find((candidate) => candidate.id === question.id)?.kind !== question.kind) changedKinds.add(question.id);
    }
    droppedKinds.current = changedKinds;
    token.current += 1;
    submissionLock.current = false;
    setSubmitting(false);
    setWaiting(false);
    setFormError(undefined);
    const next = reconcileAnswers(questions, controlled ? value : uncontrolledAnswers, prior, droppedKinds.current);
    if (!controlled) setUncontrolledAnswers(next);
    setSkipped((current) => new Set([...current].filter((id) => questions.some((question) => question.id === id))));
    setCurrentIndex((index) => {
      const stableIndex = activeQuestionId.current ? questions.findIndex((question) => question.id === activeQuestionId.current) : -1;
      const nextIndex = stableIndex >= 0 ? stableIndex : Math.min(Math.max(index, 0), Math.max(questions.length - 1, 0));
      activeQuestionId.current = questions[nextIndex]?.id;
      return nextIndex;
    });
    setValidation({});
    previousQuestions.current = questions;
    previousQuestionSignature.current = currentQuestionSignature;
  }, [controlled, currentQuestionSignature, questions, uncontrolledAnswers, value]);

  React.useEffect(() => {
    const nextAnswers = normalizeAnswers(questions, value);
    const questionChanged = previousControlledQuestionSignature.current !== currentQuestionSignature;
    const changed = previousControlled.current !== controlled
      || previousControlled.current && !answersEqual(questions, previousControlledAnswers.current, nextAnswers);
    if (changed) {
      token.current += 1;
      submissionLock.current = false;
      setSubmitting(false);
      setWaiting(false);
      setFormError(undefined);
      setValidation({});
      if (!questionChanged) droppedKinds.current.clear();
    }
    previousControlled.current = controlled;
    previousControlledAnswers.current = nextAnswers;
    previousControlledQuestionSignature.current = currentQuestionSignature;
  }, [controlled, currentQuestionSignature, questions, value]);

  React.useEffect(() => {
    if (error) {
      token.current += 1;
      submissionLock.current = false;
      setSubmitting(false);
      setWaiting(false);
      setFormError(undefined);
      if (controlledStatus) setLocalStatus("editing");
    }
  }, [controlledStatus, error]);

  React.useEffect(() => {
    if (status === "submitted" || status === "cancelled" || status === "expired" || disabled) {
      token.current += 1;
      submissionLock.current = false;
      setSubmitting(false);
      setWaiting(false);
    }
    if (status === "editing") {
      token.current += 1;
      submissionLock.current = false;
      setWaiting(false);
      setSubmitting(false);
      setLocalStatus("editing");
    }
  }, [disabled, status]);

  const emitAnswers = React.useCallback((next: QuestionnaireAnswers) => {
    if (!controlled) setUncontrolledAnswers(next);
    onValueChange?.(next);
  }, [controlled, onValueChange]);

  const updateAnswer = React.useCallback((id: string, nextValue: QuestionnaireAnswer | readonly QuestionnaireAnswer[]) => {
    if (busy || terminal) return;
    droppedKinds.current.delete(id);
    const next: Record<string, QuestionnaireAnswer | readonly QuestionnaireAnswer[]> = { ...answers };
    setOwn(next, id, Array.isArray(nextValue) ? [...nextValue] : nextValue);
    const nextSkipped = new Set(skipped);
    nextSkipped.delete(id);
    setSkipped(nextSkipped);
    setValidation((current) => {
      const copy: Record<string, string> = { ...current };
      delete copy[id];
      return copy;
    });
    setFormError(undefined);
    emitAnswers(next);
  }, [answers, busy, emitAnswers, skipped, terminal]);

  const updateCustomAnswer = React.useCallback((question: QuestionDefinition, value: string) => {
    if (busy || terminal) return;
    if (value) {
      setCustomDrafts((current) => (current[question.id] === value ? current : { ...current, [question.id]: value }));
    } else {
      setCustomDrafts((current) => {
        if (!(question.id in current)) return current;
        const next = { ...current };
        delete next[question.id];
        return next;
      });
    }
    const current = ownValue<QuestionnaireAnswer | readonly QuestionnaireAnswer[]>(answers, question.id);
    if (question.kind === "multiple") {
      const known = asAnswerArray(current).filter((item) => !isCustomAnswer(item));
      updateAnswer(question.id, value ? [...known, createCustomAnswer(question, value)] : known);
      return;
    }
    if (value) updateAnswer(question.id, createCustomAnswer(question, value));
    else {
      const next: Record<string, QuestionnaireAnswer | readonly QuestionnaireAnswer[]> = { ...answers };
      delete next[question.id];
      emitAnswers(next);
      setValidation((currentErrors) => { const copy = { ...currentErrors }; delete copy[question.id]; return copy; });
    }
  }, [answers, busy, emitAnswers, terminal, updateAnswer]);

  const clearCustomAnswer = React.useCallback((question: QuestionDefinition) => {
    if (busy || terminal) return;
    setCustomDrafts((current) => {
      if (!(question.id in current)) return current;
      const next = { ...current };
      delete next[question.id];
      return next;
    });
    const current = ownValue<QuestionnaireAnswer | readonly QuestionnaireAnswer[]>(answers, question.id);
    if (question.kind === "multiple") {
      const known = asAnswerArray(current).filter((item) => !isCustomAnswer(item));
      updateAnswer(question.id, known);
    } else if (isCustomAnswer(current)) {
      const next: Record<string, QuestionnaireAnswer | readonly QuestionnaireAnswer[]> = { ...answers };
      delete next[question.id];
      emitAnswers(next);
      setValidation((currentErrors) => { const copy = { ...currentErrors }; delete copy[question.id]; return copy; });
    }
    window.requestAnimationFrame(() => {
      questionRefs.current[question.id]?.querySelector<HTMLInputElement>("[data-question-custom]")?.focus();
    });
  }, [answers, busy, emitAnswers, terminal, updateAnswer]);

  const focusCustomInput = React.useCallback((id: string) => {
    window.requestAnimationFrame(() => {
      questionRefs.current[id]?.querySelector<HTMLInputElement | HTMLTextAreaElement>("[data-question-custom]")?.focus();
    });
  }, []);

  const handleKeyDown = React.useCallback((event: React.KeyboardEvent<HTMLFormElement>) => {
    if (busy || terminal || event.defaultPrevented || event.nativeEvent.isComposing || event.repeat || event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) return;
    if (!/^[1-9]$/.test(event.key) || !currentQuestion?.options?.length) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest("input, textarea, select, [contenteditable='true']")) return;
    const optionIndex = Number(event.key) - 1;
    const option = currentQuestion.options[optionIndex];
    if (!option && customEnabled(currentQuestion) && optionIndex === currentQuestion.options.length) {
      const customInput = questionRefs.current[currentQuestion.id]?.querySelector<HTMLInputElement | HTMLTextAreaElement>("[data-question-custom]");
      customInput?.focus();
      event.preventDefault();
      return;
    }
    if (!option || option.disabled) return;
    event.preventDefault();
    if (currentQuestion.kind === "multiple") {
      const selected = ownValue<QuestionnaireAnswer | readonly QuestionnaireAnswer[]>(answers, currentQuestion.id);
      const values = Array.isArray(selected) ? [...selected] : [];
      const index = values.findIndex((value) => value === option.value);
      if (index >= 0) values.splice(index, 1);
      else values.push(option.value);
      updateAnswer(currentQuestion.id, values);
    } else if (currentQuestion.kind === "single") {
      updateAnswer(currentQuestion.id, option.value);
    }
  }, [answers, busy, currentQuestion, terminal, updateAnswer]);

  const focusQuestion = React.useCallback((id: string, heading = false) => {
    window.requestAnimationFrame(() => {
      const node = questionRefs.current[id];
      const control = node?.querySelector<HTMLElement>("[role='radio'], [role='checkbox'], textarea, input");
      const title = node?.querySelector<HTMLElement>("[data-question-heading]");
      const target = heading ? title ?? control : control ?? title;
      target?.focus();
    });
  }, []);

  const setValidationAndFocus = React.useCallback((next: ValidationErrors) => {
    setValidation(next);
    const first = Object.keys(next)[0];
    if (first) focusQuestion(first);
  }, [focusQuestion]);

  const goBack = React.useCallback(() => {
    if (busy || currentIndex <= 0) return;
    activeQuestionId.current = questions[currentIndex - 1]?.id;
    setCurrentIndex((index) => index - 1);
    setValidation({});
    focusQuestion(questions[currentIndex - 1]?.id, true);
  }, [busy, currentIndex, focusQuestion, questions]);

  const goNext = React.useCallback(() => {
    if (busy || !currentQuestion) return;
    const nextErrors = validationFor(questions, answers, skipped, currentQuestion);
    if (Object.keys(nextErrors).length) {
      setValidationAndFocus(nextErrors);
      return;
    }
    if (currentIndex < questions.length - 1) {
      activeQuestionId.current = questions[currentIndex + 1]?.id;
      setCurrentIndex((index) => index + 1);
      setValidation({});
      focusQuestion(questions[currentIndex + 1]?.id, true);
    }
  }, [answers, busy, currentIndex, currentQuestion, focusQuestion, questions, setValidationAndFocus, skipped]);

  const submit = React.useCallback((answerOverride?: QuestionnaireAnswers, skippedOverride?: ReadonlySet<string>) => {
    if (busy || submissionLock.current || terminal || schema.error || !questions.length) return;
    const submitAnswers = answerOverride ?? answers;
    const submitSkipped = skippedOverride ?? skipped;
    const nextErrors = validationFor(questions, submitAnswers, submitSkipped);
    if (Object.keys(nextErrors).length) {
      const firstIndex = questions.findIndex((question) => ownValue<string>(nextErrors, question.id));
      if (firstIndex >= 0) {
        activeQuestionId.current = questions[firstIndex]?.id;
        setCurrentIndex(firstIndex);
      }
      setValidationAndFocus(nextErrors);
      return;
    }
    const nextResponse: QuestionnaireResponse = {
      answers: normalizeAnswers(questions, submitAnswers),
      skipped: questions.map((question) => question.id).filter((id) => submitSkipped.has(id)),
    };
    const requestToken = ++token.current;
    submissionLock.current = true;
    setSubmitting(true);
    setValidation({});
    setFormError(undefined);
    let result: void | Promise<void>;
    try {
      result = onSubmit(nextResponse);
    } catch (reason) {
      result = Promise.reject(reason);
    }
    Promise.resolve(result).then(() => {
      if (!mounted.current || requestToken !== token.current) return;
      setSubmitting(false);
      if (controlledStatus) {
        setWaiting(true);
      } else {
        setLocalResponse(nextResponse);
        setLocalStatus("submitted");
      }
    }, (reason: unknown) => {
      if (!mounted.current || requestToken !== token.current) return;
      submissionLock.current = false;
      setSubmitting(false);
      setFormError(reason instanceof Error ? reason.message : "The response could not be sent.");
    });
  }, [answers, busy, controlledStatus, onSubmit, questions, schema.error, setValidationAndFocus, skipped, terminal]);

  const toggleSkip = React.useCallback(() => {
    if (busy || terminal || !currentQuestion || currentQuestion.required) return;
    const nextSkipped = new Set(skipped);
    nextSkipped.add(currentQuestion.id);
    setSkipped(nextSkipped);
    const next: Record<string, QuestionnaireAnswer | readonly QuestionnaireAnswer[]> = { ...answers };
    delete next[currentQuestion.id];
    emitAnswers(next);
    setValidation({});
    setFormError(undefined);
    if (currentIndex < questions.length - 1) {
      activeQuestionId.current = questions[currentIndex + 1]?.id;
      setCurrentIndex((index) => index + 1);
      focusQuestion(questions[currentIndex + 1]?.id, true);
    } else {
      submit(next, nextSkipped);
    }
  }, [answers, busy, currentIndex, currentQuestion, emitAnswers, focusQuestion, questions, skipped, submit, terminal]);

  const handleReset = React.useCallback((event: React.FormEvent<HTMLFormElement>) => {
    onReset?.(event);
    if (event.defaultPrevented) return;
    event.preventDefault();
    token.current += 1;
    submissionLock.current = false;
    setSubmitting(false);
    setWaiting(false);
    setValidation({});
    setFormError(undefined);
    setLocalResponse(undefined);
    droppedKinds.current.clear();
    setCustomDrafts(() => {
      const seed = normalizeAnswers(questions, defaultValue);
      const init: Record<string, string> = {};
      for (const question of questions) {
        const raw = ownValue<QuestionnaireAnswer | readonly QuestionnaireAnswer[]>(seed, question.id);
        const custom = question.kind === "multiple" && Array.isArray(raw) ? raw.find(isCustomAnswer) : isCustomAnswer(raw) ? raw : undefined;
        if (custom) init[question.id] = custom.value;
      }
      return init;
    });
    if (!controlled) setUncontrolledAnswers(normalizeAnswers(questions, defaultValue));
    else onValueChange?.(normalizeAnswers(questions, defaultValue));
    setSkipped(new Set());
    activeQuestionId.current = questions[0]?.id;
    setCurrentIndex(0);
    if (!controlledStatus) setLocalStatus("editing");
  }, [controlled, controlledStatus, defaultValue, onReset, onValueChange, questions]);

  const renderQuestion = React.useCallback((question: QuestionDefinition, region: "all" | "prompt" | "response" = "all") => {
    const errorMessage = ownValue<string>(validation, question.id);
    const questionDomId = `${instanceId}-${encodeURIComponent(question.id)}`;
    const describedBy = [question.description ? `${questionDomId}-description` : "", errorMessage ? `${questionDomId}-error` : ""].filter(Boolean).join(" ") || undefined;
    const questionProps = {
      "data-question-id": question.id,
      ref: region === "all" ? (node: HTMLElement | null) => { questionRefs.current[question.id] = node; } : undefined,
    };
    if (question.kind === "single" || question.kind === "multiple") {
      const legend = <><Fieldset.Legend data-question-heading tabIndex={-1}>{question.title}</Fieldset.Legend>{question.description ? <p id={`${questionDomId}-description`} className="ui-questionnaire__description">{question.description}</p> : null}</>;
      const selectedValue = ownValue<QuestionnaireAnswer | readonly QuestionnaireAnswer[]>(answers, question.id);
      const selectedList = Array.isArray(selectedValue) ? selectedValue : [];
      const answerCustomValue = question.kind === "single"
        ? (isCustomAnswer(selectedValue) ? selectedValue.value : undefined)
        : selectedList.find(isCustomAnswer)?.value;
      const customDraft = customDrafts[question.id];
      const displayCustom = answerCustomValue ?? customDraft ?? "";
      const customId = customAnswerId(question);
      const customIndex = question.options?.length ?? 0;
      const customDisabled = busy || terminal;
      const selectSingle = (next: string) => {
        if (next === customId) {
          if (displayCustom) updateAnswer(question.id, createCustomAnswer(question, displayCustom));
          else focusCustomInput(question.id);
          return;
        }
        updateAnswer(question.id, next);
      };
      const selectMultiple = (next: string[]) => {
        const customChecked = next.includes(customId);
        const knownNext = next.filter((item) => item !== customId);
        const draftValue = customDrafts[question.id] ?? answerCustomValue ?? "";
        if (customChecked) {
          if (draftValue) updateAnswer(question.id, [...knownNext, createCustomAnswer(question, draftValue)]);
          else {
            updateAnswer(question.id, knownNext);
            focusCustomInput(question.id);
          }
          return;
        }
        updateAnswer(question.id, knownNext);
      };
      const choices = question.kind === "single" ? (
        <RadioGroup
            aria-label={question.title}
            aria-describedby={describedBy}
            aria-required={question.required || undefined}
            aria-invalid={errorMessage ? true : undefined}
            data-question-control="true"
            disabled={busy || terminal}
            value={typeof selectedValue === "string" ? selectedValue : isCustomAnswer(selectedValue) ? customId : ""}
            onValueChange={selectSingle}
          >
            <RadioGroup.Rows inset={0}>{question.options?.map((option, index) => <ChoiceRadio key={option.value} option={option} index={index} />)}{region === "all" && customEnabled(question) ? <CustomSingleOption question={question} value={displayCustom} index={customIndex} disabled={customDisabled} onChange={(next) => updateCustomAnswer(question, next)} onClear={() => clearCustomAnswer(question)} /> : null}</RadioGroup.Rows>
          </RadioGroup>
      ) : null;
      const selected = selectedList;
      const knownStrings = selected.filter((item): item is string => typeof item === "string");
      const hasCustomSelected = selected.some(isCustomAnswer);
      const multipleChoices = (
        <CheckboxGroup
            aria-label={question.title}
            aria-describedby={describedBy}
            aria-required={question.required || undefined}
            aria-invalid={errorMessage ? true : undefined}
            data-question-control="true"
            disabled={busy || terminal}
            value={[...knownStrings, ...(hasCustomSelected ? [customId] : [])]}
            onValueChange={(next) => selectMultiple(next as string[])}
          >
            <CheckboxGroup.Rows inset={0}>{question.options?.map((option, index) => <ChoiceCheckbox key={option.value} option={option} index={index} />)}{region === "all" && customEnabled(question) ? <CustomMultipleOption question={question} value={displayCustom} index={customIndex} disabled={customDisabled} onChange={(next) => updateCustomAnswer(question, next)} onClear={() => clearCustomAnswer(question)} /> : null}</CheckboxGroup.Rows>
          </CheckboxGroup>
      );
      const optionControls = question.kind === "single" ? choices : multipleChoices;
      if (region === "response") return <>{customEnabled(question) ? <CustomChoiceRow question={question} value={displayCustom} index={customIndex} disabled={customDisabled} onChange={(next) => updateCustomAnswer(question, next)} onClear={() => clearCustomAnswer(question)} /> : null}{errorMessage ? <Field.Error match id={`${questionDomId}-error`}>{errorMessage}</Field.Error> : null}</>;
      const content = (
        <Fieldset.Root {...questionProps} className="ui-questionnaire__fieldset" disabled={busy || terminal}>
          {legend}
          {optionControls}
          {region === "all" && errorMessage ? <Field.Error match id={`${questionDomId}-error`}>{errorMessage}</Field.Error> : null}
        </Fieldset.Root>
      );
      return region === "all" ? <Field.Root invalid={Boolean(errorMessage)} disabled={busy || terminal}>{content}</Field.Root> : content;
    }
    const answerValue = ownValue<QuestionnaireAnswer | readonly QuestionnaireAnswer[]>(answers, question.id);
    const value = typeof answerValue === "string" ? answerValue : "";
    const useTextarea = (question.maxLength ?? 0) > 160;
    const controlId = `${questionDomId}-control`;
    if (region === "prompt") return <div data-question-id={question.id}><Field.Label htmlFor={controlId} data-question-heading tabIndex={-1}>{question.title}</Field.Label>{question.description ? <Field.Description id={`${questionDomId}-description`}>{question.description}</Field.Description> : null}</div>;
    if (region === "response") return <>{useTextarea ? <Field.Control render={<Textarea id={controlId} variant="ghost" data-question-control="true" disabled={busy || terminal} aria-required={question.required || undefined} aria-describedby={describedBy} aria-invalid={errorMessage ? true : undefined} value={value} onChange={(event) => updateAnswer(question.id, event.target.value)} placeholder={question.placeholder} maxLength={question.maxLength} />} /> : <Field.Control render={<Input id={controlId} variant="ghost" data-question-control="true" disabled={busy || terminal} aria-required={question.required || undefined} aria-describedby={describedBy} aria-invalid={errorMessage ? true : undefined} value={value} onChange={(event) => updateAnswer(question.id, event.target.value)} placeholder={question.placeholder} maxLength={question.maxLength} />} />}{errorMessage ? <Field.Error match id={`${questionDomId}-error`}>{errorMessage}</Field.Error> : null}</>;
    return (
      <Field.Root {...questionProps} className="ui-questionnaire__field" invalid={Boolean(errorMessage)} disabled={busy || terminal}>
        <Field.Label data-question-heading tabIndex={-1}>{question.title}</Field.Label>
        {question.description ? <Field.Description id={`${questionDomId}-description`}>{question.description}</Field.Description> : null}
        {useTextarea ? <Field.Control render={<Textarea id={controlId} variant="ghost" data-question-control="true" disabled={busy || terminal} aria-required={question.required || undefined} aria-describedby={describedBy} aria-invalid={errorMessage ? true : undefined} value={value} onChange={(event) => updateAnswer(question.id, event.target.value)} placeholder={question.placeholder} maxLength={question.maxLength} />} /> : <Field.Control render={<Input id={controlId} variant="ghost" data-question-control="true" disabled={busy || terminal} aria-required={question.required || undefined} aria-describedby={describedBy} aria-invalid={errorMessage ? true : undefined} value={value} onChange={(event) => updateAnswer(question.id, event.target.value)} placeholder={question.placeholder} maxLength={question.maxLength} />} />}
        {errorMessage ? <Field.Error match id={`${questionDomId}-error`}>{errorMessage}</Field.Error> : null}
      </Field.Root>
    );
  }, [answers, busy, clearCustomAnswer, customDrafts, focusCustomInput, instanceId, terminal, updateAnswer, updateCustomAnswer, validation]);

  const context = React.useMemo<QuestionnaireContextValue>(() => ({
    questions,
    currentQuestion,
    currentIndex,
    total: questions.length,
    completed: isSubmitted && effectiveResponse
      ? progressCount(questions, normalizeAnswers(questions, effectiveResponse.answers), new Set(effectiveResponse.skipped), true)
      : progressCount(questions, answers, skipped),
    answers,
    skipped,
    errors: validation,
    busy,
    terminal,
    waiting,
    updateAnswer,
    toggleSkip,
    goBack,
    goNext,
    submit,
    onCancel,
    renderQuestion,
    firstQuestionRef: (id, node) => { questionRefs.current[id] = node; },
  }), [answers, busy, currentIndex, currentQuestion, effectiveResponse, goBack, goNext, isSubmitted, onCancel, questions, renderQuestion, skipped, submit, terminal, toggleSkip, updateAnswer, validation, waiting]);

  const currentError = currentQuestion ? ownValue<string>(validation, currentQuestion.id) : undefined;

  return (
    <QuestionnaireContext.Provider value={context}>
      <form
        {...props}
        ref={ref}
        aria-label={label}
        aria-busy={busy || undefined}
        className={["ui-questionnaire", className].filter(Boolean).join(" ")}
        data-appearance={appearance}
        data-status={formStatus}
        onSubmit={(event) => { event.preventDefault(); submit(); }}
        onKeyDown={handleKeyDown}
        onReset={handleReset}
      >
        {schema.error ? <div className="ui-questionnaire__configuration" role="alert">{schema.error}</div> : null}
        {!schema.error && !questions.length ? <p className="ui-questionnaire__empty">No questions. <QuestionnaireProgress /></p> : null}
        {!schema.error && appearance === "composer" && (terminalStatus || currentQuestion || children) ? (
          <div className="ui-questionnaire__composer-card" ref={(node) => { if (currentQuestion) questionRefs.current[currentQuestion.id] = node; }}>
            {children !== undefined ? (
              <LayerCard variant="basic" secondaryVisible={false} className="ui-questionnaire__composer-layer">
                <LayerCard.Primary className="ui-questionnaire__composer-primary ui-composer-surface">{children}</LayerCard.Primary>
              </LayerCard>
            ) : currentQuestion && !terminalStatus ? (
              <Field.Root className="ui-questionnaire__composer-field-root" invalid={Boolean(currentError)} disabled={busy || terminal}>
                <LayerCard variant="basic" className="ui-questionnaire__composer-layer">
                  <LayerCard.Secondary className="ui-questionnaire__composer-secondary">{renderQuestion(currentQuestion, "prompt")}</LayerCard.Secondary>
                  <LayerCard.Primary className="ui-questionnaire__composer-primary ui-composer-surface" data-invalid={currentError ? "true" : undefined}>
                    {renderQuestion(currentQuestion, "response")}
                    <QuestionnaireActions />
                  </LayerCard.Primary>
                </LayerCard>
              </Field.Root>
            ) : (
              <LayerCard variant="basic" secondaryVisible={false} className="ui-questionnaire__composer-layer">
                <LayerCard.Primary className="ui-questionnaire__composer-primary ui-composer-surface">
                  <QuestionnaireRecord
                    questions={questions}
                    response={response ?? readOnlyResponse ?? (formStatus === "submitted" ? undefined : { answers, skipped: [...skipped] })}
                    status={formStatus === "submitted" || formStatus === "cancelled" || formStatus === "expired" ? formStatus : "unavailable"}
                  />
                </LayerCard.Primary>
              </LayerCard>
            )}
          </div>
        ) : null}
        {!schema.error && appearance === "standalone" && (terminalStatus || currentQuestion || children) ? <div className="ui-questionnaire__card">
          {terminalStatus ? (
            <QuestionnaireRecord
              questions={questions}
              response={response ?? readOnlyResponse ?? (formStatus === "submitted" ? undefined : { answers, skipped: [...skipped] })}
              status={formStatus}
            />
          ) : children ?? (currentQuestion ? <QuestionnaireItem id={currentQuestion.id} /> : null)}
          {children === undefined && !terminalStatus && currentQuestion ? <QuestionnaireActions /> : null}
        </div> : null}
        {waiting ? <p className="ui-questionnaire__status" role="status">Waiting for confirmation.</p> : null}
        {status === "submitting" || submitting ? <p className="ui-questionnaire__status" role="status">Submitting…</p> : null}
        {error ? <p className="ui-questionnaire__error" role="alert">{error}</p> : null}
        {formError ? <p className="ui-questionnaire__error" role="alert">{formError}</p> : null}
      </form>
    </QuestionnaireContext.Provider>
  );
});

function ChoiceRadio({ option, index }: { option: QuestionOption; index: number }) {
  const labelId = React.useId();
  return (
    <Field.Item render={<RadioGroup.Row data-align="start" className="ui-questionnaire__choice-row" />}>
      <RadioGroup.Item aria-labelledby={labelId} aria-describedby={option.description ? `${labelId}-description` : undefined} value={option.value} disabled={option.disabled}>
        <RadioGroup.Indicator />
      </RadioGroup.Item>
      <span className="ui-questionnaire__choice-copy"><span className="ui-questionnaire__choice-label"><span id={labelId}>{option.label}</span>{option.description ? <small id={`${labelId}-description`}>{option.description}</small> : null}</span>{!option.disabled && index < 9 ? <Kbd aria-hidden="true">{index + 1}</Kbd> : null}</span>
    </Field.Item>
  );
}

function ChoiceCheckbox({ option, index }: { option: QuestionOption; index: number }) {
  const labelId = React.useId();
  return (
    <Field.Item render={<Checkbox.Row data-align="start" className="ui-questionnaire__choice-row" />}>
      <Checkbox.Root aria-labelledby={labelId} aria-describedby={option.description ? `${labelId}-description` : undefined} value={option.value} disabled={option.disabled}>
        <Checkbox.Indicator />
      </Checkbox.Root>
      <span className="ui-questionnaire__choice-copy"><span className="ui-questionnaire__choice-label"><span id={labelId}>{option.label}</span>{option.description ? <small id={`${labelId}-description`}>{option.description}</small> : null}</span>{!option.disabled && index < 9 ? <Kbd aria-hidden="true">{index + 1}</Kbd> : null}</span>
    </Field.Item>
  );
}

function CustomClearButton({ label, disabled, onClear }: { label: string; disabled: boolean; onClear: () => void }) {
  return (
    <IconButton
      type="button"
      variant="ghost"
      shape="square"
      size="icon-xs"
      aria-label={label}
      disabled={disabled}
      onClick={(event) => { event.preventDefault(); event.stopPropagation(); onClear(); }}
      onPointerDown={(event) => event.stopPropagation()}
      onMouseDown={(event) => event.stopPropagation()}
      icon={<X aria-hidden="true" />}
      className="ui-questionnaire__custom-clear"
    />
  );
}

function CustomSingleOption({
  question,
  value,
  index,
  disabled,
  onChange,
  onClear,
}: {
  question: QuestionDefinition;
  value: string;
  index: number;
  disabled: boolean;
  onChange: (value: string) => void;
  onClear: () => void;
}) {
  const custom = customDefinition(question);
  return (
    <Field.Item render={<RadioGroup.Row className="ui-questionnaire__choice-row ui-questionnaire__custom-row" data-filled={value ? "true" : undefined} />}>
      {value ? (
        <RadioGroup.Item value={customAnswerId(question)} disabled={disabled} aria-label={`${question.title} custom option`}>
          <RadioGroup.Indicator />
        </RadioGroup.Item>
      ) : (
        <span className="ui-questionnaire__custom-marker" aria-hidden="true" />
      )}
      <span className="ui-questionnaire__choice-copy"><span className="ui-questionnaire__choice-label ui-questionnaire__custom-input-wrap"><Input
        variant="ghost"
        data-question-custom="true"
        aria-label={`${question.title} custom answer`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={custom?.placeholder ?? "Type your answer…"}
        maxLength={custom?.maxLength}
        disabled={disabled}
      /></span>{value ? <CustomClearButton label={`Clear custom answer for ${question.title}`} disabled={disabled} onClear={onClear} /> : null}{index < 9 ? <Kbd aria-hidden="true">{index + 1}</Kbd> : null}</span>
    </Field.Item>
  );
}

function CustomMultipleOption({
  question,
  value,
  index,
  disabled,
  onChange,
  onClear,
}: {
  question: QuestionDefinition;
  value: string;
  index: number;
  disabled: boolean;
  onChange: (value: string) => void;
  onClear: () => void;
}) {
  const custom = customDefinition(question);
  return (
    <Field.Item render={<Checkbox.Row className="ui-questionnaire__choice-row ui-questionnaire__custom-row" data-filled={value ? "true" : undefined} />}>
      {value ? (
        <Checkbox.Root value={customAnswerId(question)} disabled={disabled} aria-label={`${question.title} custom option`}>
          <Checkbox.Indicator />
        </Checkbox.Root>
      ) : (
        <span className="ui-questionnaire__custom-marker ui-questionnaire__custom-marker--multiple" aria-hidden="true" />
      )}
      <span className="ui-questionnaire__choice-copy"><span className="ui-questionnaire__choice-label ui-questionnaire__custom-input-wrap"><Input
        variant="ghost"
        data-question-custom="true"
        aria-label={`${question.title} custom answer`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={custom?.placeholder ?? "Type your answer…"}
        maxLength={custom?.maxLength}
        disabled={disabled}
      /></span>{value ? <CustomClearButton label={`Clear custom answer for ${question.title}`} disabled={disabled} onClear={onClear} /> : null}{index < 9 ? <Kbd aria-hidden="true">{index + 1}</Kbd> : null}</span>
    </Field.Item>
  );
}

function CustomChoiceRow({
  question,
  value,
  index,
  disabled,
  onChange,
  onClear,
}: {
  question: QuestionDefinition;
  value: string;
  index: number;
  disabled: boolean;
  onChange: (value: string) => void;
  onClear?: () => void;
}) {
  const custom = customDefinition(question);
  return (
    <div className="ui-questionnaire__custom-row ui-questionnaire__custom-row--plain" data-filled={value ? "true" : undefined}>
      <label className="ui-questionnaire__custom-label">
        <span className={`ui-questionnaire__custom-marker${question.kind === "multiple" ? " ui-questionnaire__custom-marker--multiple" : ""}`} aria-hidden="true" />
        <Input
        variant="ghost"
        data-question-custom="true"
        aria-label={`${question.title} custom answer`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={custom?.placeholder ?? "Type your answer…"}
        maxLength={custom?.maxLength}
        disabled={disabled}
      />
      </label>
      {value && onClear ? <CustomClearButton label={`Clear custom answer for ${question.title}`} disabled={disabled} onClear={onClear} /> : null}
      {index < 9 ? <Kbd aria-hidden="true">{index + 1}</Kbd> : null}
    </div>
  );
}

export interface QuestionnaireRecordProps extends React.HTMLAttributes<HTMLFieldSetElement> {
  questions: readonly QuestionDefinition[];
  response?: QuestionnaireResponse;
  status: "submitted" | "cancelled" | "expired" | "unavailable";
}

export const QuestionnaireRecord = React.forwardRef<HTMLFieldSetElement, QuestionnaireRecordProps>(function QuestionnaireRecord({ questions, response, status, className, ...props }, ref) {
  const title = status === "submitted" ? "Submitted answers" : status === "cancelled" ? "Cancelled answers" : status === "expired" ? "Expired answers" : "Questions";
  const notes: { text: string; role?: "status" }[] = [
    status === "cancelled" ? { text: "This request was cancelled." } : null,
    status === "expired" ? { text: "This request expired." } : null,
    !response && status === "unavailable" ? { text: "Responses are unavailable for this request.", role: "status" } : null,
    !response && status !== "unavailable" ? { text: "Submitted response unavailable." } : null,
  ].filter((note): note is { text: string; role?: "status" } => note !== null);
  return (
    <Fieldset.Root {...props} ref={ref} className={["ui-questionnaire__record", className].filter(Boolean).join(" ")} data-status={status} aria-label={props["aria-label"] ?? title}>
      <Fieldset.Legend className="ui-questionnaire__record-title">{title}</Fieldset.Legend>
      {response || status === "unavailable" ? <dl>{questions.map((question) => <div key={question.id} className="ui-questionnaire__record-field"><dt>{question.title}</dt><dd>{response?.skipped.includes(question.id) ? "Skipped" : response ? displayAnswer(question, ownValue(response.answers, question.id)) : "No answer recorded."}</dd></div>)}</dl> : null}
      {notes.map((note) => <p key={note.text} role={note.role} className="ui-error ui-questionnaire__record-note"><OctagonAlert aria-hidden="true" />{note.text}</p>)}
    </Fieldset.Root>
  );
});
QuestionnaireRecord.displayName = "QuestionnaireRecord";

Questionnaire.displayName = "Questionnaire";
QuestionnaireProgress.displayName = "QuestionnaireProgress";
QuestionnaireItem.displayName = "QuestionnaireItem";
QuestionnaireActions.displayName = "QuestionnaireActions";
