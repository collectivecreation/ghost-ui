"use client";

import * as React from "react";
import { Toast as BaseToast } from "@base-ui/react/toast";

import { Button, IconButton } from "./button";
import { styled } from "./base-styled";
import "./toast.css";

const ActionPart = /* @__PURE__ */ styled(BaseToast.Action, "ui-toast-action");
const ClosePart = /* @__PURE__ */ styled(BaseToast.Close, "ui-toast-close");
const ViewportPart = /* @__PURE__ */ styled(BaseToast.Viewport, "ui-toast-viewport");
const RootPart = /* @__PURE__ */ styled(BaseToast.Root, "ui-toast");
const TitlePart = /* @__PURE__ */ styled(BaseToast.Title, "ui-toast-title");
const DescriptionPart = /* @__PURE__ */ styled(BaseToast.Description, "ui-toast-description");
const ContentPart = /* @__PURE__ */ styled(BaseToast.Content, "ui-toast-content");
const ProviderState = React.createContext<{ viewAll: boolean; setViewAll: (value: boolean) => void } | null>(null);

const ToastAction = React.forwardRef<HTMLButtonElement, React.ComponentProps<typeof BaseToast.Action>>(function ToastAction(
  { className, render, ...props }, ref,
) {
  return <ActionPart {...props} ref={ref} className={className} render={render ?? <Button variant="subtle" size="sm" />} />;
});

const ToastClose = React.forwardRef<HTMLButtonElement, React.ComponentProps<typeof BaseToast.Close>>(function ToastClose(
  { "aria-label": ariaLabel = "Dismiss notification", className, children, render, ...props }, ref,
) {
  const closeIcon = <svg aria-hidden="true" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="var(--icon-stroke)" strokeLinecap="round"><path d="m6 6 12 12M6 18 18 6" /></svg>;
  return <ClosePart {...props} ref={ref} aria-label={ariaLabel} className={className} render={render ?? (children == null ? <IconButton variant="ghost" size="icon-sm" aria-label={ariaLabel} icon={closeIcon} /> : <Button variant="subtle" size="sm" />)}>{children}</ClosePart>;
});

function ToastProvider({ children, limit = 3, ...props }: React.ComponentProps<typeof BaseToast.Provider>) {
  const [viewAll, setViewAll] = React.useState(false);
  const providerState = React.useMemo(() => ({ viewAll, setViewAll }), [viewAll]);
  return <ProviderState.Provider value={providerState}>
    <BaseToast.Provider {...props} limit={viewAll ? Number.POSITIVE_INFINITY : limit}>{children}</BaseToast.Provider>
  </ProviderState.Provider>;
}

export type ToastPosition = "top-left" | "top-center" | "top-right" | "bottom-left" | "bottom-center" | "bottom-right";
export interface ToastToasterProps {
  position?: ToastPosition;
  maxVisible?: number;
  className?: string;
  /** Place actions beside the dismiss control (default) or in a compact footer. */
  actionPosition?: "right" | "bottom";
}

