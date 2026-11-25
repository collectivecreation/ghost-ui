"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { forwardRef, useContext, type ComponentProps } from "react";

import { styled } from "./base-styled";
import { Input } from "./input";
import { InputAppearanceContext, type InputSurfaceVariant } from "./internal/input-appearance";
import "./label.css";
import { labelPresentationAttributes, labelPresentationClassName } from "./internal/label-presentation";

export type FieldPlacement = "top" | "ifta" | "left" | "placeholder";
export type FieldRootProps = ComponentProps<typeof BaseField.Root> & {
  /** Coordinate the input surface and label without changing validation. */
  variant?: InputSurfaceVariant;
  /** Visual label placement. The label stays in the accessibility tree. */
  placement?: FieldPlacement;
  /** Fill the available width when the field contains a full-width control. */
  fullWidth?: boolean;
};

const Root = forwardRef<HTMLDivElement, FieldRootProps>(function FieldRoot(
  { placement = "top", fullWidth = false, variant, className, style, ...props }, ref,
) {
  const merged = typeof className === "function"
    ? (state: BaseField.Root.State) => ["ui-field", className(state)].filter(Boolean).join(" ")
    : ["ui-field", className].filter(Boolean).join(" ");
  const rootStyle = !fullWidth ? style : typeof style === "function"
    ? (state: BaseField.Root.State) => ({ width: "100%", ...style(state) })
    : { width: "100%", ...style };
  return <InputAppearanceContext.Provider value={{ variant, disabled: props.disabled, invalid: props.invalid }}>
    <BaseField.Root {...props} ref={ref} className={merged} style={rootStyle} data-variant={variant} data-placement={placement} data-full-width={fullWidth || undefined} />
  </InputAppearanceContext.Provider>;
});

export type FieldLabelProps = ComponentProps<typeof BaseField.Label> & {
  variant?: InputSurfaceVariant;
  /** Show a visual required marker. Native validation belongs to the control. */
  required?: boolean;
  /** Show a visual optional marker when required is false. */
  optional?: boolean;
};

const FieldLabel = forwardRef<HTMLElement, FieldLabelProps>(function FieldLabel(
  { className, variant, required = false, optional = false, ...props }, ref,
) {
  const appearance = useContext(InputAppearanceContext);
  return <BaseField.Label
    {...props}
    ref={ref}
    {...labelPresentationAttributes({ required, optional })}
    data-variant={variant ?? appearance.variant}
    className={labelPresentationClassName(className, "ui-label")}
  />;
});

export const Field = {
  ...BaseField,
  Root,
  Label: FieldLabel,
  Control: Input,
  Description: /* @__PURE__ */ styled(BaseField.Description, "ui-hint"),
  Error: /* @__PURE__ */ styled(BaseField.Error, "ui-error"),
};
