import { useState } from "react";
import { ChevronDown, ChevronUp, Minus, Plus } from "lucide-react";
import { Field } from "@/components/ui/field";
import { NumberField } from "@/components/ui/number-field";

type Variant = "default" | "ghost" | "end" | "stacked" | "empty" | "invalid" | "disabled" | "readonly" | "stepped" | "currency";

export default function Demo({ variant = "default" }: { variant?: Variant }) {
  const stepped = variant === "stepped";
  const amount = variant === "default" || variant === "ghost" || variant === "end" || variant === "currency";
  const initialValue = variant === "empty" ? null : variant === "invalid" ? 10 : stepped ? 4 : amount ? 100 : 2;
  const [value, setValue] = useState<number | null>(initialValue);
  const disabled = variant === "disabled";
  const readOnly = variant === "readonly";
  const invalid = variant === "invalid";
  const min = amount || variant === "empty" || stepped ? 0 : 1;
  const max = amount ? 1000 : stepped ? 10 : 8;
  const step = stepped ? 2 : 1;
  const label = variant === "currency" ? "Monthly budget" : amount ? "Amount" : variant === "empty" ? "Optional seats" : stepped ? "Retry limit" : "Team seats";
  const controlLabel = amount ? "amount" : variant === "empty" ? "seat" : stepped ? "retry" : "team seat";

  return (
    <div style={{ display: "grid", minWidth: 0, width: "max-content", maxWidth: "100%" }}>
      <Field.Root disabled={disabled} invalid={invalid}>
        <Field.Label htmlFor={`number-field-${variant}`}>{label}</Field.Label>
        <NumberField.Root
          value={value}
          min={min}
          max={max}
          step={step}
          format={variant === "currency" ? { style: "currency", currency: "USD" } : undefined}
          disabled={disabled}
          readOnly={readOnly}
          allowOutOfRange={invalid}
          aria-invalid={invalid || undefined}
          onValueChange={setValue}
        >
          <NumberField.Group variant={variant === "ghost" ? "ghost" : "outline"} placement={variant === "stacked" ? "stacked" : variant === "end" ? "end" : "split"}>
            {variant === "stacked" ? <>
              <NumberField.Input id={`number-field-${variant}`} />
              <NumberField.Increment aria-label={`Add a ${controlLabel}`}><ChevronUp aria-hidden="true" /></NumberField.Increment>
              <NumberField.Decrement aria-label={`Remove a ${controlLabel}`}><ChevronDown aria-hidden="true" /></NumberField.Decrement>
            </> : <>
            {variant === "end" && <NumberField.Input id={`number-field-${variant}`} />}
            <NumberField.Decrement aria-label={amount ? "Decrease amount" : `Remove a ${controlLabel}`}>
              <Minus size={16} aria-hidden="true" />
            </NumberField.Decrement>
            {variant !== "end" && <NumberField.Input id={`number-field-${variant}`} />}
            <NumberField.Increment aria-label={amount ? "Increase amount" : `Add a ${controlLabel}`}>
              <Plus size={16} aria-hidden="true" />
            </NumberField.Increment>
            </>}
          </NumberField.Group>
        </NumberField.Root>
        {invalid && <Field.Error match>Use a value from {min} to {max}.</Field.Error>}
      </Field.Root>
    </div>
  );
}
