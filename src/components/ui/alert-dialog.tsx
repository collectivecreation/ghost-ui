"use client";

import { AlertDialog as BaseAlertDialog } from "@base-ui/react/alert-dialog";
import * as React from "react";
import type { Dialog as BaseDialog } from "@base-ui/react/dialog";
import type { Drawer as BaseDrawer } from "@base-ui/react/drawer";

import { styled } from "./base-styled";
import { Drawer } from "./drawer";
import { ResponsiveOverlayContext, ResponsiveOverlayViewportContext, responsivePart, useResponsiveOverlay } from "./internal/responsive-overlay";
import { OverlayHeader, OverlayCore, OverlayFooter } from "./overlay-regions";
import "./dialog.css";

const DesktopPortal = /* @__PURE__ */ styled(BaseAlertDialog.Portal, "ui-overlay-portal");
const DesktopBackdrop = /* @__PURE__ */ styled(BaseAlertDialog.Backdrop, "ui-backdrop");
const DesktopViewport = /* @__PURE__ */ styled(BaseAlertDialog.Viewport, "ui-dialog-viewport");
const DesktopPopup = /* @__PURE__ */ styled(BaseAlertDialog.Popup, "ui-dialog");

function dialogPopupState(state: BaseDrawer.Popup.State): BaseDialog.Popup.State {
  return { ...state, nestedDialogOpen: state.nestedDrawerOpen };
}

export const AlertDialog = {
  ...BaseAlertDialog,
  Root: function Root<Payload>({ mobilePresentation = "drawer", open, defaultOpen, onOpenChange, ...props }: Omit<BaseAlertDialog.Root.Props<Payload>, "onOpenChange" | "handle"> & {
    mobilePresentation?: "drawer" | "dialog";
    handle?: BaseAlertDialog.Root.Props<Payload>["handle"] | React.ComponentProps<typeof Drawer.Root>["handle"];
    onOpenChange?: (open: boolean, details: BaseAlertDialog.Root.ChangeEventDetails | BaseDrawer.Root.ChangeEventDetails) => void;
  }) {
    const [internalOpen, setInternalOpen] = React.useState(defaultOpen ?? false);
    const currentOpen = open ?? internalOpen;
    const responsive = useResponsiveOverlay(currentOpen, defaultOpen, mobilePresentation === "drawer");
    const RootPart = (responsive.mobile ? Drawer.Root : BaseAlertDialog.Root) as React.ComponentType<any>;
    return <ResponsiveOverlayContext.Provider value={responsive.mobile}><ResponsiveOverlayViewportContext.Provider value={false}><RootPart {...props} open={currentOpen} handle={props.handle as any}
      {...(responsive.mobile ? { modal: true, disablePointerDismissal: true } : {})}
      onOpenChange={(next: boolean, details: BaseAlertDialog.Root.ChangeEventDetails | BaseDrawer.Root.ChangeEventDetails) => {
        onOpenChange?.(next, details);
        if (open === undefined) {
          if (!details.isCanceled) setInternalOpen(next);
          responsive.onOpenChange(next, details.isCanceled);
        }
      }}
      onOpenChangeComplete={(next: boolean) => { props.onOpenChangeComplete?.(next); responsive.onOpenChangeComplete(next); }} /></ResponsiveOverlayViewportContext.Provider></ResponsiveOverlayContext.Provider>;
  },
  Portal: React.forwardRef<HTMLDivElement, React.ComponentProps<typeof BaseAlertDialog.Portal>>(function Portal(props, ref) {
    const mobile = React.useContext(ResponsiveOverlayContext);
    const PortalPart = mobile ? Drawer.Portal : DesktopPortal;
    return <PortalPart {...props} ref={ref as any} />;
  }),
  // Keep behavior parts unstyled so callers can compose the canonical Button
  // through Base UI's render prop without creating a class-only lookalike.
  Trigger: BaseAlertDialog.Trigger,
  Backdrop: React.forwardRef<HTMLDivElement, React.ComponentProps<typeof BaseAlertDialog.Backdrop>>(function Backdrop(props, ref) {
    const mobile = React.useContext(ResponsiveOverlayContext);
    const BackdropPart = mobile ? Drawer.Backdrop : DesktopBackdrop;
    return <BackdropPart {...props} ref={ref as any} />;
  }),
  Viewport: React.forwardRef<HTMLDivElement, React.ComponentProps<typeof Drawer.Viewport>>(function Viewport(props, ref) {
    const mobile = React.useContext(ResponsiveOverlayContext);
    const ViewportPart = mobile ? Drawer.Viewport : DesktopViewport;
    return <ResponsiveOverlayViewportContext.Provider value={mobile}>{mobile ? <Drawer.VirtualKeyboardProvider><ViewportPart {...props} ref={ref as any}/></Drawer.VirtualKeyboardProvider> : <ViewportPart {...props} ref={ref as any}/>}</ResponsiveOverlayViewportContext.Provider>;
  }),
  Popup: React.forwardRef<HTMLDivElement, React.ComponentProps<typeof BaseAlertDialog.Popup>>(function Popup({ className, children, render, style, ...props }, ref) {
    const mobile = React.useContext(ResponsiveOverlayContext);
    const inViewport = React.useContext(ResponsiveOverlayViewportContext);
    if (!mobile) return <DesktopPopup {...props} render={render} style={style} ref={ref} className={className}>{children}</DesktopPopup>;
    const mobileRender = (typeof render === "function" ? (renderProps: any, state: BaseDrawer.Popup.State) => render(renderProps, dialogPopupState(state)) : render) as React.ComponentProps<typeof Drawer.Popup>["render"];
    const mobileStyle = (typeof style === "function" ? (state: BaseDrawer.Popup.State) => style(dialogPopupState(state)) : style) as React.ComponentProps<typeof Drawer.Popup>["style"];
    const popup = <Drawer.Popup {...props} role="alertdialog" ref={ref as any}
      render={mobileRender}
      style={mobileStyle}
      className={typeof className === "function" ? (state) => className(dialogPopupState(state)) : className}><Drawer.Content>{children}</Drawer.Content></Drawer.Popup>;
    return inViewport ? popup : <Drawer.VirtualKeyboardProvider><Drawer.Viewport>{popup}</Drawer.Viewport></Drawer.VirtualKeyboardProvider>;
  }),
  Title: /* @__PURE__ */ styled(BaseAlertDialog.Title, "ui-title"),
  Description: /* @__PURE__ */ styled(BaseAlertDialog.Description, "ui-description"),
  Close: BaseAlertDialog.Close,
  Header: responsivePart(/* @__PURE__ */ styled(OverlayHeader, "ui-overlay-header ui-dialog-header"), Drawer.Header),
  Core: responsivePart(/* @__PURE__ */ styled(OverlayCore, "ui-overlay-core ui-dialog-core"), Drawer.Core),
  Footer: responsivePart(/* @__PURE__ */ styled(OverlayFooter, "ui-overlay-footer ui-dialog-footer"), Drawer.Footer),
};
