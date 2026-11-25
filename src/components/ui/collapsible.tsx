"use client";

import { Collapsible as BaseCollapsible } from "@base-ui/react/collapsible";
import { ChevronRight } from "lucide-react";

import { styled } from "./base-styled";
import { SharedBackground } from "./shared-background";
import * as React from "react";
import "./collapsible.css";

export type CollapsibleVariant = "default" | "inline" | "plain";
type RootProps = React.ComponentPropsWithoutRef<typeof BaseCollapsible.Root> & {
  variant?: CollapsibleVariant;
  /** Shows pointer-hover backgrounds. Keyboard focus and open feedback remain. */
  hoverBackground?: boolean;
  /** Keep the open panel but suppress its persistent surface and indicator fill. */
  expandedBackground?: boolean;
};

const VariantContext = React.createContext<CollapsibleVariant>("plain");

const CollapsibleRoot = React.forwardRef<HTMLDivElement, RootProps>(
  function CollapsibleRoot({ variant = "default", hoverBackground = true, expandedBackground = true, className, disabled, children, ...props }, ref) {
    const rootClass = variant === "plain" ? "ui-collapsible" : "ui-stack ui-collapsible";
    const rootClassName: RootProps["className"] =
      typeof className === "function"
        ? (state) => [rootClass, className(state)].filter(Boolean).join(" ")
        : [rootClass, className].filter(Boolean).join(" ");

    if (variant === "plain") {
      return (
        <VariantContext.Provider value="plain">
          <BaseCollapsible.Root
            {...props}
            ref={ref}
            disabled={disabled}
            data-variant={variant}
            data-hover-background={hoverBackground ? undefined : "false"}
            data-expanded-background={expandedBackground ? undefined : "false"}
            className={rootClassName}
          >
            {children}
          </BaseCollapsible.Root>
        </VariantContext.Provider>
      );
    }

    return (
      <VariantContext.Provider value={variant}>
        <BaseCollapsible.Root
          {...props}
          ref={ref}
          disabled={disabled}
          data-variant={variant}
          data-hover-background={hoverBackground ? undefined : "false"}
          data-expanded-background={expandedBackground ? undefined : "false"}
          className={rootClassName}
        >
          <SharedBackground
            className="ui-disclosure-surface"
            surface="secondary"
            inset={0}
            targetSelector="[data-ui-shared-background-row]"
          >
            <div className="ui-disclosure-item" data-disabled={disabled ? "" : undefined}>
              {children}
            </div>
          </SharedBackground>
        </BaseCollapsible.Root>
      </VariantContext.Provider>
    );
  },
);

const StyledTrigger = styled(BaseCollapsible.Trigger, "ui-disclosure");
type TriggerProps = React.ComponentPropsWithoutRef<typeof BaseCollapsible.Trigger> & {
  /** Override the decorative indicator, or pass null to omit it. */
  indicator?: React.ReactNode;
};

const Trigger = React.forwardRef<HTMLButtonElement, TriggerProps>(
  function Trigger({ children, indicator, ...props }, ref) {
    const variant = React.useContext(VariantContext);
    const showDefaultIndicator = variant !== "plain" && indicator === undefined;
    const resolvedIndicator = showDefaultIndicator ? <Indicator /> : indicator;
    const content = variant === "plain"
      ? <>{children}{resolvedIndicator}</>
      : <><span className="ui-disclosure-label">{children}</span>{resolvedIndicator}</>;

    const TriggerPart = variant === "plain" ? BaseCollapsible.Trigger : StyledTrigger;
    return <TriggerPart {...props} ref={ref}>{content}</TriggerPart>;
  },
);

const Indicator = React.forwardRef<HTMLSpanElement, React.HTMLAttributes<HTMLSpanElement>>(
  function Indicator({ className, children, ...props }, ref) {
    return (
      <span
        {...props}
        ref={ref}
        aria-hidden="true"
        className={["ui-disclosure-indicator", className].filter(Boolean).join(" ")}
      >
        {children ?? <ChevronRight aria-hidden="true" />}
      </span>
    );
  },
);

export const Collapsible = {
  ...BaseCollapsible,
  Root: CollapsibleRoot,
  Trigger,
  Panel: /* @__PURE__ */ styled(BaseCollapsible.Panel, "ui-disclosure-panel"),
  Indicator,
};
