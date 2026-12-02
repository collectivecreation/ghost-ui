"use client";

import "./foundation.css";
import { createContext, forwardRef, useCallback, useContext, useLayoutEffect, useRef, type ComponentProps } from "react";
import { Input, type InputControlSize, type InputVariant } from "./input";
import { InputAppearanceContext } from "./internal/input-appearance";
import type { TextareaResizeGrip } from "./textarea";
import { ResizeGripFrame, TextareaControl, syncResizeGripFrame } from "./internal/textarea-control";
import { useNativeResize } from "@/lib/use-native-resize";
import "./input-group.css";

type GroupAppearance = { controlSize?: InputControlSize; variant?: InputVariant; layout?: RootProps["layout"] };
const GroupContext = createContext<GroupAppearance>({});

type RootProps = ComponentProps<"div"> & {
  /** Keep the established single-line group by default; multiline stacks its addon row below the control. */
  layout?: "single" | "multiline" | "floating";
  /** Omit to retain sizing inferred from the control. */
  controlSize?: InputControlSize;
  variant?: "outline" | "subtle" | "ghost";
  resizeGrip?: TextareaResizeGrip;
};
type AddonProps = ComponentProps<"span">;
type ControlProps = ComponentProps<typeof Input>;
type MultilineProps = ComponentProps<typeof TextareaControl>;

const Root = forwardRef<HTMLDivElement, RootProps>(function InputGroupRoot({ className, layout = "single", controlSize, variant: variantProp, resizeGrip = "dashed", onPointerDown, ...props }, ref) {
  const appearance = useContext(InputAppearanceContext);
  const variant = variantProp ?? appearance.variant ?? "outline";
  const nativeResize = useNativeResize(onPointerDown, layout !== "single");
  const nonResizableNoGrip = resizeGrip === "none" && props.style?.resize === "none";
  const paintHostRef = useRef<HTMLSpanElement>(null);
  const groupRef = useRef<HTMLDivElement>(null);
  const setGroupRef = useCallback((node: HTMLDivElement | null) => {
    groupRef.current = node;
    if (typeof ref === "function") ref(node);
    else if (ref) ref.current = node;
  }, [ref]);
  useLayoutEffect(() => {
    const host = paintHostRef.current;
    const group = groupRef.current;
    if (layout === "single" || nonResizableNoGrip || !host || !group) return;
    const syncPaintOffsets = () => syncResizeGripFrame(host, group);
    syncPaintOffsets();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(syncPaintOffsets);
    observer.observe(host);
    observer.observe(group);
    return () => observer.disconnect();
  }, [layout, nonResizableNoGrip, className, controlSize, variant, props.style]);
  const group = <div {...props} ref={setGroupRef} data-variant={variant} data-control-size={controlSize} data-layout={layout !== "single" ? layout : undefined} data-resize-grip={layout !== "single" ? resizeGrip : undefined} data-resize={props.style?.resize === "none" ? "none" : undefined} data-resizing={nativeResize.resizing || undefined} onPointerDown={nativeResize.onPointerDown} className={["ui-text-input-group", className].filter(Boolean).join(" ")} />;
  return <GroupContext.Provider value={{ controlSize, variant, layout }}>{layout === "single" ? group : <span ref={paintHostRef} className="ui-text-input-group-shell" data-layout={layout} data-variant={variant} data-resize-grip={resizeGrip} data-resize={props.style?.resize === "none" ? "none" : undefined} data-resizing={nativeResize.resizing || undefined}>{group}<ResizeGripFrame /></span>}</GroupContext.Provider>;
});

const Addon = forwardRef<HTMLSpanElement, AddonProps>(function InputGroupAddon({ className, ...props }, ref) {
  return <span {...props} ref={ref} className={["ui-text-input-group-addon", className].filter(Boolean).join(" ")} />;
});

/** Search header for a popup or inline result panel. Geometry comes from the theme. */
const Search = forwardRef<HTMLDivElement, Omit<RootProps, "layout" | "controlSize">>(function InputGroupSearch({ className, ...props }, ref) {
  return <Root {...props} ref={ref} layout="single" controlSize="base" className={["ui-text-input-group-search", "ui-search-header", className].filter(Boolean).join(" ")} />;
});

const Control = forwardRef<HTMLElement, ControlProps>(function InputGroupControl({ className, controlSize, variant, ...props }, ref) {
  const group = useContext(GroupContext);
  return <Input {...props} ref={ref} controlSize={controlSize ?? group.controlSize} variant={variant ?? group.variant} className={typeof className === "function" ? (state) => ["ui-text-input-group-control", className(state)].filter(Boolean).join(" ") : ["ui-text-input-group-control", className].filter(Boolean).join(" ")} />;
});

const Multiline = forwardRef<HTMLTextAreaElement, MultilineProps>(function InputGroupMultiline({ className, onInput, onSelect, variant, ...props }, ref) {
  const group = useContext(GroupContext);
  function revealEnd(control: HTMLTextAreaElement) {
    // Native caret scrolling can cross bottom padding; keep the final line above the fade.
    if (group.layout === "floating" && control.selectionStart === control.value.length && control.selectionEnd === control.value.length) control.scrollTop = control.scrollHeight;
  }
  return <TextareaControl {...props} variant={variant ?? (group.variant === "underline" ? "outline" : group.variant)} ref={ref} onInput={event => { onInput?.(event); revealEnd(event.currentTarget); }} onSelect={event => { onSelect?.(event); revealEnd(event.currentTarget); }} className={["ui-text-input-group-control", className].filter(Boolean).join(" ")} />;
});

/** One visible control boundary. Addons stay in caller-defined DOM order. */
export const InputGroup = { Root, Search, Addon, Control, Multiline };
