"use client";

import * as React from "react";
import { ChevronDown, PanelLeft } from "lucide-react";

import { Button, type ButtonProps } from "./button";
import { Link, type LinkProps } from "./link";
import { Collapsible } from "./collapsible";
import { Drawer } from "./drawer";
import { Resizable } from "./resizable";
import type { PanelImperativeHandle } from "react-resizable-panels";
import { styled } from "./base-styled";
import "./sidebar.css";
import "./toggle.css";

type SidebarContextValue = {
  state: SidebarState;
  collapseTo: "hidden" | "collapsed";
  open: boolean;
  setOpen: (open: boolean) => void;
  setState: (state: SidebarState) => void;
  peek: boolean;
  setPeek: (peek: boolean) => void;
  panelId: string;
  panelRef: React.RefObject<HTMLElement | null>;
  edgeTriggerRef: React.RefObject<HTMLButtonElement | null>;
  mobile: boolean;
  mobileSize: "full" | "peek";
  side: "left" | "right";
};

const SidebarContext = React.createContext<SidebarContextValue | null>(null);

function useSidebar(): SidebarContextValue {
  const value = React.useContext(SidebarContext);
  if (!value) throw new Error("Sidebar parts must be rendered inside <Sidebar.Root>.");
  return value;
}

function containsTarget(element: HTMLElement | null, target: EventTarget | null): boolean {
  return target instanceof Node && element?.contains(target) === true;
}

function flattenChildren(children: React.ReactNode, result: React.ReactNode[] = []): React.ReactNode[] {
  React.Children.forEach(children, child => {
    if (React.isValidElement<{children?: React.ReactNode}>(child) && child.type === React.Fragment) flattenChildren(child.props.children, result);
    else result.push(child);
  });
  return React.Children.toArray(result);
}

export type SidebarState = "expanded" | "collapsed" | "hidden";

export type SidebarRootProps = React.ComponentPropsWithoutRef<"div"> & {
  state?: SidebarState;
  defaultState?: SidebarState;
  onStateChange?: (state: SidebarState) => void;
  collapseTo?: "hidden" | "collapsed";
  side?: "left" | "right";
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  mobilePresentation?: "drawer" | "inline";
  mobileSize?: "full" | "peek";
  mobileBreakpoint?: number;
  minWidth?: number;
  maxWidth?: number;
};

function useMediaQuery(query: string): boolean {
  const subscribe = React.useCallback((notify: () => void) => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return () => {};
    const media = window.matchMedia(query);
    media.addEventListener("change", notify);
    return () => media.removeEventListener("change", notify);
  }, [query]);
  const getSnapshot = React.useCallback(() => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(query).matches, [query]);
  return React.useSyncExternalStore(subscribe, getSnapshot, () => false);
}

