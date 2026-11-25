"use client";

import * as React from "react";
import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import type { Drawer as BaseDrawer } from "@base-ui/react/drawer";

import { styled } from "./base-styled";
import { Drawer } from "./drawer";
import { OverlayHeader, OverlayCore, OverlayFooter } from "./overlay-regions";
import { ResponsiveOverlayContext, ResponsiveOverlayViewportContext, ResponsiveOverlayModalContext, responsivePart, useResponsiveOverlay } from "./internal/responsive-overlay";
import "./dialog.css";

const DesktopPortal = /* @__PURE__ */ styled(BaseDialog.Portal, "ui-overlay-portal");
const DesktopBackdrop = /* @__PURE__ */ styled(BaseDialog.Backdrop, "ui-backdrop");
const DesktopViewport = /* @__PURE__ */ styled(BaseDialog.Viewport, "ui-dialog-viewport");
const DesktopPopup = /* @__PURE__ */ styled(BaseDialog.Popup, "ui-dialog");
type ResponsiveRootChangeDetails = BaseDialog.Root.ChangeEventDetails | BaseDrawer.Root.ChangeEventDetails;
function dialogPopupState(state: BaseDrawer.Popup.State): BaseDialog.Popup.State {
  return { ...state, nestedDialogOpen: state.nestedDrawerOpen };
}

function hasFooterContent(children:React.ReactNode):boolean {
  return React.Children.toArray(children).some(child=>React.isValidElement<{children?:React.ReactNode}>(child)&&child.type===React.Fragment?hasFooterContent(child.props.children):child!=="");
}

const Footer=React.forwardRef<HTMLElement,React.ComponentPropsWithoutRef<"footer">>(function DialogFooter({children,className,...props},ref){
  const mobile = React.useContext(ResponsiveOverlayContext);
  const Part = mobile ? Drawer.Footer : OverlayFooter;
  return hasFooterContent(children)?<Part {...props} ref={ref} className={[mobile ? undefined : "ui-overlay-footer ui-dialog-footer",className].filter(Boolean).join(" ")}>{children}</Part>:null;
});

