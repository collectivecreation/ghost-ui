import * as React from "react";
import "./resize-grip.css";

/** Shared presentation for Resizable and native Table/Grid resize transactions. */
export function ResizeGrip({
  axis = "vertical",
  state,
  className,
  ...props
}: React.ComponentProps<"span"> & {
  axis?: "vertical" | "horizontal";
  state?: "hover" | "active";
}) {
  return <span {...props} className={["ui-resize-grip", className].filter(Boolean).join(" ")} data-axis={axis} data-state={state} aria-hidden="true" />;
}
