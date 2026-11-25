import "./foundation.css";
import * as React from "react";
import { ArrowBigDown, ArrowBigLeft, ArrowBigRight, ArrowBigUp, ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Cpu, EllipsisVertical, Image, Music, Type, Video } from "lucide-react";
import { Badge } from "./badge";
import "./node-port.css";

export function getNodePortOffsets(count: number, gap = 24): number[] {
  if (!Number.isInteger(count) || count < 0) throw new Error("Node port count must be a nonnegative integer.");
  if (!Number.isFinite(gap) || gap < 0) throw new Error("Node port gap must be a finite nonnegative number.");
  return Array.from({ length: count }, (_, index) => (index - (count - 1) / 2) * gap);
}

type NodePortSide = "left" | "right" | "top" | "bottom";
type NodePortElement = React.ReactElement<NodePortProps>;

export interface NodePortGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  side: NodePortSide;
  gap?: number;
  children?: React.ReactNode;
}

export function NodePortGroup({ side, gap, className, style, children, ...props }: NodePortGroupProps) {
  const ports = React.Children.toArray(children).filter((child): child is NodePortElement => React.isValidElement(child) && child.type === NodePort);
  const offsets = getNodePortOffsets(ports.length, gap ?? (side === "left" || side === "right" ? 44 : 64));
  let index = 0;
  return <div {...props} role={props.role ?? "group"} aria-label={props["aria-label"] ?? `${side} ports`} className={["ui-node-port-group", `ui-node-port-group--${side}`, className].filter(Boolean).join(" ")} style={style}>
    {React.Children.map(children, child => {
      if (!React.isValidElement<NodePortProps>(child) || child.type !== NodePort) return child;
      const portIndex = index++;
      return React.cloneElement(child, { placement: side, offset: child.props.offset ?? offsets[portIndex] });
    })}
  </div>;
}

export interface NodePortProps extends React.HTMLAttributes<HTMLDivElement> {
  label: string;
  direction: "input" | "output";
  dataType?: string;
  connected?: boolean;
  invalid?: boolean;
  disabled?: boolean;
  variant?: "core" | "icon";
  showLabel?: boolean;
  size?: "sm" | "md" | "lg" | "xl";
  icon?: React.ReactNode;
  connectedIcon?: React.ReactNode;
  placement?: NodePortSide;
  offset?: number;
  error?: string;
  handle?: React.ReactNode;
  indicatorRef?: React.Ref<HTMLSpanElement>;
  onActivate?: () => void;
  /** Caller state for a controlled menu. Keeps the badge's menu mark visible while the menu is open. */
  menuOpen?: boolean;
}

function defaultIcon(dataType: string | undefined, side: NodePortSide, outward: boolean) {
  const t = dataType?.toLowerCase() ?? "";
  if (t.includes("text")) return <Type />;
  if (t.includes("image")) return <Image />;
  if (t.includes("model")) return <Cpu />;
  if (t.includes("audio") || t.includes("music")) return <Music />;
  if (t.includes("video")) return <Video />;
  const Arrow = side === "top" ? outward ? ArrowUp : ArrowDown
    : side === "bottom" ? outward ? ArrowDown : ArrowUp
    : side === "left" ? outward ? ArrowLeft : ArrowRight
    : outward ? ArrowRight : ArrowLeft;
  return <Arrow />;
}

function connectedDefaultIcon(dataType: string | undefined, side: NodePortSide, outward: boolean) {
  const t = dataType?.toLowerCase() ?? "";
  if (t.includes("text")) return <Type />;
  if (t.includes("image")) return <Image />;
  if (t.includes("model")) return <Cpu />;
  if (t.includes("audio") || t.includes("music")) return <Music />;
  if (t.includes("video")) return <Video />;
  const Arrow = side === "top" ? outward ? ArrowBigUp : ArrowBigDown
    : side === "bottom" ? outward ? ArrowBigDown : ArrowBigUp
    : side === "left" ? outward ? ArrowBigLeft : ArrowBigRight
    : outward ? ArrowBigRight : ArrowBigLeft;
  return <Arrow fill="currentColor" />;
}

