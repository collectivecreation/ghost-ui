"use client";

import * as React from "react";
import { PreviewCard as BasePreviewCard } from "@base-ui/react/preview-card";

import { styled } from "./base-styled";
import { linkPart } from "./link-part";
import { PopoverArrowShape } from "./internal/popover-arrow";
import "./popover.css";
import "./preview-card.css";
import "./shared-background.css";

const PreviewCardTrigger = /* @__PURE__ */ linkPart(
  BasePreviewCard.Trigger,
  "always",
  "default",
);

const PreviewCardArrow = React.forwardRef<HTMLDivElement, React.ComponentProps<typeof BasePreviewCard.Arrow>>(function PreviewCardArrow({ children, className, ...props }, ref) {
  const classes = typeof className === "function"
    ? (state: BasePreviewCard.Arrow.State) => ["ui-popover-arrow", className(state)].filter(Boolean).join(" ")
    : ["ui-popover-arrow", className].filter(Boolean).join(" ");
  return <BasePreviewCard.Arrow {...props} ref={ref} className={classes}>{children ?? <PopoverArrowShape />}</BasePreviewCard.Arrow>;
});

function PreviewCardAction({ className, type = "button", ...props }: React.ComponentPropsWithRef<"button">) {
  return <button {...props} type={type} className={["ui-preview-action", className].filter(Boolean).join(" ")} />;
}

export const PreviewCard = {
  ...BasePreviewCard,
  Portal: /* @__PURE__ */ styled(BasePreviewCard.Portal, "ui-overlay-portal"),
  Trigger: PreviewCardTrigger,
  Positioner: /* @__PURE__ */ styled(
    BasePreviewCard.Positioner,
    "ui-positioner",
  ),
  Popup: /* @__PURE__ */ styled(BasePreviewCard.Popup, "ui-popup ui-preview ui-popover"),
  Arrow: PreviewCardArrow,
  Action: PreviewCardAction,
};
