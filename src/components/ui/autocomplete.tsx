"use client";

import * as React from "react";
import { Autocomplete as BaseAutocomplete } from "@base-ui/react/autocomplete";
import { ChevronDown, X } from "lucide-react";

import { menuItemStyled, renderListFeedback, scrollFadeStyled, styled } from "./base-styled";
import { IconButton } from "./button";
import { InputGroup } from "./input-group";
import "./autocomplete.css";

const StyledClear = styled(BaseAutocomplete.Clear, "ui-autocomplete-clear", ({ children, ...props }) => (
  <IconButton {...props} variant="ghost" size="icon-sm" aria-label={props["aria-label"] ?? "Clear search"} icon={children} />
));
const Clear = React.forwardRef<HTMLButtonElement, React.ComponentPropsWithoutRef<typeof BaseAutocomplete.Clear>>(
  function Clear({ children = <X aria-hidden="true" />, ...props }, ref) {
    return <StyledClear {...props} ref={ref}>{children}</StyledClear>;
  },
);
const StyledTrigger = styled(BaseAutocomplete.Trigger, "ui-autocomplete-trigger", ({ children, ...props }) => (
  <IconButton {...props} variant="ghost" size="icon-sm" aria-label={props["aria-label"] ?? "Open options"} icon={children} />
));
const Trigger = React.forwardRef<HTMLButtonElement, React.ComponentPropsWithoutRef<typeof BaseAutocomplete.Trigger>>(
  function Trigger({ children = <ChevronDown aria-hidden="true" />, ...props }, ref) {
    return <StyledTrigger {...props} ref={ref}>{children}</StyledTrigger>;
  },
);

export const Autocomplete = {
  ...BaseAutocomplete,
  Portal: /* @__PURE__ */ styled(BaseAutocomplete.Portal, "ui-overlay-portal"),
  Input: /* @__PURE__ */ styled(BaseAutocomplete.Input, "ui-autocomplete-input", <InputGroup.Control />),
  InputGroup: /* @__PURE__ */ styled(BaseAutocomplete.InputGroup, "ui-autocomplete-input-group ui-search-group", <InputGroup.Root />),
  Positioner: /* @__PURE__ */ styled(BaseAutocomplete.Positioner, "ui-positioner ui-autocomplete-positioner"),
  Popup: /* @__PURE__ */ styled(BaseAutocomplete.Popup, "ui-popup ui-autocomplete-popup ui-search-popup"),
  List: /* @__PURE__ */ scrollFadeStyled(BaseAutocomplete.List, "ui-autocomplete-list"),
  Row: /* @__PURE__ */ styled(BaseAutocomplete.Row, "ui-autocomplete-row"),
  Group: /* @__PURE__ */ styled(BaseAutocomplete.Group, "ui-autocomplete-group"),
  GroupLabel: /* @__PURE__ */ styled(BaseAutocomplete.GroupLabel, "ui-menu-label ui-autocomplete-group-label"),
  Separator: /* @__PURE__ */ styled(BaseAutocomplete.Separator, "ui-autocomplete-separator"),
  Status: /* @__PURE__ */ styled(BaseAutocomplete.Status, "ui-list-status ui-autocomplete-status", renderListFeedback),
  Collection: /* @__PURE__ */ styled(BaseAutocomplete.Collection, "ui-autocomplete-collection"),
  Item: /* @__PURE__ */ menuItemStyled(BaseAutocomplete.Item, "ui-menu-item"),
  Empty: /* @__PURE__ */ styled(BaseAutocomplete.Empty, "ui-empty", renderListFeedback),
  Trigger,
  Clear,
};
