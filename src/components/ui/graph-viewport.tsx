"use client";

import * as React from "react";
import {
  ReactFlowProvider,
  ConnectionLineType,
  Background,
  Handle,
  Position,
  EdgeLabelRenderer,
  useNodesInitialized,
  useReactFlow,
  useStore,
  useUpdateNodeInternals,
  getNodesBounds,
  type NodeProps,
  type EdgeProps,
  type Node,
  type Edge,
} from "@xyflow/react";
import { NodeCanvas, NodeCanvasControls } from "./node-canvas";
import { EdgePath } from "./edge-path";
import { NodeView, GraphEdgeLabel } from "./graph-surface-internal";
import { graphEngineId } from "./graph-id";
import { graphAnchorHandleStyle } from "./graph-anchors";
import { getGraphConnectorPath } from "./graph-connectors";
import type {
  GraphViewNode,
  GraphViewEdge,
  GraphViewportProps,
  GraphNodeViewData,
  GraphEdgeViewData,
} from "./graph-view-types";
import "./graph-viewport.css";

export type { GraphViewportProps } from "./graph-view-types";

function ViewportNode({ id, data, selected }: NodeProps<Node<GraphNodeViewData>>) {
  const updateNodeInternals = useUpdateNodeInternals();
  const portGeometry = JSON.stringify([
    data.graphNode.ports?.map(({ id, direction, label, type }) => [id, direction, label, type]) ?? [],
    data.anchors,
  ]);
  React.useLayoutEffect(() => updateNodeInternals(id), [id, portGeometry, updateNodeInternals]);
  return (
    <NodeView
      data={data}
      selected={selected}
      renderHandle={(props) => (
        <Handle
          key={`${props.direction}-${props.portId ?? "default"}`}
          id={props.portId === undefined ? undefined : graphEngineId(props.portId)}
          type={props.direction === "input" ? "target" : "source"}
          position={Position[(props.side[0].toUpperCase() + props.side.slice(1)) as keyof typeof Position]}
          className="ui-graph-node__connect"
          style={graphAnchorHandleStyle({ side: props.side, offset: props.offset })}
          aria-label={props.label}
          isConnectable={!props.disabled}
        />
      )}
    />
  );
}
function ViewportEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  data,
  selected,
  markerStart,
  markerEnd,
  style,
}: EdgeProps<Edge<GraphEdgeViewData>>) {
  if (!data) return null;
  const geometry = getGraphConnectorPath({
    source: { x: sourceX, y: sourceY },
    target: { x: targetX, y: targetY },
    connector: data.connector,
    direction: data.direction,
    points: data.layoutPath,
  });
  return (
    <>
      <g onMouseEnter={() => data.onHover?.(true)} onMouseLeave={() => data.onHover?.(false)}>
        <EdgePath id={id} d={geometry.path} line={data.graphEdge.line} status={data.graphEdge.status} selected={selected} markerStart={markerStart} markerEnd={markerEnd} style={style} className={`react-flow__edge-path${data.portHighlighted ? " ui-graph-edge-path--port-active" : ""}`} />
        <path d={geometry.path} fill="none" stroke="transparent" strokeWidth={24} pointerEvents="stroke" className="react-flow__edge-interaction" aria-hidden="true" />
      </g>
      <EdgeLabelRenderer>
        <GraphEdgeLabel data={data} selected={selected} label={geometry.label} />
      </EdgeLabelRenderer>
    </>
  );
}
const nodeTypes = { graphNode: ViewportNode },
  edgeTypes = { graphEdge: ViewportEdge };
