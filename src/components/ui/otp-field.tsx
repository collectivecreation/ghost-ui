"use client";

import { OTPField as BaseOTPField } from "@base-ui/react/otp-field";
import { forwardRef, type ComponentProps } from "react";

import { styled } from "./base-styled";

export type OTPFieldRootProps = ComponentProps<typeof BaseOTPField.Root> & {
  /** Separate cells by default, or join their borders into one row. */
  layout?: "separate" | "joined";
};

const Root = forwardRef<HTMLDivElement, OTPFieldRootProps>(function OTPFieldRoot(
  { layout = "separate", className, ...props }, ref,
) {
  const merged = typeof className === "function"
    ? (state: BaseOTPField.Root.State) => ["ui-otp", className(state)].filter(Boolean).join(" ")
    : ["ui-otp", className].filter(Boolean).join(" ");
  return <BaseOTPField.Root {...props} ref={ref} data-layout={layout} className={merged} />;
});

const StyledInput = /* @__PURE__ */ styled(BaseOTPField.Input, "ui-input");
const Input = forwardRef<HTMLInputElement, ComponentProps<typeof BaseOTPField.Input>>(function OTPFieldInput(
  { placeholder = "•", ...props }, ref,
) {
  return <StyledInput {...props} ref={ref} placeholder={placeholder} />;
});

export const OTPField = {
  ...BaseOTPField,
  /** Arrange outside text and the existing cell root without changing its value. */
  Group: /* @__PURE__ */ styled("div", "ui-otp-group"),
  Addon: /* @__PURE__ */ styled("span", "ui-otp-addon"),
  Root,
  Input,
};
