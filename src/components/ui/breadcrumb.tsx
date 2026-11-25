"use client";

import "./foundation.css";
import "./breadcrumb.css";
import * as React from "react";
import { ChevronRight, Ellipsis } from "lucide-react";
import { Link, type LinkProps } from "./link";
import { IconButton, buttonVariants } from "./button";
import { DropdownMenu } from "./dropdown-menu";
import type { InputProps } from "./input";
import { InputGroup } from "./input-group";
import { SharedBackground } from "./shared-background";
import { TooltipHint } from "./tooltip";

const classes = (...values: Array<string | undefined>) => values.filter(Boolean).join(" ");
export type BreadcrumbSize = "xs" | "sm" | "base" | "lg";
const SizeContext = React.createContext<BreadcrumbSize>("sm");
export interface BreadcrumbProps extends React.ComponentPropsWithoutRef<"nav"> { size?: BreadcrumbSize }
export interface BreadcrumbLinkProps extends Omit<LinkProps, "icon"> { href: string; icon?: React.ReactNode }
export interface BreadcrumbCurrentProps extends React.ComponentPropsWithoutRef<"span"> { icon?: React.ReactNode; trailing?: React.ReactNode }
export type BreadcrumbSeparatorProps = React.ComponentPropsWithoutRef<"li">;
export interface BreadcrumbItemData { id: string; label: string; href?: string; icon?: React.ReactNode }
export interface BreadcrumbTrailProps extends Omit<BreadcrumbProps, "children"> {
  items: readonly BreadcrumbItemData[];
  /** Above this depth keep the root, parent and current page. 0 keeps the full path. */
  maxItems?: number;
  separator?: React.ReactNode;
  renderOverflow?: (items: readonly BreadcrumbItemData[]) => React.ReactNode;
  renderCurrent?: (item: BreadcrumbItemData) => React.ReactNode;
}
export interface BreadcrumbOverflowProps { items: readonly BreadcrumbItemData[]; "aria-label"?: string }
export type BreadcrumbEditableProps = InputProps & {
  "aria-label": string;
  /** Fit the text by default, or fill the current item's available space. */
  sizing?: "content" | "fill";
  maxWidth?: React.CSSProperties["maxWidth"];
};

