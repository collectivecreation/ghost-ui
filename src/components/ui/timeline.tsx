"use client";

import * as React from "react";
import "./foundation.css";
import "./timeline.css";

const cx = (...values: (string | undefined)[]) => values.filter(Boolean).join(" ");

export interface TimelineProps extends React.ComponentPropsWithoutRef<"ol"> {
  layout?: "inline" | "rail";
  density?: "comfortable" | "compact";
}

/** A caller-ordered event list. Data, dates and side effects stay with the host. */
export const Timeline = React.forwardRef<HTMLOListElement, TimelineProps>(
  function Timeline({ layout = "inline", density = "comfortable", className, ...props }, ref) {
    return <ol {...props} ref={ref} role={props.role ?? "list"} className={cx("ui-timeline", className)} data-layout={layout} data-density={density} />;
  },
);

export type TimelineItemProps = React.ComponentPropsWithoutRef<"li">;
export const TimelineItem = React.forwardRef<HTMLLIElement, TimelineItemProps>(
  function TimelineItem({ className, ...props }, ref) {
    return <li {...props} ref={ref} className={cx("ui-timeline__item", className)} />;
  },
);

export type TimelineIndicatorProps = React.ComponentPropsWithoutRef<"span">;
/** Decorative only. Put the event meaning and all actions in Content. */
export const TimelineIndicator = React.forwardRef<HTMLSpanElement, TimelineIndicatorProps>(
  function TimelineIndicator({ className, children, ...props }, ref) {
    return <span {...props} ref={ref} aria-hidden="true" className={cx("ui-timeline__indicator", className)}>
      {children ?? <span className="ui-timeline__dot" />}
    </span>;
  },
);

export type TimelineContentProps = React.ComponentPropsWithoutRef<"div">;
export const TimelineContent = React.forwardRef<HTMLDivElement, TimelineContentProps>(
  function TimelineContent({ className, ...props }, ref) {
    return <div {...props} ref={ref} className={cx("ui-timeline__content", className)} />;
  },
);

export type TimelineTimeProps = React.ComponentPropsWithoutRef<"time">;
/** Pass a native dateTime and its display text; Timeline never parses or sorts it. */
export const TimelineTime = React.forwardRef<HTMLTimeElement, TimelineTimeProps>(
  function TimelineTime({ className, ...props }, ref) {
    return <time {...props} ref={ref} className={cx("ui-timeline__time", className)} />;
  },
);
