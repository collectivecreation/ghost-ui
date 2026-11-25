"use client";

import * as React from "react";
import { NumberField as BaseNumberField } from "@base-ui/react/number-field";

import { IconButton } from "./button";
import { Input } from "./input";
import { styled } from "./base-styled";

function mergePartClassName<TState>(
  base: string,
  className: string | ((state: TState) => string | undefined) | undefined,
) {
  if (typeof className === "function") {
    return (state: TState) => [base, className(state)].filter(Boolean).join(" ");
  }
  return [base, className].filter(Boolean).join(" ");
}

type NumberFieldGroupProps = React.ComponentPropsWithoutRef<typeof BaseNumberField.Group> & {
  /** Visual boundary. `outline` shows a border; `ghost` shows none until focus. */
  variant?: "outline" | "ghost";
  /** Stepper layout. Write children in the same visual order. */
  placement?: "split" | "end" | "stacked";
};
type NumberFieldInputProps = React.ComponentPropsWithoutRef<typeof BaseNumberField.Input>;
type NumberFieldStepperProps = React.ComponentPropsWithoutRef<typeof BaseNumberField.Increment>;

const NumberFieldGroup = React.forwardRef<HTMLDivElement, NumberFieldGroupProps>(
  function NumberFieldGroup({ className, variant = "outline", placement = "split", ...props }, ref) {
    return (
      <BaseNumberField.Group
        {...props}
        ref={ref}
        data-variant={variant}
        data-placement={placement}
        className={mergePartClassName("ui-number-field-group", className)}
      />
    );
  },
);

const NumberFieldInput = React.forwardRef<HTMLInputElement, NumberFieldInputProps>(
  function NumberFieldInput({ className, render, ...props }, ref) {
    return (
      <BaseNumberField.Input
        {...props}
        ref={ref}
        className={mergePartClassName("ui-number-field-input", className)}
        // Root's hidden input submits the numeric value once.
        render={render ?? <Input render={<input name={undefined} />} />}
      />
    );
  },
);

function stepperRender(children: React.ReactNode, label: string) {
  return <IconButton variant="ghost" size="icon-sm" icon={children} aria-label={label} />;
}

const NumberFieldIncrement = React.forwardRef<HTMLButtonElement, NumberFieldStepperProps>(
  function NumberFieldIncrement({ className, render, children, ...props }, ref) {
    return (
      <BaseNumberField.Increment
        {...props}
        ref={ref}
        className={mergePartClassName("ui-number-field-stepper ui-number-field-increment", className)}
        render={render ?? stepperRender(children, props["aria-label"] ?? "Increase")}
      >
        {render ? children : null}
      </BaseNumberField.Increment>
    );
  },
);

const NumberFieldDecrement = React.forwardRef<HTMLButtonElement, NumberFieldStepperProps>(
  function NumberFieldDecrement({ className, render, children, ...props }, ref) {
    return (
      <BaseNumberField.Decrement
        {...props}
        ref={ref}
        className={mergePartClassName("ui-number-field-stepper ui-number-field-decrement", className)}
        render={render ?? stepperRender(children, props["aria-label"] ?? "Decrease")}
      >
        {render ? children : null}
      </BaseNumberField.Decrement>
    );
  },
);

export const NumberField = {
  ...BaseNumberField,
  Root: styled(BaseNumberField.Root, "ui-number-field"),
  Group: NumberFieldGroup,
  Input: NumberFieldInput,
  Increment: NumberFieldIncrement,
  Decrement: NumberFieldDecrement,
  ScrubArea: styled(BaseNumberField.ScrubArea, "ui-number-field-scrub"),
};