const BreadcrumbRoot = React.forwardRef<HTMLElement, BreadcrumbProps>(function BreadcrumbRoot(
  { size = "sm", className, children, "aria-label": label = "Breadcrumb", ...props }, ref,
) {
  return <nav {...props} ref={ref} aria-label={label} data-slot="breadcrumb" data-size={size} className={classes("ui-breadcrumb", className)}>
    <SizeContext.Provider value={size}><SharedBackground orientation="horizontal" surface="secondary" inset={0} targetSelector=".ui-breadcrumb__item:has(a[href], button:enabled, input:enabled:not([readonly]))" className="ui-breadcrumb__feedback"><ol className="ui-breadcrumb__list">{children}</ol></SharedBackground></SizeContext.Provider>
  </nav>;
});
const BreadcrumbItem = React.forwardRef<HTMLLIElement, React.ComponentPropsWithoutRef<"li">>(function BreadcrumbItem({ className, ...props }, ref) {
  return <li {...props} ref={ref} data-slot="breadcrumb-item" className={classes("ui-breadcrumb__item", className)} />;
});
const BreadcrumbLink = React.forwardRef<HTMLAnchorElement, BreadcrumbLinkProps>(function BreadcrumbLink({ icon, className, children, ...props }, ref) {
  const size = React.useContext(SizeContext);
  return <BreadcrumbItem><Link {...props} ref={ref} variant="plain" underline="none" icon={false} data-slot="breadcrumb-link" className={classes(buttonVariants({ variant: "ghost", size }), "ui-breadcrumb__link", className)}>
    {icon && <span className="ui-breadcrumb__icon" aria-hidden="true">{icon}</span>}
    <span className="ui-breadcrumb__label">{children}</span>
  </Link></BreadcrumbItem>;
});
const BreadcrumbCurrent = React.forwardRef<HTMLSpanElement, BreadcrumbCurrentProps>(function BreadcrumbCurrent({ icon, trailing, className, children, ...props }, ref) {
  return <BreadcrumbItem className="ui-breadcrumb__item--current"><span {...props} ref={ref} data-slot="breadcrumb-current" aria-current="page" className={classes("ui-breadcrumb__current", className)}>
    {icon && <span className="ui-breadcrumb__icon" aria-hidden="true">{icon}</span>}
    <span className="ui-breadcrumb__label">{children}</span>{trailing}
  </span></BreadcrumbItem>;
});
const BreadcrumbSeparator = React.forwardRef<HTMLLIElement, BreadcrumbSeparatorProps>(function BreadcrumbSeparator({ className, children, ...props }, ref) {
  return <li {...props} ref={ref} data-slot="breadcrumb-separator" aria-hidden="true" className={classes("ui-breadcrumb__separator", className)}>{children ?? <ChevronRight aria-hidden="true" />}</li>;
});
/** The low-level ghost field. The caller owns committing, cancellation and validation. */
const BreadcrumbEditable = React.forwardRef<HTMLElement, BreadcrumbEditableProps>(function BreadcrumbEditable({ className, sizing = "content", maxWidth = "100%", style, ...props }, ref) {
  const size = React.useContext(SizeContext);
  const name = typeof className === "function" ? (state: Parameters<typeof className>[0]) => classes("ui-breadcrumb__editable", className(state)) : classes("ui-breadcrumb__editable", className);
  const inputStyle = typeof style === "function" ? (state: Parameters<typeof style>[0]) => ({ maxWidth, ...style(state) }) : { maxWidth, ...style };
  return <InputGroup.Control {...props} ref={ref} variant="ghost" controlSize={size} data-sizing={sizing} style={inputStyle} className={name} />;
});
function BreadcrumbOverflow({ items, "aria-label": label = "Show hidden ancestors" }: BreadcrumbOverflowProps) {
  const size = React.useContext(SizeContext);
  return <DropdownMenu.Root>
    <DropdownMenu.Trigger render={<IconButton variant="ghost" size={size === "base" ? "icon" : `icon-${size}`} aria-label={label} className="ui-breadcrumb__overflow" icon={<Ellipsis aria-hidden="true" />} />} />
    <DropdownMenu.Portal><DropdownMenu.Positioner><DropdownMenu.Popup>
      {items.map(item => item.href
        ? <DropdownMenu.LinkItem key={item.id} href={item.href}>{item.icon}{item.label}</DropdownMenu.LinkItem>
        : <DropdownMenu.Item key={item.id} disabled>{item.icon}{item.label}</DropdownMenu.Item>)}
    </DropdownMenu.Popup></DropdownMenu.Positioner></DropdownMenu.Portal>
  </DropdownMenu.Root>;
}
/** A deterministic convenience composition. Manual parts remain available for custom policies. */
const BreadcrumbTrail = React.forwardRef<HTMLElement, BreadcrumbTrailProps>(function BreadcrumbTrail({ items, maxItems = 4, separator, renderOverflow, renderCurrent, ...props }, ref) {
  const limit = maxItems === 0 ? Infinity : Number.isFinite(maxItems) && maxItems >= 3 ? Math.floor(maxItems) : 4;
  // Keep root + immediate parent + current; preserve original IDs, hrefs and order.
  const hidden = items.length > limit ? items.slice(1, -2) : [];
  const visible: Array<BreadcrumbItemData | "overflow"> = hidden.length ? [items[0], "overflow", ...items.slice(-2)] : [...items];
  return <BreadcrumbRoot {...props} ref={ref}>{visible.map((item, index) => <React.Fragment key={item === "overflow" ? "overflow" : `item:${item.id}`}>
    {index > 0 && <BreadcrumbSeparator>{separator}</BreadcrumbSeparator>}
    {item === "overflow" ? <BreadcrumbItem>{renderOverflow ? renderOverflow(hidden) : <BreadcrumbOverflow items={hidden} />}</BreadcrumbItem>
      : item === items[items.length - 1] ? (renderCurrent ? <BreadcrumbCurrent>{renderCurrent(item)}</BreadcrumbCurrent> : <TooltipHint content={item.label}><BreadcrumbCurrent icon={item.icon}>{item.label}</BreadcrumbCurrent></TooltipHint>)
      : item.href ? <TooltipHint content={item.label}><BreadcrumbLink href={item.href} icon={item.icon}>{item.label}</BreadcrumbLink></TooltipHint> : <BreadcrumbItem><span className="ui-breadcrumb__link" aria-disabled="true">{item.label}</span></BreadcrumbItem>}
  </React.Fragment>)}</BreadcrumbRoot>;
});
export const Breadcrumb = Object.assign(BreadcrumbRoot, { Root: BreadcrumbRoot, Item: BreadcrumbItem, Link: BreadcrumbLink, Current: BreadcrumbCurrent, Separator: BreadcrumbSeparator, Trail: BreadcrumbTrail, Overflow: BreadcrumbOverflow, Editable: BreadcrumbEditable });
export { BreadcrumbRoot, BreadcrumbItem, BreadcrumbLink, BreadcrumbCurrent, BreadcrumbSeparator, BreadcrumbTrail, BreadcrumbOverflow, BreadcrumbEditable };
