"use client";

import * as React from "react";
import { Combobox as BaseCombobox } from "@base-ui/react/combobox";
import { Check, ChevronDown, X } from "lucide-react";

import { menuItemStyled, renderListFeedback, scrollFadeStyled, styled } from "./base-styled";
import { IconButton, buttonVariants } from "./button";
import { InputGroup } from "./input-group";
import { TagItem } from "./tag-item";
import "./combobox.css";

type ActionProps = React.ComponentPropsWithoutRef<typeof BaseCombobox.Trigger>;
// Base UI owns behavior; the rendered Ghost owners supply the actual views.
const StyledTrigger = styled(BaseCombobox.Trigger, "ui-combobox-trigger", ({ children, ...props }) => (
  <IconButton {...props} variant="ghost" size="icon-sm" aria-label={props["aria-label"] ?? "Open options"} icon={children} />
));
const StyledClear = styled(BaseCombobox.Clear, "ui-combobox-clear", ({ children, ...props }) => (
  <IconButton {...props} variant="ghost" size="icon-sm" aria-label={props["aria-label"] ?? "Clear selection"} icon={children} />
));
const StyledItemIndicator = styled(BaseCombobox.ItemIndicator, "ui-menu-item-indicator");

const ItemIndicator = React.forwardRef<HTMLSpanElement, React.ComponentPropsWithoutRef<typeof BaseCombobox.ItemIndicator>>(
  function ItemIndicator({ children = <Check aria-hidden="true" />, ...props }, ref) {
    return <StyledItemIndicator {...props} ref={ref}>{children}</StyledItemIndicator>;
  },
);

const Trigger = React.forwardRef<HTMLButtonElement, ActionProps>(function Trigger({ children = <ChevronDown aria-hidden="true" />, ...props }, ref) {
  return <StyledTrigger {...props} ref={ref}>{children}</StyledTrigger>;
});

const Clear = React.forwardRef<HTMLButtonElement, React.ComponentPropsWithoutRef<typeof BaseCombobox.Clear>>(
  function Clear({ children = <X aria-hidden="true" />, ...props }, ref) {
    return <StyledClear {...props} ref={ref}>{children}</StyledClear>;
  },
);

export const Combobox = {
  ...BaseCombobox,
  Portal: /* @__PURE__ */ styled(BaseCombobox.Portal, "ui-overlay-portal"),
  Input: /* @__PURE__ */ styled(BaseCombobox.Input, "", <InputGroup.Control />),
  SelectTrigger: /* @__PURE__ */ styled(BaseCombobox.Trigger, `${buttonVariants({ variant: "outline", size: "base" })} ui-combobox-select-trigger`),
  Chips: /* @__PURE__ */ styled(BaseCombobox.Chips, "ui-combobox-chips"),
  Chip: /* @__PURE__ */ styled(BaseCombobox.Chip, "ui-combobox-chip", <TagItem size="xs" removeVisibility="always" />),
  ChipRemove: /* @__PURE__ */ styled(BaseCombobox.ChipRemove, "ui-combobox-chip-remove", ({ children, ...props }) => (
    <TagItem.Remove {...props} aria-label={props["aria-label"] ?? "Remove item"}>{children}</TagItem.Remove>
  )),
  GroupLabel: /* @__PURE__ */ styled(BaseCombobox.GroupLabel, "ui-menu-label ui-combobox-group-label"),
  Trigger,
  Positioner: /* @__PURE__ */ styled(BaseCombobox.Positioner, "ui-positioner"),
  Popup: /* @__PURE__ */ styled(BaseCombobox.Popup, "ui-popup ui-combobox-popup ui-search-popup"),
  List: /* @__PURE__ */ scrollFadeStyled(BaseCombobox.List, "ui-combobox-list"),
  Item: /* @__PURE__ */ menuItemStyled(BaseCombobox.Item, "ui-menu-item"),
  ItemIndicator,
  Empty: /* @__PURE__ */ styled(BaseCombobox.Empty, "ui-empty", renderListFeedback),
  Status: /* @__PURE__ */ styled(BaseCombobox.Status, "ui-list-status", renderListFeedback),
  InputGroup: /* @__PURE__ */ styled(BaseCombobox.InputGroup, "ui-combobox-input-group ui-search-group", <InputGroup.Root />),
  Clear,
};
