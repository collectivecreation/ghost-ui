"use client";

import * as React from "react";
import { Accordion as BaseAccordion } from "@base-ui/react/accordion";

import { styled } from "./base-styled";
import { Collapsible } from "./collapsible";
import { SharedBackground } from "./shared-background";

export type AccordionVariant = "default" | "inline";
export type AccordionRootProps<Value = any> = BaseAccordion.Root.Props<Value> & {
  variant?: AccordionVariant;
  /** Shows pointer-hover backgrounds. Keyboard focus and open feedback remain. */
  hoverBackground?: boolean;
};

interface AccordionRootComponent {
  <Value = any>(props: AccordionRootProps<Value> & React.RefAttributes<HTMLDivElement>): React.ReactElement | null;
}

function RootImpl<Value = any>(
  { variant = "default", hoverBackground = true, children, ...props }: AccordionRootProps<Value>,
  ref: React.ForwardedRef<HTMLDivElement>,
) {
  return (
    <BaseAccordion.Root {...props} ref={ref} data-variant={variant} data-hover-background={hoverBackground ? undefined : "false"} className={mergeClassName(props.className)}>
      <SharedBackground
        className="ui-disclosure-surface"
        surface="secondary"
        inset={0}
        targetSelector="[data-ui-shared-background-row]"
      >
        {children}
      </SharedBackground>
    </BaseAccordion.Root>
  );
}

function mergeClassName(className: AccordionRootProps["className"]): AccordionRootProps["className"] {
  return typeof className === "function"
    ? (state) => ["ui-stack", "ui-accordion", className(state)].filter(Boolean).join(" ")
    : ["ui-stack", "ui-accordion", className].filter(Boolean).join(" ");
}

const Root = React.forwardRef(RootImpl) as AccordionRootComponent;
const StyledTrigger = styled(BaseAccordion.Trigger, "ui-disclosure");
type TriggerProps = React.ComponentPropsWithoutRef<typeof BaseAccordion.Trigger> & {
  /** Override the decorative indicator, or pass null to omit it. */
  indicator?: React.ReactNode;
};

const Trigger = React.forwardRef<HTMLButtonElement, TriggerProps>(
  function Trigger({ children, indicator, ...props }, ref) {
    return (
      <StyledTrigger {...props} ref={ref}>
        <span className="ui-disclosure-label">{children}</span>
        {indicator === undefined ? <Collapsible.Indicator /> : indicator}
      </StyledTrigger>
    );
  },
);

export const Accordion = {
  ...BaseAccordion,
  Root,
  Trigger,
  Panel: /* @__PURE__ */ styled(BaseAccordion.Panel, "ui-disclosure-panel"),
  Indicator: Collapsible.Indicator,
};
