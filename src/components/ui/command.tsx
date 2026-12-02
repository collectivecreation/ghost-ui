"use client";

import * as React from "react";
import { Autocomplete as BaseAutocomplete } from "@base-ui/react/autocomplete";
import { useRender } from "@base-ui/react/use-render";
import { Dialog } from "./dialog";
import { Drawer } from "./drawer";
import { ResponsiveOverlayContext } from "./internal/responsive-overlay";
import type { Dialog as BaseDialog } from "@base-ui/react/dialog";
import type { Drawer as BaseDrawer } from "@base-ui/react/drawer";
import { InputGroup } from "./input-group";
import { KbdGroup } from "./kbd";
import { Separator } from "./separator";
import { Button } from "./button";
import { menuItemStyled, renderListFeedback, styled } from "./base-styled";
import "./command.css";

// Retain Base UI's separate grouped and flat inference paths.
function Root<Groups extends readonly { items: readonly any[] }[]>(props: Omit<BaseAutocomplete.Root.Props<Groups[number]['items'][number]>, 'items'> & { items: Groups }): React.JSX.Element;
function Root<Item>(props: Omit<BaseAutocomplete.Root.Props<Item>, 'items'> & { items?: readonly Item[] }): React.JSX.Element;
function Root<Item>({ inline = true, open = true, autoHighlight = "always", keepHighlight = true, submitOnItemClick = false, ...props }: BaseAutocomplete.Root.Props<Item>): React.JSX.Element {
  // Native implementation accepts the union; its public overloads separate inference.
  const AutocompleteRoot = BaseAutocomplete.Root as (props: BaseAutocomplete.Root.Props<Item>) => React.JSX.Element;
  return <AutocompleteRoot inline={inline} open={open} autoHighlight={autoHighlight} keepHighlight={keepHighlight} submitOnItemClick={submitOnItemClick} {...props} />;
}

type Variant = "basic" | "layer" | "preview";
const MobileContext = React.createContext<{ drawer: boolean; modal: boolean | "trap-focus" }>({ drawer: false, modal: true });
const ViewportContext = React.createContext(false);
type CommandDialogProps<Payload> = Omit<BaseDialog.Root.Props<Payload>, "onOpenChange"> & {
  mobilePresentation?: "drawer" | "dialog";
  onOpenChange?: BaseDrawer.Root.Props<Payload>["onOpenChange"];
};

function CommandDialog<Payload>({ mobilePresentation = "drawer", open: openProp, defaultOpen = false, onOpenChange, onOpenChangeComplete, ...props }: CommandDialogProps<Payload>) {
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen);
  const open = openProp ?? uncontrolledOpen;
  const [drawer, setDrawer] = React.useState(false);
  const busy = React.useRef(open);
  const initialized = React.useRef(false);
  const refresh = React.useCallback(() => {
    setDrawer(mobilePresentation === "drawer" && window.matchMedia?.("(max-width: 639px)").matches === true);
  }, [mobilePresentation]);

  React.useLayoutEffect(() => {
    if (open) busy.current = true;
  }, [open]);
  React.useLayoutEffect(() => {
    const media = window.matchMedia?.("(max-width: 639px)");
    // Choose after hydration; keep the same owners until the open cycle ends.
    if (!initialized.current || !busy.current) refresh();
    initialized.current = true;
    const update = () => { if (!busy.current) refresh(); };
    media?.addEventListener("change", update);
    return () => media?.removeEventListener("change", update);
  }, [refresh]);

  // Drawer shares Dialog's lifecycle store; its handle adds only a type brand.
  return <ResponsiveOverlayContext.Provider value={false}><MobileContext.Provider value={{ drawer, modal: props.modal ?? true }}><ViewportContext.Provider value={false}><Drawer.Root {...props} search={drawer} handle={props.handle as BaseDrawer.Root.Props<Payload>["handle"]} open={open} onOpenChange={(nextOpen, details) => {
    onOpenChange?.(nextOpen, details);
    if (details.isCanceled) return;
    if (nextOpen && openProp === undefined) busy.current = true;
    if (openProp === undefined) setUncontrolledOpen(nextOpen);
  }} onOpenChangeComplete={(nextOpen) => {
    onOpenChangeComplete?.(nextOpen);
    if (!nextOpen) { busy.current = false; refresh(); }
  }} /></ViewportContext.Provider></MobileContext.Provider></ResponsiveOverlayContext.Provider>;
}

