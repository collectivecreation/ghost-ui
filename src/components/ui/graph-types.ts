import type { GraphNodeAnchors } from "./graph-anchors";
export type { GraphAnchor, GraphAnchorSide, GraphNodeAnchors } from "./graph-anchors";

/** Neutral graph facts. Geometry, selection and disclosure are separate view state. */
export interface GraphPoint { x: number; y: number }
export interface GraphSize { width: number; height: number }
export type GraphPositions = Readonly<Record<string, GraphPoint>>;
export type GraphSizes = Readonly<Record<string, GraphSize>>;
export interface GraphPort {
  id: string;
  label: string;
  direction: "input" | "output";
  type?: string;
  accepts?: readonly string[];
  maxConnections?: number;
}
export interface GraphNode<Data = unknown> {
  id: string;
  label: string;
  data?: Data;
  ports?: readonly GraphPort[];
}
export interface GraphEdge<Data = unknown> {
  id: string;
  source: string;
  target: string;
  role: string;
  label?: string;
  sourcePort?: string;
  targetPort?: string;
  line?: "solid" | "dashed" | "dotted";
  status?: "idle" | "running" | "success" | "error";
  data?: Data;
}
export interface GraphValue<NodeData = unknown, EdgeData = unknown> {
  nodes: readonly GraphNode<NodeData>[];
  edges: readonly GraphEdge<EdgeData>[];
}
export interface GraphOptions {
  /** null means no ancestry, useful for a free workflow canvas. Default: reporting. */
  hierarchyRole?: string | null;
  /** Defaults to hierarchyRole; other roles may form cycles. */
  acyclicRoles?: readonly string[];
}
export type GraphPermission = { allowed: true } | { allowed: false; reason: string };
export type GraphChange<NodeData = unknown, EdgeData = unknown> =
  | { type: "insert"; node: GraphNode<NodeData>; edge?: GraphEdge<EdgeData>; position?: GraphPoint; beforeNodeId?: string | null; beforeEdgeId?: string | null }
  | { type: "rename"; nodeId: string; label: string }
  | { type: "update-node"; nodeId: string; label?: string; data?: NodeData }
  | { type: "connect"; edge: GraphEdge<EdgeData> }
  | { type: "reconnect"; edgeId: string; endpoint: "source" | "target"; nodeId: string; portId?: string }
  | { type: "move"; edgeId: string; parentId: string }
  | { type: "reorder"; edgeId: string; beforeEdgeId: string | null }
  | { type: "reorder-root"; nodeId: string; beforeNodeId: string | null }
  | { type: "update-edge"; edgeId: string; label?: string; role?: string; line?: "solid" | "dashed" | "dotted" }
  | { type: "disconnect"; edgeId: string }
  | { type: "remove"; nodeId: string }
  | { type: "position"; moves: readonly { nodeId: string; position: GraphPoint; from?: GraphPoint }[] };
export interface GraphProjectionOptions extends GraphOptions {
  collapsedIds?: ReadonlySet<string>;
  rootIds?: readonly string[];
}
export interface GraphProjection<NodeData = unknown, EdgeData = unknown> extends GraphValue<NodeData, EdgeData> {
  rootIds: readonly string[];
  visibleIds: ReadonlySet<string>;
}
export interface GraphConnection {
  source: string;
  target: string;
  role: string;
  sourcePort?: string;
  targetPort?: string;
}
export interface GraphCreateContext {
  id: string;
  label: string;
  /** The parent of the created node, when it is added below a parent. */
  parentId?: string;
  /** The existing node involved in a child, parent or sibling insertion. */
  relatedNodeId?: string;
  siblingId?: string;
  /** Existing output port when the new node is connected downstream. */
  sourcePort?: GraphPort;
  /** Existing input port when the new node is connected upstream. */
  targetPort?: GraphPort;
  formData?: FormData;
  relation?: "child" | "parent" | "sibling";
}
export interface GraphNodeTemplate<NodeData = unknown> {
  id: string;
  label: string;
  /** A missing type constraint is an untyped template, not an inferred capability. */
  accepts?: readonly string[];
  create: (context: GraphCreateContext) => GraphNode<NodeData>;
}
export interface GraphLayoutOptions { direction?: "down" | "right"; align?: "center" | "start"; nodeGap?: number; levelGap?: number }
export interface GraphLayout {
  positions: GraphPositions;
  paths?: Readonly<Record<string, readonly GraphPoint[]>>;
  anchors?: Readonly<Record<string, GraphNodeAnchors>>;
}
export type GraphLayoutFunction<NodeData = unknown, EdgeData = unknown> = (
  value: GraphValue<NodeData, EdgeData>, sizes: GraphSizes, options: GraphOptions & GraphLayoutOptions,
) => GraphLayout;