const Root = React.forwardRef<HTMLDivElement, SidebarRootProps>(function SidebarRoot(
  {
    state: controlledState,
    defaultState,
    onStateChange,
    collapseTo = "hidden",
    side = "left",
    open: controlledOpen,
    defaultOpen = true,
    onOpenChange,
    mobilePresentation = "drawer",
    mobileSize = "full",
    mobileBreakpoint = 639,
    minWidth = 200,
    maxWidth = 400,
    className,
    children,
    ...props
  }, ref,
) {
  const stateMode = controlledState !== undefined || defaultState !== undefined;
  const [uncontrolledState, setUncontrolledState] = React.useState<SidebarState>(
    defaultState ?? (defaultOpen ? "expanded" : "hidden"),
  );
  const state = controlledState ?? (stateMode || controlledOpen === undefined
    ? uncontrolledState
    : controlledOpen ? "expanded" : "hidden");
  const matchesMobile = useMediaQuery(`(max-width: ${mobileBreakpoint}px)`);
  const mobile = mobilePresentation === "drawer" && matchesMobile;
  const open = mobile ? state === "expanded" : state !== "hidden";
  const panelId = React.useId();
  const [peek, setPeek] = React.useState(false);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const restoreTriggerFocus = React.useRef(false);
  const panelRef = React.useRef<HTMLElement>(null);
  const edgeTriggerRef = React.useRef<HTMLButtonElement>(null);
  const resizePanelRef = React.useRef<PanelImperativeHandle>(null);
  const [resizeRevision, setResizeRevision] = React.useState(0);
  const setState = React.useCallback((next: SidebarState) => {
    if (mobile && next === "collapsed") next = "hidden";
    setPeek(false);
    if (next === state) return;
    restoreTriggerFocus.current = next !== "expanded" && containsTarget(panelRef.current, document.activeElement);
    if (controlledState === undefined && (stateMode || controlledOpen === undefined)) setUncontrolledState(next);
    onStateChange?.(next);
    if ((next !== "hidden") !== open) onOpenChange?.(next !== "hidden");
  }, [controlledOpen, controlledState, mobile, onOpenChange, onStateChange, open, state, stateMode]);
  React.useEffect(() => setPeek(false), [mobile]);
  const setOpen = React.useCallback((next: boolean) => {
    setState(next ? "expanded" : "hidden");
  }, [setState]);

  const content = collapseTo === "collapsed" ? <SidebarResizeLayout
    children={children}
    state={state}
    setState={setState}
    minWidth={minWidth}
    maxWidth={maxWidth}
    side={side}
    mobile={mobile}
    panelRef={resizePanelRef}
    revision={resizeRevision}
    setRevision={setResizeRevision}
  /> : children;

  React.useLayoutEffect(() => {
    if (!restoreTriggerFocus.current) return;
    restoreTriggerFocus.current = false;
    const trigger = Array.from(rootRef.current?.querySelectorAll<HTMLButtonElement>("[data-sidebar-trigger]") ?? [])
      .find(button => !panelRef.current?.contains(button));
    (trigger ?? edgeTriggerRef.current)?.focus();
  }, [state]);

  return (
      <SidebarContext.Provider value={{ state, collapseTo, open, setOpen, setState, peek, setPeek, panelId, panelRef, edgeTriggerRef, mobile, mobileSize, side }}>
        <div {...props} ref={node => {
          rootRef.current = node;
          if (typeof ref === "function") ref(node);
          else if (ref) ref.current = node;
        }} className={["ui-sidebar", className].filter(Boolean).join(" ")} data-open={open ? "" : undefined} data-state={state} data-side={side} data-mobile={mobile ? "" : undefined}>
          {content}
        </div>
      </SidebarContext.Provider>
  );
});

