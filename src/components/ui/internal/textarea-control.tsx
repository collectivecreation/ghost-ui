"use client";

import "../foundation.css";
import * as React from "react";
import { useNativeResize } from "@/lib/use-native-resize";
import "../textarea.css";
import { TooltipHint } from "../tooltip";
import { useValidationTooltip } from "../validation-tooltip-internal";

/** One native-sized frame and inset mark shared by Textarea and InputGroup. */
export function ResizeGripFrame() {
  return <svg aria-hidden="true" className="ui-resize-grip-frame" focusable="false"><rect x="0.5" y="0.5" width="calc(100% - 1px)" height="calc(100% - 1px)" /><g className="ui-resize-grip-inset"><path className="ui-resize-grip-inset-arm-vertical" /><path className="ui-resize-grip-inset-bend" /><path className="ui-resize-grip-inset-arm-horizontal" /></g></svg>;
}

export function TouchResizeHandle({ targetRef }: { targetRef: React.RefObject<HTMLTextAreaElement | null> }) {
  const drag = React.useRef<{
    pointerId: number;
    x: number;
    y: number;
    width: number;
    height: number;
    horizontal: boolean;
    vertical: boolean;
  } | null>(null);

  return <span
    aria-hidden="true"
    className="ui-touch-resize-handle"
    onPointerDown={event => {
      const target = targetRef.current;
      if (!target || drag.current || !event.isPrimary || event.button !== 0) return;
      const style = target.ownerDocument.defaultView?.getComputedStyle(target);
      if (!style || !style.resize || style.resize === "none" || target.matches(":disabled")) return;
      const verticalWriting = /^(vertical|sideways)/.test(style.writingMode);
      const horizontal = ["both", "horizontal", verticalWriting ? "block" : "inline"].includes(style.resize);
      const vertical = ["both", "vertical", verticalWriting ? "inline" : "block"].includes(style.resize);
      const { pointerId, clientX: x, clientY: y } = event;
      event.preventDefault();
      event.currentTarget.setPointerCapture(pointerId);
      drag.current = { pointerId, x, y, width: parseFloat(style.width), height: parseFloat(style.height), horizontal, vertical };
    }}
    onPointerMove={event => {
      const start = drag.current;
      const target = targetRef.current;
      if (!start || !target || start.pointerId !== event.pointerId) return;
      if (start.horizontal) target.style.width = `${Math.max(0, start.width + event.clientX - start.x)}px`;
      if (start.vertical) target.style.height = `${Math.max(0, start.height + event.clientY - start.y)}px`;
    }}
    onLostPointerCapture={event => {
      if (drag.current?.pointerId === event.pointerId) drag.current = null;
    }}
  />;
}

function radiusPixels(value: string, extent: number) {
  const amount = parseFloat(value);
  if (!Number.isFinite(amount)) return 0;
  return value.endsWith("%") ? amount * extent / 100 : amount;
}

