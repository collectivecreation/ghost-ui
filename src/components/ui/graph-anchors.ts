import type { GraphPoint, GraphSize } from "./graph-types";

export type GraphAnchorSide = "top" | "right" | "bottom" | "left";
export interface GraphAnchor {
  side: GraphAnchorSide;
  /** Fraction along the selected side, from its top or left edge. */
  offset: number;
}
export interface GraphNodeAnchors {
  input?: GraphAnchor;
  output?: GraphAnchor;
}
export type GraphAnchors = Readonly<Record<string, GraphNodeAnchors>>;

function isRecord(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

export function validateGraphAnchor(anchor: GraphAnchor): GraphAnchor {
  if (!anchor || typeof anchor !== "object" || !["top", "right", "bottom", "left"].includes(anchor.side))
    throw new Error("Graph anchor side must be top, right, bottom, or left.");
  if (!Number.isFinite(anchor.offset) || anchor.offset < 0 || anchor.offset > 1)
    throw new Error("Graph anchor offset must be a finite fraction from 0 to 1.");
  return anchor;
}

export function normalizeGraphAnchors(
  ids: readonly string[],
  anchors: GraphAnchors | undefined,
  direction: "down" | "right",
): Readonly<Record<string, Required<GraphNodeAnchors>>> {
  if (anchors !== undefined && !isRecord(anchors))
    throw new Error("Graph anchors must be an object keyed by node ID.");
  return Object.fromEntries(ids.map((id) => {
    const value = anchors && Object.hasOwn(anchors, id) ? anchors[id] : undefined;
    if (anchors && Object.hasOwn(anchors, id) && !isRecord(value))
      throw new Error(`Graph anchors for ${id} must be an object.`);
    return [id, {
      input: validateGraphAnchor(value?.input === undefined ? { side: direction === "right" ? "left" : "top", offset: 0.5 } : value.input),
      output: validateGraphAnchor(value?.output === undefined ? { side: direction === "right" ? "right" : "bottom", offset: 0.5 } : value.output),
    }];
  }));
}

export function resolveGraphAnchor(position: GraphPoint, size: GraphSize, anchor: GraphAnchor): GraphPoint {
  validateGraphAnchor(anchor);
  if (![position?.x, position?.y].every(Number.isFinite))
    throw new Error("Graph anchor position must be finite.");
  if (![size?.width, size?.height].every((value) => Number.isFinite(value) && value > 0))
    throw new Error("Graph anchor box needs positive finite dimensions.");
  switch (anchor.side) {
    case "top": return { x: position.x + size.width * anchor.offset, y: position.y };
    case "right": return { x: position.x + size.width, y: position.y + size.height * anchor.offset };
    case "bottom": return { x: position.x + size.width * anchor.offset, y: position.y + size.height };
    case "left": return { x: position.x, y: position.y + size.height * anchor.offset };
  }
}

export function graphAnchorHandleStyle(anchor: GraphAnchor): { left?: string; top?: string } {
  validateGraphAnchor(anchor);
  return anchor.side === "top" || anchor.side === "bottom"
    ? { left: `${anchor.offset * 100}%` }
    : { top: `${anchor.offset * 100}%` };
}
