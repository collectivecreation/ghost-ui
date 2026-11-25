"use client";

import * as React from "react";
import { ToggleGroup as BaseToggleGroup } from "@base-ui/react/toggle-group";
import { ToggleDefaultsContext, type ToggleContent, type ToggleSize, type ToggleVariant, type ToggleCounterPosition, type TogglePressedAppearance } from "./toggle";
import "./toggle-group.css";

export type ToggleGroupProps = Omit<React.ComponentProps<typeof BaseToggleGroup>, "className"> & {
  content?: ToggleContent;
  variant?: ToggleVariant;
  size?: ToggleSize;
  counterPosition?: ToggleCounterPosition;
  pressedAppearance?: TogglePressedAppearance;
  orientation?: "horizontal" | "vertical";
  className?: React.ComponentProps<typeof BaseToggleGroup>["className"];
};

export const ToggleGroup = React.forwardRef<HTMLDivElement, ToggleGroupProps>(function ToggleGroup(
  { content = "icon", variant = "ghost", size = "base", counterPosition = "right", pressedAppearance, orientation = "horizontal", className, ...props }, ref,
) {
  return <ToggleDefaultsContext.Provider value={{ content, variant, size, counterPosition, pressedAppearance }}>
    <BaseToggleGroup {...props} ref={ref} orientation={orientation} data-slot="toggle-group"
      data-variant={variant} data-content={content} className={typeof className === "function"
        ? (state) => ["ui-toggle-group", className(state)].filter(Boolean).join(" ")
        : ["ui-toggle-group", className].filter(Boolean).join(" ")} />
  </ToggleDefaultsContext.Provider>;
});