export const Dialog = {
  ...BaseDialog,
  Root: function Root<Payload>({ mobilePresentation = "drawer", open, defaultOpen, onOpenChange, onOpenChangeComplete, ...props }: Omit<BaseDialog.Root.Props<Payload>, "onOpenChange" | "onOpenChangeComplete" | "handle"> & {
    mobilePresentation?: "drawer" | "dialog";
    handle?: BaseDialog.Root.Props<Payload>["handle"] | React.ComponentProps<typeof Drawer.Root>["handle"];
    onOpenChange?: (open: boolean, details: ResponsiveRootChangeDetails) => void;
    onOpenChangeComplete?: (open: boolean) => void;
  }) {
    const [internalOpen, setInternalOpen] = React.useState(defaultOpen ?? false);
    const currentOpen = open ?? internalOpen;
    const responsive = useResponsiveOverlay(currentOpen, defaultOpen, mobilePresentation === "drawer");
    const RootPart = (responsive.mobile ? Drawer.Root : BaseDialog.Root) as React.ComponentType<any>;
    return <ResponsiveOverlayContext.Provider value={responsive.mobile}><ResponsiveOverlayModalContext.Provider value={props.modal === undefined || props.modal === true}><ResponsiveOverlayViewportContext.Provider value={false}><RootPart {...props} open={currentOpen} handle={props.handle as any}
      onOpenChange={(next: boolean, details: ResponsiveRootChangeDetails) => { onOpenChange?.(next, details); if (open === undefined) { if (!details.isCanceled) setInternalOpen(next); responsive.onOpenChange(next, details.isCanceled); } }}
      onOpenChangeComplete={(next: boolean) => { onOpenChangeComplete?.(next); responsive.onOpenChangeComplete(next); }} /></ResponsiveOverlayViewportContext.Provider></ResponsiveOverlayModalContext.Provider></ResponsiveOverlayContext.Provider>;
  },
  Portal: React.forwardRef<HTMLDivElement, React.ComponentProps<typeof BaseDialog.Portal>>(function Portal(props, ref) {
    const mobile = React.useContext(ResponsiveOverlayContext);
    const PortalPart = mobile ? Drawer.Portal : DesktopPortal;
    return <PortalPart {...props} ref={ref as any} />;
  }),
  // Visible actions compose with Button/IconButton through Base UI's render prop.
  // Keep the behavior parts unstyled so they cannot impersonate Button.
  Trigger: BaseDialog.Trigger,
  Backdrop: React.forwardRef<HTMLDivElement, React.ComponentProps<typeof BaseDialog.Backdrop>>(function Backdrop(props, ref) {
    const mobile = React.useContext(ResponsiveOverlayContext);
    const BackdropPart = mobile ? Drawer.Backdrop : DesktopBackdrop;
    return <BackdropPart {...props} ref={ref as any} />;
  }),
  Viewport: React.forwardRef<HTMLDivElement, React.ComponentProps<typeof BaseDialog.Viewport>>(function Viewport({className, ...props}, ref) {
    const mobile = React.useContext(ResponsiveOverlayContext);
    const modal = React.useContext(ResponsiveOverlayModalContext);
    return <ResponsiveOverlayViewportContext.Provider value={mobile}>{mobile
      ? <Drawer.VirtualKeyboardProvider><Drawer.Viewport {...props} ref={ref} className={state => [modal ? undefined : "ui-drawer-viewport--nonmodal", typeof className === "function" ? className(state) : className].filter(Boolean).join(" ")}/></Drawer.VirtualKeyboardProvider>
      : <DesktopViewport {...props} ref={ref} className={className}/>}</ResponsiveOverlayViewportContext.Provider>;
  }),
  Popup: React.forwardRef<HTMLDivElement, React.ComponentProps<typeof BaseDialog.Popup>>(function Popup({ className, children, render, style, ...props }, ref) {
    const mobile = React.useContext(ResponsiveOverlayContext);
    const modal = React.useContext(ResponsiveOverlayModalContext);
    const inViewport = React.useContext(ResponsiveOverlayViewportContext);
    if (!mobile) return <DesktopPopup {...props} render={render} style={style} ref={ref} className={className}>{children}</DesktopPopup>;
    const mobileRender = (typeof render === "function" ? (renderProps: any, state: BaseDrawer.Popup.State) => render(renderProps, dialogPopupState(state)) : render) as React.ComponentProps<typeof Drawer.Popup>["render"];
    const mobileStyle = (typeof style === "function" ? (state: BaseDrawer.Popup.State) => style(dialogPopupState(state)) : style) as React.ComponentProps<typeof Drawer.Popup>["style"];
    const popup = <Drawer.Popup {...props} ref={ref as any}
      render={mobileRender}
      style={mobileStyle}
      className={typeof className === "function" ? (state) => className(dialogPopupState(state)) : className}><Drawer.Content>{children}</Drawer.Content></Drawer.Popup>;
    return inViewport ? popup : <Drawer.VirtualKeyboardProvider><Drawer.Viewport className={modal ? undefined : "ui-drawer-viewport--nonmodal"}>{popup}</Drawer.Viewport></Drawer.VirtualKeyboardProvider>;
  }),
  Title: /* @__PURE__ */ styled(BaseDialog.Title, "ui-title"),
  Description: /* @__PURE__ */ styled(BaseDialog.Description, "ui-description"),
  Close: BaseDialog.Close,
  Header: responsivePart(/* @__PURE__ */ styled(OverlayHeader, "ui-overlay-header ui-dialog-header"), Drawer.Header),
  Core: responsivePart(/* @__PURE__ */ styled(OverlayCore, "ui-overlay-core ui-dialog-core"), Drawer.Core),
  Footer,
};
