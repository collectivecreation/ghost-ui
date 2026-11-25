"use client";

import * as React from "react";
import { Menu as BaseMenu } from "@base-ui/react/menu";

import { Button } from "./button";
import { menuItemStyled, styled } from "./base-styled";
import { linkPart } from "./link-part";
import { PopoverArrowShape } from "./internal/popover-arrow";
import "./popover.css";
import "./dropdown-menu.css";

const MenuLink = /* @__PURE__ */ linkPart(BaseMenu.LinkItem);
const StyledArrow = /* @__PURE__ */ styled(BaseMenu.Arrow, "ui-popover-arrow ui-menu-arrow");
const Arrow = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<typeof BaseMenu.Arrow>>(
  function MenuArrow({ children, ...props }, ref) {
    return <StyledArrow {...props} ref={ref}>{children ?? <PopoverArrowShape />}</StyledArrow>;
  },
);
const StyledPositioner = /* @__PURE__ */ styled(BaseMenu.Positioner, "ui-positioner");
const Positioner = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<typeof BaseMenu.Positioner>>(
  function MenuPositioner({ sideOffset = 4, align = "start", alignOffset, ...props }, ref) {
    const [element, setElement] = React.useState<HTMLDivElement | null>(null);
    const setRef = React.useCallback((node: HTMLDivElement | null) => {
      setElement(node);
      if (typeof ref === "function") return ref(node);
      if (ref) ref.current = node;
    }, [ref]);
    // Align a side menu with its chosen row, including group labels and padding.
    // Read the checked row rather than the highlighted row so pointer travel does
    // not move the popup. Base UI still owns collision shifting and flipping.
    const rowOffset: NonNullable<React.ComponentProps<typeof BaseMenu.Positioner>["alignOffset"]> = ({ side, anchor }) => {
      if (!element || align !== "start" || side === "top" || side === "bottom") return 0;
      const items = Array.from(element.querySelectorAll<HTMLElement>('[role^="menuitem"]')).filter(item => !item.hasAttribute("data-disabled"));
      const item = items.find(item => item.getAttribute("aria-checked") === "true") ?? items[0];
      if (!item) return 0;
      const popup = element.querySelector<HTMLElement>('[role="menu"]');
      if (!popup) return 0;
      const row = item.getBoundingClientRect();
      const panel = popup.getBoundingClientRect();
      return anchor.height / 2 - (row.top - panel.top + row.height / 2);
    };
    return <StyledPositioner {...props} ref={setRef} sideOffset={sideOffset} align={align} alignOffset={alignOffset ?? rowOffset} />;
  },
);

export const DropdownMenu = {
  ...BaseMenu,
  Portal: /* @__PURE__ */ styled(BaseMenu.Portal, "ui-overlay-portal"),
  Trigger: /* @__PURE__ */ styled(BaseMenu.Trigger, "ui-button", <Button />),
  Positioner,
  Popup: /* @__PURE__ */ styled(BaseMenu.Popup, "ui-popup ui-dropdown-menu-popup"),
  Item: /* @__PURE__ */ menuItemStyled(BaseMenu.Item, "ui-menu-item"),
  Separator: /* @__PURE__ */ styled(BaseMenu.Separator, "ui-separator ui-menu-separator"),
  Group: /* @__PURE__ */ styled(BaseMenu.Group, "ui-menu-group"),
  GroupLabel: /* @__PURE__ */ styled(BaseMenu.GroupLabel, "ui-menu-label"),
  RadioGroup: /* @__PURE__ */ styled(BaseMenu.RadioGroup, "ui-menu-radio-group"),
  CheckboxItem: /* @__PURE__ */ menuItemStyled(BaseMenu.CheckboxItem, "ui-menu-item ui-menu-choice-item"),
  CheckboxItemIndicator: /* @__PURE__ */ styled(BaseMenu.CheckboxItemIndicator, "ui-menu-item-indicator ui-menu-choice-indicator"),
  RadioItem: /* @__PURE__ */ menuItemStyled(BaseMenu.RadioItem, "ui-menu-item ui-menu-choice-item"),
  RadioItemIndicator: /* @__PURE__ */ styled(BaseMenu.RadioItemIndicator, "ui-menu-item-indicator ui-menu-choice-indicator"),
  SubmenuRoot: BaseMenu.SubmenuRoot,
  SubmenuTrigger: /* @__PURE__ */ menuItemStyled(BaseMenu.SubmenuTrigger, "ui-menu-item ui-dropdown-menu-submenu-trigger"),
  Viewport: /* @__PURE__ */ styled(BaseMenu.Viewport, "ui-dropdown-menu-viewport"),
  Arrow,
  LinkItem: /* @__PURE__ */ menuItemStyled(MenuLink, "ui-menu-item"),
};