function SidebarResizeLayout({children, state, setState, minWidth, maxWidth, side, mobile, panelRef, revision, setRevision}: {
  children: React.ReactNode; state: SidebarState; setState: (state: SidebarState) => void;
  minWidth: number; maxWidth: number; side: "left" | "right"; mobile: boolean;
  panelRef: React.RefObject<PanelImperativeHandle | null>; revision: number; setRevision: React.Dispatch<React.SetStateAction<number>>;
}) {
  const items = flattenChildren(children);
  const panelIndex = items.findIndex(child => React.isValidElement(child) && child.type === Panel);
  const canResize = panelIndex >= 0;
  const expandedProbe = React.useRef<HTMLSpanElement>(null);
  const railProbe = React.useRef<HTMLSpanElement>(null);
  const initialized = React.useRef(false);
  const lastExpandedWidth = React.useRef(260);
  const [railWidth, setRailWidth] = React.useState(48);
  const sidebar = items[panelIndex];
  const rest = items.filter((_, index) => index !== panelIndex);
  const expandedMin = Math.max(railWidth + 1, Number.isFinite(minWidth) ? minWidth : 200);
  const expandedMax = Math.max(expandedMin, Number.isFinite(maxWidth) ? maxWidth : 400);
  const clamp = (width: number) => Math.max(expandedMin, Math.min(expandedMax, width));
  const desired = mobile || state === "hidden" ? 0 : state === "collapsed" ? railWidth : clamp(lastExpandedWidth.current);
  React.useLayoutEffect(() => {
    if (!canResize) return;
    if (!initialized.current) {
      // Resolve caller CSS lengths, including rem and container queries, before paint.
      const measuredRail = railProbe.current?.getBoundingClientRect().width;
      const measuredExpanded = expandedProbe.current?.getBoundingClientRect().width;
      if (measuredRail && Number.isFinite(measuredRail)) setRailWidth(measuredRail);
      if (measuredExpanded && Number.isFinite(measuredExpanded)) lastExpandedWidth.current = measuredExpanded;
      initialized.current = true;
    }
    lastExpandedWidth.current = clamp(lastExpandedWidth.current);
    const target = mobile || state === "hidden" ? 0 : state === "collapsed" ? railWidth : lastExpandedWidth.current;
    if (panelRef.current && Math.abs(panelRef.current.getSize().inPixels - target) > 0.5) panelRef.current.resize(target);
  }, [canResize, expandedMin, expandedMax, mobile, panelRef, railWidth, revision, state]);
  if (!canResize) return <>{children}</>;
  const resizedPanel = <Resizable.Panel
    className="ui-sidebar__resize-panel"
    style={{overflow:"visible"}}
    panelRef={panelRef}
    defaultSize={desired}
    minSize={state === "expanded" && !mobile ? expandedMin : railWidth}
    maxSize={expandedMax}
    collapsible
    collapsedSize={state === "expanded" && !mobile ? railWidth : 0}
    collapsedThreshold={0}
  >{sidebar}</Resizable.Panel>;
  const contents = <Resizable.Panel className="ui-sidebar__resize-content" minSize={0}>{rest}</Resizable.Panel>;
  const probeStyle: React.CSSProperties = {position:"absolute", height:0, visibility:"hidden", pointerEvents:"none"};
  return <>
  <span ref={expandedProbe} aria-hidden="true" style={{...probeStyle, width:"var(--sidebar-width, 260px)"}}/>
  <span ref={railProbe} aria-hidden="true" style={{...probeStyle, width:"var(--sidebar-collapsed-width, 48px)"}}/>
  <Resizable.Group className="ui-sidebar__resize-group" orientation="horizontal" onLayoutChanged={(_layout, {isUserInteraction}) => {
    // Trigger-driven resizes already have an authoritative Sidebar state.
    if (mobile || !isUserInteraction || !panelRef.current) return;
    const width = panelRef.current.getSize().inPixels;
    if (width >= expandedMin) lastExpandedWidth.current = clamp(width);
    const next = width <= 0.5 ? "hidden" : width < expandedMin ? "collapsed" : "expanded";
    if (next !== state) setState(next);
    if (next !== state || (state === "collapsed" && width > railWidth + 0.5 && width < expandedMin)) {
      setRevision(value => value + 1);
    }
  }}>
    {side === "right" ? contents : resizedPanel}
    <Resizable.Handle className="ui-sidebar__resize-handle" grip aria-label="Resize sidebar" />
    {side === "right" ? resizedPanel : contents}
  </Resizable.Group></>;
}

export type SidebarTriggerProps = ButtonProps & { targetState?: SidebarState };

const Trigger = React.forwardRef<HTMLButtonElement, SidebarTriggerProps>(function SidebarTrigger(
  {children, onClick, className, variant = "ghost", size = "sm", shape, targetState, ...props}, ref,
) {
  const {state, collapseTo, setState, panelId} = useSidebar();
  const hasContent = children != null && typeof children !== "boolean" && children !== "";
  return <Button {...props} ref={ref} className={[variant !== "text" && "ui-toggle-state", className].filter(Boolean).join(" ")} variant={variant} size={size} shape={shape ?? (hasContent ? "base" : "square")}
    aria-label={props["aria-label"] ?? (hasContent ? undefined : "Toggle sidebar")}
    data-sidebar-trigger="" aria-expanded={state === "expanded"} aria-controls={panelId}
    onClick={event => {onClick?.(event); if (!event.defaultPrevented && !event.baseUIHandlerPrevented) setState(targetState ?? (state === "expanded" ? collapseTo : "expanded"));}}>
    {hasContent ? children : <PanelLeft size={16}/>}
  </Button>;
});

