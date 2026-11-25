"use client";

import * as React from "react";
import { Popover as BasePopover } from "@base-ui/react/popover";
import type { Popover as BasePopoverType } from "@base-ui/react/popover";
import type { Drawer as BaseDrawer } from "@base-ui/react/drawer";
import { Drawer } from "./drawer";
import { Button, IconButton } from "./button";
import { styled } from "./base-styled";
import { OverlayHeader, OverlayCore, OverlayFooter } from "./overlay-regions";
import { ResponsiveOverlayContext, ResponsiveOverlayModalContext, responsivePart, useResponsiveOverlay } from "./internal/responsive-overlay";
import { PopoverArrowShape } from "./internal/popover-arrow";
import "./popover.css";

const DesktopPortal = /* @__PURE__ */ styled(BasePopover.Portal, "ui-overlay-portal");

export { PopoverArrowShape } from "./internal/popover-arrow";

function classNames<S>(base: string, className?: string | ((state: S) => string | undefined)) {
  return typeof className === "function" ? (state: S) => [base, className(state)].filter(Boolean).join(" ") : [base, className].filter(Boolean).join(" ");
}

type TriggerProps<Payload = unknown> = Omit<BasePopover.Trigger.Props<Payload>, "ref">;
type PositionerState = BasePopover.Positioner.State;
type RootChangeDetails = BasePopover.Root.ChangeEventDetails | BaseDrawer.Root.ChangeEventDetails;

const positionerProps = new Set(["anchor", "positionMethod", "side", "sideOffset", "align", "alignOffset", "collisionBoundary", "collisionPadding", "sticky", "arrowPadding", "disableAnchorTracking", "collisionAvoidance"]);

function drawerPositionerState(state: BaseDrawer.Viewport.State): PositionerState {
  return { open: state.open, side: "bottom", align: "center", anchorHidden: false, instant: undefined };
}

function drawerPopoverState(state: BaseDrawer.Popup.State): BasePopoverType.Popup.State {
  return { open: state.open, side: "bottom", align: "center", transitionStatus: state.transitionStatus, instant: undefined };
}
const Trigger = React.forwardRef<HTMLButtonElement, TriggerProps>(function Trigger({ render, openOnHover, delay, closeDelay, ...props }, ref) {
  const mobile = React.useContext(ResponsiveOverlayContext);
  // shortcut: Base UI 1.8 exposes attached store roles; recheck when upgrading its handle contract.
  const handle = props.handle as (NonNullable<TriggerProps["handle"]> & {
    subscribeStore: (notify: () => void) => () => void;
    store: object;
  }) | undefined;
  const subscribe = React.useCallback((notify: () => void) => handle?.subscribeStore(notify) ?? (() => {}), [handle]);
  const getSnapshot = React.useCallback(() => {
    const store = handle?.store;
    return !!store && "state" in store && typeof store.state === "object" && store.state !== null && "role" in store.state;
  }, [handle]);
  const detachedDrawer = React.useSyncExternalStore(subscribe, getSnapshot, () => false);
  const TriggerPart = mobile || detachedDrawer ? Drawer.Trigger : BasePopover.Trigger;
  return <TriggerPart {...props as any} {...(mobile || detachedDrawer ? {} : {openOnHover, delay, closeDelay})} ref={ref as any} render={render ?? <Button variant="subtle" />} />;
});
Trigger.displayName = "Popover.Trigger";

