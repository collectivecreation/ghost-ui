"use client";

import * as React from "react";
import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";
import { Button } from "./button";
import { styled } from "./base-styled";
import { useValidationTooltip } from "./validation-tooltip-internal";
import "./tooltip.css";

const Positioner = React.forwardRef<HTMLDivElement, React.ComponentProps<typeof BaseTooltip.Positioner>>(function Positioner(props, ref) {
  return <BaseTooltip.Positioner {...props} sideOffset={props.sideOffset ?? 8} ref={ref} className={mergeClass("ui-tooltip-positioner", props.className)} />;
});
Positioner.displayName = "Tooltip.Positioner";

const Popup = React.forwardRef<HTMLDivElement, React.ComponentProps<typeof BaseTooltip.Popup>>(function Popup({ className, role = "tooltip", ...props }, ref) {
  return <BaseTooltip.Popup {...props} ref={ref} role={role} className={mergeClass("ui-tooltip", className)} />;
});
Popup.displayName = "Tooltip.Popup";

const Arrow = React.forwardRef<HTMLDivElement, React.ComponentProps<typeof BaseTooltip.Arrow>>(function Arrow({ className, children, ...props }, ref) {
  return (
    <BaseTooltip.Arrow {...props} ref={ref} className={mergeClass("ui-tooltip-arrow", className)}>
      {children ?? <svg aria-hidden="true" viewBox="0 0 12 7" focusable="false"><path d="M0 0h12L8.1 5.2a2.7 2.7 0 0 1-4.2 0L0 0Z" fill="var(--foreground)" /></svg>}
    </BaseTooltip.Arrow>
  );
});
Arrow.displayName = "Tooltip.Arrow";

type TriggerProps<Payload = unknown> = Omit<BaseTooltip.Trigger.Props<Payload>, "ref">;
const Trigger = React.forwardRef<HTMLElement, TriggerProps>(function Trigger(props, ref) {
  const render = props.render ?? <Button variant="ghost" size="base" />;
  const setRef = React.useCallback((node: HTMLElement | null) => {
    if (typeof ref === "function") return ref(node);
    if (ref) ref.current = node;
  }, [ref]);
  return <BaseTooltip.Trigger {...props} render={render} ref={setRef} />;
});
Trigger.displayName = "Tooltip.Trigger";

function mergeClass<S>(base: string, className?: string | ((state: S) => string | undefined)) {
  if (typeof className === "function") return (state: S) => [base, className(state)].filter(Boolean).join(" ");
  return [base, className].filter(Boolean).join(" ");
}

const Portal = /* @__PURE__ */ styled(BaseTooltip.Portal, "ui-overlay-portal");

const Tooltip = {
  ...BaseTooltip,
  Portal,
  Trigger: Trigger as <Payload>(props: TriggerProps<Payload> & React.RefAttributes<HTMLElement>) => React.JSX.Element,
  Positioner,
  Popup,
  Arrow,
};

function TooltipProvider({ delayDuration = 0, delay, ...props }: React.ComponentProps<typeof BaseTooltip.Provider> & { delayDuration?: number }) {
  return <BaseTooltip.Provider {...props} delay={delay ?? delayDuration} />;
}
TooltipProvider.displayName = "TooltipProvider";

const TooltipTrigger = React.forwardRef<HTMLElement, React.ComponentProps<typeof Trigger>>(function TooltipTrigger(props, ref) {
  return <Trigger {...props} ref={ref} />;
});
TooltipTrigger.displayName = "TooltipTrigger";

type TooltipContentProps = Omit<React.ComponentProps<typeof Popup>, "side" | "align" | "sideOffset" | "alignOffset" | "arrowPadding"> & Pick<React.ComponentProps<typeof BaseTooltip.Positioner>, "side" | "align" | "sideOffset" | "alignOffset" | "arrowPadding">;
const TooltipContent = React.forwardRef<HTMLDivElement, TooltipContentProps>(function TooltipContent({ children, side = "top", align, sideOffset = 8, alignOffset, arrowPadding, ...popupProps }, ref) {
  return (
    <Portal>
      <Positioner side={side} align={align} sideOffset={sideOffset} alignOffset={alignOffset} arrowPadding={arrowPadding}>
        <Popup {...popupProps} ref={ref}>{children}<Arrow /></Popup>
      </Positioner>
    </Portal>
  );
});
TooltipContent.displayName = "TooltipContent";

/** Native hidden inputs retain validation; the visible control anchors the hint. */
export function withNativeValidationTooltip<C extends React.ElementType>(Component: C): C {
  const Control = React.forwardRef<HTMLElement, {
    inputRef?: React.Ref<HTMLInputElement>;
    onBlur?: React.FocusEventHandler<HTMLElement>;
  }>(function NativeValidationControl({ inputRef, onBlur, ...props }, ref) {
    const focusTarget = React.useRef<HTMLElement>(null);
    const validation = useValidationTooltip<HTMLInputElement>({}, focusTarget);
    const setControlRef = React.useCallback((node: HTMLElement | null) => {
      focusTarget.current = node;
      if (typeof ref === "function") return ref(node);
      if (ref) ref.current = node;
    }, [ref]);
    const setInputRef = React.useCallback((node: HTMLInputElement | null) => {
      validation.inputRef(node);
      if (typeof inputRef === "function") return inputRef(node);
      if (inputRef) inputRef.current = node;
    }, [inputRef, validation.inputRef]);
    return <TooltipHint ref={setControlRef} content={validation.message} open={Boolean(validation.message)} onOpenChange={validation.onOpenChange}>
      {React.createElement(Component as React.ElementType, {
        ...props,
        inputRef: setInputRef,
        onBlur: (event: React.FocusEvent<HTMLElement>) => { onBlur?.(event); validation.onOpenChange(false); },
      })}
    </TooltipHint>;
  });
  return Control as unknown as C;
}

/** One composition for text hints, including programmatic native validation. */
const TooltipHint = React.forwardRef<HTMLElement, Omit<TriggerProps, "children" | "render" | "content"> & {
  children: React.ReactElement;
  content: React.ReactNode;
  open?: boolean;
  onOpenChange?: React.ComponentProps<typeof BaseTooltip.Root>["onOpenChange"];
}>(function TooltipHint({ children, content, open, onOpenChange, ...props }, ref) {
  const [internalOpen, setInternalOpen] = React.useState(false);
  const shown = Boolean(content) && (open ?? internalOpen);
  const descriptionId = React.useId();
  const generatedTriggerId = React.useId();
  const childProps = children.props as React.HTMLAttributes<HTMLElement>;
  const triggerId = props.id ?? childProps.id ?? generatedTriggerId;
  const description = [...new Set([childProps["aria-describedby"], props["aria-describedby"], shown ? descriptionId : undefined].filter(Boolean))].join(" ") || undefined;
  // Render-element props win, including an explicit undefined description.
  const target = React.cloneElement(children as React.ReactElement<React.HTMLAttributes<HTMLElement>>, { "aria-describedby": description });
  return <Tooltip.Root open={shown} disabled={!content} triggerId={triggerId} onOpenChange={(next, details) => { if (open === undefined) setInternalOpen(next); onOpenChange?.(next, details); }}>
    <Tooltip.Trigger {...props} id={triggerId} aria-describedby={description} ref={ref} render={target} />
    <TooltipContent id={descriptionId}>{content}</TooltipContent>
  </Tooltip.Root>;
});

export { Tooltip, TooltipProvider, TooltipTrigger, TooltipContent, TooltipHint };