export type SidebarPanelProps = Omit<React.ComponentPropsWithoutRef<"aside">, "id" | "hidden" | "inert">;
const Panel = React.forwardRef<HTMLElement, SidebarPanelProps>(function SidebarPanel({ className, ...props }, ref) {
  const { state, open, peek, setPeek, setState, panelId, panelRef, edgeTriggerRef, mobile, mobileSize, side } = useSidebar();
  const { onPointerLeave, onBlur, onKeyDown, ...asideProps } = props;
  const panel = <aside {...asideProps} ref={node => {
    panelRef.current = node;
    if (typeof ref === "function") ref(node);
    else if (ref) ref.current = node;
  }} id={panelId} hidden={mobile ? state !== "expanded" : !open && !peek} inert={mobile ? state !== "expanded" || undefined : !open && !peek || undefined}
    data-peek={!mobile && peek ? "" : undefined} data-state={state} data-side={side}
    className={["ui-sidebar__panel", mobile ? "ui-sidebar__panel--drawer" : undefined, className].filter(Boolean).join(" ")}
    onPointerLeave={event => {
      onPointerLeave?.(event);
      if (!event.defaultPrevented && !containsTarget(panelRef.current, document.activeElement) && !containsTarget(edgeTriggerRef.current, event.relatedTarget)) setPeek(false);
    }}
    onBlur={event => {
      onBlur?.(event);
      if (peek && !containsTarget(event.currentTarget, event.relatedTarget)) setPeek(false);
    }}
    onKeyDown={event => {
      onKeyDown?.(event);
      if (peek && event.key === "Escape" && !event.defaultPrevented) {
        const restoreFocus = containsTarget(panelRef.current, document.activeElement);
        setPeek(false);
        if (restoreFocus) edgeTriggerRef.current?.focus();
        event.preventDefault();
      }
    }} />;
  if (!mobile) return panel;
  return <Drawer.Root open={open} onOpenChange={next => { if (!next) setState("hidden"); }} swipeDirection={side}><Drawer.Portal>
    <Drawer.Viewport gap={mobileSize === "full" ? "flush" : "inset"} mobileSize={mobileSize} className={["ui-sidebar__drawer-viewport", `ui-sidebar__drawer-viewport--${mobileSize}`, side === "right" ? "ui-drawer-viewport--right" : "ui-drawer-viewport--left"].join(" ")}>
      <Drawer.Backdrop />
      <Drawer.Popup aria-label={typeof props["aria-label"] === "string" ? props["aria-label"] : "Navigation"}>
        {panel}
      </Drawer.Popup>
    </Drawer.Viewport>
  </Drawer.Portal></Drawer.Root>;
});

export type SidebarEdgeTriggerProps = ButtonProps;
const EdgeTrigger = React.forwardRef<HTMLButtonElement, SidebarEdgeTriggerProps>(function SidebarEdgeTrigger(
  { children, onClick, onPointerEnter, onPointerLeave, className, variant = "ghost", size = "sm", shape, ...props }, ref,
) {
  const { open, state, peek, setPeek, setState, panelId, panelRef, edgeTriggerRef, mobile, side } = useSidebar();
  const hasContent = children != null && typeof children !== "boolean" && children !== "";
  return <Button {...props} ref={node => {
    edgeTriggerRef.current = node;
    if (typeof ref === "function") ref(node);
    else if (ref) ref.current = node;
  }} className={["ui-sidebar__edge-trigger", className].filter(Boolean).join(" ")} variant={variant} size={size} shape={shape ?? (hasContent ? "base" : "square")}
    aria-label={props["aria-label"] ?? (hasContent ? undefined : "Expand sidebar")}
    aria-expanded={open || peek} aria-controls={panelId} data-mobile={mobile ? "" : undefined} data-side={side}
    onPointerEnter={event => {
      onPointerEnter?.(event);
      if (!event.defaultPrevented && !mobile && !props.disabled && state !== "expanded" && event.pointerType !== "touch" && typeof window !== "undefined" && window.matchMedia?.("(hover: hover) and (pointer: fine)").matches) setPeek(true);
    }}
    onPointerLeave={event => {
      onPointerLeave?.(event);
      if (!event.defaultPrevented && !containsTarget(panelRef.current, event.relatedTarget) && !containsTarget(panelRef.current, document.activeElement)) setPeek(false);
    }}
    onClick={event => {
      onClick?.(event);
      if (!event.defaultPrevented && !event.baseUIHandlerPrevented) {
        setPeek(false);
        setState("expanded");
      }
    }}>
    {hasContent ? children : <span className="ui-sidebar__edge-grip" aria-hidden="true"/>}
  </Button>;
});

