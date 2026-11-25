import "./foundation.css";
import * as React from "react";
import { cn } from "@/lib/utils";
import "./empty-state.css";

export type EmptyStateAlign = "start" | "center";
export type EmptyStateSize = "sm" | "base";
export interface EmptyStateProps extends Omit<
  React.ComponentPropsWithoutRef<"div">,
  "title" | "align"
> {
  title: React.ReactNode;
  description?: React.ReactNode;
  media?: React.ReactNode;
  /** Give a direct SVG icon a subtle surface. Other media keeps its own size. */
  mediaBackground?: boolean;
  action?: React.ReactNode;
  /** CSS font size for the heading; defaults to the Input font-size token. */
  titleSize?: React.CSSProperties["fontSize"];
  headingLevel?: 2 | 3;
  align?: EmptyStateAlign;
  size?: EmptyStateSize;
}

/** A caller-owned empty state with optional media, description, and action. */
export function EmptyState({
  title,
  description,
  media,
  mediaBackground = true,
  action,
  titleSize,
  headingLevel = 2,
  align = "center",
  size = "base",
  className,
  ...props
}: EmptyStateProps) {
  const Heading = `h${headingLevel}` as "h2" | "h3";
  return (
    <div
      data-align={align}
      data-size={size}
      className={cn("ui-empty-state", className)}
      {...props}
    >
      {media != null && (
        <div className="ui-empty-state-media" data-background={mediaBackground} aria-hidden="true">
          {media}
        </div>
      )}
      <Heading className="ui-empty-state-title" style={{ fontSize: titleSize }}>{title}</Heading>
      {description != null && (
        <p className="ui-empty-state-description">{description}</p>
      )}
      {action != null && <div className="ui-empty-state-actions">{action}</div>}
    </div>
  );
}
