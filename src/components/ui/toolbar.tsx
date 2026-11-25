"use client";

import * as React from "react";
import { Toolbar as BaseToolbar } from "@base-ui/react/toolbar";

import { styled } from "./base-styled";
import { Button } from "./button";
import { Input } from "./input";
import { linkPart } from "./link-part";
import { Separator } from "./separator";
import "./toolbar.css";

const ToolbarOrientationContext = React.createContext<"horizontal" | "vertical">("horizontal");

type ToolbarRootProps = React.ComponentProps<typeof BaseToolbar.Root> & { variant?: "ghost" | "outline" };
const ToolbarRoot = React.forwardRef<HTMLDivElement, ToolbarRootProps>(function ToolbarRoot(
  { orientation = "horizontal", variant = "ghost", className, ...props }, ref,
) {
  return <ToolbarOrientationContext.Provider value={orientation}>
    <BaseToolbar.Root {...props} ref={ref} orientation={orientation} data-variant={variant} className={typeof className === "function"
      ? (state) => ["ui-toolbar", className(state)].filter(Boolean).join(" ")
      : ["ui-toolbar", className].filter(Boolean).join(" ")} />
  </ToolbarOrientationContext.Provider>;
});

const ToolbarButton = React.forwardRef<HTMLButtonElement, React.ComponentProps<typeof BaseToolbar.Button>>(
  function ToolbarButton({ render, ...props }, ref) {
    return <BaseToolbar.Button ref={ref} render={render ?? <Button variant="ghost" size="base" shape="square" />} {...props} />;
  },
);

const ToolbarInput = React.forwardRef<HTMLInputElement, React.ComponentProps<typeof BaseToolbar.Input>>(
  function ToolbarInput({ render, ...props }, ref) {
    return <BaseToolbar.Input ref={ref} render={render ?? <Input />} {...props} />;
  },
);

const ToolbarSeparator = React.forwardRef<HTMLDivElement, React.ComponentProps<typeof BaseToolbar.Separator>>(
  function ToolbarSeparator({ render, orientation, ...props }, ref) {
    const toolbarOrientation = React.useContext(ToolbarOrientationContext);
    const resolved = orientation ?? (toolbarOrientation === "horizontal" ? "vertical" : "horizontal");
    return <BaseToolbar.Separator ref={ref} orientation={resolved} render={render ?? <Separator orientation={resolved} />} {...props} />;
  },
);

const ToolbarLink = /* @__PURE__ */ linkPart(BaseToolbar.Link);

export const Toolbar = {
  ...BaseToolbar,
  Root: ToolbarRoot,
  Group: /* @__PURE__ */ styled(BaseToolbar.Group, "ui-toolbar-group"),
  Button: ToolbarButton,
  Input: ToolbarInput,
  Link: ToolbarLink,
  Separator: ToolbarSeparator,
};
