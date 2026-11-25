import {
  CircleCheck,
  Info,
  Megaphone,
  OctagonAlert,
  TriangleAlert,
  X,
} from "lucide-react";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { IconButton } from "./button";
import "./banner.css";

export type BannerTone =
  | "neutral"
  | "primary"
  | "success"
  | "warning"
  | "danger";

const toneIcons: Record<BannerTone, ReactNode> = {
  neutral: <Info size={16} aria-hidden="true" />,
  primary: <Megaphone size={16} aria-hidden="true" />,
  success: <CircleCheck size={16} aria-hidden="true" />,
  warning: <TriangleAlert size={16} aria-hidden="true" />,
  danger: <OctagonAlert size={16} aria-hidden="true" />,
};

export interface BannerProps extends Omit<
  ComponentPropsWithoutRef<"div">,
  "title"
> {
  tone?: BannerTone;
  title?: ReactNode;
  icon?: ReactNode | null;
  actions?: ReactNode;
  iconPosition?: "left" | "top";
  actionPosition?: "right" | "bottom";
  width?: "content" | "fill";
  placement?: "inline" | "top" | "bottom";
  onDismiss?: () => void;
  dismissLabel?: string;
  role?: "status" | "alert" | "note";
}

/** A semantic notice shell. Its content, actions, and state stay caller-owned. */
export function Banner({
  tone = "neutral",
  title,
  children,
  icon,
  actions,
  iconPosition = "left",
  actionPosition = "right",
  width = "content",
  placement = "inline",
  onDismiss,
  dismissLabel = "Dismiss",
  role,
  className,
  ...props
}: BannerProps) {
  const resolvedRole = role ?? (tone === "danger" ? "alert" : "status");
  const hasTitle = title != null && title !== false && title !== "";
  const hasChildren = children != null && children !== false && children !== "";
  const hasActions = actions != null && actions !== false;
  const bottomControls = actionPosition === "bottom" && hasActions;
  const controls = (hasActions || onDismiss) && (
    <div className={`ui-banner__controls${bottomControls ? " ui-banner__controls--bottom" : !hasActions ? " ui-banner__controls--close-only" : ""}`}>
      {hasActions && <div className="ui-banner__actions ui-button-tone">{actions}</div>}
      {onDismiss && (
        <IconButton
          type="button"
          variant="ghost"
          size="icon-sm"
          className="ui-banner__dismiss ui-button-tone"
          aria-label={dismissLabel}
          onClick={onDismiss}
          icon={<X aria-hidden="true" />}
        />
      )}
    </div>
  );
  return (
    <div
      {...props}
      role={resolvedRole}
      aria-atomic="true"
      data-has-title={hasTitle || undefined}
      data-icon-position={icon === null ? "none" : iconPosition}
      data-action-position={actionPosition}
      data-width={placement === "inline" ? width : "fill"}
      data-placement={placement}
      className={["ui-banner", `ui-banner--${tone}`, className]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="ui-banner__content">
        {icon !== null && (
          <span className="ui-banner__icon" aria-hidden="true">
            {icon ?? toneIcons[tone]}
          </span>
        )}
        {(hasTitle || hasChildren) && (
          <div className="ui-banner__copy">
            {hasTitle && <strong>{title}</strong>}
            {hasChildren && <div className="ui-banner__description">{children}</div>}
          </div>
        )}
        {bottomControls && controls}
      </div>
      {!bottomControls && controls}
    </div>
  );
}
