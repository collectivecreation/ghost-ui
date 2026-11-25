"use client";

import { CheckboxGroup as BaseCheckboxGroup } from "@base-ui/react/checkbox-group";

import { choiceStyled } from "./base-styled";
import { SharedBackground } from "./shared-background";
import "./checkbox-group.css";

export const CheckboxGroup = Object.assign(
  /* @__PURE__ */ choiceStyled(BaseCheckboxGroup, "ui-stack ui-check-group", "default"),
  { Rows: SharedBackground },
);