function InitialPosition({
  mode,
  fitKey,
  empty,
  anchorId,
}: Pick<GraphViewportProps, "mode" | "fitKey" | "anchorId"> & { empty: boolean }) {
  const initialized = useNodesInitialized(),
    width = useStore((state) => state.width),
    height = useStore((state) => state.height);
  const { getNodes, getViewport, setViewport } = useReactFlow(),
    positioned = React.useRef(false);
  React.useEffect(() => {
    if (empty) positioned.current = false;
    if (!initialized || empty || !width || !height || (mode === "canvas" && positioned.current)) return;
    const frame = requestAnimationFrame(() => {
      const nodes = getNodes(),
        bounds = getNodesBounds(nodes),
        zoom = positioned.current ? getViewport().zoom : 1;
      const first = nodes.find((node) => node.id === (anchorId ? graphEngineId(anchorId) : "")) ?? nodes[0],
        anchorX = first ? first.position.x + (first.measured?.width ?? first.width ?? 224) / 2 : bounds.x;
      const x =
        bounds.width * zoom <= width - 48
          ? (width - bounds.width * zoom) / 2 - bounds.x * zoom
          : mode === "canvas"
            ? 24 - bounds.x * zoom
            : width / 2 - anchorX * zoom;
      const y =
        bounds.height * zoom <= height - 96
          ? (height - bounds.height * zoom) / 2 - bounds.y * zoom
          : 72 - bounds.y * zoom;
      if (![x, y, zoom].every(Number.isFinite) || zoom <= 0) throw Error("Invalid graph viewport geometry");
      void setViewport({ x, y, zoom });
      positioned.current = true;
    });
    return () => cancelAnimationFrame(frame);
  }, [initialized, empty, mode, fitKey, anchorId, width, height, getNodes, getViewport, setViewport]);
  return null;
}
export function GraphViewport(props: GraphViewportProps) {
  const { nodes, edges, mode, editable, pending, onNodesChange } = props;
  return (
    <ReactFlowProvider>
      <NodeCanvas<GraphViewNode, GraphViewEdge>
        nodes={nodes.map((node) => ({ ...node, className: "ui-graph-focus-node" }))}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onInit={props.onReady}
        onNodesChange={(changes) =>
          onNodesChange(
            changes.filter(
              (change) =>
                change.type === "select" || change.type === "position" || change.type === "dimensions",
            ),
          )
        }
        onEdgeClick={(_event, edge) => props.onSelectEdge(edge.id)}
        onEdgesChange={(changes) => {
          for (const change of changes)
            if (change.type === "select" && change.selected) props.onSelectEdge(change.id);
        }}
        onPaneClick={props.onPaneClick}
        onNodeDrag={(_event, node) => props.onDrag(node)}
        onNodeDragStop={(_event, node) => props.onDragStop(node)}
        onConnect={props.onConnect}
        onReconnect={props.onReconnect}
        nodesDraggable={editable && !pending}
        nodesConnectable={editable && !pending}
        edgesReconnectable={editable && !pending}
        deleteKeyCode={null}
        disableKeyboardA11y={mode === "diagram"}
        nodesFocusable
        edgesFocusable
        ariaLabelConfig={{
          "node.a11yDescription.default": "Enter or Space selects a node. Tab reaches its controls.",
          "node.a11yDescription.keyboardDisabled":
            "Arrow keys move focus. F2 edits the node. Shift+F10 opens actions.",
          "node.a11yDescription.ariaLiveMessage": () => "",
          "edge.a11yDescription.default":
            "Enter or Space selects a relationship. Tab reaches its editing controls.",
        }}
        connectionLineType={props.connector === "bezier" ? ConnectionLineType.Bezier : props.connector === "straight" ? ConnectionLineType.Straight : ConnectionLineType.Step}
        minZoom={0.2}
        maxZoom={2}
        proOptions={{ hideAttribution: true }}
        aria-label={props.label}
      >
        {mode === "canvas" && <Background gap={24} size={1} />}
        <InitialPosition mode={mode} anchorId={props.anchorId} empty={!nodes.length} fitKey={props.fitKey} />
      </NodeCanvas>
      <NodeCanvasControls />
    </ReactFlowProvider>
  );
}
export default GraphViewport;
