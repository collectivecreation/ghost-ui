import type * as React from "react";
import type { GraphChange, GraphEdge, GraphNode, GraphPoint, GraphSize } from "./graph-types";
import type { GraphConnector } from "./graph-connectors";
import type { GraphNodeAnchors } from "./graph-anchors";

export type GraphNodeAction =
  "rename" | "child" | "parent" | "sibling" | "move" | "relationship" | "canvas" | "position" | "remove";
export interface GraphHandleView {
  portId?: string;
  direction: "input" | "output";
  side: "left" | "right" | "top" | "bottom";
  offset: number;
  label: string;
  disabled?: boolean;
}
export interface GraphNodeViewData extends Record<string, unknown> {
  graphNode: GraphNode<any>;
  mode: "diagram" | "canvas";
  direction: "down" | "right";
  anchors: Required<GraphNodeAnchors>;
  collapsed: boolean;
  canToggle: boolean;
  childCount: number;
  orderTarget?: { before?: string; after?: string };
  renderNodeFooter?: (node: GraphNode<any>) => React.ReactNode;
  descendantCount?: number;
  childNoun: string;
  portHighlighted: boolean;
  connectedPortIds: readonly string[];
  onPortHover?: (nodeId: string, portId?: string) => void;
  renderNode?: (node: GraphNode<any>, state: { selected: boolean }) => React.ReactNode;
  onToggle: (id: string) => void;
  onAction: (node: GraphNode<any>, action: GraphNodeAction, sourcePortId?: string, anchor?: Element | null) => void;
  onReorder: (node: GraphNode<any>, direction: "up" | "down", anchor?: Element | null) => void;
  canReorder: { up: boolean; down: boolean };
  actionsOpen: boolean;
  onActionsOpenChange: (nodeId: string | undefined) => void;
  canMutate: boolean;
  pending: boolean;
  stagedParent: boolean;
}
export interface GraphViewNode {
  id: string;
  type: "graphNode";
  position: GraphPoint;
  width: number;
  measured?: GraphSize;
  selected: boolean;
  ariaLabel?: string;
  data: GraphNodeViewData;
}
export interface GraphEdgeViewData extends Record<string, unknown> {
  graphEdge: GraphEdge<any>;
  onChange: (change: GraphChange<any, any>) => Promise<boolean>;
  onReconnect: (edge: GraphEdge<any>, endpoint: "source" | "target", anchor?: Element | null) => void;
  onSelect: () => void;
  canMutate: boolean;
  pending: boolean;
  roles: readonly { value: string; label: string }[];
  sourceNode?: GraphNode<any>;
  targetNode?: GraphNode<any>;
  portHighlighted?: boolean;
  onHover?: (hovered: boolean) => void;
  connector: GraphConnector;
  direction: "down" | "right";
  layoutPath?: readonly GraphPoint[];
}
export interface GraphViewEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string;
  targetHandle?: string;
  type: "graphEdge";
  interactionWidth?: number;
  selected: boolean;
  zIndex?: number;
  focusable?: boolean;
  ariaLabel: string;
  data: GraphEdgeViewData;
  style: React.CSSProperties;
}
export type GraphViewNodeChange =
  | { type: "select"; id: string; selected: boolean }
  | { type: "dimensions"; id: string; dimensions?: GraphSize }
  | { type: "position"; id: string; position?: GraphPoint; dragging?: boolean };
export interface GraphViewportHandle {
  fitView: () => Promise<boolean>;
  zoomIn: () => void;
  zoomOut: () => void;
  setCenter: (x: number, y: number, options?: { zoom?: number; duration?: number }) => Promise<boolean>;
  screenToFlowPosition: (point: GraphPoint) => GraphPoint;
  getZoom: () => number;
}
export interface GraphViewportProps {
  connector: GraphConnector;
  nodes: GraphViewNode[];
  edges: GraphViewEdge[];
  mode: "diagram" | "canvas";
  editable: boolean;
  pending: boolean;
  label: string;
  fitKey: string;
  anchorId?: string;
  onReady: (handle: GraphViewportHandle) => void;
  onNodesChange: (changes: GraphViewNodeChange[]) => void;
  onSelectEdge: (edgeId: string) => void;
  onPaneClick: () => void;
  onDrag: (node: GraphViewNode) => void;
  onDragStop: (node: GraphViewNode) => void;
  onConnect: (connection: {
    source: string;
    target: string;
    sourceHandle: string | null;
    targetHandle: string | null;
  }) => void;
  onReconnect: (
    edge: GraphViewEdge,
    connection: { source: string; target: string; sourceHandle: string | null; targetHandle: string | null },
  ) => void;
}