export function syncResizeGripFrame(host: HTMLElement, field: HTMLElement) {
  const hostRect = host.getBoundingClientRect();
  const fieldRect = field.getBoundingClientRect();
  const view = field.ownerDocument.defaultView;
  if (!view) return;
  const computed = view.getComputedStyle(field);
  if (host.classList.contains("ui-textarea-shell")) {
    host.toggleAttribute("data-touch-resizable", Boolean(computed.resize && computed.resize !== "none" && computed.overflow !== "visible" && computed.overflow !== "clip"));
  }
  const [cornerX = "0", cornerY = cornerX] = computed.borderBottomRightRadius.trim().split(/\s+/);
  const ghost = host.dataset.variant === "ghost";
  const radiusX = ghost ? 0 : radiusPixels(cornerX, fieldRect.width);
  const radiusY = ghost ? 0 : radiusPixels(cornerY, fieldRect.height);
  host.style.setProperty("--ui-resize-right-offset", `${hostRect.right - fieldRect.right}px`);
  host.style.setProperty("--ui-resize-bottom-offset", `${hostRect.bottom - fieldRect.bottom}px`);
  host.style.setProperty("--ui-resize-frame-width", `${fieldRect.width}px`);
  host.style.setProperty("--ui-resize-frame-height", `${fieldRect.height}px`);
  host.style.setProperty("--ui-resize-native-radius-x", `${radiusPixels(cornerX, fieldRect.width)}px`);
  host.style.setProperty("--ui-resize-native-radius-y", `${radiusPixels(cornerY, fieldRect.height)}px`);
  const inset = host.querySelector<SVGGElement>(".ui-resize-grip-inset");
  if (inset) {
    const borderRight = parseFloat(computed.borderRightWidth) || 0;
    const borderBottom = parseFloat(computed.borderBottomWidth) || 0;
    const strokeHalf = 2;
    const gap = ghost ? 4 : Math.min(4, Math.max(0, Math.min(radiusX - borderRight - strokeHalf - 0.5, radiusY - borderBottom - strokeHalf - 0.5)));
    // Keep the quarter bend drawable when the native radius cannot fit the inset stroke.
    const bendX = Math.max(0.5, radiusX - borderRight - strokeHalf - gap);
    const bendY = Math.max(0.5, radiusY - borderBottom - strokeHalf - gap);
    const insetX = borderRight + gap + strokeHalf;
    const insetY = borderBottom + gap + strokeHalf;
    const tangentX = fieldRect.width - insetX - bendX;
    const tangentY = fieldRect.height - insetY - bendY;
    const arm = 5;
    inset.querySelector(".ui-resize-grip-inset-arm-vertical")?.setAttribute("d", ghost ? "" : `M ${fieldRect.width - insetX} ${tangentY} V ${tangentY - arm}`);
    inset.querySelector(".ui-resize-grip-inset-bend")?.setAttribute("d", ghost ? "" : `M ${fieldRect.width - insetX} ${tangentY} A ${bendX} ${bendY} 0 0 1 ${tangentX} ${fieldRect.height - insetY}`);
    inset.querySelector(".ui-resize-grip-inset-arm-horizontal")?.setAttribute("d", ghost
      ? `M ${fieldRect.width - insetX} ${fieldRect.height - insetY} H ${fieldRect.width - insetX - 16}`
      : `M ${tangentX} ${fieldRect.height - insetY} H ${tangentX - arm}`);
  }
}

type TextareaControlProps = React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
  variant?: "outline" | "ghost" | "subtle";
  "data-variant"?: "outline" | "ghost" | "subtle";
};

/** Internal native control for compositions whose outer owner paints the resize grip. */
export const TextareaControl = React.forwardRef<HTMLTextAreaElement, TextareaControlProps>(
  function TextareaControl({ className, rows = 4, ...props }, ref) {
    const { variant: variantProp, "data-variant": dataVariant, onPointerDown, style, ...nativeProps } = props;
    const variant = variantProp ?? dataVariant ?? "outline";
    const nativeResize = useNativeResize(onPointerDown, !nativeProps.disabled);
    const validation = useValidationTooltip<HTMLTextAreaElement>(nativeProps);
    const rowStyle = { "--ui-textarea-rows": rows, ...style } as React.CSSProperties;
    return <TooltipHint content={validation.message} open={Boolean(validation.message)} onOpenChange={validation.onOpenChange}><textarea ref={ref} rows={rows} style={rowStyle} className={["ui-textarea", className].filter(Boolean).join(" ")} data-variant={variant} data-resize={style?.resize === "none" || nativeProps.disabled ? "none" : undefined} data-resizing={nativeResize.resizing || undefined} onPointerDown={nativeResize.onPointerDown} {...nativeProps} {...validation.handlers} aria-invalid={nativeProps["aria-invalid"] ?? (validation.message ? true : undefined)} /></TooltipHint>;
  },
);
