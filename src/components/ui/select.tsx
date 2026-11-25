"use client";

import * as React from "react";
import { Select as BaseSelect } from "@base-ui/react/select";
import { Check, ChevronDown, ChevronUp } from "lucide-react";

import { menuItemStyled, styled } from "./base-styled";
import "./select.css";

const StyledTrigger = /* @__PURE__ */ styled(BaseSelect.Trigger, "ui-input ui-select-trigger");
type SelectTriggerProps = React.ComponentPropsWithoutRef<typeof BaseSelect.Trigger> & { compact?: boolean; leadingIcon?: React.ReactNode; variant?: "outline" | "ghost" | "subtle" };
const SelectTrigger = React.forwardRef<HTMLButtonElement, SelectTriggerProps>(function SelectTrigger({ compact = false, variant = "outline", render, leadingIcon, children, ...props }, ref) {
  return <StyledTrigger {...props} className={typeof props.className === "function" ? state => [(props.className as (state: BaseSelect.Trigger.State) => string | undefined)(state), variant === "subtle" ? "ui-input-surface" : undefined].filter(Boolean).join(" ") : [props.className, variant === "subtle" ? "ui-input-surface" : undefined].filter(Boolean).join(" ")} ref={ref} render={render} data-compact={compact || undefined} data-variant={variant}>{leadingIcon != null && <span className="ui-select-leading-icon" aria-hidden="true">{leadingIcon}</span>}{children}</StyledTrigger>;
});

const StyledPositioner = /* @__PURE__ */ styled(BaseSelect.Positioner, "ui-positioner");
const StyledItemIndicator = /* @__PURE__ */ styled(BaseSelect.ItemIndicator, "ui-menu-item-indicator ui-select-item-indicator");
const StyledIcon = /* @__PURE__ */ styled(BaseSelect.Icon, "ui-select-icon");
const StyledScrollUpArrow = /* @__PURE__ */ styled(BaseSelect.ScrollUpArrow, "ui-select-scroll-arrow");
const StyledScrollDownArrow = /* @__PURE__ */ styled(BaseSelect.ScrollDownArrow, "ui-select-scroll-arrow");

const Icon = React.forwardRef<React.ElementRef<typeof BaseSelect.Icon>, React.ComponentPropsWithoutRef<typeof BaseSelect.Icon>>(
  function SelectIcon({ children = <ChevronDown aria-hidden="true" />, ...props }, ref) {
    return <StyledIcon {...props} ref={ref}>{children}</StyledIcon>;
  },
);

const ScrollUpArrow = React.forwardRef<React.ElementRef<typeof BaseSelect.ScrollUpArrow>, React.ComponentPropsWithoutRef<typeof BaseSelect.ScrollUpArrow>>(
  function SelectScrollUpArrow({ children = <ChevronUp aria-hidden="true" />, ...props }, ref) {
    return <StyledScrollUpArrow {...props} ref={ref}>{children}</StyledScrollUpArrow>;
  },
);

const ScrollDownArrow = React.forwardRef<React.ElementRef<typeof BaseSelect.ScrollDownArrow>, React.ComponentPropsWithoutRef<typeof BaseSelect.ScrollDownArrow>>(
  function SelectScrollDownArrow({ children = <ChevronDown aria-hidden="true" />, ...props }, ref) {
    return <StyledScrollDownArrow {...props} ref={ref}>{children}</StyledScrollDownArrow>;
  },
);

const ItemIndicator = React.forwardRef<HTMLSpanElement, React.ComponentPropsWithoutRef<typeof BaseSelect.ItemIndicator>>(
  function ItemIndicator({ children = <Check aria-hidden="true" />, ...props }, ref) {
    return <StyledItemIndicator {...props} ref={ref}>{children}</StyledItemIndicator>;
  },
);

const Positioner = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<typeof BaseSelect.Positioner>>(
  function SelectPositioner({ alignItemWithTrigger = false, align = "start", sideOffset = 4, ...props }, ref) {
    return (
      <StyledPositioner
        {...props}
        ref={ref}
        alignItemWithTrigger={alignItemWithTrigger}
        align={align}
        sideOffset={sideOffset}
      />
    );
  },
);

export const Select = {
  ...BaseSelect,
  Portal: /* @__PURE__ */ styled(BaseSelect.Portal, "ui-overlay-portal"),
  Trigger: SelectTrigger,
  Icon,
  ItemIndicator,
  Positioner,
  Popup: /* @__PURE__ */ styled(BaseSelect.Popup, "ui-popup ui-select-popup"),
  List: /* @__PURE__ */ styled(BaseSelect.List, "ui-select-list"),
  ScrollUpArrow,
  ScrollDownArrow,
  Item: /* @__PURE__ */ menuItemStyled(BaseSelect.Item, "ui-menu-item ui-select-item"),
  ItemText: /* @__PURE__ */ styled(BaseSelect.ItemText, "ui-select-item-text"),
  GroupLabel: /* @__PURE__ */ styled(BaseSelect.GroupLabel, "ui-menu-label"),
  Separator: /* @__PURE__ */ styled(BaseSelect.Separator, "ui-separator"),
};