export const NodePort = React.forwardRef<HTMLDivElement, NodePortProps>(function NodePort(
  { label, direction, dataType, connected = false, invalid: invalidProp = false, disabled = false, variant = "core", showLabel, size, icon, connectedIcon, placement, offset = 0, error, handle, indicatorRef, onActivate, menuOpen = false, children, className, style, "aria-label": ariaLabel, "aria-describedby": describedBy, ...props },
  ref,
) {
  const invalid = invalidProp || Boolean(error);
  const effectiveSize = size ?? (variant === "icon" ? "lg" : "md");
  const labelsVisible = showLabel ?? (variant === "core" && direction === "input");
  if (placement && !["left", "right", "top", "bottom"].includes(placement)) throw new Error("Node port placement must be a side.");
  if (placement && !Number.isFinite(offset)) throw new Error("Placed node port offset must be finite pixels.");
  const invalidDescription = React.useId();
  const directionDescription = React.useId();
  const connectionDescription = React.useId();
  const side = placement ?? (direction === "output" ? "right" : "left");
  const outward = direction === "output";
  const glyph = connected ? connectedIcon ?? (icon ? icon : connectedDefaultIcon(dataType, side, outward)) : icon ?? defaultIcon(dataType, side, outward);
  const handleProps = React.isValidElement(handle) ? handle.props as { "aria-label"?: string; "aria-describedby"?: string; "aria-invalid"?: boolean; "aria-disabled"?: boolean } : undefined;
  const handleNode = React.isValidElement(handle) ? React.cloneElement(handle as React.ReactElement<{ "aria-label"?: string; "aria-describedby"?: string; "aria-invalid"?: boolean; "aria-disabled"?: boolean }>, {
    "aria-label": handleProps?.["aria-label"] ?? [label, direction, dataType, connected && "connected", invalid && "invalid", disabled && "disabled"].filter(Boolean).join(", "),
    "aria-describedby": [handleProps?.["aria-describedby"], directionDescription, !connected && connectionDescription, invalid && invalidDescription].filter(Boolean).join(" "),
    "aria-invalid": invalid || handleProps?.["aria-invalid"],
    "aria-disabled": disabled || handleProps?.["aria-disabled"],
  }) : handle;
  const visual = <span className="ui-node-port__visual" aria-hidden="true">{connected && <span className="ui-node-port__bullet" />}{variant === "icon" && <span className="ui-node-port__glyph">{glyph}</span>}</span>;
  // The badge opens the same actions, so a separate trigger would be redundant:
  // the menu mark lives inside the label pill and the badge stays the single control.
  const menuMark = onActivate && children ? <EllipsisVertical aria-hidden="true" /> : undefined;
  const indicator = <span ref={indicatorRef} className="ui-node-port__indicator" aria-hidden={handleNode || onActivate ? undefined : true}>
    {onActivate && !handleNode ? <button type="button" className="ui-node-port__point-action" aria-label={`${label} connection actions`} disabled={disabled}>{visual}</button> : visual}
    {handleNode}
  </span>;
  const rootStyle = { ...style, ...(placement ? { "--ui-node-port-offset": `${offset}px` } : {}) } as React.CSSProperties;
  return <div
    {...props}
    ref={ref}
    onClick={event => {
      props.onClick?.(event);
      if (!event.defaultPrevented && !disabled && event.target instanceof Element && event.target.closest(".ui-node-port__indicator, .ui-node-port__label")) onActivate?.();
    }}
    role={props.role ?? "group"}
    className={["ui-node-port", `ui-node-port--${direction}`, `ui-node-port--${variant}`, `ui-node-port--${effectiveSize}`, placement && `ui-node-port--${placement}`, className].filter(Boolean).join(" ")}
    style={rootStyle}
    data-connected={connected || undefined}
    data-type={dataType}
    data-invalid={invalid || undefined}
    data-disabled={disabled || undefined}
    data-menu-open={menuOpen || undefined}
    aria-label={ariaLabel ?? [label, direction, dataType, connected && "connected", invalid && "invalid", disabled && "disabled"].filter(Boolean).join(", ")}
    aria-invalid={invalid || undefined}
    aria-disabled={disabled || undefined}
    aria-describedby={[describedBy, directionDescription, !connected && connectionDescription, invalid && invalidDescription].filter(Boolean).join(" ")}
  >
    {indicator}
    <span className="ui-node-port__details">
      {labelsVisible && <Badge render={onActivate ? <button type="button" disabled={disabled} aria-expanded={menuOpen || undefined} /> : undefined} className="ui-node-port__label" size="lg" variant="ghost" trailing={menuMark}>{label}</Badge>}
      {children && <span className="ui-node-port__actions">{children}</span>}
      {invalid && error && <span id={invalidDescription} className="ui-node-port__error" role="alert">{error}</span>}
    </span>
    <span id={directionDescription} className="ui-sr-only ui-node-port__sr-only">{direction === "input" ? "Input port. Connect data to this node." : "Output port. Send data from this node."}</span>
    {!connected && <span id={connectionDescription} className="ui-sr-only ui-node-port__sr-only">Not connected</span>}
    {invalid && !error && <span id={invalidDescription} className="ui-sr-only ui-node-port__sr-only">Invalid connection</span>}
  </div>;
});

NodePort.displayName = "NodePort";
export default NodePort;
