"use client";

import { Switch as BaseSwitch } from "@base-ui/react/switch";
import { mergeProps } from "@base-ui/react/merge-props";
import * as React from "react";

import { styled } from "./base-styled";
import { Checkbox } from "./checkbox";
import { withNativeValidationTooltip } from "./tooltip";
import "./switch.css";

const StyledRoot = styled(BaseSwitch.Root, "ui-switch");
const SwitchRoot = React.forwardRef<HTMLElement, React.ComponentPropsWithoutRef<typeof BaseSwitch.Root>>(function SwitchRoot(props, ref) {
  return <StyledRoot ref={ref} {...mergeProps({
    onKeyDownCapture(event: React.KeyboardEvent<HTMLElement>) {
      if (!event.defaultPrevented) event.currentTarget.setAttribute("data-keyboard", "");
    },
    onPointerDownCapture(event: React.PointerEvent<HTMLElement>) {
      if (!event.defaultPrevented) event.currentTarget.removeAttribute("data-keyboard");
    },
  }, props)} />;
});

const StyledThumb = styled(BaseSwitch.Thumb, "ui-switch-thumb");
const SwitchThumb = React.forwardRef<HTMLSpanElement, React.ComponentPropsWithoutRef<typeof BaseSwitch.Thumb>>(function SwitchThumb({ children, ...props }, ref) {
  return <StyledThumb {...props} ref={ref}>{children ?? <>
    <svg data-switch-icon="check" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12 4 4L19 6" /></svg>
    <svg data-switch-icon="x" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
  </>}</StyledThumb>;
});

export const Switch = {
  ...BaseSwitch,
  Row: /* @__PURE__ */ styled(Checkbox.Row, "ui-switch-row"),
  Root: /* @__PURE__ */ withNativeValidationTooltip(SwitchRoot),
  Thumb: SwitchThumb,
};
