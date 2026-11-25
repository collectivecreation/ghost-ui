import "./foundation.css";
import * as React from "react";
import "./shimmer.css";

export interface ShimmerProps extends React.ComponentPropsWithoutRef<"span"> {
  active?: boolean;
  variant?: "default" | "gradient";
  duration?: string;
  /** Tilt of the highlight band in degrees. Defaults to 100. */
  angle?: number;
}
export const Shimmer = React.forwardRef<HTMLSpanElement, ShimmerProps>(
  function Shimmer(
    {
      active = true,
      variant = "default",
      duration,
      angle,
      style,
      className,
      ...props
    },
    ref,
  ) {
    return (
      <span
        {...props}
        ref={ref}
        className={["ui-shimmer", className].filter(Boolean).join(" ")}
        data-active={active ? "true" : "false"}
        data-variant={variant}
        style={{
          ...style,
          ...(duration
            ? ({ "--shimmer-duration": duration } as React.CSSProperties)
            : {}),
          ...(typeof angle === "number" && Number.isFinite(angle)
            ? ({ "--shimmer-angle": `${angle}deg` } as React.CSSProperties)
            : {}),
        }}
      />
    );
  },
);
