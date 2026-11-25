"use client";

import { forwardRef, isValidElement, Fragment, type ComponentPropsWithoutRef, type ReactElement, type ReactNode } from "react";
import { Separator } from "./separator";
import "./marker.css";

export type MarkerVariant = "note" | "separator" | "status";
/** The conversation meaning carried by a marker. */
export type MarkerKind =
  | "note"
  | "status"
  | "time"
  | "date"
  | "last-conversation"
  | "last-read"
  | "unread"
  | "person-joined"
  | "agent-joined"
  | "person-left"
  | "agent-left"
  | "handoff"
  | "conversation-started"
  | "conversation-ended";

export interface MarkerProps extends ComponentPropsWithoutRef<"div"> {
  variant?: MarkerVariant;
  /** Identifies the boundary or event instead of leaving it as decoration. */
  kind?: MarkerKind;
  label?: string;
  children?: ReactNode;
}

export interface MarkerContentProps extends ComponentPropsWithoutRef<"span"> {
  children?: ReactNode;
}

function hasMarkerContent(children: ReactNode): boolean {
  if (children === null || children === undefined || typeof children === "boolean") return false;
  if (typeof children === "string") return children.trim().length > 0;
  if (Array.isArray(children)) return children.some(hasMarkerContent);
  if (isValidElement(children) && (children.type === Fragment || children.type === MarkerContent)) {
    return hasMarkerContent((children as ReactElement<{ children?: ReactNode }>).props.children);
  }
  return true;
}

const markerKindsByVariant: Record<MarkerVariant, MarkerKind> = {
  note: "note",
  separator: "date",
  status: "status",
};

export const MarkerContent = forwardRef<HTMLSpanElement, MarkerContentProps>(function MarkerContent(
  { className, children, ...props },
  ref,
) {
  const classes = ["ui-marker-content", className].filter(Boolean).join(" ");
  return (
    <span ref={ref} className={classes} {...props}>
      {children}
    </span>
  );
});

export const Marker = forwardRef<HTMLDivElement, MarkerProps>(function Marker(
  { variant: explicitVariant, kind: explicitKind, label, children, className, role, ...props },
  ref,
) {
  if (!hasMarkerContent(children)) return null;
  const kind = explicitKind ?? markerKindsByVariant[explicitVariant ?? "note"];
  const variant = explicitVariant ?? (kind === "status" ? "status" : "separator");
  const classes = ["ui-marker", `ui-marker--${variant}`, `ui-marker--kind-${kind}`, className].filter(Boolean).join(" ");
  const resolvedRole = role ?? (kind === "status" ? "status" : undefined);
  return (
    <div
      ref={ref}
      className={classes}
      data-variant={variant}
      data-kind={kind}
      role={resolvedRole}
      aria-label={label}
      {...props}
    >
      {variant !== "note" && <Separator aria-hidden="true" />}
      {isValidElement(children) && children.type === MarkerContent ? children : <MarkerContent>{children}</MarkerContent>}
      {variant !== "note" && <Separator aria-hidden="true" />}
    </div>
  );
});
