"use client";

import "./foundation.css";
import * as React from "react";
import { Input as BaseInput } from "@base-ui/react/input";
import { InputAppearanceContext, type InputSurfaceVariant } from "./internal/input-appearance";
import "./input.css";
import { TooltipHint } from "./tooltip";
import { useValidationTooltip } from "./validation-tooltip-internal";

export type { InputSurfaceVariant } from "./internal/input-appearance";
export type InputVariant = InputSurfaceVariant | "ghost" | "underline";
export type InputControlSize = "xs" | "sm" | "base" | "lg";
export type InputProps = React.ComponentPropsWithoutRef<typeof BaseInput> & {
  /** Visual boundary. Inherits Field.Root's variant when omitted. */
  variant?: InputVariant;
  /** Visual control height. This does not change the native numeric `size` attribute. */
  controlSize?: InputControlSize;
  /** Set false when an enclosing Tooltip owns validation feedback for this control. */
  validationTooltip?: boolean;
};

function mergeInputClassName(
  className: InputProps["className"],
  variant: InputVariant,
) {
  const surfaceClass = variant === "outline" || variant === "subtle" ? "ui-input-surface" : undefined;
  if (typeof className === "function") {
    return (state: Parameters<typeof className>[0]) => ["ui-input", surfaceClass, className(state)].filter(Boolean).join(" ");
  }
  return ["ui-input", surfaceClass, className].filter(Boolean).join(" ");
}

/** A plain text input. Field owns its label; InputGroup owns addons. */
const InputControl = /* @__PURE__ */ React.forwardRef<HTMLElement, InputProps>(function Input(
  { className, variant: variantProp, controlSize = "base", validationTooltip = true, ...props },
  ref,
) {
  const appearance = React.useContext(InputAppearanceContext);
  const variant = variantProp ?? appearance.variant ?? "outline";
  const validation = useValidationTooltip<HTMLInputElement>(props);
  const control = <BaseInput {...props} {...validation.handlers} aria-invalid={props["aria-invalid"] ?? (validation.message ? true : undefined)} ref={ref} data-variant={variant} data-control-size={controlSize} className={mergeInputClassName(className, variant)} />;
  return validationTooltip ? <TooltipHint content={validation.message} open={Boolean(validation.message)} onOpenChange={validation.onOpenChange}>{control}</TooltipHint> : control;
});

export interface InputSurfaceProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: InputSurfaceVariant;
  disabled?: boolean;
  invalid?: boolean;
}

/** Shared visual boundary for a custom control; its caller owns interaction and ARIA. */
const InputSurface = React.forwardRef<HTMLDivElement, InputSurfaceProps>(function InputSurface(
  { variant: variantProp, disabled: disabledProp, invalid: invalidProp, "aria-invalid": ariaInvalid, className, ...props }, ref,
) {
  const appearance = React.useContext(InputAppearanceContext);
  const variant = variantProp ?? appearance.variant ?? "outline";
  const disabled = disabledProp ?? appearance.disabled ?? false;
  const invalid = ariaInvalid === undefined ? invalidProp ?? appearance.invalid ?? false : ariaInvalid !== false && ariaInvalid !== "false";
  return <div {...props} ref={ref} className={["ui-input-surface", className].filter(Boolean).join(" ")}
    data-variant={variant} data-disabled={disabled || undefined} data-invalid={invalid || undefined}
    aria-invalid={ariaInvalid ?? (invalid || undefined)} />;
});

InputControl.displayName = "Input";
InputSurface.displayName = "Input.Surface";
export const Input = Object.assign(InputControl, { Surface: InputSurface });
