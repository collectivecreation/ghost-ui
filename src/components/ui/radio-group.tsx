"use client";

import { Radio as BaseRadio } from "@base-ui/react/radio";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";

import { styled, choiceStyled, type ChoiceVariant } from "./base-styled";
import { SharedBackground } from "./shared-background";
import { withNativeValidationTooltip } from "./tooltip";
import "./radio-group.css";

export const RadioGroup = Object.assign(
  // Preserve Base UI's value inference across the visual adapter.
  /* @__PURE__ */ choiceStyled(BaseRadioGroup, "ui-stack ui-radio-group", "default") as
    <Value>(props: BaseRadioGroup.Props<Value> & { variant?: ChoiceVariant }) => ReturnType<typeof BaseRadioGroup>,
  {
    Rows: SharedBackground,
    Row: /* @__PURE__ */ choiceStyled("label", "ui-radio-row"),
    Item: /* @__PURE__ */ withNativeValidationTooltip(choiceStyled(BaseRadio.Root, "ui-radio")),
    Indicator: /* @__PURE__ */ styled(BaseRadio.Indicator, "ui-radio-dot"),
  },
);
