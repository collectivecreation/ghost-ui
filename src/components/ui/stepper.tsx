"use client";

import "./foundation.css";
import "./stepper.css";
import * as React from "react";
import { Check, Minus } from "lucide-react";
import { Button, buttonVariants } from "./button";
import { Link, type LinkProps } from "./link";
import { cn } from "@/lib/utils";

export type StepperStatus = "incomplete" | "complete" | "error" | "skipped";
export type StepperAppearance = "ghost" | "subtle" | "outline";
export interface StepperProps extends Omit<React.ComponentPropsWithoutRef<"ol">, "onChange"> {
  value: string | null;
  onValueChange?: (value: string) => void;
  orientation?: "horizontal" | "vertical";
  labelPlacement?: "inline" | "below";
  appearance?: StepperAppearance;
}
export interface StepperItemProps extends Omit<React.ComponentPropsWithoutRef<"li">, "value"> {
  value: string;
  status?: StepperStatus;
  /** Override the accessible status description, for example for another language. */
  statusText?: string;
}
export type StepperTriggerProps = Omit<React.ComponentPropsWithoutRef<typeof Button>, "variant" | "size" | "shape" | "asChild" | "render" | "nativeButton">;
export interface StepperLinkProps extends Omit<LinkProps, "variant" | "icon" | "underline"> { href: string }

const RootContext = React.createContext<Pick<StepperProps, "value" | "onValueChange"> | null>(null);
const ItemContext = React.createContext<{ value: string; status: StepperStatus; current: boolean; statusId: string } | null>(null);
function useItem() {
  const item = React.useContext(ItemContext);
  if (!item) throw new Error("Stepper parts must be inside Stepper.Item.");
  return item;
}
function requestStep(root: React.ContextType<typeof RootContext>, item: NonNullable<React.ContextType<typeof ItemContext>>, event: React.MouseEvent<HTMLElement>, disabled = false) {
  if (!event.defaultPrevented && !disabled && !item.current && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) root?.onValueChange?.(item.value);
}

const StepperRoot = React.forwardRef<HTMLOListElement, StepperProps>(function StepperRoot(
  { value, onValueChange, orientation = "horizontal", labelPlacement = "inline", appearance = "ghost", className, children, ...props }, ref,
) {
  return <RootContext.Provider value={{ value, onValueChange }}>
    <ol role="list" {...props} ref={ref} data-slot="stepper" data-orientation={orientation} data-label-placement={labelPlacement} data-appearance={appearance} className={cn("ui-stepper", className)}>{children}</ol>
  </RootContext.Provider>;
});

const statusNames: Record<StepperStatus, string> = { incomplete: "Not completed", complete: "Completed", error: "Needs attention", skipped: "Skipped" };
const StepperItem = React.forwardRef<HTMLLIElement, StepperItemProps>(function StepperItem(
  { value, status = "incomplete", statusText, className, children, ...props }, ref,
) {
  const root = React.useContext(RootContext);
  const statusId = React.useId();
  if (!root) throw new Error("Stepper.Item must be inside Stepper.Root.");
  const current = root.value === value;
  return <ItemContext.Provider value={{ value, status, current, statusId }}>
    <li {...props} ref={ref} data-slot="stepper-item" data-state={status} data-current={current || undefined} aria-current={current ? "step" : undefined} className={cn("ui-stepper__item", className)}>
      {children}
      <span id={statusId} className="ui-sr-only ui-stepper__sr-only">{statusText ?? `${current ? "Current step. " : ""}${statusNames[status]}`}</span>
    </li>
  </ItemContext.Provider>;
});

/** Read-only content uses the same layout as a navigation trigger. */
const StepperContent = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<"div">>(function StepperContent({ className, ...props }, ref) {
  useItem();
  return <div {...props} ref={ref} data-slot="stepper-content" className={cn("ui-stepper__content", className)} />;
});
const StepperTrigger = React.forwardRef<HTMLButtonElement, StepperTriggerProps>(function StepperTrigger(
  { className, onClick, "aria-describedby": describedBy, ...props }, ref,
) {
  const root = React.useContext(RootContext);
  const item = useItem();
  return <Button {...props} ref={ref} type={props.type ?? "button"} variant="ghost" size="base" data-slot="stepper-trigger" aria-describedby={[item.statusId, describedBy].filter(Boolean).join(" ")} className={cn("ui-stepper__content", "ui-stepper__trigger", className)} onClick={event => {
    onClick?.(event);
    requestStep(root, item, event, props.disabled || props.loading);
  }} />;
});
const StepperLink = React.forwardRef<HTMLAnchorElement, StepperLinkProps>(function StepperLink(
  { className, onClick, "aria-describedby": describedBy, ...props }, ref,
) {
  const root = React.useContext(RootContext), item = useItem();
  return <Link {...props} ref={ref} variant="plain" underline="none" icon={false} data-slot="stepper-link" aria-describedby={[item.statusId, describedBy].filter(Boolean).join(" ")} className={cn(buttonVariants({ variant: "ghost", size: "base" }), "ui-stepper__content", "ui-stepper__trigger", className)} onClick={event => {
    onClick?.(event);
    requestStep(root, item, event, props.disabled);
  }} />;
});
const StepperIndicator = React.forwardRef<HTMLSpanElement, React.ComponentPropsWithoutRef<"span">>(function StepperIndicator({ className, children, ...props }, ref) {
  const { status } = useItem();
  return <span {...props} ref={ref} aria-hidden="true" data-slot="stepper-indicator" className={cn("ui-stepper__indicator", className)}>
    {status === "complete" ? <Check /> : status === "skipped" ? <Minus /> : status === "error" ? "!" : children}
  </span>;
});
const StepperTitle = React.forwardRef<HTMLSpanElement, React.ComponentPropsWithoutRef<"span">>(function StepperTitle({ className, ...props }, ref) {
  return <span {...props} ref={ref} data-slot="stepper-title" className={cn("ui-stepper__title", className)} />;
});
const StepperDescription = React.forwardRef<HTMLSpanElement, React.ComponentPropsWithoutRef<"span">>(function StepperDescription({ className, ...props }, ref) {
  return <span {...props} ref={ref} data-slot="stepper-description" className={cn("ui-stepper__description", className)} />;
});
const StepperSeparator = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<"div">>(function StepperSeparator({ className, ...props }, ref) {
  useItem();
  return <div {...props} ref={ref} aria-hidden="true" data-slot="stepper-separator" className={cn("ui-stepper__separator", className)} />;
});

export const Stepper = Object.assign(StepperRoot, {
  Root: StepperRoot, Item: StepperItem, Content: StepperContent, Trigger: StepperTrigger, Link: StepperLink,
  Indicator: StepperIndicator, Title: StepperTitle, Description: StepperDescription, Separator: StepperSeparator,
});
