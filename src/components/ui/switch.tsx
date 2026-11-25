"use client";

import { Switch as BaseSwitch } from "@base-ui/react/switch";
import * as React from "react";

import { styled } from "./base-styled";
import { Checkbox } from "./checkbox";
import { withNativeValidationTooltip } from "./tooltip";
import "./switch.css";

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
  Root: /* @__PURE__ */ withNativeValidationTooltip(styled(BaseSwitch.Root, "ui-switch")),
  Thumb: SwitchThumb,
};
