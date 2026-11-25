import type { GraphPoint } from "./graph-types";

export type GraphConnector = "elbow" | "bezier" | "straight";
export interface GraphConnectorOptions {
  source: GraphPoint;
  target: GraphPoint;
  connector?: GraphConnector;
  direction?: "down" | "right";
  /** Caller-owned interior waypoints, independent of graph relationships. */
  points?: readonly GraphPoint[];
}
export interface GraphConnectorPath {
  path: string;
  label: GraphPoint;
}
const finite = (point: GraphPoint) =>
  point && Number.isFinite(point.x) && Number.isFinite(point.y);

/** SVG geometry without a canvas engine or application state. */
export function getGraphConnectorPath({
  source,
  target,
  connector = "elbow",
  direction = "down",
  points,
}: GraphConnectorOptions): GraphConnectorPath {
  if (![source, target, ...(points ?? [])].every(finite))
    throw new Error("Connector coordinates must be finite");
  const center = { x: (source.x + target.x) / 2, y: (source.y + target.y) / 2 };
  if (connector === "straight")
    return {
      path: `M ${source.x} ${source.y} L ${target.x} ${target.y}`,
      label: center,
    };
  const horizontal = direction === "right";
  if (connector === "bezier") {
    const offset = Math.max(
      40,
      Math.abs(horizontal ? target.x - source.x : target.y - source.y) / 2,
    );
    const first = {
      x: source.x + (horizontal ? offset : 0),
      y: source.y + (horizontal ? 0 : offset),
    };
    const last = {
      x: target.x - (horizontal ? offset : 0),
      y: target.y - (horizontal ? 0 : offset),
    };
    return {
      path: `M ${source.x} ${source.y} C ${first.x} ${first.y} ${last.x} ${last.y} ${target.x} ${target.y}`,
      label: {
        x: (source.x + first.x * 3 + last.x * 3 + target.x) / 8,
        y: (source.y + first.y * 3 + last.y * 3 + target.y) / 8,
      },
    };
  }
  if (connector !== "elbow") throw new Error(`Unknown connector: ${connector}`);
  const route: GraphPoint[] = [source];
  const append = (point: GraphPoint) => {
    const previous = route.at(-1)!;
    if (point.x !== previous.x || point.y !== previous.y) route.push(point);
  };
  // shortcut: elbows do not avoid unrelated obstacles; supply routes for dense cross-links.
  const stops = points?.length
    ? points
    : horizontal
      ? [
          { x: center.x, y: source.y },
          { x: center.x, y: target.y },
        ]
      : [
          { x: source.x, y: center.y },
          { x: target.x, y: center.y },
        ];
  for (const [index, next] of [...stops, target].entries()) {
    const previous = route.at(-1)!;
    if (previous.x !== next.x && previous.y !== next.y)
      append(
        index === stops.length
          ? horizontal
            ? { x: previous.x, y: next.y }
            : { x: next.x, y: previous.y }
          : horizontal
            ? { x: next.x, y: previous.y }
            : { x: previous.x, y: next.y },
      );
    append(next);
  }
  const labelRoute: GraphPoint[] = [];
  for (const point of route) {
    const previous = labelRoute.at(-1),
      before = labelRoute.at(-2);
    if (
      before &&
      previous &&
      ((before.x === previous.x &&
        previous.x === point.x &&
        (previous.y - before.y) * (point.y - previous.y) > 0) ||
        (before.y === previous.y &&
          previous.y === point.y &&
          (previous.x - before.x) * (point.x - previous.x) > 0))
    )
      labelRoute.pop();
    labelRoute.push(point);
  }
  const segments = labelRoute.slice(1).map((end, index) => {
    const start = labelRoute[index];
    return {
      start,
      end,
      length: Math.abs(end.x - start.x) + Math.abs(end.y - start.y),
    };
  });
  let remaining = segments.reduce((total, segment) => total + segment.length, 0) / 2;
  let label = center;
  for (const segment of segments) {
    if (remaining <= segment.length && segment.length > 0) {
      const fraction = remaining / segment.length;
      label = { x: segment.start.x + (segment.end.x - segment.start.x) * fraction, y: segment.start.y + (segment.end.y - segment.start.y) * fraction };
      break;
    }
    remaining -= segment.length;
  }
  return {
    path: `M ${route.map((point) => `${point.x} ${point.y}`).join(" L ")}`,
    label,
  };
}
