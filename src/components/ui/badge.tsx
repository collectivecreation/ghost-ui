"use client";

import "./foundation.css";
import * as React from "react";
import { useRender } from "@base-ui/react/use-render";
import { Button } from "./button";
import { Popover } from "./popover";
import { ScrollArea } from "./scroll-area";
import "./badge.css";

export type BadgeVariant = "subtle" | "outline" | "ghost" | "solid";
export type BadgeSize = "sm" | "md" | "lg";
export type BadgeTone = "neutral" | "success" | "warning" | "error" | "info";
export type BadgeProps = useRender.ComponentProps<"span"> & {
  label?: string;
  variant?: BadgeVariant;
  tone?: BadgeTone;
  size?: BadgeSize;
  kind?: "label" | "object" | "counter" | "annotation";
  shape?: "base" | "rounded";
  dot?: boolean;
  icon?: React.ReactNode;
  /** Insets smaller child badges and aligns the slots to the first line. */
  layered?: boolean;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
};

const BadgeContext = React.createContext<{ size: BadgeSize; variant: BadgeVariant } | null>(null);

export function Badge({ children, label, variant: variantProp, tone = "neutral", size: sizeProp, kind = "label", shape = "base", dot = false, icon, leading, trailing, layered = false, render, ref, className, ...rest }: BadgeProps) {
  const parent = React.useContext(BadgeContext);
  const size = sizeProp ?? parent?.size ?? (layered ? "lg" : "md");
  const variant = variantProp ?? parent?.variant ?? "subtle";
  const empty = (React.Children.count(children) === 0 || children === false || (typeof children === "string" && !children.trim())) && icon == null && leading == null && trailing == null;
  const inner = { size: layered ? size === "lg" ? "md" : "sm" : size, variant: variant === "outline" ? "outline" : "subtle" } as const;
  const indicator = icon ? <span className="ui-badge__icon" aria-hidden="true">{icon}</span> : dot ? <span className="ui-badge__dot" aria-hidden="true" /> : null;
  return useRender({
    defaultTagName: "span", render, ref, enabled: !empty,
    props: {
      role: label && !render ? "img" : undefined, "aria-label": label,
      ...rest,
      className: ["ui-badge", `ui-badge--${variant}`, `ui-badge--${tone}`, `ui-badge--${size}`, `ui-badge--${kind}`, shape === "rounded" && "ui-badge--rounded", layered && "ui-badge--layered", render && "ui-badge--interactive", className].filter(Boolean).join(" "),
      children: <BadgeContext.Provider value={inner}>
        {leading != null && <span className="ui-badge__leading">{leading}</span>}
        {indicator}
        {children != null && <span className="ui-badge__content">{children}</span>}
        {trailing != null && <span className="ui-badge__trailing">{trailing}</span>}
      </BadgeContext.Provider>,
    },
  });
}

/** Keep a stable prefix and reserve the actual counter for each omitted count. */
function fitBadgeCount(widths: number[], available: number, counters: number[], gap: number, overlap = 0, counterGap = gap) {
  const total = widths.reduce((sum, width) => sum + width, 0) + Math.max(0, widths.length - 1) * (gap - overlap);
  if (total <= available) return widths.length;
  let used = 0;
  for (let count = 0; count < widths.length; count++) {
    if (used + counters[widths.length - count - 1] + Math.max(0, count - 1) * (gap - overlap) + (count ? counterGap : 0) > available) return count - 1;
    used += widths[count];
  }
  return widths.length - 1;
}

export type BadgeGroupProps = React.ComponentPropsWithRef<"span"> & {
  /** Collapse whole badges to a +N disclosure when the available width is exceeded. */
  overflow?: boolean;
  /** Overlap adjacent informational badges by two pixels. */
  overlap?: boolean;
  overflowLabel?: string;
  overflowLayout?: "wrap" | "stack";
  /** Maximum visible rows in the overflow popover; remaining badges scroll. */
  maxRows?: number;
};