function ToastToaster({ position = "bottom-right", maxVisible = 5, actionPosition = "right", className }: ToastToasterProps) {
  const manager = BaseToast.useToastManager();
  const state = React.useContext(ProviderState);
  const viewAll = state?.viewAll ?? false;
  const setViewAll = state?.setViewAll ?? (() => {});
  const viewportRef = React.useRef<HTMLDivElement>(null);
  const stackRef = React.useRef<HTMLDivElement>(null);
  const pauseTimers = React.useRef<(event: React.SyntheticEvent) => void>(() => {});
  const resumeTimers = React.useRef<(event: React.SyntheticEvent) => void>(() => {});
  const activeToasts = manager.toasts.filter((toast) => toast.transitionStatus !== "ending");
  const count = activeToasts.length;
  const visibleCount = Math.max(1, Math.floor(maxVisible));
  const [availableHeight, setAvailableHeight] = React.useState(() => typeof window === "undefined" ? 640 : window.innerHeight - 32);

  React.useEffect(() => {
    const updateHeight = () => setAvailableHeight(Math.max(160, window.innerHeight - 32));
    updateHeight();
    window.addEventListener("resize", updateHeight);
    return () => window.removeEventListener("resize", updateHeight);
  }, []);

  React.useEffect(() => {
    if (manager.toasts.length === 0 && viewAll) setViewAll(false);
  }, [manager.toasts.length, viewAll, setViewAll]);

  const boundedItems = activeToasts.slice(0, visibleCount);
  const boundedHeight = boundedItems.reduce((height, toast) => height + (toast.height ?? 0), 0)
    + Math.max(0, boundedItems.length - 1) * 12 + 42;
  const onViewportKeyDown: React.KeyboardEventHandler<HTMLDivElement> = (event) => {
    if (event.key === "Escape" && viewAll) {
      event.preventDefault();
      resumeTimers.current(event);
      setViewAll(false);
    }
  };

  React.useLayoutEffect(() => {
    if (viewAll && stackRef.current && position.startsWith("bottom")) {
      stackRef.current.scrollTop = stackRef.current.scrollHeight;
    }
  }, [viewAll, position]);

  return <BaseToast.Portal>
    <ViewportPart
      ref={viewportRef}
      className={[`ui-toast-viewport--${position}`, className].filter(Boolean).join(" ")}
      data-view-all={viewAll ? "" : undefined}
      data-stack-side={position.startsWith("top") ? "top" : "bottom"}
      style={{ "--toast-view-all-height": `${Math.min(availableHeight, boundedHeight)}px` } as React.CSSProperties}
      onKeyDown={onViewportKeyDown}
      render={(props) => {
        // Compose the public Viewport handlers. Opening the list also pauses
        // timers for touch users, who do not generate mouseenter or focus-visible.
        pauseTimers.current = event => props.onMouseEnter?.(event as React.MouseEvent<HTMLDivElement>);
        resumeTimers.current = event => props.onMouseLeave?.(event as React.MouseEvent<HTMLDivElement>);
        return <div {...props}
          onMouseLeave={event => { if (!viewAll) props.onMouseLeave?.(event); }}
          onBlur={event => { if (!viewAll) props.onBlur?.(event); }}
        />;
      }}
    >
      {viewAll && <div className="ui-toast-toolbar">
        <span className="ui-toast-toolbar__label">Notifications <span className="ui-toast-count">{count}</span></span>
        <Button variant="subtle" size="sm" onClick={event => { resumeTimers.current(event); manager.close(); }}>Clear all</Button>
        <Button variant="subtle" size="sm" onClick={event => { resumeTimers.current(event); setViewAll(false); }}>Collapse</Button>
      </div>}
      {count > 1 && !viewAll && <Button className="ui-toast-view-all" variant="subtle" size="sm" onClick={event => { pauseTimers.current(event); setViewAll(true); }}>View all ({count})</Button>}
      <div ref={stackRef} data-base-ui-swipe-ignore={viewAll ? "" : undefined} className={`ui-toast-stack ui-toast-stack--${position.startsWith("top") ? "top" : "bottom"}`}>
        {manager.toasts.map((toast) => {
          const actionProps = toast.actionProps;
          const icon = (toast.data as { icon?: React.ReactNode } | undefined)?.icon;
          return <RootPart key={toast.id} toast={toast}>
            <ContentPart>
              <div className="ui-toast-main-row">
                {icon != null && <span className="ui-toast-icon" aria-hidden="true">{icon}</span>}
                <div className="ui-toast-text">
                  <TitlePart />
                  <DescriptionPart />
                </div>
                {actionProps && actionPosition === "right" && <ToastAction onClick={() => manager.close(toast.id)} />}
                <ToastClose className="ui-toast-close" aria-label="Dismiss notification" />
              </div>
              {actionProps && actionPosition === "bottom" && <div className="ui-toast-actions"><ToastAction onClick={() => manager.close(toast.id)} /></div>}
            </ContentPart>
          </RootPart>;
        })}
      </div>
    </ViewportPart>
  </BaseToast.Portal>;
}

export const Toast = {
  ...BaseToast,
  Provider: ToastProvider,
  Toaster: ToastToaster,
  Viewport: ViewportPart,
  Root: RootPart,
  Title: TitlePart,
  Description: DescriptionPart,
  Content: ContentPart,
  Close: ToastClose,
  Action: ToastAction,
};

export type ToastProps = React.ComponentProps<typeof BaseToast.Root>;