const Viewport = React.forwardRef<HTMLDivElement, React.ComponentProps<typeof Dialog.Viewport>>(function CommandViewport(props, ref) {
  const { drawer, modal } = React.useContext(MobileContext);
  return <ViewportContext.Provider value={true}>{drawer
    ? <Drawer.VirtualKeyboardProvider><Drawer.Viewport {...props} ref={ref} className={joinClass(modal === false ? "ui-drawer-viewport--nonmodal" : "", props.className)} /></Drawer.VirtualKeyboardProvider>
    : <Dialog.Viewport {...props} ref={ref} />}</ViewportContext.Provider>;
});
const Portal = function CommandPortal(props: React.ComponentProps<typeof Dialog.Portal>) {
  const Surface = React.useContext(MobileContext).drawer ? Drawer.Portal : Dialog.Portal;
  return <Surface {...props} />;
};
const Backdrop = React.forwardRef<HTMLDivElement, React.ComponentProps<typeof Dialog.Backdrop>>(function CommandBackdrop(props, ref) {
  const Surface = React.useContext(MobileContext).drawer ? Drawer.Backdrop : Dialog.Backdrop;
  return <Surface {...props} ref={ref} />;
});
function joinClass(base: string, className: unknown) {
  return typeof className === "function"
    ? (state: unknown) => [base, className(state)].filter(Boolean).join(" ")
    : [base, className].filter(Boolean).join(" ");
}

type SurfaceProps = useRender.ComponentProps<"div"> & { variant?: Variant };
const Inline = function Inline({ variant = "basic", render, ref, className, ...props }: SurfaceProps) {
  return useRender({ defaultTagName: "div", render, ref, props: { ...props, "data-command-variant": variant, className: joinClass("ui-command-surface ui-command-inline", className) } });
};

type LayoutProps = useRender.ComponentProps<"div"> & {
  split?: boolean;
  mode?: "split" | "page";
  detailOpen?: boolean;
  onDetailOpenChange?: (open: boolean) => void;
};
type LayoutContextValue = {
  page: boolean;
  detailOpen: boolean;
  adaptive: boolean;
  primary: React.RefObject<HTMLDivElement | null>;
  secondary: React.RefObject<HTMLElement | null>;
  requestDetailOpen(open: boolean): void;
  backHidden: boolean;
};
const LayoutContext = React.createContext<LayoutContextValue | null>(null);

const Layout = function Layout({ split, mode, detailOpen = false, onDetailOpenChange, render, ref, className, onKeyDown, ...props }: LayoutProps) {
  const host = React.useRef<HTMLDivElement>(null);
  const primary = React.useRef<HTMLDivElement>(null);
  const secondary = React.useRef<HTMLElement>(null);
  const [compact, setCompact] = React.useState(false);
  const previous = React.useRef<{ page: boolean; detailOpen: boolean } | null>(null);
  const activeMode = mode ?? (split ? "split" : undefined);
  const page = activeMode !== undefined && (compact || activeMode === "page");
  const requestDetailOpen = React.useCallback((open: boolean) => onDetailOpenChange?.(open), [onDetailOpenChange]);

  React.useLayoutEffect(() => {
    const node = host.current;
    if (!node) return;
    const update = (width: number) => { if (width > 0) setCompact(width < 640); };
    const measure = () => update(node.getBoundingClientRect().width);
    measure();
    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(([entry]) => { if (entry) update(entry.contentRect.width); });
      observer.observe(node);
      return () => observer.disconnect();
    }
    const view = node.ownerDocument.defaultView;
    view?.addEventListener("resize", measure);
    return () => view?.removeEventListener("resize", measure);
  }, []);

  React.useLayoutEffect(() => {
    const before = previous.current;
    previous.current = { page, detailOpen };
    if (!before) return;
    const focusPrimary = () => (primary.current?.querySelector<HTMLElement>("[data-command-input]") ?? primary.current)?.focus({ preventScroll: true });
    const focusDetail = () => (secondary.current?.querySelector<HTMLElement>("[data-command-back]:not([hidden])") ?? secondary.current)?.focus({ preventScroll: true });
    const active = host.current?.ownerDocument.activeElement;
    if (page && detailOpen !== before.detailOpen) {
      if (detailOpen) focusDetail();
      else focusPrimary();
    } else if (page && detailOpen && primary.current?.contains(active ?? null)) {
      focusDetail();
    } else if (page && !detailOpen && secondary.current?.contains(active ?? null)) {
      focusPrimary();
    } else if (!page && before.page && active?.hasAttribute("data-command-back")) {
      (secondary.current?.querySelector<HTMLElement>("button:not([hidden]):not(:disabled), a[href]") ?? secondary.current)?.focus({ preventScroll: true });
    }
  }, [page, detailOpen]);

  const value = React.useMemo(() => ({
    page, detailOpen, adaptive: activeMode !== undefined, primary, secondary,
    requestDetailOpen, backHidden: activeMode === "split" && !page,
  }), [page, detailOpen, activeMode, requestDetailOpen]);
  const element = useRender({
    defaultTagName: "div", render, ref: ref ? [host, ref] : host,
    props: { ...props, "data-split": activeMode === "split" ? "true" : "false",
      "data-command-mode": activeMode ?? "legacy", "data-command-page": page ? "true" : undefined,
      className: joinClass("ui-command-layout", className),
      onKeyDown: (event: React.KeyboardEvent<HTMLDivElement>) => {
        onKeyDown?.(event);
        if (!page || !detailOpen || event.defaultPrevented || event.key !== "Escape" || event.nativeEvent.isComposing) return;
        if (!secondary.current?.contains(event.target as Node)) return;
        event.preventDefault();
        event.stopPropagation();
        requestDetailOpen(false);
      },
    },
  });
  return <LayoutContext.Provider value={value}>{element}</LayoutContext.Provider>;
};

