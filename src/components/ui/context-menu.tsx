"use client";

import * as React from "react";
import { ContextMenu as BaseContextMenu } from "@base-ui/react/context-menu";

import { styled } from "./base-styled";
import { DropdownMenu } from "./dropdown-menu";
import "./context-menu.css";

const SelectionPopup = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<typeof BaseContextMenu.Popup>>(function SelectionPopup(props, ref) {
  return <DropdownMenu.Popup {...props} ref={ref} data-selection-overlay="context-menu" />;
});

export const ContextMenu = {
  ...BaseContextMenu,
  Portal: /* @__PURE__ */ styled(BaseContextMenu.Portal, "ui-overlay-portal"),
  Trigger: /* @__PURE__ */ styled(BaseContextMenu.Trigger, "ui-context-target"),
  Positioner: DropdownMenu.Positioner,
  Popup: /* @__PURE__ */ SelectionPopup,
  Item: DropdownMenu.Item,
  Separator: DropdownMenu.Separator,
  Group: DropdownMenu.Group,
  GroupLabel: DropdownMenu.GroupLabel,
  CheckboxItem: DropdownMenu.CheckboxItem,
  CheckboxItemIndicator: DropdownMenu.CheckboxItemIndicator,
  RadioGroup: DropdownMenu.RadioGroup,
  RadioItem: DropdownMenu.RadioItem,
  RadioItemIndicator: DropdownMenu.RadioItemIndicator,
  SubmenuRoot: DropdownMenu.SubmenuRoot,
  SubmenuTrigger: DropdownMenu.SubmenuTrigger,
  LinkItem: DropdownMenu.LinkItem,
};
