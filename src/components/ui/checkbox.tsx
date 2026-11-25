"use client";

import { Checkbox as BaseCheckbox } from "@base-ui/react/checkbox";
import { Check, Minus } from "lucide-react";

import { styled, choiceStyled } from "./base-styled";
import { withNativeValidationTooltip } from "./tooltip";

export const Checkbox = {
  ...BaseCheckbox,
  Row: /* @__PURE__ */ choiceStyled("label", "ui-check-row"),
  Root: /* @__PURE__ */ withNativeValidationTooltip(choiceStyled(BaseCheckbox.Root, "ui-check")),
  Indicator: /* @__PURE__ */ styled(BaseCheckbox.Indicator, "ui-check-indicator", (props, state) => (
    <span {...props}>
      {props.children ?? (state.indeterminate
        ? <Minus aria-hidden size={14} strokeWidth={1.5} style={{ display: "block" }} />
        : <Check aria-hidden size={14} strokeWidth={1.5} style={{ display: "block" }} />)}
    </span>
  )),
};