type PopupProps = React.ComponentProps<typeof Dialog.Popup> & { variant?: Variant; grip?: boolean };
function dialogPopupState(state: BaseDrawer.Popup.State): BaseDialog.Popup.State {
  return { ...state, nestedDialogOpen: state.nestedDrawerOpen };
}
const Popup = React.forwardRef<HTMLDivElement, PopupProps>(function Popup({ variant = "basic", grip = true, className, children, render, style, ...props }, ref) {
  const { drawer } = React.useContext(MobileContext);
  const inViewport = React.useContext(ViewportContext);
  if (drawer) {
    const popup = <Drawer.Popup {...props} grip={grip} ref={ref} render={typeof render === "function" ? (props, state) => render(props, dialogPopupState(state)) : render} style={typeof style === "function" ? (state) => style(dialogPopupState(state)) : style} data-command-variant={variant} className={joinClass("ui-command-surface ui-command-popup ui-command-drawer", typeof className === "function" ? (state: BaseDrawer.Popup.State) => className(dialogPopupState(state)) : className)}><Drawer.Content>{children}</Drawer.Content></Drawer.Popup>;
    return inViewport ? popup : <Viewport>{popup}</Viewport>;
  }
  return <Dialog.Popup {...props} render={render} style={style} ref={ref} data-command-variant={variant} className={joinClass("ui-command-surface ui-command-popup", className)}>{children}</Dialog.Popup>;
});

type InputProps = React.ComponentProps<typeof BaseAutocomplete.Input>;
const CommandInput = React.forwardRef<HTMLInputElement, InputProps>(function CommandInput({ className, render, ...props }, ref) {
  return <BaseAutocomplete.Input {...props} ref={ref} render={render ?? <InputGroup.Control variant="ghost" controlSize="sm" />} className={joinClass("ui-command-input", className)} data-command-input="true" />;
});

function renderable<Tag extends keyof HTMLElementTagNameMap>(classes: string, tag: Tag, defaults: Record<string, unknown> = {}) {
  return function CommandElement({ render, ref, className, ...props }: useRender.ComponentProps<Tag>) {
    return useRender<Record<string, unknown>, HTMLElement>({ defaultTagName: tag, render, ref: ref as React.Ref<HTMLElement>, props: { ...defaults, ...props, className: joinClass(classes, className) } });
  };
}

