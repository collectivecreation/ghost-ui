import * as React from "react";
import { Field } from "@/components/ui/field";
import { TagInput, type TagInputProps } from "@/components/ui/tag-input";
import type { TagValidation } from "./combobox-tag-input-policy";

export interface ComboboxTagInputProps extends Omit<TagInputProps, "validateValue" | "maxValues" | "query" | "defaultQuery" | "onQueryChange" | "suggestions" | "value" | "defaultValue"> {
  value?: readonly string[];
  defaultValue?: readonly string[];
  query?: string;
  defaultQuery?: string;
  onValueChange?: (value: string[]) => void;
  onQueryChange?: (query: string) => void;
  suggestions?: readonly string[];
  max?: number;
  validate?: TagValidation;
}

const issueLabels = ["Design", "Bug", "Docs"];
export const validateIssueLabel: TagValidation = value => Array.from(value).length > 30 ? "Use 30 characters or fewer." : true;

export const ComboboxTagInput = React.forwardRef<HTMLInputElement, ComboboxTagInputProps>(function ComboboxTagInput(
  { id, name, value, defaultValue, query, defaultQuery, onValueChange, onQueryChange,
    suggestions = issueLabels, max, validate, disabled = false, ...props }, ref) {
  const generatedId = React.useId();
  const inputId = id ?? generatedId;
  const validateMessage = (candidate: string, accepted: string[]) => validate?.(candidate, accepted);
  return <Field.Root disabled={disabled}>
    <Field.Label htmlFor={inputId}>Issue labels</Field.Label>
    <TagInput
      {...props}
      ref={ref}
      id={inputId}
      name={name}
      value={value === undefined ? undefined : [...value]}
      defaultValue={defaultValue === undefined ? undefined : [...defaultValue]}
      query={query}
      defaultQuery={defaultQuery}
      onValueChange={onValueChange}
      onQueryChange={onQueryChange}
      suggestions={suggestions}
      maxValues={max}
      validateValue={validate ? (candidate, accepted) => {
        const result = validateMessage(candidate, accepted);
        return result !== false && typeof result !== "string";
      } : undefined}
      labels={{ maxValuesReached: maxValue => `Choose up to ${maxValue} labels.`, ...(validate ? { invalidValue: candidate => {
        const result = validateMessage(candidate, []);
        return typeof result === "string" ? result : `“${candidate}” is not a valid label.`;
      }} : {})}}
      disabled={disabled}
      placeholder={props.placeholder ?? "Search or create a label"}
      aria-label={props["aria-label"] ?? "Issue labels"}
    />
  </Field.Root>;
});

export type ComboboxTagInputExample = "default" | "disabled" | "long";
export default function ComboboxTagInputDemo({ example = "default" }: { example?: ComboboxTagInputExample }) {
  const props = example === "disabled" ? { defaultValue: ["Design", "Docs"], disabled: true }
    : example === "long" ? { defaultValue: ["Accessibility", "Documentation", "Product research"] }
      : { defaultValue: ["Design"] };
  return <ComboboxTagInput {...props} name="labels" max={3} validate={validateIssueLabel} />;
}