function OverflowCollection({ children, layout, maxRows, label }: { children: React.ReactNode; layout: "wrap" | "stack"; maxRows: number; label: string }) {
  const collection = React.useRef<HTMLDivElement>(null);
  const [height, setHeight] = React.useState<number>();
  const rows = Number.isFinite(maxRows) ? Math.max(1, Math.floor(maxRows)) : 5;
  React.useLayoutEffect(() => {
    const node = collection.current!;
    const measure = () => {
      let row = 0, top = -Infinity, bottom = node.getBoundingClientRect().top;
      for (const item of node.children) {
        const rect = item.getBoundingClientRect();
        if (rect.top > top + .5) { row++; top = rect.top; }
        if (row > rows) break;
        bottom = Math.max(bottom, rect.bottom);
      }
      setHeight(Math.ceil(bottom - node.getBoundingClientRect().top) || undefined);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [children, layout, rows]);
  return <ScrollArea.Root className="ui-badge-group__scroll" style={{ "--badge-group-max-height": height == null ? undefined : `${height}px` } as React.CSSProperties}>
    <ScrollArea.Viewport className="ui-badge-group__viewport" aria-label={label}>
      <ScrollArea.Content style={{ minWidth: 0 }}>
        <div ref={collection} className={`ui-badge-group__collection ui-badge-group__collection--${layout}`}>
          {React.Children.map(children, child => <span className="ui-badge-group__overflow-item">{child}</span>)}
        </div>
      </ScrollArea.Content>
    </ScrollArea.Viewport>
    <ScrollArea.Scrollbar orientation="vertical"><ScrollArea.Thumb /></ScrollArea.Scrollbar>
  </ScrollArea.Root>;
}

export function BadgeGroup({ children, overflow = false, overlap = false, overflowLabel = "More badges", overflowLayout = "wrap", maxRows = 5, className, ref, ...props }: BadgeGroupProps) {
  const items = React.Children.toArray(children);
  const host = React.useRef<HTMLSpanElement>(null);
  const [visible, setVisible] = React.useState<number | null>(null);
  React.useEffect(() => {
    if (!overflow || !host.current) return;
    const node = host.current;
    const measure = () => {
      const widths = Array.from(node.querySelectorAll<HTMLElement>(":scope > .ui-badge-group__item"), item => item.getBoundingClientRect().width);
      const counters = Array.from(node.querySelectorAll<HTMLElement>(":scope > .ui-badge-group__measure > .ui-badge"), item => item.getBoundingClientRect().width);
      const gap = parseFloat(getComputedStyle(node).columnGap) || 0;
      const counterGap = overlap ? parseFloat(getComputedStyle(node).getPropertyValue("--badge-group-overflow-gap")) || 0 : gap;
      setVisible(fitBadgeCount(widths, node.clientWidth, counters, overlap ? 0 : gap, overlap ? 2 : 0, counterGap));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    node.querySelectorAll<HTMLElement>(":scope > .ui-badge-group__item, :scope > .ui-badge-group__measure > .ui-badge").forEach(item => observer.observe(item));
    return () => observer.disconnect();
  }, [overflow, overlap, children]);
  const count = overflow && visible != null ? Math.max(0, items.length - Math.max(0, visible)) : 0;
  return items.length ? <span {...props} ref={element => {
    host.current = element;
    if (typeof ref === "function") return ref(element);
    if (ref) ref.current = element;
  }} className={["ui-badge-group", overflow && "ui-badge-group--overflow", overlap && "ui-badge-group--overlap", visible == null && "ui-badge-group--unmeasured", className].filter(Boolean).join(" ")}>
    {items.map((item, index) => {
      const hidden = overflow && visible != null && index >= Math.max(0, visible);
      return <span key={React.isValidElement(item) ? item.key : index} className="ui-badge-group__item" data-hidden={hidden || undefined} aria-hidden={hidden || undefined} inert={hidden || undefined}>{item}</span>;
    })}
    {count > 0 && visible != null && visible >= 0 && <Popover.Root>
      <Popover.Trigger aria-label={`${overflowLabel}: ${count}`} render={<Badge kind="counter" render={<Button variant="ghost" size="xs" />} />}>+{count}</Popover.Trigger>
      <Popover.Portal><Popover.Positioner><Popover.Popup className="ui-badge-group__popover" aria-label={overflowLabel}>
        <Popover.Arrow />
        <OverflowCollection layout={overflowLayout} maxRows={maxRows} label={overflowLabel}>{items.slice(Math.max(0, visible))}</OverflowCollection>
      </Popover.Popup></Popover.Positioner></Popover.Portal>
    </Popover.Root>}
    {overflow && <span className="ui-badge-group__measure" aria-hidden="true" inert>{items.map((_, index) => <Badge key={index} kind="counter">+{index + 1}</Badge>)}</span>}
  </span> : null;
}
