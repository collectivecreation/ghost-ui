"use client";

import * as React from "react";

export type MobilePresentation = "drawer" | "dialog" | "popover";

export function useResponsiveOverlay(
  openProp: boolean | undefined,
  defaultOpen: boolean | undefined,
  drawerMode: boolean,
) {
  const [mobile, setMobile] = React.useState(false);
  const openCycle = React.useRef(false);
  const initialized = React.useRef(false);
  const closeFrame = React.useRef<number | undefined>(undefined);
  const restoredFocus = React.useRef<Element | null>(null);
  const cancelCloseFrame = () => {
    if (closeFrame.current !== undefined) cancelAnimationFrame(closeFrame.current);
    closeFrame.current = undefined;
  };
  React.useEffect(() => cancelCloseFrame, []);
  React.useLayoutEffect(() => {
    const previous = restoredFocus.current;
    restoredFocus.current = null;
    if (previous?.id && !previous.isConnected && document.activeElement === document.body) {
      document.getElementById(previous.id)?.focus({ preventScroll: true });
    }
  }, [mobile]);
  const refresh = React.useCallback(() => {
    setMobile(drawerMode && window.matchMedia?.("(max-width: 639px)").matches === true);
  }, [drawerMode]);

  React.useLayoutEffect(() => {
    const media = window.matchMedia?.("(max-width: 639px)");
    if (!initialized.current) {
      refresh();
      initialized.current = true;
      if (openProp === true || defaultOpen === true) openCycle.current = true;
    } else if (!openCycle.current) {
      refresh();
    }
    const update = () => { if (!openCycle.current) refresh(); };
    media?.addEventListener("change", update);
    return () => media?.removeEventListener("change", update);
  }, [defaultOpen, openProp, refresh]);

  React.useLayoutEffect(() => {
    if (openProp === true) { cancelCloseFrame(); openCycle.current = true; }
  }, [openProp]);

  return {
    mobile,
    onOpenChange(open: boolean, canceled = false) { if (open && !canceled) { cancelCloseFrame(); openCycle.current = true; } },
    onOpenChangeComplete(open: boolean) {
      if (!open) {
        cancelCloseFrame();
        // Let Base UI finish return-focus before replacing the closed owner.
        closeFrame.current = requestAnimationFrame(() => {
          closeFrame.current = undefined;
          restoredFocus.current = document.activeElement;
          openCycle.current = false;
          refresh();
        });
      }
    },
  };
}

export const ResponsiveOverlayContext = React.createContext(false);
export const ResponsiveOverlayViewportContext = React.createContext(false);
export const ResponsiveOverlayModalContext = React.createContext(true);

export function responsivePart<C extends React.ElementType>(desktop: C, drawer: C): C {
  const Part = React.forwardRef<unknown, Record<string, unknown>>(function ResponsivePart(props, ref) {
    const Component = React.useContext(ResponsiveOverlayContext) ? drawer : desktop;
    return React.createElement(Component as React.ElementType, {...props, ref});
  });
  // Keep canonical region identity available to Drawer layout composition.
  Object.assign(Part, {drawerPart: drawer});
  return Part as unknown as C;
}