function Search({ render, ref, className, ...props }: useRender.ComponentProps<"div">) {
  return useRender({ defaultTagName: "div", render: render ?? <InputGroup.Search />, ref, props: { ...props, className: joinClass(render ? "ui-command-search ui-search-header" : "ui-command-search", className) } });
}
function Panel({ render, ref, className, ...props }: useRender.ComponentProps<"div">) {
  const layout = React.useContext(LayoutContext);
  const hidden = props.hidden || (layout?.page && layout.detailOpen);
  return useRender({ defaultTagName: "div", render, ref: layout ? (ref ? [layout.primary, ref] : layout.primary) : ref,
    props: { tabIndex: -1, ...props, hidden: hidden || undefined, inert: hidden || props.inert,
      "aria-hidden": hidden || props["aria-hidden"], "data-command-primary": "true",
      className: joinClass("ui-command-panel", className) } });
}
const Content = renderable("ui-command-content", "div");
const ItemLabel = renderable("ui-command-item-label", "span");
const ItemDescription = renderable("ui-command-item-description", "span");
const List = /* @__PURE__ */ styled(BaseAutocomplete.List, "ui-command-list");
const Group = /* @__PURE__ */ styled(BaseAutocomplete.Group, "ui-command-group");
const GroupLabel = /* @__PURE__ */ styled(BaseAutocomplete.GroupLabel, "ui-command-group-label");
const Item = /* @__PURE__ */ menuItemStyled(BaseAutocomplete.Item, "ui-command-item");
function Shortcut({ render, ref, className, ...props }: useRender.ComponentProps<"div">) {
  return useRender({ defaultTagName: "div", render: render ?? <KbdGroup />, ref, props: { ...props, className: joinClass("ui-command-shortcut", className) } });
}
const CommandSeparator = React.forwardRef<HTMLDivElement, React.ComponentProps<typeof BaseAutocomplete.Separator>>(function CommandSeparator({ render, className, ...props }, ref) {
  return <BaseAutocomplete.Separator {...props} ref={ref} render={render ?? <Separator />} className={joinClass("ui-command-separator", className)} />;
});
const EmptyPart = /* @__PURE__ */ styled(BaseAutocomplete.Empty, "ui-command-empty", renderListFeedback);
const StatusPart = /* @__PURE__ */ styled(BaseAutocomplete.Status, "ui-list-status ui-command-status", renderListFeedback);
type FeedbackProps = React.ComponentProps<typeof EmptyPart> & { variant?: "row" | "panel" };
function Empty({ variant, ...props }: FeedbackProps) {
  return <EmptyPart {...props} data-command-feedback={variant} />;
}
function Status({ variant, ...props }: React.ComponentProps<typeof StatusPart> & Pick<FeedbackProps, "variant">) {
  return <StatusPart {...props} data-command-feedback={variant} />;
}
function Footer({ render, ref, className, ...props }: useRender.ComponentProps<"footer">) {
  return useRender({ defaultTagName: "footer", render: render ?? <Dialog.Footer />, ref, props: { ...props, className: joinClass("ui-overlay-footer ui-command-footer", className) } });
}
function Preview({ render, ref, className, ...props }: useRender.ComponentProps<"section">) {
  const layout = React.useContext(LayoutContext);
  const hidden = props.hidden || (layout?.adaptive && layout.page && !layout.detailOpen);
  return useRender({ defaultTagName: "section", render, ref: layout ? (ref ? [layout.secondary, ref] : layout.secondary) : ref,
    props: { tabIndex: -1, ...props, hidden: hidden || undefined, inert: hidden || props.inert,
      "aria-hidden": hidden || props["aria-hidden"], "data-command-secondary": "true",
      className: joinClass("ui-command-preview", className) } });
}
function Back({ ref, onClick, variant = "ghost", ...props }: React.ComponentProps<typeof Button>) {
  const layout = React.useContext(LayoutContext);
  return <Button {...props} type="button" ref={ref} variant={variant} data-command-back="true" hidden={layout?.backHidden || props.hidden} aria-hidden={layout?.backHidden || props["aria-hidden"]} onClick={(event) => { onClick?.(event); if (!event.defaultPrevented) layout?.requestDetailOpen(false); }} />;
}

export const Command = {
  Root,
  Inline,
  Search,
  Input: CommandInput,
  Layout,
  Back,
  Panel,
  Content,
  List,
  Group,
  GroupLabel,
  Collection: BaseAutocomplete.Collection,
  Item,
  ItemLabel,
  ItemDescription,
  Shortcut,
  Empty,
  Status,
  Separator: CommandSeparator,
  Footer,
  Preview,
  Dialog: CommandDialog,
  Trigger: Dialog.Trigger,
  Portal,
  Backdrop,
  Viewport,
  Popup,
  Title: Dialog.Title,
  Description: Dialog.Description,
  Close: Dialog.Close,
};
