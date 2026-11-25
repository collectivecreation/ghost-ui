"use client";

import { Drawer as BaseDrawer } from "@base-ui/react/drawer";
import { useRender } from "@base-ui/react/use-render";
import * as React from "react";

import { styled } from "./base-styled";
import { OverlayHeader, OverlayCore, OverlayFooter } from "./overlay-regions";
import "./drawer.css";

const SEARCH_SNAP_POINTS = [0.7];
const SearchDrawer = React.createContext(false);
const FullSnap = React.createContext(false);
const Direction = React.createContext<BaseDrawer.Root.Props["swipeDirection"]>("down");
const AutoGrip = React.createContext(false);

function Root<Payload>({ search, ...props }: BaseDrawer.Root.Props<Payload> & {
  /** Give a bottom search drawer one stable snap point. Use Core for scrollable results. */
  search?: boolean;
}) {
  const [snapPoint, setSnapPoint] = React.useState(props.defaultSnapPoint === undefined ? props.snapPoints?.[0] ?? null : props.defaultSnapPoint);
  const currentSnapPoint = props.snapPoint === undefined ? snapPoint : props.snapPoint;
  return (
    <SearchDrawer.Provider value={search === true}><FullSnap.Provider value={currentSnapPoint === 1}><Direction.Provider value={props.swipeDirection ?? "down"}>
      <BaseDrawer.Root
        {...(search === undefined || props.snapPoints !== undefined ? {} : {
          snapPoints: search ? SEARCH_SNAP_POINTS : undefined,
          snapPoint: search ? SEARCH_SNAP_POINTS[0] : null,
        })}
        {...props}
        onSnapPointChange={(next, details) => {
          props.onSnapPointChange?.(next, details);
          if (!details.isCanceled) setSnapPoint(next);
        }}
      />
    </Direction.Provider></FullSnap.Provider></SearchDrawer.Provider>
  );
}

// Viewport owns gestures; region grips stay outside Core's text-selection boundary.
const GripRegion = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<"div">>(
  (props, ref) => <div aria-hidden="true" {...props} ref={ref} />,
);
const Grip = /* @__PURE__ */ styled(GripRegion, "ui-drawer-handle");

function containsPart(children: React.ReactNode, part: React.ElementType): boolean {
  return React.Children.toArray(children).some(child => React.isValidElement<{children?: React.ReactNode}>(child)
    && (child.type === part || (child.type as {drawerPart?: React.ElementType}).drawerPart === part || containsPart(child.props.children, part)));
}

const Header = styled(React.forwardRef<HTMLElement, React.ComponentPropsWithoutRef<typeof OverlayHeader>>(
  function DrawerHeader({children, ...props}, ref) {
    const automatic = React.useContext(AutoGrip);
    const direction = React.useContext(Direction);
    return <OverlayHeader {...props} ref={ref}>
      {automatic && direction === "down" && !containsPart(children, Grip) && <Grip data-drawer-auto-grip=""/>}
      {children}
    </OverlayHeader>;
  },
), "ui-overlay-header ui-drawer-header");
const Footer = styled(React.forwardRef<HTMLElement, React.ComponentPropsWithoutRef<typeof OverlayFooter>>(
  function DrawerFooter({children, ...props}, ref) {
    const automatic = React.useContext(AutoGrip);
    const direction = React.useContext(Direction);
    return <OverlayFooter {...props} ref={ref}>
      {children}
      {automatic && direction === "up" && !containsPart(children, Grip) && <Grip data-drawer-auto-grip=""/>}
    </OverlayFooter>;
  },
), "ui-overlay-footer ui-drawer-footer");

const RegionContent = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<typeof BaseDrawer.Content>>(
  function DrawerRegionContent({render, className, style, children, ...props}, ref) {
    return useRender({defaultTagName:"div", render, ref, state:{}, props:{...props,
      className:typeof className === "function" ? className({}) : className,
      style:typeof style === "function" ? style({}) : style, children}});
  },
);
const Content = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<typeof BaseDrawer.Content>>(
  function DrawerContent(props, ref) {
    // Region layouts protect Core text without blocking Header/Footer grip drags.
    const Part = containsPart(props.children, Header) || containsPart(props.children, Footer) ? RegionContent : BaseDrawer.Content;
    return <Part {...props} ref={ref}/>;
  },
);

