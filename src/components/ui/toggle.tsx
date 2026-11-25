"use client";

import * as React from "react";
import { Toggle as BaseToggle } from "@base-ui/react/toggle";
import { buttonVariants } from "./button";
import "./toggle.css";

export type ToggleContent = "icon" | "text" | "icon-text";
export type ToggleVariant = "ghost" | "outline";
export type ToggleSize = "xs" | "sm" | "base" | "lg";
export type ToggleCounterPosition = "left" | "right" | "top" | "bottom";
export type TogglePressedAppearance = "icon" | "background";
type ToggleDefaults = { content: ToggleContent; variant: ToggleVariant; size: ToggleSize; counterPosition: ToggleCounterPosition; pressedAppearance?: TogglePressedAppearance };
export const ToggleDefaultsContext = React.createContext<ToggleDefaults | null>(null);
export type ToggleProps = Omit<React.ComponentProps<typeof BaseToggle>, "className"> & {
  content?: ToggleContent;
  variant?: ToggleVariant;
  size?: ToggleSize;
  icon?: React.ReactNode;
  pressedIcon?: React.ReactNode;
  pressedAppearance?: TogglePressedAppearance;
  counter?: number | string;
  counterPosition?: ToggleCounterPosition;
  className?: React.ComponentProps<typeof BaseToggle>["className"];
};

/** A persistent on/off choice. Icon-only usage needs an accessible name. */
export const Toggle = React.forwardRef<HTMLButtonElement, ToggleProps>(function Toggle(
  { content: itemContent, variant: itemVariant, size: itemSize, icon, pressedIcon, pressedAppearance: itemPressedAppearance, counter, counterPosition: itemCounterPosition, children, className, ...props },
  ref,
) {
  const defaults = React.useContext(ToggleDefaultsContext);
  const content = itemContent ?? defaults?.content ?? "icon";
  const variant = itemVariant ?? defaults?.variant ?? "ghost";
  const size = itemSize ?? defaults?.size ?? "base";
  const counterPosition = itemCounterPosition ?? defaults?.counterPosition ?? "right";
  const hasCounter = counter !== undefined;
  const shape = content === "icon" && !hasCounter ? "square" : "base";
  const counterId = React.useId();
  const swapsIcon = icon != null && pressedIcon != null;
  const preferredAppearance = itemPressedAppearance ?? defaults?.pressedAppearance ?? (swapsIcon ? "icon" : "background");
  const pressedAppearance = preferredAppearance === "icon" && !swapsIcon ? "background" : preferredAppearance;
  const baseClass = [buttonVariants({ variant, size, shape }), "ui-toggle ui-toggle-state"]
    .filter(Boolean).join(" ");
  const mergedClass = typeof className === "function"
    ? (state: Parameters<typeof className>[0]) => [baseClass, className(state)].filter(Boolean).join(" ")
    : [baseClass, className].filter(Boolean).join(" ");
  return <BaseToggle {...props} ref={ref} data-slot="toggle" data-content={content} data-variant={variant}
    aria-describedby={[props["aria-describedby"], hasCounter ? counterId : undefined].filter(Boolean).join(" ") || undefined}
    data-size={size} data-shape={shape} data-counter-position={hasCounter ? counterPosition : undefined} data-swap-icon={swapsIcon || undefined} data-pressed-appearance={pressedAppearance}
    data-group-variant={itemVariant === undefined ? defaults?.variant : undefined}
    className={mergedClass}>
    <span className="ui-toggle-content">
      {icon != null && <span className="ui-toggle-icon" aria-hidden="true">
        <span data-toggle-icon="default">{icon}</span>
        {swapsIcon && <span data-toggle-icon="pressed">{pressedIcon}</span>}
      </span>}
      {children}
    </span>
    {hasCounter && <span id={counterId} className="ui-toggle-counter">{counter}</span>}
  </BaseToggle>;
});
