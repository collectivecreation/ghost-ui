"use client";

import "./foundation.css";
import * as React from "react";
import { ResizeGripFrame, TextareaControl, TouchResizeHandle, syncResizeGripFrame } from "./internal/textarea-control";
import "./textarea.css";

/**
 * A general-purpose native multiline control. Labels and business rules stay
 * with Field or the caller; this component only owns textarea presentation.
 * Compose Base UI Field.Control around it when field registration is needed.
 */
export type TextareaVariant = "outline" | "ghost" | "subtle";
export type TextareaResizeGrip = "dashed" | "inset" | "none";
type TextareaControlProps = React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
  /** Visual boundary. `outline` is the default field; `ghost` blends into copy; `subtle` uses a quiet fill. */
  variant?: TextareaVariant;
  "data-variant"?: TextareaVariant;
};
export type TextareaProps = TextareaControlProps & {
  /** Choose the native resize corner mark. */
  resizeGrip?: TextareaResizeGrip;
};

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea({ resizeGrip, className, style, ...props }, ref) {
    const variant = props.variant ?? props["data-variant"] ?? "outline";
    const effectiveGrip = resizeGrip ?? (variant === "ghost" ? "none" : "dashed");
    const shellRef = React.useRef<HTMLSpanElement>(null);
    const controlRef = React.useRef<HTMLTextAreaElement>(null);
    const setControlRef = React.useCallback((node: HTMLTextAreaElement | null) => {
      controlRef.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    }, [ref]);
    React.useLayoutEffect(() => {
      const shell = shellRef.current;
      const control = controlRef.current;
      if (!shell || !control) return;
      const syncPaintOffsets = () => syncResizeGripFrame(shell, control);
      syncPaintOffsets();
      if (typeof ResizeObserver === "undefined") return;
      const observer = new ResizeObserver(syncPaintOffsets);
      observer.observe(shell);
      observer.observe(control);
      return () => observer.disconnect();
    }, [variant, className, style]);
    const shellStyle = {
      width: style?.width,
      minWidth: style?.minWidth,
      maxWidth: style?.maxWidth,
      inlineSize: style?.inlineSize,
      minInlineSize: style?.minInlineSize,
      maxInlineSize: style?.maxInlineSize,
    } as React.CSSProperties;
    const { width: _width, inlineSize: _inlineSize, minWidth, maxWidth, minInlineSize, maxInlineSize, ...nativeStyle } = style ?? {};
    const controlStyle = {
      ...nativeStyle,
      ...(minWidth && !String(minWidth).includes("%") ? { minWidth } : {}),
      ...(maxWidth && !String(maxWidth).includes("%") ? { maxWidth } : {}),
      ...(minInlineSize && !String(minInlineSize).includes("%") ? { minInlineSize } : {}),
      ...(maxInlineSize && !String(maxInlineSize).includes("%") ? { maxInlineSize } : {}),
    } as React.CSSProperties;
    return <span ref={shellRef} className="ui-textarea-shell" data-variant={variant} data-resize-grip={effectiveGrip} data-resize={style?.resize === "none" || props.disabled ? "none" : undefined} style={shellStyle}><TextareaControl {...props} variant={variant} className={className} ref={setControlRef} style={controlStyle} /><ResizeGripFrame />{effectiveGrip !== "none" && <TouchResizeHandle targetRef={controlRef} />}</span>;
  },
);

Textarea.displayName = "Textarea";