export type DrawerBackdropProps = React.ComponentPropsWithoutRef<typeof BaseDrawer.Backdrop> & {
  /** Keep modal behavior while making the backdrop visually transparent. */
  dimmed?: boolean;
};
const Backdrop = React.forwardRef<HTMLDivElement, DrawerBackdropProps>(function DrawerBackdrop(
  {dimmed = true, forceRender = true, ...props}, ref,
) {
  // A closed outer Root (such as an app utility host) must not suppress this scrim.
  return <BaseDrawer.Backdrop {...props} forceRender={forceRender} ref={ref} data-dimmed={dimmed ? "" : undefined}/>;
});

export type DrawerPopupProps = React.ComponentPropsWithoutRef<typeof BaseDrawer.Popup> & {
  /** Show a grip on top/bottom drawers by default. Side grips remain opt-in. */
  grip?: boolean;
};
const Popup = React.forwardRef<HTMLDivElement, DrawerPopupProps>(
  function DrawerPopup({ grip = true, children, className, ...props }, ref) {
    const search = React.useContext(SearchDrawer);
    const fullSnap = React.useContext(FullSnap);
    const direction = React.useContext(Direction);
    const automatic = grip && !containsPart(children, Grip);
    const vertical = direction === "up" || direction === "down";
    const edgeRegion = direction === "up" ? Footer : Header;
    const FallbackRegion = edgeRegion;
    return (
      <AutoGrip.Provider value={automatic}>
      <BaseDrawer.Popup {...props} ref={ref} data-full-snap={fullSnap ? "" : undefined} className={search
        ? (state) => `ui-drawer--snap ${(typeof className === "function" ? className(state) : className) ?? ""}`
        : className}>
        {automatic && vertical && !containsPart(children, edgeRegion) && <FallbackRegion data-drawer-grip-only="" aria-hidden="true"/>}
        {children}
      </BaseDrawer.Popup>
      </AutoGrip.Provider>
    );
  },
);

export type DrawerViewportProps = React.ComponentPropsWithoutRef<typeof BaseDrawer.Viewport> & {
  gap?: "inset" | "flush";
  mobileSize?: "peek" | "full";
};
const Viewport = React.forwardRef<HTMLDivElement, DrawerViewportProps>(function DrawerViewport(
  { gap = "inset", mobileSize = "peek", className, ...props }, ref,
) {
  return <BaseDrawer.Viewport {...props} ref={ref} className={state => [
    `ui-drawer-viewport--gap-${gap}`,
    `ui-drawer-viewport--mobile-${mobileSize}`,
    typeof className === "function" ? className(state) : className,
  ].filter(Boolean).join(" ")} />;
});

export const Drawer = {
  ...BaseDrawer,
  Root,
  // Base UI owns the trigger and close semantics. Callers compose the
  // canonical Button through Base UI's `render` prop.
  Trigger: BaseDrawer.Trigger,
  Portal: /* @__PURE__ */ styled(BaseDrawer.Portal, "ui-overlay-portal ui-drawer-portal"),
  Backdrop: /* @__PURE__ */ styled(Backdrop, "ui-backdrop ui-drawer-backdrop"),
  Popup: /* @__PURE__ */ styled(Popup, "ui-drawer"),
  Grip,
  Title: /* @__PURE__ */ styled(BaseDrawer.Title, "ui-title"),
  Description: /* @__PURE__ */ styled(BaseDrawer.Description, "ui-description"),
  Close: BaseDrawer.Close,
  Viewport: /* @__PURE__ */ styled(Viewport, "ui-drawer-viewport"),
  Content: /* @__PURE__ */ styled(Content, "ui-stack ui-drawer-content"),
  Header,
  Core: /* @__PURE__ */ styled(BaseDrawer.Content, "ui-overlay-core ui-drawer-core", <OverlayCore/>),
  Footer,
  SwipeArea: /* @__PURE__ */ styled(BaseDrawer.SwipeArea, "ui-drawer-swipe-area"),
  IndentBackground: /* @__PURE__ */ styled(BaseDrawer.IndentBackground, "ui-drawer-indent-background"),
  Indent: /* @__PURE__ */ styled(BaseDrawer.Indent, "ui-drawer-indent"),
};
