"use client";

import * as React from "react";

import { cn } from "@/lib/utils";
import { Separator } from "./separator";

import "./button-group.css";

const OrientationContext = React.createContext<"horizontal" | "vertical">("horizontal");

export type ButtonGroupProps = React.HTMLAttributes<HTMLDivElement> & {
  orientation?: "horizontal" | "vertical";
};

/** A labelled cluster for closely related actions. Child controls keep their own behavior and visual variant. */
export const ButtonGroup = React.forwardRef<HTMLDivElement, ButtonGroupProps>(function ButtonGroup(
  { className, orientation = "horizontal", role = "group", ...props },
  ref,
) {
  return (
    <OrientationContext.Provider value={orientation}><div
      {...props}
      ref={ref}
      role={role}
      data-slot="button-group"
      data-orientation={orientation}
      className={cn("ui-button-group", className)}
    /></OrientationContext.Provider>
  );
});

ButtonGroup.displayName = "ButtonGroup";

export type ButtonGroupSeparatorProps = React.ComponentProps<typeof Separator> & { decorative?: boolean };

/** Optional divider for filled or ghost actions. Outline actions share their own stroke. */
export const ButtonGroupSeparator = React.forwardRef<HTMLDivElement, ButtonGroupSeparatorProps>(
  function ButtonGroupSeparator({ className, orientation: orientationProp, decorative = true, ...props }, ref) {
    const groupOrientation = React.useContext(OrientationContext);
    const orientation = orientationProp ?? (groupOrientation === "vertical" ? "horizontal" : "vertical");
    return <Separator {...props} ref={ref} orientation={orientation}
      role={decorative ? "presentation" : (props.role ?? "separator")}
      aria-hidden={decorative ? true : props["aria-hidden"]}
      aria-orientation={decorative ? undefined : orientation}
      data-slot="button-group-separator"
      className={typeof className === "function" ? (state) => cn("ui-button-group-separator", className(state)) : cn("ui-button-group-separator", className)} />;
  },
);

ButtonGroupSeparator.displayName = "ButtonGroupSeparator";