const Close = React.forwardRef<HTMLButtonElement, React.ComponentProps<typeof BasePopover.Close>>(function Close({ render, ...props }, ref) {
  const mobile = React.useContext(ResponsiveOverlayContext);
  const ClosePart = mobile ? Drawer.Close : BasePopover.Close;
  return <ClosePart {...props as any} ref={ref as any} render={render ?? <IconButton aria-label={props["aria-label"] ?? "Close"} variant="ghost" size="icon-xs" icon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6" /></svg>} />} />;
});
Close.displayName = "Popover.Close";

const Positioner = React.forwardRef<HTMLDivElement, React.ComponentProps<typeof BasePopover.Positioner>>(function Positioner({ className, sideOffset = 8, arrowPadding = 12, render, style, ...props }, ref) {
  const mobile = React.useContext(ResponsiveOverlayContext);
  const modal = React.useContext(ResponsiveOverlayModalContext);
  if (mobile) {
    const viewportProps = Object.fromEntries(Object.entries(props).filter(([key]) => !positionerProps.has(key)));
    const mobileRender = (typeof render === "function" ? (renderProps: any, state: BaseDrawer.Viewport.State) => render(renderProps, drawerPositionerState(state)) : render) as React.ComponentProps<typeof Drawer.Viewport>["render"];
    const mobileStyle = (typeof style === "function" ? (state: BaseDrawer.Viewport.State) => style(drawerPositionerState(state)) : style) as React.ComponentProps<typeof Drawer.Viewport>["style"];
    const mobileClassName = (state: BaseDrawer.Viewport.State) => [modal ? undefined : "ui-drawer-viewport--nonmodal", typeof className === "function" ? className(drawerPositionerState(state)) : className].filter(Boolean).join(" ");
    return <Drawer.VirtualKeyboardProvider><Drawer.Viewport {...viewportProps as any} ref={ref} render={mobileRender} style={mobileStyle} className={mobileClassName}>{modal && <Drawer.Backdrop />}{props.children}</Drawer.Viewport></Drawer.VirtualKeyboardProvider>;
  }
  return <BasePopover.Positioner {...props} render={render} style={style} ref={ref} sideOffset={sideOffset} arrowPadding={arrowPadding} className={classNames("ui-popover-positioner", className)} />;
});
Positioner.displayName = "Popover.Positioner";

const Popup = React.forwardRef<HTMLDivElement, React.ComponentProps<typeof BasePopover.Popup>>(function Popup({ className, render, style, ...props }, ref) {
  const mobile = React.useContext(ResponsiveOverlayContext);
  if (mobile) {
    const mobileRender = (typeof render === "function" ? (renderProps: any, state: BaseDrawer.Popup.State) => render(renderProps, drawerPopoverState(state)) : render) as React.ComponentProps<typeof Drawer.Popup>["render"];
    const mobileStyle = (typeof style === "function" ? (state: BaseDrawer.Popup.State) => style(drawerPopoverState(state)) : style) as React.ComponentProps<typeof Drawer.Popup>["style"];
    const mobileClassName = (typeof className === "function" ? (state: BaseDrawer.Popup.State) => className(drawerPopoverState(state)) : className) as React.ComponentProps<typeof Drawer.Popup>["className"];
    return <Drawer.Popup {...props as any} role="dialog" ref={ref as any}
      render={mobileRender} style={mobileStyle} className={mobileClassName}><Drawer.Content>{props.children}</Drawer.Content></Drawer.Popup>;
  }
  return <BasePopover.Popup {...props} render={render} style={style} ref={ref} className={classNames("ui-popover", className)} />;
});
Popup.displayName = "Popover.Popup";

const Portal = function Portal(props: React.ComponentProps<typeof BasePopover.Portal>) {
  const mobile = React.useContext(ResponsiveOverlayContext);
  const PortalPart = mobile ? Drawer.Portal : DesktopPortal;
  return <PortalPart {...props as any} />;
};

const Arrow = React.forwardRef<HTMLDivElement, React.ComponentProps<typeof BasePopover.Arrow>>(function Arrow({ className, children, ...props }, ref) {
  if (React.useContext(ResponsiveOverlayContext)) return null;
  return <BasePopover.Arrow {...props} ref={ref} className={classNames("ui-popover-arrow", className)}>{children ?? <PopoverArrowShape />}</BasePopover.Arrow>;
});
Arrow.displayName = "Popover.Arrow";

function Root<Payload>({ mobilePresentation = "popover", open, defaultOpen, onOpenChange, onOpenChangeComplete, ...props }: Omit<BasePopover.Root.Props<Payload>, "onOpenChange" | "onOpenChangeComplete" | "handle"> & {
  mobilePresentation?: "popover" | "drawer";
  handle?: BasePopover.Root.Props<Payload>["handle"] | React.ComponentProps<typeof Drawer.Root>["handle"];
  onOpenChange?: (open: boolean, details: RootChangeDetails) => void;
  onOpenChangeComplete?: (open: boolean) => void;
}) {
  const [internalOpen, setInternalOpen] = React.useState(defaultOpen ?? false);
  const currentOpen = open ?? internalOpen;
  const responsive = useResponsiveOverlay(currentOpen, defaultOpen, mobilePresentation === "drawer");
  const RootPart = (responsive.mobile ? Drawer.Root : BasePopover.Root) as React.ComponentType<any>;
  const modal = props.modal ?? responsive.mobile;
  return <ResponsiveOverlayContext.Provider value={responsive.mobile}><ResponsiveOverlayModalContext.Provider value={modal === true}><RootPart {...props} open={currentOpen} handle={props.handle as any} modal={modal}
    onOpenChange={(next: boolean, details: RootChangeDetails) => { onOpenChange?.(next, details); if (open === undefined) { if (!details.isCanceled) setInternalOpen(next); responsive.onOpenChange(next, details.isCanceled); } }}
    onOpenChangeComplete={(next: boolean) => { onOpenChangeComplete?.(next); responsive.onOpenChangeComplete(next); }} /></ResponsiveOverlayModalContext.Provider></ResponsiveOverlayContext.Provider>;
}

const Title = React.forwardRef<HTMLHeadingElement, React.ComponentProps<typeof BasePopover.Title>>(function Title(props, ref) {
  const mobile = React.useContext(ResponsiveOverlayContext);
  const TitlePart = mobile ? Drawer.Title : BasePopover.Title;
  return <TitlePart {...props as any} ref={ref as any} className={mobile ? props.className : classNames("ui-popover-title", props.className)} />;
});

const Description = React.forwardRef<HTMLParagraphElement, React.ComponentProps<typeof BasePopover.Description>>(function Description(props, ref) {
  const mobile = React.useContext(ResponsiveOverlayContext);
  const DescriptionPart = mobile ? Drawer.Description : BasePopover.Description;
  return <DescriptionPart {...props as any} ref={ref as any} className={mobile ? props.className : classNames("ui-popover-description", props.className)} />;
});

export const Popover = {
  ...BasePopover,
  Root,
  Portal,
  Trigger: Trigger as <Payload>(props: TriggerProps<Payload> & React.RefAttributes<HTMLElement>) => React.JSX.Element,
  Close,
  Positioner,
  Popup,
  Arrow,
  Header: responsivePart(/* @__PURE__ */ styled(OverlayHeader, "ui-overlay-header ui-popover-header"), Drawer.Header),
  Core: responsivePart(/* @__PURE__ */ styled(OverlayCore, "ui-overlay-core ui-popover-core"), Drawer.Core),
  Footer: responsivePart(/* @__PURE__ */ styled(OverlayFooter, "ui-overlay-footer ui-popover-footer"), Drawer.Footer),
  Title,
  Description,
};
