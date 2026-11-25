"use client";

import * as React from "react";
import { Fieldset as BaseFieldset } from "@base-ui/react/fieldset";

import { styled } from "./base-styled";
import "./fieldset.css";

export type FieldsetPartProps = React.ComponentPropsWithoutRef<"div">;

const Joint = React.forwardRef<HTMLDivElement, FieldsetPartProps & { layout?: "stacked" | "segmented" }>(function FieldsetJoint({ className, layout = "stacked", ...props }, ref) {
  return <div {...props} ref={ref} data-layout={layout} className={["ui-fieldset-joint", className].filter(Boolean).join(" ")} />;
});

const Row = React.forwardRef<HTMLDivElement, FieldsetPartProps & { stackOnMobile?: boolean }>(function FieldsetRow({ className, stackOnMobile = false, ...props }, ref) {
  return <div {...props} ref={ref} data-stack-on-mobile={stackOnMobile || undefined} className={["ui-fieldset-row", className].filter(Boolean).join(" ")} />;
});

const Cell = React.forwardRef<HTMLDivElement, FieldsetPartProps>(function FieldsetCell({ className, ...props }, ref) {
  return <div {...props} ref={ref} className={["ui-fieldset-cell", className].filter(Boolean).join(" ")} />;
});

export const Fieldset = {
  ...BaseFieldset,
  Root: /* @__PURE__ */ styled(BaseFieldset.Root, "ui-fieldset"),
  Legend: /* @__PURE__ */ styled(BaseFieldset.Legend, "ui-legend"),
  Joint,
  Row,
  Cell,
};