type SidebarRegionProps = React.ComponentPropsWithoutRef<"div">;
function region(className: string) {
  return React.forwardRef<HTMLDivElement, SidebarRegionProps>(function SidebarRegion({ className: extraClass, ...props }, ref) {
    return <div {...props} ref={ref} className={[className, extraClass].filter(Boolean).join(" ")} />;
  });
}

const Header = region("ui-sidebar__header");
const Core = region("ui-sidebar__core");
const Footer = region("ui-sidebar__footer");
const Inset = region("ui-sidebar__inset");

const Navigation = React.forwardRef<HTMLElement, React.ComponentPropsWithoutRef<"nav">>(function Navigation({ className, ...props }, ref) {
  return <nav {...props} ref={ref} className={["ui-sidebar__navigation", className].filter(Boolean).join(" ")} />;
});
const List = React.forwardRef<HTMLUListElement, React.ComponentPropsWithoutRef<"ul">>(function List({ className, ...props }, ref) {
  return <ul {...props} ref={ref} className={["ui-sidebar__list", className].filter(Boolean).join(" ")} />;
});
const Item = React.forwardRef<HTMLAnchorElement, LinkProps>(function Item({ className, variant = "plain", icon = false, ...props }, ref) {
  const sidebar = React.useContext(SidebarContext);
  return <Link {...props} ref={ref} variant={variant} icon={icon} data-collapsed={sidebar?.state === "collapsed" && !sidebar.peek ? "" : undefined} className={["ui-sidebar__item", className].filter(Boolean).join(" ")} />;
});
const ItemLabel = React.forwardRef<HTMLSpanElement, React.ComponentPropsWithoutRef<"span">>(function ItemLabel({ className, ...props }, ref) {
  const { state, peek } = useSidebar();
  return <span {...props} ref={ref} className={["ui-sidebar__item-label", state === "collapsed" && !peek ? "ui-sr-only" : undefined, className].filter(Boolean).join(" ")} />;
});
const ExpandedOnly = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<"div">>(function ExpandedOnly({ className, ...props }, ref) {
  const { state, peek } = useSidebar();
  return <div {...props} ref={ref} hidden={state !== "expanded" && !peek} className={["ui-sidebar__expanded-only", className].filter(Boolean).join(" ")} />;
});
const GroupRoot = styled(Collapsible.Root, "ui-sidebar__group");
const Group = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<typeof Collapsible.Root>>(function Group({ className, ...props }, ref) {
  return <GroupRoot {...props} ref={ref} variant="plain" className={className} />;
});
const GroupTriggerPart = styled(Collapsible.Trigger, "ui-sidebar__group-trigger", <Button variant="ghost" size="sm"/>);
const GroupTrigger = React.forwardRef<HTMLButtonElement, React.ComponentPropsWithoutRef<typeof Collapsible.Trigger>>(function GroupTrigger({ children, ...props }, ref) {
  return <GroupTriggerPart {...props} ref={ref}>
    <span>{children}</span><ChevronDown className="ui-sidebar__chevron" size={14} aria-hidden="true"/>
  </GroupTriggerPart>;
});
const GroupContent = styled(Collapsible.Panel, "ui-sidebar__group-content");

export const Sidebar = { Root, Trigger, EdgeTrigger, Panel, Header, Core, Footer, Inset, Navigation, List, Item, ItemLabel, ExpandedOnly, Group, GroupTrigger, GroupContent, useSidebar };
