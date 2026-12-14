"use client";

import * as React from "react";
import {
  ReactFlow,
  useReactFlow,
  useViewport,
  type Edge,
  type Node,
  type ReactFlowProps,
} from "@xyflow/react";
import { Icon, Maximize, Minus, Plus, type IconNode } from "lucide-react";
import { Button, IconButton } from "./button";
import { ButtonGroup } from "./button-group";
import { TooltipHint } from "./tooltip";
import "./node-canvas.css";

/*!
 * Official Lucide 1.15.0 SVG: https://lucide.dev/icons/sticky-note-plus
 * ISC License
 * 
 * Copyright (c) 2026 Lucide Icons and Contributors
 * 
 * Permission to use, copy, modify, and/or distribute this software for any
 * purpose with or without fee is hereby granted, provided that the above
 * copyright notice and this permission notice appear in all copies.
 * 
 * THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
 * WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
 * MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
 * ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
 * WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
 * ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
 * OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
 */
// Vendored because the installed Lucide predates this icon; upgrading removes existing brand icons.
const stickyNotePlusIcon: IconNode = [
  ["path", { d: "M15 3v5a1 1 0 0 0 1 1h5", key: "6s6qgf" }],
  ["path", { d: "M18 15v6", key: "9wciyi" }],
  [
    "path",
    {
      d: "M21 12.356V9a2.4 2.4 0 0 0-.706-1.706l-3.588-3.588A2.4 2.4 0 0 0 15 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h7.355",
      key: "12ish9"
    }
  ],
  ["path", { d: "M21 18h-6", key: "139f0c" }]
];
export type NodeCanvasProps<NodeType extends Node = Node, EdgeType extends Edge = Edge> =
  ReactFlowProps<NodeType, EdgeType>;

/** Port-count ceilings. Omitted directions are unlimited; state stays caller-owned. */
export interface NodeCanvasPortLimits { inputs?: number; outputs?: number; }

export function canAddNodeCanvasPort(ports: readonly { direction: "input" | "output" }[], direction: "input" | "output", limits: NodeCanvasPortLimits = {}) {
  for (const limit of [limits.inputs, limits.outputs]) {
    if (limit !== undefined && (!Number.isSafeInteger(limit) || limit < 0)) throw new Error("Node port limits must be nonnegative safe integers.");
  }
  const maximum = direction === "input" ? limits.inputs : limits.outputs;
  return maximum === undefined || ports.filter(port => port.direction === direction).length < maximum;
}

function NodeCanvasInner<NodeType extends Node, EdgeType extends Edge>(
  { className, style, proOptions, ...props }: NodeCanvasProps<NodeType, EdgeType>,
  ref: React.ForwardedRef<HTMLDivElement>,
) {
  return (
    <ReactFlow<NodeType, EdgeType>
      {...props}
      proOptions={{ hideAttribution: true, ...proOptions }}
      ref={ref}
      className={["ui-node-canvas", className].filter(Boolean).join(" ")}
      style={{ minHeight: 260, ...style }}
    />
  );
}

export const NodeCanvas = React.forwardRef(NodeCanvasInner) as <
  NodeType extends Node = Node,
  EdgeType extends Edge = Edge,
>(props: NodeCanvasProps<NodeType, EdgeType> & React.RefAttributes<HTMLDivElement>) => React.ReactElement;

export interface NodeCanvasControlsProps extends React.HTMLAttributes<HTMLDivElement> {
  onAddCard?: () => void;
  /** @deprecated Use onAddCard. */
  onAddNode?: () => void;
}

export function NodeCanvasControls({ className, onAddCard, onAddNode, ...props }: NodeCanvasControlsProps) {
  const { zoom } = useViewport();
  const { zoomIn, zoomOut, fitView } = useReactFlow();
  const fitCanvas = (event: React.MouseEvent<HTMLButtonElement>) => {
    const animate = event.detail > 0 && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    void fitView({
      padding: 0.15,
      duration: animate ? 230 : 0,
      interpolate: "linear",
      // Critical damping, normalized at the end of the interaction.
      ease: progress => (1 - (1 + 8 * progress) * Math.exp(-8 * progress)) / (1 - 9 * Math.exp(-8)),
    });
  };
  return (
    <div {...props} className={["ui-graph-controls", className].filter(Boolean).join(" ")} role={props.role ?? "group"} aria-label={props["aria-label"] ?? "Canvas view"}>
      {(onAddCard || onAddNode) && <Button data-add-card leadingIcon={<Icon iconNode={stickyNotePlusIcon} className="lucide-sticky-note-plus" />} variant="ghost" onClick={onAddCard ?? onAddNode}>Add card</Button>}
      <ButtonGroup aria-label="Zoom controls">
        <TooltipHint content="Zoom in"><IconButton icon={<Plus />} size="icon" variant="ghost" aria-label="Zoom in" onClick={() => void zoomIn()} /></TooltipHint>
        <TooltipHint content="Zoom out"><IconButton icon={<Minus />} size="icon" variant="ghost" aria-label="Zoom out" onClick={() => void zoomOut()} /></TooltipHint>
      </ButtonGroup>
      <TooltipHint content="Fit view"><IconButton icon={<Maximize />} size="icon" variant="ghost" aria-label="Fit view" onClick={fitCanvas} /></TooltipHint>
      <span className="ui-graph-zoom">{Math.round(zoom * 100)}%</span>
    </div>
  );
}

export default NodeCanvas;
