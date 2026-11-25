"use client";

import * as React from "react";
import { NavigationMenu as BaseNavigationMenu } from "@base-ui/react/navigation-menu";

import { styled } from "./base-styled";
import { linkPart } from "./link-part";
import { Button } from "./button";
import { PopoverArrowShape } from "./popover";
import "./navigation-menu.css";
import "./shared-background.css";

const NavigationLink = /* @__PURE__ */ linkPart(BaseNavigationMenu.Link);
const StyledTrigger = /* @__PURE__ */ styled(BaseNavigationMenu.Trigger, "ui-menu-item ui-navigation-trigger");
const StyledPositioner = /* @__PURE__ */ styled(BaseNavigationMenu.Positioner, "ui-positioner ui-shared-background-motion ui-navigation-positioner");
const StyledLink = /* @__PURE__ */ styled(NavigationLink, "ui-menu-item ui-navigation-link");
const StyledArrow = /* @__PURE__ */ styled(BaseNavigationMenu.Arrow, "ui-popover-arrow ui-navigation-arrow");
const Arrow = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<typeof BaseNavigationMenu.Arrow>>(
  function NavigationArrow({ children, ...props }, ref) {
    return <StyledArrow {...props} ref={ref}>{children ?? <PopoverArrowShape />}</StyledArrow>;
  },
);
const Link = React.forwardRef<HTMLAnchorElement, React.ComponentPropsWithoutRef<typeof BaseNavigationMenu.Link>>(
  function NavigationLinkWithCurrent({ children, active, "aria-current": ariaCurrent, ...props }, ref) {
    return <StyledLink {...props} ref={ref} active={active} aria-current={ariaCurrent ?? (active ? "page" : undefined)}>{children}</StyledLink>;
  },
);
const Positioner = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<typeof BaseNavigationMenu.Positioner>>(
  function NavigationPositioner({ align = "start", sideOffset = 8, alignOffset, ...props }, ref) {
    const [element, setElement] = React.useState<HTMLDivElement | null>(null);
    const setRef = React.useCallback((node: HTMLDivElement | null) => {
      setElement(node);
      if (typeof ref === "function") return ref(node);
      if (ref) ref.current = node;
    }, [ref]);
    const rowOffset: NonNullable<React.ComponentProps<typeof BaseNavigationMenu.Positioner>["alignOffset"]> = ({ side, align: actualAlign, anchor }) => {
      if (!element || actualAlign !== "start" || (side !== "left" && side !== "right")) return 0;
      const panel = element.querySelector<HTMLElement>(".ui-navigation-popup");
      const items = Array.from(element.querySelectorAll<HTMLElement>(".ui-navigation-content .ui-navigation-link, .ui-navigation-content .ui-navigation-trigger"));
      const item = items.find(link => link.getAttribute("aria-current") === "page") ?? items[0];
      if (!panel || !item) return 0;
      const row = item.getBoundingClientRect();
      return anchor.height / 2 - (row.top - panel.getBoundingClientRect().top + row.height / 2);
    };
    return <StyledPositioner {...props} ref={setRef} align={align} sideOffset={sideOffset} alignOffset={alignOffset ?? rowOffset} />;
  },
);
const Trigger = React.forwardRef<HTMLButtonElement, React.ComponentPropsWithoutRef<typeof BaseNavigationMenu.Trigger>>(
  function NavigationTrigger({ render, ...props }, ref) {
    return <StyledTrigger {...props} ref={ref} render={render ?? <Button variant="ghost" />} />;
  },
);

export const NavigationMenu = {
  ...BaseNavigationMenu,
  Root: /* @__PURE__ */ styled(BaseNavigationMenu.Root, "ui-navigation"),
  List: /* @__PURE__ */ styled(BaseNavigationMenu.List, "ui-navigation-list"),
  Item: /* @__PURE__ */ styled(BaseNavigationMenu.Item, "ui-navigation-item"),
  Trigger,
  Icon: /* @__PURE__ */ styled(BaseNavigationMenu.Icon, "ui-navigation-icon"),
  Portal: BaseNavigationMenu.Portal,
  Positioner,
  Popup: /* @__PURE__ */ styled(BaseNavigationMenu.Popup, "ui-shared-background-motion ui-navigation-popup"),
  Arrow,
  Viewport: /* @__PURE__ */ styled(BaseNavigationMenu.Viewport, "ui-navigation-viewport"),
  Content: /* @__PURE__ */ styled(BaseNavigationMenu.Content, "ui-navigation-content"),
  Link,
};
