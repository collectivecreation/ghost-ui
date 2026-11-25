import "./foundation.css";
import * as React from "react";
import "./edge-path.css";

export interface NodePathProps extends React.SVGProps<SVGPathElement> {
  d: string;
  line?: "solid" | "dashed" | "dotted";
  status?: "idle" | "running" | "success" | "error";
  selected?: boolean;
  casing?: boolean;
  flow?: "dash" | "pulse";
  flowColor?: string;
  /** Content type that colors the edge to match its endpoint ports. Omit for a neutral edge. */
  dataType?: string;
  /** Optional caller-owned control at half the SVG path length. Omit for a quiet canvas. */
  action?: React.ReactNode;
}

export const NodePath = React.forwardRef<SVGPathElement, NodePathProps>(function NodePath(
  { d, line = "solid", status = "idle", selected = false, casing = true, flow = "dash", flowColor, dataType, action, className, ...props },
  ref,
) {
  const pathRef = React.useRef<SVGPathElement>(null);
  React.useImperativeHandle(ref, () => pathRef.current!, []);
  const [midpoint, setMidpoint] = React.useState<{ x: number; y: number; scaleX: number; scaleY: number } | null>(null);
  const hasAction = action != null && action !== false;
  React.useLayoutEffect(() => {
    if (!hasAction) return;
    const path = pathRef.current;
    if (!path || typeof path.getTotalLength !== "function") return;
    const measure = () => {
      try {
        const length = path.getTotalLength();
        const point = length > 0 && Number.isFinite(length) ? path.getPointAtLength(length / 2) : null;
        const matrix = path.getScreenCTM?.();
        const scaleX = matrix ? Math.hypot(matrix.a, matrix.b) : 1;
        const scaleY = matrix ? Math.hypot(matrix.c, matrix.d) : 1;
        setMidpoint(point && Number.isFinite(point.x) && Number.isFinite(point.y) && scaleX > 0 && scaleY > 0 ? { x: point.x, y: point.y, scaleX, scaleY } : null);
      } catch {
        setMidpoint(null);
      }
    };
    measure();
    // Keep the control and touch target legible in a stretched SVG viewport.
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    if (path.ownerSVGElement) observer?.observe(path.ownerSVGElement);
    return () => observer?.disconnect();
  }, [d, hasAction]);
  const pulseFilterId = `ui-graph-edge-pulse-${React.useId().replace(/:/g, "")}`;
  return (
    <>
    {casing && <path d={d} fill="none" stroke="var(--graph-edge-surface,var(--background))" strokeWidth={5} strokeLinecap="round" vectorEffect="non-scaling-stroke" pointerEvents="none" aria-hidden="true" />}
    <path
      {...props}
      ref={pathRef}
      d={d}
      fill={props.fill ?? "none"}
      vectorEffect="non-scaling-stroke"
      className={["ui-graph-edge-path", className].filter(Boolean).join(" ")}
      data-line={line}
      data-status={status}
      data-flow={flow}
      data-type={dataType}
      data-selected={selected || undefined}
    />
    {status === "running" && flow === "pulse" && <>
      <defs><filter id={pulseFilterId} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2" /></filter></defs>
      <path d={d} pathLength={100} fill="none" stroke={flowColor ?? "var(--foreground)"} strokeWidth={4} strokeDasharray="24 76" filter={`url(#${pulseFilterId})`} vectorEffect="non-scaling-stroke" className="ui-graph-edge-path__pulse-glow" pointerEvents="none" aria-hidden="true" />
      <path d={d} pathLength={100} fill="none" stroke={flowColor ?? "var(--foreground)"} strokeWidth={1.5} strokeDasharray="24 76" vectorEffect="non-scaling-stroke" className="ui-graph-edge-path__pulse" pointerEvents="none" aria-hidden="true" />
    </>}
    {hasAction && midpoint && <foreignObject x={midpoint.x - 22 / midpoint.scaleX} y={midpoint.y - 22 / midpoint.scaleY} width={44 / midpoint.scaleX} height={44 / midpoint.scaleY} className="ui-node-path-action-host">
      <div className="ui-node-path-action" style={{ transform: `scale(${1 / midpoint.scaleX}, ${1 / midpoint.scaleY})`, transformOrigin: "top left" }}>{action}</div>
    </foreignObject>}
    </>
  );
});

NodePath.displayName = "NodePath";
export default NodePath;
