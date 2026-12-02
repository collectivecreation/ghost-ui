"use client";

import * as React from "react";
import type {
  GraphViewNode as FlowNode,
  GraphViewEdge as FlowEdge,
  GraphNodeViewData as FlowNodeData,
  GraphEdgeViewData as FlowEdgeData,
  GraphNodeAction as NodeAction,
  GraphHandleView,
  GraphViewNodeChange,
  GraphViewportHandle,
  GraphViewportProps,
} from "./graph-view-types";
import { getGraphConnectorPath, type GraphConnector } from "./graph-connectors";
import {
  ArrowDown,
  ArrowUp,
  CornerDownRight,
  Ellipsis,
  Link2,
  ListPlus,
  Move,
  MoveRight,
  Pencil,
  Plus,
  Search,
  Trash2,
  Workflow,
  Type,
  Image as ImageIcon,
  Video,
  AudioLines,
  X,
} from "lucide-react";
import { Button, IconButton } from "./button";
import { ButtonGroup } from "./button-group";
import { DropdownMenu } from "./dropdown-menu";
import { AlertDialog } from "./alert-dialog";
import { Field } from "./field";
import { NumberField } from "./number-field";
import { Input } from "./input";
import { Popover } from "./popover";
import { Drawer } from "./drawer";
import { Select } from "./select";
import { TooltipHint } from "./tooltip";
import { NodeCard } from "./node-card";
import { NodePort } from "./node-port";
import { EdgePath } from "./edge-path";
import { normalizeGraphAnchors, resolveGraphAnchor } from "./graph-anchors";
import { Avatar } from "./avatar";
import { LayerCard } from "./layer-card";
import { EmptyState } from "./empty-state";
import { graphEngineId, graphPublicId } from "./graph-id";
import {
  applyGraphPositions,
  assertGraphValue,
  getGraphChangeError,
  getGraphDescendants,
  getGraphProjection,
} from "./graph-model";
import type {
  GraphChange,
  GraphConnection,
  GraphEdge,
  GraphLayout,
  GraphLayoutFunction,
  GraphNode,
  GraphNodeTemplate,
  GraphOptions,
  GraphPoint,
  GraphPort,
  GraphPositions,
  GraphSize,
  GraphValue,
} from "./graph-types";
import "./graph.css";

export interface GraphSurfaceProps<N = unknown, E = unknown> {
  mode: "diagram" | "canvas";
  align?: "center" | "start";
  fit?: "width" | "none";
  collapsible?: boolean;
  /** Injected canvas renderer. The base graph ships no canvas engine. */
  viewport?: React.ComponentType<GraphViewportProps>;
  connector?: GraphConnector;
  routes?: Readonly<Record<string, readonly GraphPoint[]>>;
  value: GraphValue<N, E>;
  editable?: boolean;
  onChange?: (change: GraphChange<N, E>) => void | Promise<void>;
  getChangePermission?: (
    change: GraphChange<N, E>,
  ) => { allowed: true } | { allowed: false; reason: string };
  renderNode?: (
    node: GraphNode<N>,
    state: { selected: boolean },
  ) => React.ReactNode;
  nodeWidth?: number | ((node: GraphNode<N>) => number);
  createNode?: (context: {
    id: string;
    label: string;
    parentId?: string;
    relatedNodeId?: string;
    siblingId?: string;
    sourcePort?: GraphPort;
    targetPort?: GraphPort;
    formData?: FormData;
    relation?: "child" | "parent" | "sibling";
  }) => GraphNode<N>;
  createEdge?: (connection: GraphConnection & { id: string }) => GraphEdge<E>;
  nodeTemplates?: readonly GraphNodeTemplate<N>[];
  relationshipTypes?: readonly { value: string; label: string }[];
  connectionRole?: string;
  selectedNodeId?: string | null;
  onSelectedNodeIdChange?: (id: string | undefined) => void;
  onEditNode?: (node: GraphNode<N>) => void;
  renderNodeFooter?: (node: GraphNode<N>) => React.ReactNode;
  hierarchyRole?: string;
  collapsedIds?: readonly string[];
  defaultCollapsedIds?: readonly string[];
  onCollapsedIdsChange?: (ids: readonly string[]) => void;
  search?: string;
  onSearchChange?: (search: string) => void;
  direction?: "down" | "right";
  layout?: GraphLayoutFunction<N, E>;
  nodeGap?: number;
  levelGap?: number;
  positions?: GraphPositions;
  defaultPositions?: GraphPositions;
  acyclicRoles?: readonly string[];
  nativeProps?: React.HTMLAttributes<HTMLDivElement>;
  rootRef?: React.Ref<HTMLDivElement>;
}

export type GraphSurfaceFlowNode = FlowNode;
export type GraphSurfaceFlowEdge = FlowEdge;
export type { GraphViewportHandle } from "./graph-view-types";
const ownValue = <T,>(
  record: Readonly<Record<string, T>>,
  id: string,
): T | undefined => (Object.hasOwn(record, id) ? record[id] : undefined);
const newId = () => crypto.randomUUID();

function GraphTypeGlyph({ type }: { type?: string }) {
  const normalized = type?.toLowerCase() ?? "";
  if (normalized.includes("image")) return <ImageIcon aria-hidden="true" />;
  if (normalized.includes("video")) return <Video aria-hidden="true" />;
  if (normalized.includes("audio")) return <AudioLines aria-hidden="true" />;
  return <Type aria-hidden="true" />;
}

function NodePorts({
  node,
  connectedPortIds = [],
  renderHandle,
  onPortHover,
  onAction,
  canMutate,
  pending,
}: {
  node: GraphNode;
  connectedPortIds: readonly string[];
  renderHandle?: (props: GraphHandleView) => React.ReactNode;
  onPortHover?: (nodeId: string, portId?: string) => void;
  onAction: (node: GraphNode<any>, action: NodeAction, sourcePortId?: string, anchor?: Element | null) => void;
  canMutate: boolean;
  pending: boolean;
}) {
  const inputs = node.ports?.filter((port) => port.direction === "input") ?? [];
  const outputs =
    node.ports?.filter((port) => port.direction === "output") ?? [];
  if (!inputs.length && !outputs.length)
    return (
      <>
        {renderHandle?.({ direction: "input", side: "left", offset: 0.5, label: "Input", disabled: pending })}
        {renderHandle?.({
          direction: "output",
          side: "right",
          offset: 0.5,
          label: "Output",
          disabled: pending,
        })}
      </>
    );
  return (
    <div className="ui-graph-node__ports">
      {Array.from(
        { length: Math.max(inputs.length, outputs.length) },
        (_, index) => (
          <div className="ui-graph-node__port-row" key={index}>
            {[inputs[index], outputs[index]].map((port, column) => {
              if (!port) return <div key={column} />;
              return <NodePort
                key={port.id}
                className={`ui-graph-node__port ui-graph-node__port--${column ? "output" : "input"}`}
                label={port.label}
                direction={port.direction}
                dataType={port?.type}
                connected={connectedPortIds.includes(port.id)}
                disabled={pending}
                handle={renderHandle?.({
                  portId: port.id,
                  direction: port.direction,
                  side: column ? "right" : "left",
                  offset: 0.5,
                  label: port.label,
                  disabled: pending,
                })}
                onPointerEnter={() => onPortHover?.(node.id, port.id)}
                onPointerLeave={() => onPortHover?.(node.id)}
                onFocusCapture={() => onPortHover?.(node.id, port.id)}
                onBlurCapture={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget as Node | null))
                    onPortHover?.(node.id);
                }}
              >
                {canMutate && <ButtonGroup className="ui-graph-node__port-actions" aria-label={`Actions for ${port.label} port`}><TooltipHint content="Add connected node"><IconButton icon={<Plus />} size="icon-xs" variant="subtle" aria-label={`Add node at ${port.label}`} disabled={pending} onClick={(event) => onAction(node, port.direction === "input" ? "parent" : "canvas", port.id, event.currentTarget)} /></TooltipHint><TooltipHint content="Connect existing node"><IconButton icon={<Link2 />} size="icon-xs" variant="subtle" aria-label={`Connect existing node at ${port.label}`} disabled={pending} onClick={(event) => onAction(node, "relationship", port.id, event.currentTarget)} /></TooltipHint></ButtonGroup>}
              </NodePort>;
            })}
          </div>
        ),
      )}
    </div>
  );
}
export const NodeView = React.memo(function NodeView({
  data,
  selected = false,
  renderHandle,
}: {
  data: FlowNodeData;
  selected?: boolean;
  renderHandle?: (props: GraphHandleView) => React.ReactNode;
}) {
  const node = data.graphNode;
  const footerContent = data.mode === "diagram" ? data.renderNodeFooter?.(node) : null;
  const hasFooterContent = React.Children.toArray(footerContent).length > 0;
  const cardRef = React.useRef<HTMLDivElement>(null),
    [hoveredAction, setHoveredAction] = React.useState<"top" | "right" | "bottom" | "left">();
  const openAction = (action: NodeAction) =>
    data.onAction(node, action, undefined, cardRef.current);
  return (
    <NodeCard.Root
      ref={cardRef}
      onPointerMove={(event) => {
        if (event.buttons !== 0 || !event.currentTarget.ownerDocument.defaultView?.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
        if (
          (event.target as HTMLElement).closest(".ui-graph-node__action-zone")
        )
          return;
        const bounds = event.currentTarget.getBoundingClientRect(),
          nearBottom =
            event.clientY >= bounds.bottom - 18 &&
            event.clientX >= bounds.left + 32 &&
            event.clientX <= bounds.right - 32,
          nearRight =
            event.clientX >= bounds.right - 18 &&
            event.clientY >= bounds.top + 32 &&
            event.clientY <= bounds.bottom - 32,
          nearTop = event.clientY <= bounds.top + 18 && event.clientX >= bounds.left + 32 && event.clientX <= bounds.right - 32,
          nearLeft = event.clientX <= bounds.left + 18 && event.clientY >= bounds.top + 32 && event.clientY <= bounds.bottom - 32;
        setHoveredAction(nearTop ? "top" : nearRight ? "right" : nearBottom ? "bottom" : nearLeft ? "left" : undefined);
      }}
      onPointerLeave={(event) => {
        if (
          event.relatedTarget instanceof Node &&
          event.currentTarget.contains(event.relatedTarget)
        )
          return;
        setHoveredAction(undefined);
      }}
      role="group"
      selected={selected}
      interactive={data.canMutate}
      stagedParent={data.stagedParent}
      variant={data.mode === "canvas" ? "ghost" : "outline"}
      aria-label={node.label}
      data-custom={Boolean(data.renderNode)}
      data-editable={data.canMutate || undefined}
      data-port-highlighted={data.portHighlighted || undefined}
      data-node-mode={data.mode}
    >
      {data.mode === "canvas" ? (
        <LayerCard variant="compact" className="ui-graph-node__canvas-card" aria-label={node.label}>
          <LayerCard.Secondary className="ui-graph-node__canvas-heading">
            <span><GraphTypeGlyph type={node.ports?.find((port) => port.direction === "output")?.type ?? node.ports?.find((port) => port.direction === "input")?.accepts?.[0]} />{node.label}</span>
            {data.canMutate && <NodeMenu node={node} data={data} openAction={openAction} cardRef={cardRef} />}
          </LayerCard.Secondary>
          <LayerCard.Primary density="compact">
            {data.renderNode ? data.renderNode(node, { selected }) : node.label}
            <NodePorts
              node={node}
              connectedPortIds={data.connectedPortIds}
              renderHandle={renderHandle}
              onPortHover={data.onPortHover}
              onAction={data.onAction}
              canMutate={data.canMutate}
              pending={data.pending}
            />
          </LayerCard.Primary>
        </LayerCard>
      ) : data.renderNode ? (
        <NodeCard.Content>
          {data.renderNode(node, { selected })}
        </NodeCard.Content>
      ) : (
        <NodeCard.Header>
          <NodeCard.Title>{node.label}</NodeCard.Title>
        </NodeCard.Header>
      )}
      {data.mode === "diagram" && data.canMutate && (
        <NodeMenu node={node} data={data} openAction={openAction} cardRef={cardRef} />
      )}
      {data.mode === "diagram" && (data.childCount > 0 || hasFooterContent) && (
        <NodeCard.Footer>
          {hasFooterContent && <div className="ui-graph-node__footer-content">{footerContent}</div>}
          <div className="ui-graph-node__actions nodrag nopan">
            {data.childCount > 0 && (
              <TooltipHint content={<span className="ui-graph-disclosure-tooltip"><span>Direct children: {data.childCount}</span><span>Total descendants: {data.descendantCount ?? data.childCount}</span></span>}>
                <Button className="ui-graph-node__disclosure" size="xs" variant="ghost" aria-label={`${data.collapsed ? "Expand" : "Collapse"} ${node.label}; ${data.descendantCount ?? data.childCount} descendants`} aria-expanded={!data.collapsed} disabled={!data.canToggle} onClick={() => data.onToggle(node.id)}>
                  <span aria-hidden="true">{data.descendantCount ?? data.childCount}</span>
                  {data.collapsed ? <ArrowDown aria-hidden="true" /> : <ArrowUp aria-hidden="true" />}
                </Button>
              </TooltipHint>
            )}
          </div>
        </NodeCard.Footer>
      )}
      {data.mode === "diagram" && renderHandle && (
        <>
          {renderHandle({
            direction: "output",
            side: data.anchors.output.side,
            offset: data.anchors.output.offset,
            label: `Connect from ${node.label}`,
            disabled: data.pending,
          })}
          {renderHandle({
            direction: "input",
            side: data.anchors.input.side,
            offset: data.anchors.input.offset,
            label: `Connect to ${node.label}`,
            disabled: data.pending,
          })}
        </>
      )}
      {data.mode === "diagram" && data.canMutate && (["top", "right", "bottom", "left"] as const).map((side) => <div key={side} className={`ui-graph-node__action-zone ui-graph-node__action-zone--${side} nodrag nopan`} data-active={hoveredAction === side || undefined} onFocusCapture={() => setHoveredAction(side)} onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setHoveredAction(undefined); }}>
        <IconButton className="ui-graph-node__port-trigger" icon={<span className="ui-graph-node__action-dot" aria-hidden="true" />} size="icon-xs" variant="ghost" style={{ background: "transparent" }} aria-label={`Show actions ${side} of ${node.label}`} disabled={data.pending} onClick={event => event.currentTarget.parentElement?.querySelector<HTMLButtonElement>(".ui-graph-node__action-group button:not(:disabled)")?.focus()} />
        <ButtonGroup orientation={side === "left" || side === "right" ? "vertical" : "horizontal"} className="ui-graph-node__action-group" aria-label={`Actions ${side} of ${node.label}`}>
          <TooltipHint content={side === "top" ? "Add parent" : side === "bottom" ? "Add child" : "Add sibling"}><IconButton className="ui-graph-node__action-button" icon={<Plus />} size="icon" variant="outline" aria-label={`Add ${side === "top" ? "parent" : side === "bottom" ? "child" : "sibling"} of ${node.label}`} disabled={data.pending} onClick={(event) => data.onAction(node, side === "top" ? "parent" : side === "bottom" ? "child" : "sibling", undefined, event.currentTarget)} /></TooltipHint>
          <TooltipHint content="Connect existing node"><IconButton className="ui-graph-node__action-button" icon={<Link2 />} size="icon" variant="outline" aria-label={`Connect a node to ${node.label}`} disabled={data.pending} onClick={(event) => data.onAction(node, "relationship", undefined, event.currentTarget)} /></TooltipHint>
        </ButtonGroup>
      </div>)}
    </NodeCard.Root>
  );
});

function NodeMenu({
  node,
  data,
  openAction,
  cardRef,
}: {
  node: GraphNode;
  data: FlowNodeData;
  openAction: (action: NodeAction) => void;
  cardRef: React.RefObject<HTMLDivElement | null>;
}) {
  return (
    <div className="ui-graph-node__menu nodrag nopan">
          <DropdownMenu.Root
            open={data.actionsOpen}
            onOpenChange={(open) =>
              data.onActionsOpenChange(open ? node.id : undefined)
            }
          >
            <DropdownMenu.Trigger
              disabled={data.pending}
              render={
                <IconButton
                  icon={<Ellipsis />}
                  aria-label={`Actions for ${node.label}`}
                  size="icon-xs"
                  variant="ghost"
                />
              }
            />
            <DropdownMenu.Portal>
              <DropdownMenu.Positioner side="bottom" align="end">
                <DropdownMenu.Popup>
                  <DropdownMenu.Item
                    disabled={data.pending}
                    onClick={() => openAction("rename")}
                  >
                    <Pencil aria-hidden="true" />
                    Edit details
                  </DropdownMenu.Item>
                  <DropdownMenu.Separator />
                  {data.mode === "diagram" ? (
                    <>
                      <DropdownMenu.Item
                        disabled={data.pending}
                        onClick={() => openAction("child")}
                      >
                        <CornerDownRight aria-hidden="true" />
                        Add child
                      </DropdownMenu.Item>
                      <DropdownMenu.Item
                        disabled={data.pending}
                        onClick={() => openAction("sibling")}
                      >
                        <ListPlus aria-hidden="true" />
                        Add sibling
                      </DropdownMenu.Item>
                      <DropdownMenu.Separator />
                      <DropdownMenu.Item
                        disabled={data.pending || !data.canReorder.up}
                        onClick={() =>
                          data.onReorder(node, "up", cardRef.current)
                        }
                      >
                        <ArrowUp aria-hidden="true" />
                        {data.canReorder.up ? `Put before ${data.orderTarget?.before ?? "previous position"}` : "Put before…"}
                      </DropdownMenu.Item>
                      <DropdownMenu.Item
                        disabled={data.pending || !data.canReorder.down}
                        onClick={() =>
                          data.onReorder(node, "down", cardRef.current)
                        }
                      >
                        <ArrowDown aria-hidden="true" />
                        {data.canReorder.down ? `Put after ${data.orderTarget?.after ?? "next position"}` : "Put after…"}
                      </DropdownMenu.Item>
                      <DropdownMenu.Separator />
                      <DropdownMenu.Item disabled={data.pending} onClick={() => openAction("move")}>
                        <MoveRight aria-hidden="true" />
                        Change parent…
                      </DropdownMenu.Item>
                    </>
                  ) : (
                    <>
                      <DropdownMenu.Item
                        disabled={data.pending}
                        onClick={() => openAction("canvas")}
                      >
                        <Workflow aria-hidden="true" />
                        Add connected node…
                      </DropdownMenu.Item>
                      <DropdownMenu.Item
                        disabled={data.pending}
                        onClick={() => openAction("position")}
                      >
                        <Move aria-hidden="true" />
                        Set position…
                      </DropdownMenu.Item>
                    </>
                  )}
                  <DropdownMenu.Item
                    disabled={data.pending}
                    onClick={() => openAction("relationship")}
                  >
                    <Link2 aria-hidden="true" />
                    Add connection…
                  </DropdownMenu.Item>
                  <DropdownMenu.Separator />
                  <DropdownMenu.Item
                    disabled={data.pending}
                    onClick={() => data.onAction(node, "remove")}
                  >
                    <Trash2 aria-hidden="true" />
                    Remove node…
                  </DropdownMenu.Item>
                </DropdownMenu.Popup>
              </DropdownMenu.Positioner>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
    </div>
  );
}

function GraphFormSelect({
  name,
  label,
  options,
  defaultValue = "",
  value: controlled,
  onValueChange,
  disabled,
  autoFocus,
}: {
  name?: string;
  label: string;
  options: readonly { value: string; label: string; disabled?: boolean; leading?: React.ReactNode }[];
  defaultValue?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  disabled?: boolean;
  autoFocus?: boolean;
}) {
  const [local, setLocal] = React.useState(defaultValue),
    value = controlled ?? local;
  return (
    <Field.Root>
      <Field.Label>{label}</Field.Label>
      <Select.Root
        value={value || null}
        onValueChange={(next) => {
          const value = next == null ? "" : String(next);
          setLocal(value);
          onValueChange?.(value);
        }}
        disabled={disabled}
      >
        <Select.Trigger aria-label={label} autoFocus={autoFocus}>
          <Select.Value placeholder="Choose…">
            {(selected) =>
              (() => { const option = options.find((item) => item.value === String(selected ?? "")); return option ? <span className="ui-graph-select-value">{option.leading}{option.label}</span> : "Choose…"; })()
            }
          </Select.Value>
          <Select.Icon />
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner>
            <Select.Popup>
              <Select.List>
                {options.map((option) => (
                  <Select.Item
                    key={option.value}
                    value={option.value}
                    disabled={option.disabled}
                  >
                    {option.leading}
                    <Select.ItemText>{option.label}</Select.ItemText>
                  </Select.Item>
                ))}
              </Select.List>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
      {name && <input type="hidden" name={name} value={value} />}
    </Field.Root>
  );
}
function PortSelect({
  node,
  direction,
  name,
  pending,
  portId,
}: {
  node?: GraphNode;
  direction: "input" | "output";
  name: string;
  pending: boolean;
  portId?: string;
}) {
  const ports =
    node?.ports?.filter((port) => port.direction === direction) ?? [];
  return ports.length ? (
    <GraphFormSelect
      key={node?.id}
      name={name}
      label={direction === "input" ? "Input port" : "Output port"}
      options={ports.map((port) => ({ value: port.id, label: port.label }))}
      defaultValue={
        ports.some((port) => port.id === portId) ? portId : ports[0].id
      }
      disabled={pending}
    />
  ) : null;
}
function ConnectionForm({
  value,
  sourceId,
  sourcePortId,
  targetId,
  targetPortId,
  edge,
  endpoint,
  role,
  roles,
  pending,
  onSubmit,
  onCancel,
}: {
  value: GraphValue<any, any>;
  sourceId?: string;
  sourcePortId?: string;
  targetId?: string;
  targetPortId?: string;
  edge?: GraphEdge<any>;
  endpoint?: "source" | "target";
  role: string;
  roles: readonly { value: string; label: string }[];
  pending: boolean;
  onSubmit: (change: GraphChange<any, any>) => void;
  onCancel?: () => void;
}) {
  const [source, setSource] = React.useState(sourceId ?? edge?.source ?? ""),
    [target, setTarget] = React.useState(targetId ?? edge?.target ?? "");
  const sourceNode = value.nodes.find((node) => node.id === source),
    targetNode = value.nodes.find((node) => node.id === target);
  return (
    <form
      className="ui-graph-form"
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        if (endpoint && edge)
          onSubmit({
            type: "reconnect",
            edgeId: edge.id,
            endpoint,
            nodeId: endpoint === "source" ? source : target,
            portId:
              String(
                form.get(endpoint === "source" ? "sourcePort" : "targetPort") ??
                  "",
              ) || undefined,
          });
        else
          onSubmit({
            type: "connect",
            edge: {
              id: newId(),
              source,
              target,
              role: String(form.get("role") ?? role),
              sourcePort: String(form.get("sourcePort") ?? sourcePortId ?? "") || undefined,
              targetPort: String(form.get("targetPort") ?? targetPortId ?? "") || undefined,
            },
          });
      }}
    >
      {sourceId && !endpoint ? (
        <Field.Root><Field.Label>Connect from</Field.Label><div className="ui-graph-readonly-value"><Avatar name={sourceNode?.label ?? "Unavailable node"} seed={sourceNode?.id} size="sm" aria-hidden="true" /><span>{sourceNode?.label ?? "Unavailable node"}</span></div><input type="hidden" name="source" value={source} /></Field.Root>
      ) : endpoint !== "target" && (
        <>
          <GraphFormSelect
            label="Connect from"
            value={source}
            autoFocus={!endpoint || endpoint === "source"}
            onValueChange={(next) => {
              setSource(next);
              if (next === target) setTarget("");
            }}
            options={value.nodes
              .filter((node) => endpoint !== "source" || node.id !== target)
              .map((node) => ({ value: node.id, label: node.label, leading: <Avatar name={node.label} seed={node.id} size="sm" aria-hidden="true" /> }))}
            disabled={pending}
          />
          <PortSelect
            node={sourceNode}
            direction="output"
            name="sourcePort"
            pending={pending}
            portId={source === edge?.source ? edge.sourcePort : sourcePortId}
          />
        </>
      )}
      {targetId && !endpoint ? (
        <Field.Root><Field.Label>Connect to</Field.Label><div className="ui-graph-readonly-value"><Avatar name={targetNode?.label ?? "Unavailable node"} seed={targetNode?.id} size="sm" aria-hidden="true" /><span>{targetNode?.label ?? "Unavailable node"}</span></div><input type="hidden" name="target" value={target} /><PortSelect node={targetNode} direction="input" name="targetPort" pending={pending} portId={targetPortId} /></Field.Root>
      ) : endpoint !== "source" && (
        <>
          <GraphFormSelect
            label="Connect to"
            value={target}
            autoFocus={endpoint === "target"}
            onValueChange={setTarget}
            options={value.nodes
              .filter((node) => node.id !== source)
              .map((node) => ({ value: node.id, label: node.label, leading: <Avatar name={node.label} seed={node.id} size="sm" aria-hidden="true" /> }))}
            disabled={pending}
          />
          <PortSelect
            node={targetNode}
            direction="input"
            name="targetPort"
            pending={pending}
            portId={target === edge?.target ? edge.targetPort : targetPortId}
          />
        </>
      )}
      {!endpoint && (
        <GraphFormSelect
          name="role"
          label="Relationship type"
          options={roles}
          defaultValue={role}
          disabled={pending}
        />
      )}
      <div className="ui-graph-form-actions">
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={pending}
          onClick={onCancel}
        >
          Cancel
        </Button>
        <Button type="submit" size="sm" disabled={pending}>
          {endpoint ? "Reconnect" : "Connect"}
        </Button>
      </div>
    </form>
  );
}
function GraphEditor({ open, onOpenChange, anchor, title, side = "bottom", pending = false, className = "ui-graph-popup", children }: {
  open: boolean; onOpenChange: (open: boolean) => void; anchor: Element | null; title: string;
  side?: "top" | "right" | "bottom"; pending?: boolean; className?: string; children: React.ReactNode;
}) {
  const [mobile, setMobile] = React.useState(() => typeof window !== "undefined" && window.matchMedia?.("(max-width: 639px)").matches === true);
  React.useEffect(() => {
    const query = window.matchMedia?.("(max-width: 639px)");
    if (!query) return;
    const update = () => { if (!open) setMobile(query.matches); };
    update(); query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, [open]);
  const change = (next: boolean) => { if (!pending) onOpenChange(next); };
  const restoreFocus = () => anchor instanceof HTMLElement && anchor.isConnected ? anchor : undefined;
  if (mobile) return <Drawer.Root open={open} onOpenChange={change} swipeDirection="down"><Drawer.Portal><Drawer.Viewport><Drawer.Backdrop /><Drawer.Popup grip className={className} aria-label={title} finalFocus={restoreFocus}><Drawer.Content><Drawer.Header><Drawer.Title>{title}</Drawer.Title><Drawer.Close disabled={pending} render={<IconButton icon={<X />} size="icon-xs" variant="ghost" aria-label="Close editor" />} /></Drawer.Header><Drawer.Core>{children}</Drawer.Core></Drawer.Content></Drawer.Popup></Drawer.Viewport></Drawer.Portal></Drawer.Root>;
  return <Popover.Root open={open} onOpenChange={change}><Popover.Portal><Popover.Positioner anchor={anchor} side={side} align="start" sideOffset={10}><Popover.Popup className={className} aria-label={title} finalFocus={restoreFocus}><Popover.Arrow /><Popover.Header><Popover.Title className="ui-graph-editor-title">{title}</Popover.Title><Popover.Close aria-label="Close editor" disabled={pending} /></Popover.Header><Popover.Core>{children}</Popover.Core></Popover.Popup></Popover.Positioner></Popover.Portal></Popover.Root>;
}

export function GraphEdgeLabel({
  data,
  label,
}: {
  data: FlowEdgeData;
  selected?: boolean;
  label: GraphPoint;
}) {
  const [open, setOpen] = React.useState(false), [menuOpen, setMenuOpen] = React.useState(false);
  const labelRef = React.useRef<HTMLDivElement>(null);
  const edge = data.graphEdge;
  if (!edge.label && !data.canMutate) return null;
  return (
    <div
      ref={labelRef}
      className={`ui-graph-edge-label nodrag nopan${!edge.label ? " ui-graph-edge-label--quiet" : ""}`}
      data-hovered={data.hovered || undefined}
      style={{
        transform: `translate(-50%,-50%) translate(${label.x}px,${label.y}px)`,
      }}
    >
      {edge.label && <span className="ui-graph-edge-label__text">{edge.label}</span>}
      {data.canMutate && (
        <DropdownMenu.Root open={menuOpen} onOpenChange={setMenuOpen}>
          <DropdownMenu.Trigger render={<IconButton className="ui-edge-action-button" size="icon-xs" variant="subtle" icon={<Ellipsis />} aria-label={`Actions for connection from ${data.sourceNode?.label ?? "node"} to ${data.targetNode?.label ?? "node"}`} />} />
          <DropdownMenu.Portal><DropdownMenu.Positioner side="top"><DropdownMenu.Popup>
            <DropdownMenu.Item onClick={() => { setMenuOpen(false); setOpen(true); }}><Pencil aria-hidden="true" />Edit connection</DropdownMenu.Item>
            <DropdownMenu.Item onClick={() => { setMenuOpen(false); data.onReconnect(edge, "source", labelRef.current); }}><ArrowUp aria-hidden="true" />Change start node</DropdownMenu.Item>
            <DropdownMenu.Item onClick={() => { setMenuOpen(false); data.onReconnect(edge, "target", labelRef.current); }}><ArrowDown aria-hidden="true" />Change end node</DropdownMenu.Item>
            <DropdownMenu.Separator />
            <DropdownMenu.Item onClick={() => void data.onChange({ type: "disconnect", edgeId: edge.id })}><Link2 aria-hidden="true" />Disconnect</DropdownMenu.Item>
          </DropdownMenu.Popup></DropdownMenu.Positioner></DropdownMenu.Portal>
        </DropdownMenu.Root>
      )}
      {data.canMutate && (
        <GraphEditor open={open} onOpenChange={setOpen} anchor={labelRef.current} title="Edit relationship" side="top" pending={data.pending} className="ui-graph-edge-popup">
                  <div className="ui-graph-edge-context" aria-label="Connection endpoints">
                    {[data.sourceNode, data.targetNode].map((node, index) => <React.Fragment key={index}>{index === 1 && <span className="ui-graph-edge-context__arrow" aria-hidden="true">→</span>}<span className="ui-graph-edge-context__node"><Avatar name={node?.label ?? "Unavailable node"} seed={node?.id} size="sm" aria-hidden="true" /><span className="ui-graph-edge-context__identity"><span>{node?.label ?? "Unavailable node"}</span>{node?.data && typeof node.data === "object" && "role" in node.data && <small>{String(node.data.role ?? "")}</small>}</span></span></React.Fragment>)}
                  </div>
                  <form
                    key={edge.id}
                    className="ui-graph-form"
                    onSubmit={(event) => {
                      event.preventDefault();
                      const form = new FormData(event.currentTarget);
                      void data
                        .onChange({
                          type: "update-edge",
                          edgeId: edge.id,
                          label: String(form.get("label") ?? ""),
                          role: String(form.get("role") ?? edge.role),
                          line: String(
                            form.get("line") ?? "solid",
                          ) as GraphEdge["line"],
                        })
                        .then((ok) => {
                          if (ok) setOpen(false);
                        });
                    }}
                  >
                    <Field.Root>
                      <Field.Label>Relationship label</Field.Label>
                      <Field.Control
                        aria-label="Relationship label"
                        name="label"
                        defaultValue={edge.label ?? ""}
                        disabled={data.pending}
                      />
                    </Field.Root>
                    <GraphFormSelect
                      name="role"
                      label="Relationship role"
                      options={data.roles}
                      defaultValue={edge.role}
                      disabled={data.pending}
                    />
                    <GraphFormSelect
                      name="line"
                      label="Line style"
                      options={[
                        { value: "solid", label: "Solid" },
                        { value: "dashed", label: "Dashed" },
                        { value: "dotted", label: "Dotted" },
                      ]}
                      defaultValue={edge.line ?? "solid"}
                      disabled={data.pending}
                    />
                    <Button type="submit" size="sm" disabled={data.pending}>
                      Apply
                    </Button>
                  </form>
        </GraphEditor>
      )}
    </div>
  );
}

type Draft<N, E> = {
  node?: GraphNode<N>;
  sourcePortId?: string;
  anchor?: Element | null;
  mode:
    | "root"
    | "child"
    | "parent"
    | "sibling"
    | "rename"
    | "move"
    | "relationship"
    | "canvas"
    | "position"
    | "reorder"
    | "remove"
    | "reconnect";
  direction?: "up" | "down";
  parentId?: string;
  edge?: GraphEdge<E>;
  endpoint?: "source" | "target";
  targetId?: string;
  targetPortId?: string;
};
function SurfaceInner<N, E>(
  props: GraphSurfaceProps<N, E>,
  ref: React.Ref<GraphViewportHandle | null>,
) {
  const positionFieldId = React.useId();
  const {
    mode,
    align = "center",
    fit = "width",
    collapsible = true,
    viewport = false,
    connector = "elbow",
    routes,
    value,
    editable = false,
    onChange,
    getChangePermission,
    renderNode,
    nodeWidth = 224,
    createNode,
    createEdge,
    nodeTemplates,
    relationshipTypes,
    connectionRole,
    selectedNodeId,
    onSelectedNodeIdChange,
    onEditNode,
    renderNodeFooter,
    hierarchyRole = "reporting",
    collapsedIds,
    defaultCollapsedIds,
    onCollapsedIdsChange,
    search,
    onSearchChange,
    direction = "down",
    layout,
    nodeGap = align === "start" ? 32 : 56,
    levelGap = align === "start" ? 24 : 64,
    positions,
    defaultPositions,
    acyclicRoles,
    nativeProps,
    rootRef,
  } = props;
  const Renderer = viewport;
  if (mode === "canvas" && !Renderer)
    throw Error("Canvas mode needs a viewport renderer");
  const canvas = mode === "canvas" || Boolean(Renderer);
  const canMutate = Boolean(editable && onChange),
    role = connectionRole ?? (mode === "diagram" ? hierarchyRole : "data");
  const options = React.useMemo<GraphOptions>(
    () => ({
      hierarchyRole: mode === "diagram" ? hierarchyRole : null,
      acyclicRoles: acyclicRoles ?? (mode === "canvas" ? [] : undefined),
    }),
    [mode, hierarchyRole, acyclicRoles],
  );
  React.useMemo(() => assertGraphValue(value, options), [value, options]);
  const element = React.useRef<HTMLDivElement>(null),
    pendingRef = React.useRef(false);
  const [hostWidth, setHostWidth] = React.useState(0);
  React.useLayoutEffect(() => {
    if (canvas || !element.current) return;
    const host = element.current;
    const update = (width: number) => setHostWidth((current) => current === width ? current : width);
    update(host.clientWidth);
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => update(entry.contentRect.width));
    observer.observe(host);
    return () => observer.disconnect();
  }, [canvas]);
  const [pending, setPending] = React.useState(false),
    [error, setError] = React.useState("");
  const [localCollapsed, setLocalCollapsed] = React.useState<readonly string[]>(
    defaultCollapsedIds ?? [],
  );
  const collapsed = React.useMemo(
    () => new Set(collapsible ? collapsedIds ?? localCollapsed : []),
    [collapsible, collapsedIds, localCollapsed],
  );
  const latestCollapsed = React.useRef(collapsed);
  latestCollapsed.current = collapsed;
  const [localSearch, setLocalSearch] = React.useState(""),
    query = search ?? localSearch;
  const [localSelected, setLocalSelected] = React.useState<string>(),
    selected = selectedNodeId === undefined ? localSelected : selectedNodeId;
  const [selectedEdge, setSelectedEdge] = React.useState<string>();
  const [hoveredEdge, setHoveredEdge] = React.useState<string>();
  const [hoveredPort, setHoveredPort] = React.useState<{ nodeId: string; portId: string }>();
  const [draft, setDraft] = React.useState<Draft<N, E>>(),
    [actionsOpen, setActionsOpen] = React.useState<string>();
  const [localPositions, setLocalPositions] = React.useState<GraphPositions>(
      defaultPositions ?? {},
    ),
    [sizes, setSizes] = React.useState<Record<string, GraphSize>>({});
  const [nodes, setNodes] = React.useState<FlowNode[]>([]);
  const [rf, setRf] = React.useState<GraphViewportHandle | null>(null);
  React.useImperativeHandle(ref, () => rf!, [rf]);
  const nodeById = React.useMemo(
    () => new Map(value.nodes.map((node) => [node.id, node])),
    [value.nodes],
  );
  const incoming = React.useCallback(
    (id: string) =>
      value.edges.filter(
        (edge) => edge.role === hierarchyRole && edge.target === id,
      ),
    [value.edges, hierarchyRole],
  );
  const roles = React.useMemo(() => {
    const names = new Map(
      (
        relationshipTypes ?? [
          {
            value: role,
            label: mode === "diagram" ? "Reporting line" : "Data",
          },
        ]
      ).map((item) => [item.value, item.label]),
    );
    for (const edge of value.edges)
      if (!names.has(edge.role)) names.set(edge.role, edge.role);
    return [...names].map(([value, label]) => ({ value, label }));
  }, [relationshipTypes, role, value.edges, mode]);
  const widthFor = React.useCallback(
    (node: GraphNode<N>) => {
      const width = typeof nodeWidth === "number" ? nodeWidth : nodeWidth(node);
      if (!Number.isFinite(width) || width <= 0)
        throw Error(`Node ${node.id} needs a positive finite width`);
      return width;
    },
    [nodeWidth],
  );
  const visible = React.useMemo(() => {
    const queryText = query.trim().toLocaleLowerCase();
    if (!queryText)
      return getGraphProjection(value, { ...options, collapsedIds: collapsed });
    const needed = new Set(
      value.nodes
        .filter((node) => node.label.toLocaleLowerCase().includes(queryText))
        .map((node) => node.id),
    );
    const parents = new Map<string, string[]>();
    for (const edge of value.edges)
      if (edge.role === options.hierarchyRole) {
        const list = parents.get(edge.target) ?? [];
        list.push(edge.source);
        parents.set(edge.target, list);
      }
    const queue = [...needed];
    for (let i = 0; i < queue.length; i++)
      for (const id of parents.get(queue[i]) ?? [])
        if (!needed.has(id)) {
          needed.add(id);
          queue.push(id);
        }
    return {
      nodes: value.nodes.filter((node) => needed.has(node.id)),
      edges: value.edges.filter(
        (edge) => needed.has(edge.source) && needed.has(edge.target),
      ),
    };
  }, [value, query, options, collapsed]);
  const geometry = React.useMemo<GraphLayout>(() => {
    if (mode === "diagram") {
      if (!layout) throw Error("Diagram requires a layout function");
      return layout(
        visible,
        Object.fromEntries(
          visible.nodes.map((node) => [
            node.id,
            ownValue(sizes, node.id) ?? { width: widthFor(node), height: 104 },
          ]),
        ),
        { ...options, direction, align, nodeGap, levelGap },
      );
    }
    const source = positions ?? localPositions;
    return {
      positions: Object.fromEntries(
        value.nodes.map((node, index) => {
          const position = ownValue(source, node.id) ?? {
            x: 48 + (index % 3) * 300,
            y: 48 + Math.floor(index / 3) * 240,
          };
          if (!Number.isFinite(position.x) || !Number.isFinite(position.y))
            throw Error(`Invalid position for ${node.id}`);
          return [node.id, position];
        }),
      ),
    };
  }, [
    mode,
    layout,
    visible,
    sizes,
    widthFor,
    options,
    direction,
    align,
    nodeGap,
    levelGap,
    positions,
    localPositions,
    value.nodes,
  ]);
  const nodeAnchors = React.useMemo(
    () => normalizeGraphAnchors(visible.nodes.map((node) => node.id), geometry.anchors, direction),
    [visible.nodes, geometry.anchors, direction],
  );
  const latestGeometry = React.useRef(geometry.positions);
  latestGeometry.current = geometry.positions;
  const send = React.useCallback(
    async (change: GraphChange<N, E>): Promise<boolean> => {
      if (!canMutate || pendingRef.current || !onChange) return false;
      try {
        const invalid = getGraphChangeError(value, change, options);
        if (invalid) throw Error(invalid);
        const permission = getChangePermission?.(change);
        if (permission && !permission.allowed) throw Error(permission.reason);
        pendingRef.current = true;
        setPending(true);
        setError("");
        await onChange(change);
        if (mode === "canvas" && positions === undefined)
          setLocalPositions((current) =>
            applyGraphPositions(
              { ...latestGeometry.current, ...current },
              change,
            ),
          );
        return true;
      } catch (cause) {
        setError(
          cause instanceof Error
            ? cause.message
            : "The change could not be saved.",
        );
        return false;
      } finally {
        pendingRef.current = false;
        setPending(false);
      }
    },
    [canMutate, onChange, value, options, getChangePermission, mode, positions],
  );
  const closeDraft = () => {
    setDraft(undefined);
    setError("");
  };
  const submit = async (change: GraphChange<N, E>) => {
    try {
      const proposal =
        change.type === "connect" && createEdge
          ? { ...change, edge: createEdge(change.edge) }
          : change;
      if (await send(proposal)) setDraft(undefined);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not create this relationship.",
      );
    }
  };
  const toggle = (id: string) => {
    const next = new Set(latestCollapsed.current);
    next.has(id) ? next.delete(id) : next.add(id);
    if (collapsedIds === undefined) setLocalCollapsed([...next]);
    onCollapsedIdsChange?.([...next]);
  };
  const select = (id: string | undefined) => {
    setLocalSelected(id);
    onSelectedNodeIdChange?.(id);
    if (id) setSelectedEdge(undefined);
  };
  const action = (
    node: GraphNode<N>,
    action: NodeAction,
    sourcePortId?: string,
    anchor?: Element | null,
  ) => {
    if (!canMutate || pendingRef.current) return;
    setError("");
    const context = { node, anchor: anchor ?? element.current };
    if (action === "rename") {
      if (onEditNode) onEditNode(node);
      else setDraft({ ...context, mode: "rename" });
    } else if (action === "relationship" && sourcePortId && node.ports?.some((port) => port.id === sourcePortId && port.direction === "input")) {
      setDraft({ ...context, mode: "relationship", targetId: node.id, targetPortId: sourcePortId });
    } else if (action === "child" || action === "parent" || action === "sibling") {
      setDraft({ ...context, mode: action, sourcePortId });
    } else setDraft({ ...context, mode: action, sourcePortId });
  };
  const roots = React.useMemo(() => {
    const targets = new Set(
      value.edges
        .filter((edge) => edge.role === hierarchyRole)
        .map((edge) => edge.target),
    );
    return value.nodes.filter((node) => !targets.has(node.id));
  }, [value, hierarchyRole]);
  React.useEffect(() => {
    if (
      draft?.node &&
      !value.nodes.some((node) => node.id === draft.node?.id)
    ) {
      setDraft(undefined);
      setError("");
      return;
    }
    if (
      draft?.edge &&
      !value.edges.some((edge) => edge.id === draft.edge?.id)
    ) {
      setDraft(undefined);
      setError("");
    }
  }, [draft, value.nodes, value.edges]);
  const reorderChange = (
    nodeId: string,
    way: "up" | "down",
    edgeId?: string,
  ): GraphChange<N, E> | undefined => {
    if (edgeId) {
      const edge = value.edges.find((item) => item.id === edgeId);
      if (!edge) return;
      const siblings = value.edges.filter(
          (item) => item.role === edge.role && item.source === edge.source,
        ),
        index = siblings.findIndex((item) => item.id === edgeId);
      if (way === "up" ? index <= 0 : index >= siblings.length - 1) return;
      return {
        type: "reorder",
        edgeId,
        beforeEdgeId:
          way === "up"
            ? siblings[index - 1].id
            : (siblings[index + 2]?.id ?? null),
      };
    }
    const index = roots.findIndex((node) => node.id === nodeId);
    if (index < 0 || (way === "up" ? index === 0 : index === roots.length - 1))
      return;
    return {
      type: "reorder-root",
      nodeId,
      beforeNodeId:
        way === "up" ? roots[index - 1].id : (roots[index + 2]?.id ?? null),
    };
  };
  const reorder = (
    node: GraphNode<N>,
    way: "up" | "down",
    anchor?: Element | null,
  ) => {
    const parents = incoming(node.id);
    if (parents.length > 1) {
      setError("");
      setDraft({
        node,
        mode: "reorder",
        direction: way,
        anchor: anchor ?? element.current,
      });
      return;
    }
    const change = reorderChange(node.id, way, parents[0]?.id);
    if (change) void send(change);
  };
  const create = (
    label: string,
    parentId?: string,
    sourcePortId?: string,
    templateId?: string,
    siblingId?: string,
    formData?: FormData,
    relation: "child" | "parent" | "sibling" = "child",
  ) => {
    try {
      const parent = parentId ? nodeById.get(parentId) : undefined;
      if (parentId && !parent)
        throw Error("The parent is no longer available.");
      const sourcePort =
        mode === "canvas"
          ? parent?.ports?.find(
              (port) => port.direction === (relation === "parent" ? "input" : "output") && port.id === sourcePortId,
            )
          : undefined;
      if (mode === "canvas" && parent?.ports?.length && !sourcePort)
        throw Error("Choose an output port.");
      const template = nodeTemplates?.find(
        (template) => template.id === templateId,
      );
      if (nodeTemplates?.length && !template)
        throw Error("Choose a node type.");
      if (
        parent &&
        template?.accepts &&
        (!sourcePort?.type || !template.accepts.includes(sourcePort.type))
      )
        throw Error("This node type does not accept the selected output.");
      const context = {
        id: newId(),
        label: label.trim(),
        parentId: relation === "parent" ? undefined : parentId,
        relatedNodeId: parentId,
        siblingId,
        sourcePort: relation === "parent" ? undefined : sourcePort,
        targetPort: relation === "parent" ? sourcePort : undefined,
        formData,
        relation,
      };
      if (!context.label) throw Error("Name this node before creating it.");
      const node = template?.create(context) ??
        createNode?.(context) ?? { id: context.id, label: context.label };
      const inputs =
          node.ports?.filter((port) => port.direction === "input") ?? [],
        outputs = node.ports?.filter((port) => port.direction === "output") ?? [],
        targetPort = inputs.find(
          (port) =>
            port.maxConnections !== 0 &&
            (!port.accepts ||
              Boolean(
                sourcePort?.type && port.accepts.includes(sourcePort.type),
              )),
        );
      const upstreamPort = outputs.find((port) => port.maxConnections !== 0 && (!sourcePort?.accepts || Boolean(port.type && sourcePort.accepts.includes(port.type))));
      if (mode === "canvas" && relation !== "parent" && parent && inputs.length && !targetPort)
        throw Error("The new node has no compatible input port.");
      if (mode === "canvas" && relation === "parent" && parent && !upstreamPort)
        throw Error("The new node has no output compatible with this input.");
      const connection = parent
        ? {
            id: newId(),
            source: relation === "parent" ? node.id : parent.id,
            target: relation === "parent" ? parent.id : node.id,
            role,
            sourcePort: relation === "parent" && mode === "canvas" ? upstreamPort?.id : relation === "parent" ? undefined : sourcePort?.id,
            targetPort: mode === "canvas" ? relation === "parent" ? sourcePort?.id : targetPort?.id : undefined,
          }
        : undefined;
      const edge = connection
        ? (createEdge?.(connection) ?? connection)
        : undefined;
      let position: GraphPoint | undefined;
      if (mode === "canvas") {
        const origin = parent ? geometry.positions[parent.id] : undefined,
          host = element.current?.getBoundingClientRect();
        position = origin
          ? { x: origin.x + (relation === "parent" ? -widthFor(node) - 120 : widthFor(parent!) + 120), y: origin.y }
          : rf && host
            ? rf.screenToFlowPosition({
                x: host.left + host.width / 2,
                y: host.top + host.height / 2,
              })
            : { x: 48, y: 48 };
        const width = widthFor(node),
          height = 160;
        for (let count = 0; count <= nodes.length; count++) {
          const overlap = nodes.find(
            (item) =>
              item.position.x < position!.x + width + 24 &&
              item.position.x +
                (item.measured?.width ?? item.width ?? 224) +
                24 >
                position!.x &&
              item.position.y < position!.y + height + 24 &&
              item.position.y + (item.measured?.height ?? 104) + 24 >
                position!.y,
          );
          if (!overlap) break;
          position = {
            ...position,
            y: overlap.position.y + (overlap.measured?.height ?? 104) + 40,
          };
        }
      }
      const siblingEdge = siblingId ? incoming(siblingId)[0] : undefined;
      const siblings = siblingEdge ? value.edges.filter((candidate) => candidate.source === siblingEdge.source && candidate.role === siblingEdge.role) : [];
      const siblingIndex = siblingEdge ? siblings.findIndex((candidate) => candidate.id === siblingEdge.id) : -1;
      void send({ type: "insert", node, edge, position, beforeNodeId: relation === "sibling" ? siblingId : undefined, beforeEdgeId: relation === "sibling" ? siblings[siblingIndex + 1]?.id ?? null : undefined }).then((ok) => {
        if (ok) {
          setDraft(undefined);
          if (
            mode === "diagram" &&
            parentId &&
            latestCollapsed.current.has(parentId)
          )
            toggle(parentId);
          if (mode === "canvas" && position)
            void rf?.setCenter(
              position.x + widthFor(node) / 2,
              position.y + 80,
              {
                zoom: Math.min(rf.getZoom(), 1),
              },
            );
        }
      });
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not create this node.",
      );
    }
  };
  const computedNodes = React.useMemo<FlowNode[]>(
    () =>
      visible.nodes.map((node): FlowNode => {
        const parents = incoming(node.id),
          canReorder = { up: false, down: false };
        for (const way of ["up", "down"] as const)
          canReorder[way] = parents.length
            ? parents.some((edge) =>
                Boolean(reorderChange(node.id, way, edge.id)),
              )
            : Boolean(reorderChange(node.id, way));
        const position = ownValue(geometry.positions, node.id);
        const parentEdge = parents[0], siblings = parentEdge ? value.edges.filter((edge) => edge.source === parentEdge.source && edge.role === parentEdge.role) : [];
        const siblingIndex = parentEdge ? siblings.findIndex((edge) => edge.id === parentEdge.id) : roots.findIndex((root) => root.id === node.id);
        const beforeNode = siblingIndex > 0 ? nodeById.get(parentEdge ? siblings[siblingIndex - 1].target : roots[siblingIndex - 1].id)?.label : undefined;
        const afterNode = parentEdge ? nodeById.get(siblings[siblingIndex + 1]?.target ?? "")?.label : nodeById.get(roots[siblingIndex + 1]?.id ?? "")?.label;
        if (
          !position ||
          !Number.isFinite(position.x) ||
          !Number.isFinite(position.y)
        )
          throw Error(`Layout omitted a finite position for ${node.id}`);
        return {
          id: graphEngineId(node.id),
          type: "graphNode",
          position,
          width: widthFor(node),
          measured: ownValue(sizes, node.id),
          selected: selected === node.id,
          ariaLabel: node.label + (selected === node.id ? ", selected" : ""),
          data: {
            graphNode: node,
            mode,
            direction,
            anchors: nodeAnchors[node.id],
            collapsed: !query.trim() && collapsed.has(node.id),
            canToggle:
              collapsible &&
              !query.trim() &&
              (collapsedIds === undefined || Boolean(onCollapsedIdsChange)),
            childNoun: hierarchyRole === "reporting" ? "report" : "child",
            childCount: collapsible ? new Set(
              value.edges
                .filter(
                  (edge) =>
                    edge.role === hierarchyRole && edge.source === node.id,
                )
                .map((edge) => edge.target),
            ).size : 0,
            descendantCount: collapsible ? getGraphDescendants(value, node.id, hierarchyRole).size : 0,
            orderTarget: { before: beforeNode, after: afterNode },
            renderNodeFooter: renderNodeFooter as FlowNodeData["renderNodeFooter"],
            portHighlighted: hoveredPort?.nodeId === node.id,
            connectedPortIds: value.edges.flatMap((edge) => [
              ...(edge.source === node.id && edge.sourcePort ? [edge.sourcePort] : []),
              ...(edge.target === node.id && edge.targetPort ? [edge.targetPort] : []),
            ]),
            onPortHover: (nodeId, portId) => setHoveredPort(portId ? { nodeId, portId } : undefined),
            renderNode: renderNode as FlowNodeData["renderNode"],
            onToggle: toggle,
            onAction: action,
            onReorder: reorder,
            canReorder,
            actionsOpen: actionsOpen === node.id,
            onActionsOpenChange: setActionsOpen,
            canMutate,
            pending,
            stagedParent: false,
          },
        };
      }),
    [
      visible.nodes,
      incoming,
      roots,
      geometry,
      nodeAnchors,
      widthFor,
      sizes,
      selected,
      mode,
      direction,
      query,
      collapsed,
      value.edges,
      hierarchyRole,
      collapsible,
      renderNodeFooter,
      hoveredPort,
      renderNode,
      actionsOpen,
      canMutate,
      pending,
      send,
      createNode,
      createEdge,
      nodeTemplates,
      onEditNode,
      onCollapsedIdsChange,
    ],
  );
  React.useEffect(() => setNodes(computedNodes), [computedNodes]);
  const edges = React.useMemo<FlowEdge[]>(
    () =>
      visible.edges.map((edge) => ({
        id: graphEngineId(edge.id),
        source: graphEngineId(edge.source),
        target: graphEngineId(edge.target),
        sourceHandle:
          edge.sourcePort === undefined
            ? undefined
            : graphEngineId(edge.sourcePort),
        targetHandle:
          edge.targetPort === undefined
            ? undefined
            : graphEngineId(edge.targetPort),
        type: "graphEdge" as const,
        interactionWidth: 24,
        selected: selectedEdge === edge.id,
        zIndex: hoveredEdge === edge.id ? 2 : selectedEdge === edge.id ? 1 : 0,
        focusable: canMutate,
        ariaLabel: `${nodeById.get(edge.source)?.label} to ${nodeById.get(edge.target)?.label}${edge.label ? `: ${edge.label}` : ""}`,
        data: {
          graphEdge: edge,
          sourceNode: nodeById.get(edge.source),
          targetNode: nodeById.get(edge.target),
          hovered: hoveredEdge === edge.id,
          portHighlighted: Boolean(hoveredPort && ((hoveredPort.nodeId === edge.source && hoveredPort.portId === edge.sourcePort) || (hoveredPort.nodeId === edge.target && hoveredPort.portId === edge.targetPort))),
          onHover: (active) => setHoveredEdge(active ? edge.id : undefined),
          onChange: send as FlowEdgeData["onChange"],
          onReconnect: (edge, endpoint, anchor) =>
            setDraft({
              mode: "reconnect",
              edge,
              endpoint,
              anchor: anchor ?? element.current,
            }),
          canMutate,
          pending,
          roles,
          connector,
          direction: mode === "canvas" ? "right" : direction,
          onSelect: () => {
            select(undefined);
            setSelectedEdge(edge.id);
          },
          layoutPath:
            ownValue(routes ?? {}, edge.id) ??
            ownValue(geometry.paths ?? {}, edge.id)?.slice(1, -1),
        },
        style: {
          strokeDasharray:
            edge.line === "dashed"
              ? "5 4"
              : edge.line === "dotted"
                ? "2 4"
                : undefined,
        },
      })),
    [
      visible.edges,
      selectedEdge,
      hoveredEdge,
      hoveredPort,
      nodeById,
      send,
      canMutate,
      pending,
      roles,
      geometry.paths,
      connector,
      direction,
      mode,
      routes,
    ],
  );
  const onNodesChange = (changes: GraphViewNodeChange[]) => {
    setNodes((current) =>
      current.map((node) => {
        let result = node;
        for (const change of changes)
          if (change.id === node.id) {
            if (change.type === "position" && change.position)
              result = { ...result, position: change.position };
            if (change.type === "select")
              result = { ...result, selected: change.selected };
            if (change.type === "dimensions" && change.dimensions)
              result = { ...result, measured: change.dimensions };
          }
        return result;
      }),
    );
    const dimensions = changes.filter(
      (change) => change.type === "dimensions" && change.dimensions,
    );
    if (dimensions.length)
      setSizes((current) => {
        const next = { ...current };
        let changed = false;
        for (const change of dimensions)
          if (change.type === "dimensions" && change.dimensions) {
            const id = graphPublicId(change.id),
              size = change.dimensions;
            if (
              id &&
              size.width > 0 &&
              size.height > 0 &&
              (ownValue(current, id)?.width !== size.width ||
                ownValue(current, id)?.height !== size.height)
            ) {
              Object.defineProperty(next, id, {
                value: { width: size.width, height: size.height },
                enumerable: true,
                configurable: true,
                writable: true,
              });
              changed = true;
            }
          }
        return changed ? next : current;
      });
    for (const change of changes)
      if (change.type === "select" && change.selected) {
        const id = graphPublicId(change.id);
        if (id) select(id);
      }
    const moves = changes.flatMap((change) => {
      if (
        change.type !== "position" ||
        change.dragging !== false ||
        !change.position
      )
        return [];
      const nodeId = graphPublicId(change.id);
      if (!nodeId) return [];
      const from = ownValue(geometry.positions, nodeId);
      return from &&
        (from.x !== change.position.x || from.y !== change.position.y)
        ? [{ nodeId, position: change.position, from }]
        : [];
    });
    if (mode === "canvas" && moves.length)
      void send({ type: "position", moves }).then((ok) => {
        if (!ok) setNodes(computedNodes);
      });
    if (
      mode === "diagram" &&
      changes.some((change) => change.type === "position" && !change.dragging)
    )
      setNodes(computedNodes);
  };
  const parentTarget = (moved: FlowNode) =>
    nodes.find(
      (candidate) =>
        candidate.id !== moved.id &&
        candidate.position.x <
          moved.position.x + (moved.measured?.width ?? moved.width ?? 224) &&
        candidate.position.x +
          (candidate.measured?.width ?? candidate.width ?? 224) >
          moved.position.x &&
        candidate.position.y <
          moved.position.y + (moved.measured?.height ?? 104) &&
        candidate.position.y + (candidate.measured?.height ?? 104) >
          moved.position.y,
    );
  const drag = (moved: FlowNode) => {
    if (mode !== "diagram") return;
    const target = parentTarget(moved);
    setNodes((current) =>
      current.map((node) =>
        node.data.stagedParent === (node.id === target?.id)
          ? node
          : {
              ...node,
              data: { ...node.data, stagedParent: node.id === target?.id },
            },
      ),
    );
  };
  const dragStop = (moved: FlowNode) => {
    if (mode !== "diagram") return;
    const target = parentTarget(moved),
      nodeId = graphPublicId(moved.id),
      parentId = target?.data.graphNode.id;
    setNodes(computedNodes);
    if (!nodeId || !parentId) return;
    const node = nodeById.get(nodeId),
      parents = incoming(nodeId);
    if (!node || parents.some((edge) => edge.source === parentId)) return;
    if (parents.length > 1)
      setDraft({
        node,
        mode: "move",
        parentId,
        anchor: element.current?.querySelector(
          `[data-id="${moved.id}"] .ui-graph-node`,
        ),
      });
    else if (parents[0])
      void send({ type: "move", edgeId: parents[0].id, parentId });
    else
      void submit({
        type: "connect",
        edge: {
          id: newId(),
          source: parentId,
          target: nodeId,
          role: hierarchyRole,
        },
      });
  };
  const connect = (
    connection: Parameters<GraphViewportProps["onConnect"]>[0],
  ) => {
    const source = graphPublicId(connection.source),
      target = graphPublicId(connection.target);
    if (source && target)
      void submit({
        type: "connect",
        edge: {
          id: newId(),
          source,
          target,
          role,
          sourcePort: connection.sourceHandle
            ? graphPublicId(connection.sourceHandle)
            : undefined,
          targetPort: connection.targetHandle
            ? graphPublicId(connection.targetHandle)
            : undefined,
        },
      });
  };
  const reconnect = (
    edge: FlowEdge,
    connection: Parameters<GraphViewportProps["onConnect"]>[0],
  ) => {
    const edgeId = graphPublicId(edge.id),
      endpoint =
        connection.source !== edge.source ||
        connection.sourceHandle !== (edge.sourceHandle ?? null)
          ? "source"
          : "target",
      nodeId = graphPublicId(
        endpoint === "source" ? connection.source : connection.target,
      ),
      port =
        endpoint === "source"
          ? connection.sourceHandle
          : connection.targetHandle;
    if (edgeId && nodeId)
      void submit({
        type: "reconnect",
        edgeId,
        endpoint,
        nodeId,
        portId: port ? graphPublicId(port) : undefined,
      });
  };
  const submitDraft = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draft) return;
    const form = new FormData(event.currentTarget),
      node = draft.node;
    if (draft.mode === "rename" && node) {
      const currentParents = incoming(node.id), currentParentEdge = currentParents.find((edge) => edge.id === String(form.get("parentEdgeId") ?? "")) ?? currentParents[0], newParentId = String(form.get("newParent") ?? "");
      const data = node.data && typeof node.data === "object" && !Array.isArray(node.data) ? node.data as Record<string, unknown> : undefined;
      const update: GraphChange<N, E> = data ? { type: "update-node", nodeId: node.id, label: String(form.get("label") ?? ""), data: { ...data, role: String(form.get("role") ?? data.role ?? ""), avatarSeed: String(form.get("avatarSeed") ?? data.avatarSeed ?? node.id) } as N } : { type: "update-node", nodeId: node.id, label: String(form.get("label") ?? "") };
      void send(update).then(async (saved) => {
        if (!saved) return;
        if (newParentId && newParentId !== currentParents[0]?.source) {
          const moved = currentParentEdge
            ? await send({ type: "move", edgeId: currentParentEdge.id, parentId: newParentId })
            : await send({ type: "connect", edge: { id: newId(), source: newParentId, target: node.id, role: hierarchyRole } });
          if (!moved) { setError("Details were saved. The parent did not change."); return; }
        }
        setDraft(undefined);
      });
    } else if (draft.mode === "move" && node) {
      const parentId = String(form.get("parent") ?? ""),
        edgeId = String(form.get("edgeId") ?? "");
      void submit(
        edgeId
          ? { type: "move", edgeId, parentId }
          : {
              type: "connect",
              edge: {
                id: newId(),
                source: parentId,
                target: node.id,
                role: hierarchyRole,
              },
            },
      );
    } else if (draft.mode === "reorder" && node && draft.direction) {
      const change = reorderChange(
        node.id,
        draft.direction,
        String(form.get("edgeId") ?? ""),
      );
      if (change) void submit(change);
      else
        setError(
          `This node is already ${draft.direction === "up" ? "first" : "last"} under that parent.`,
        );
    } else if (draft.mode === "position" && node) {
      const x = String(form.get("x") ?? ""),
        y = String(form.get("y") ?? "");
      if (!x.trim() || !y.trim()) {
        setError("Enter both coordinates.");
        return;
      }
      void submit({
        type: "position",
        moves: [
          {
            nodeId: node.id,
            position: { x: Number(x), y: Number(y) },
            from: ownValue(geometry.positions, node.id),
          },
        ],
      });
    }
  };
  const titles: Record<Draft<N, E>["mode"], string> = {
    root: mode === "diagram" ? "Add root" : "Add node",
    child: "Add child",
    parent: "Add parent",
    sibling: "Add sibling",
    rename: "Edit details",
    move: "Change parent",
    relationship: "Add connection",
    canvas: "Add connected node",
    position: "Set position",
    reorder: `Move ${draft?.direction ?? ""}`,
    remove: "Remove node",
    reconnect: `Reconnect ${draft?.endpoint ?? ""}`,
  };
  const editor = draft && draft.mode !== "remove" && (
    <GraphEditor open onOpenChange={(open) => { if (!open && !pending) closeDraft(); }} title={titles[draft.mode]} pending={pending} anchor={
            (!draft.node ||
              visible.nodes.some((node) => node.id === draft.node?.id)) &&
            (!draft.edge ||
              visible.edges.some((edge) => edge.id === draft.edge?.id)) &&
            draft.anchor?.isConnected
              ? draft.anchor
              : element.current
          }
          side={
            draft.mode === "child" || draft.mode === "parent" ||
            draft.mode === "root" ||
            draft.mode === "sibling"
              ? "bottom"
              : "right"
          }
          className="ui-graph-popup nodrag nopan"
        >
              {error && (
                <p className="ui-graph-error" role="alert">
                  {error}
                </p>
              )}
              {draft.mode === "relationship" || draft.mode === "reconnect" ? (
                <ConnectionForm
                  key={`${draft.mode}-${draft.node?.id ?? draft.edge?.id}-${draft.endpoint}`}
                  value={value}
                  sourceId={draft.targetId ? undefined : draft.node?.id}
                  sourcePortId={draft.sourcePortId}
                  targetId={draft.targetId}
                  targetPortId={draft.targetPortId}
                  edge={draft.edge}
                  endpoint={draft.endpoint}
                  role={role}
                  roles={roles}
                  pending={pending}
                  onSubmit={submit}
                  onCancel={closeDraft}
                />
              ) : draft.mode === "root" ||
                draft.mode === "child" ||
                draft.mode === "parent" ||
                draft.mode === "canvas" ||
                draft.mode === "sibling" ? (
                <CreationForm
                  key={`${draft.mode}-${draft.node?.id}`}
                  draft={draft}
                  value={value}
                  mode={mode}
                  hierarchyRole={hierarchyRole}
                  templates={nodeTemplates}
                  pending={pending}
                  onCreate={create}
                  onCancel={closeDraft}
                />
              ) : (
                <form className="ui-graph-form" onSubmit={submitDraft}>
                  {draft.mode === "rename" && draft.node && (
                    <>
                      <Field.Root><Field.Label>Name</Field.Label><Field.Control autoFocus required name="label" defaultValue={draft.node.label} disabled={pending} /></Field.Root>
                      {draft.node.data && typeof draft.node.data === "object" && !Array.isArray(draft.node.data) && <>
                        <Field.Root><Field.Label>Role / label</Field.Label><Field.Control name="role" defaultValue={String((draft.node.data as Record<string, unknown>).role ?? "")} disabled={pending} /></Field.Root>
                        <Field.Root><Field.Label>Avatar seed</Field.Label><div className="ui-graph-avatar-field"><Avatar name={draft.node.label} kind={(draft.node.data as Record<string, unknown>).agent ? "agent" : "human"} seed={String((draft.node.data as Record<string, unknown>).avatarSeed ?? draft.node.id)} aria-hidden="true" /><Field.Control name="avatarSeed" defaultValue={String((draft.node.data as Record<string, unknown>).avatarSeed ?? draft.node.id)} disabled={pending} /></div></Field.Root>
                      </>}
                      <Field.Root><Field.Label>Current parent</Field.Label><div className="ui-graph-readonly-value">{incoming(draft.node.id).length ? incoming(draft.node.id).map((edge) => <span key={edge.id}><Avatar name={nodeById.get(edge.source)?.label ?? "Unavailable parent"} seed={edge.source} size="sm" aria-hidden="true" />{nodeById.get(edge.source)?.label ?? "Unavailable parent"}</span>) : <span>No parent</span>}</div></Field.Root>
                      {incoming(draft.node.id).length > 1 && <GraphFormSelect name="parentEdgeId" label="Relationship to change" options={incoming(draft.node.id).map((edge) => ({value:edge.id,label:nodeById.get(edge.source)?.label ?? "Unavailable parent",leading:<Avatar name={nodeById.get(edge.source)?.label ?? "Unavailable parent"} seed={edge.source} size="sm" aria-hidden="true" />}))} defaultValue={incoming(draft.node.id)[0].id} disabled={pending} />}
                      <GraphFormSelect name="newParent" label="New parent" options={value.nodes.filter((candidate) => candidate.id !== draft.node!.id && !getGraphDescendants(value, draft.node!.id, hierarchyRole).has(candidate.id) && !incoming(draft.node!.id).some((edge) => edge.source === candidate.id)).map((candidate) => ({value:candidate.id,label:candidate.label,leading:<Avatar name={candidate.label} seed={candidate.id} size="sm" aria-hidden="true" />}))} disabled={pending} />
                    </>
                  )}
                  {(draft.mode === "move" || draft.mode === "reorder") &&
                    draft.node &&
                    incoming(draft.node.id).length > 0 && (
                      draft.mode === "move" ? <>
                        <Field.Root><Field.Label>Current parent</Field.Label><div className="ui-graph-readonly-value">{incoming(draft.node.id).map((edge) => <span key={edge.id}><Avatar name={nodeById.get(edge.source)?.label ?? "Unavailable parent"} seed={edge.source} size="sm" aria-hidden="true" />{nodeById.get(edge.source)?.label ?? "Unavailable parent"}</span>)}</div></Field.Root>
                        {incoming(draft.node.id).length > 1 ? <GraphFormSelect name="edgeId" label="Relationship to change" options={incoming(draft.node.id).map((edge) => ({ value: edge.id, label: nodeById.get(edge.source)?.label ?? "Unavailable parent", leading: <Avatar name={nodeById.get(edge.source)?.label ?? "Unavailable parent"} seed={edge.source} size="sm" aria-hidden="true" /> }))} defaultValue={incoming(draft.node.id)[0].id} disabled={pending} /> : <input type="hidden" name="edgeId" value={incoming(draft.node.id)[0].id} />}
                      </> : incoming(draft.node.id).length > 1 ? <GraphFormSelect name="edgeId" autoFocus label="Order under which parent?" options={incoming(draft.node.id).map((edge) => ({ value: edge.id, label: nodeById.get(edge.source)?.label ?? "Unavailable parent", leading: <Avatar name={nodeById.get(edge.source)?.label ?? "Unavailable parent"} seed={edge.source} size="sm" aria-hidden="true" /> }))} defaultValue={incoming(draft.node.id)[0].id} disabled={pending} /> : <input type="hidden" name="edgeId" value={incoming(draft.node.id)[0].id} />
                    )}
                  {draft.mode === "move" && (
                    <GraphFormSelect
                      name="parent"
                      label="New parent"
                      options={value.nodes
                        .filter((node) => node.id !== draft.node?.id && !getGraphDescendants(value, draft.node!.id, hierarchyRole).has(node.id) && !incoming(draft.node!.id).some((edge) => edge.source === node.id))
                        .map((node) => ({ value: node.id, label: node.label, leading: <Avatar name={node.label} seed={node.id} size="sm" aria-hidden="true" /> }))}
                      defaultValue={draft.parentId}
                      disabled={pending}
                    />
                  )}
                  {draft.mode === "position" && draft.node && (
                    <>
                      <Field.Root>
                        <Field.Label htmlFor={`${positionFieldId}-x`}>Horizontal position</Field.Label>
                        <NumberField.Root
                          name="x"
                          required
                          step="any"
                          format={{ useGrouping: false, maximumSignificantDigits: 21 }}
                          defaultValue={geometry.positions[draft.node.id]?.x ?? 0}
                          disabled={pending}
                        >
                          <NumberField.Group>
                            <NumberField.Input id={`${positionFieldId}-x`} />
                          </NumberField.Group>
                        </NumberField.Root>
                      </Field.Root>
                      <Field.Root>
                        <Field.Label htmlFor={`${positionFieldId}-y`}>Vertical position</Field.Label>
                        <NumberField.Root
                          name="y"
                          required
                          step="any"
                          format={{ useGrouping: false, maximumSignificantDigits: 21 }}
                          defaultValue={geometry.positions[draft.node.id]?.y ?? 0}
                          disabled={pending}
                        >
                          <NumberField.Group>
                            <NumberField.Input id={`${positionFieldId}-y`} />
                          </NumberField.Group>
                        </NumberField.Root>
                      </Field.Root>
                    </>
                  )}
                  <div className={`ui-graph-form-actions${draft.mode === "move" ? " ui-graph-form-actions--equal" : ""}`}>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={pending}
                      onClick={closeDraft}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" disabled={pending}>
                      {draft.mode === "rename"
                        ? "Save"
                        : draft.mode === "position"
                          ? "Set position"
                          : "Move"}
                    </Button>
                  </div>
                </form>
              )}
    </GraphEditor>
  );
  const remove = draft?.mode === "remove" && draft.node && (
    <AlertDialog.Root
      open
      onOpenChange={(open) => {
        if (!open && !pending) closeDraft();
      }}
    >
      <AlertDialog.Portal>
        <AlertDialog.Backdrop />
        <AlertDialog.Popup>
          <AlertDialog.Header>
            <AlertDialog.Title>Remove {draft.node.label}?</AlertDialog.Title>
            <AlertDialog.Description>
              Remove this node and its incident relationships. Its descendants
              will remain.
            </AlertDialog.Description>
          </AlertDialog.Header>
          {error && (
            <p className="ui-graph-error" role="alert">
              {error}
            </p>
          )}
          <AlertDialog.Footer>
            <AlertDialog.Close
              disabled={pending}
              render={<Button variant="ghost" />}
            >
              Cancel
            </AlertDialog.Close>
            <Button
              disabled={pending}
              onClick={() =>
                void submit({ type: "remove", nodeId: draft.node!.id })
              }
            >
              Remove node
            </Button>
          </AlertDialog.Footer>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
  return (
    <div
      {...nativeProps}
      ref={(node) => {
        element.current = node;
        if (typeof rootRef === "function") rootRef(node);
        else if (rootRef) rootRef.current = node;
      }}
      className={[
        "ui-graph-surface",
        `ui-graph-surface--${mode}`,
        canvas ? "ui-graph-surface--viewport" : "ui-graph-surface--document",
        nativeProps?.className,
      ]
        .filter(Boolean)
        .join(" ")}
      data-mode={mode}
      aria-busy={pending || undefined}
      onKeyDownCapture={(event) => {
        nativeProps?.onKeyDownCapture?.(event);
        if (
          event.defaultPrevented ||
          mode !== "diagram" ||
          !(event.target as HTMLElement).matches(".ui-graph-focus-node") ||
          !["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(
            event.key,
          )
        )
          return;
        event.preventDefault();
        event.stopPropagation();
        const current = nodes.find(
          (node) => node.id === (event.target as HTMLElement).dataset.id,
        );
        if (!current) return;
        const horizontal =
            event.key === "ArrowLeft" || event.key === "ArrowRight",
          sign = event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 1;
        const center = (node: FlowNode) => ({
            x:
              node.position.x + (node.measured?.width ?? node.width ?? 224) / 2,
            y: node.position.y + (node.measured?.height ?? 104) / 2,
          }),
          origin = center(current);
        const next = nodes
          .filter((node) => node.id !== current.id)
          .map((node) => {
            const point = center(node),
              along =
                sign * (horizontal ? point.x - origin.x : point.y - origin.y),
              across = Math.abs(
                horizontal ? point.y - origin.y : point.x - origin.x,
              );
            return { node, along, distance: along + across * 2 };
          })
          .filter((item) => item.along > 1)
          .sort((a, b) => a.distance - b.distance)[0]?.node;
        if (next) {
          select(graphPublicId(next.id));
          element.current
            ?.querySelector<HTMLElement>(`[data-id="${next.id}"]`)
            ?.focus();
        }
      }}
      onKeyDown={(event) => {
        nativeProps?.onKeyDown?.(event);
        if (event.defaultPrevented) return;
        if (event.key === "Escape" && !pending) {
          closeDraft();
          setError("");
          setActionsOpen(undefined);
          setSelectedEdge(undefined);
        }
        if (
          (event.target as HTMLElement).closest(
            'input,textarea,select,[contenteditable="true"],[role="menu"]',
          )
        )
          return;
        const focused = (event.target as HTMLElement).closest<HTMLElement>(
            ".ui-graph-focus-node[data-id]",
          ),
          nodeId = focused
            ? graphPublicId(focused.dataset.id!)
            : (selected ?? undefined);
        if (event.key === "F2" && nodeId && canMutate && !pending) {
          event.preventDefault();
          const node = nodeById.get(nodeId);
          if (node)
            action(
              node,
              "rename",
              undefined,
              focused?.querySelector(".ui-graph-node"),
            );
        }
        if (
          event.shiftKey &&
          event.key === "F10" &&
          nodeId &&
          canMutate &&
          !pending
        ) {
          event.preventDefault();
          setActionsOpen(nodeId);
        }
      }}
    >
      {canvas && (
        <div className="ui-graph-toolbar nodrag nopan">
          <label>
            <Search size={14} aria-hidden="true" />
            <Input
              type="search"
              variant="ghost"
              controlSize="sm"
              aria-label="Search nodes"
              placeholder="Search nodes"
              validationTooltip={false}
              value={query}
              readOnly={search !== undefined && !onSearchChange}
              onChange={(event) => {
                setLocalSearch(event.currentTarget.value);
                onSearchChange?.(event.currentTarget.value);
              }}
            />
          </label>
          {canMutate && (
            <TooltipHint content={mode === "diagram" ? "Add root" : "Add node"}>
              <IconButton
                icon={<Plus />}
                variant="ghost"
                size="icon-sm"
                aria-label={mode === "diagram" ? "Add root" : "Add node"}
                disabled={pending}
                onClick={(event) => {
                  setError("");
                  setDraft({ mode: "root", anchor: event.currentTarget });
                }}
              />
            </TooltipHint>
          )}
        </div>
      )}
      {visible.nodes.length > 0 &&
        (Renderer ? (
          <React.Suspense
            fallback={<span role="status">Loading viewport…</span>}
          >
            <Renderer
              connector={connector}
              nodes={nodes}
              edges={edges}
              mode={mode}
              editable={canMutate}
              pending={pending}
              label={
                nativeProps?.["aria-label"] ??
                (mode === "diagram" ? "Diagram" : "Node canvas")
              }
              onReady={setRf}
              onNodesChange={onNodesChange}
              onSelectEdge={(id) => {
                select(undefined);
                setSelectedEdge(graphPublicId(id));
              }}
              onPaneClick={() => {
                select(undefined);
                setSelectedEdge(undefined);
              }}
              onDrag={drag}
              onDragStop={dragStop}
              onConnect={connect}
              onReconnect={reconnect}
              anchorId={
                roots.find((root) =>
                  visible.nodes.some((node) => node.id === root.id),
                )?.id
              }
              fitKey={
                mode === "diagram"
                  ? JSON.stringify(geometry.positions)
                  : "canvas"
              }
            />
          </React.Suspense>
        ) : (
          <DocumentGraph
            nodes={computedNodes}
            edges={edges}
            onMeasure={setSizes}
            onSelect={select}
            hostWidth={hostWidth}
            fit={fit}
            align={align}
            editable={canMutate}
          />
        ))}
      {!visible.nodes.length && (
        <div className="ui-graph-empty">
          {value.nodes.length ? (
            <EmptyState
              title="No matching nodes"
              description="Try a different search."
              align="center"
              size="sm"
            />
          ) : (
            <EmptyState
              title={
                mode === "diagram" ? "No organization yet" : "No nodes yet"
              }
              description={
                mode === "diagram"
                  ? "Create a first position to start the reporting structure."
                  : "Add a node to start connecting ideas."
              }
              align="center"
              size="base"
              action={
                canMutate ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={(event) =>
                      setDraft({ mode: "root", anchor: event.currentTarget })
                    }
                  >
                    {mode === "diagram"
                      ? "Create first position"
                      : "Create first node"}
                  </Button>
                ) : undefined
              }
            />
          )}
        </div>
      )}
      {(pending || (error && !draft)) && (
        <div className="ui-graph-feedback">
          {error && !draft && (
            <span className="ui-graph-error" role="alert">
              {error}
            </span>
          )}
          {pending && <span role="status">Saving change…</span>}
        </div>
      )}
      {editor}
      {remove}
    </div>
  );
}
function CreationForm<N, E>({
  draft,
  value,
  mode,
  hierarchyRole,
  templates,
  pending,
  onCreate,
  onCancel,
}: {
  draft: Draft<N, E>;
  value: GraphValue<N, E>;
  mode: "diagram" | "canvas";
  hierarchyRole: string;
  templates?: readonly GraphNodeTemplate<N>[];
  pending: boolean;
  onCancel?: () => void;
  onCreate: (
    label: string,
    parentId?: string,
    sourcePortId?: string,
    templateId?: string,
    siblingId?: string,
    formData?: FormData,
    relation?: "child" | "parent" | "sibling",
  ) => void;
}) {
  const [relation, setRelation] = React.useState<"child" | "parent" | "sibling">(
    draft.mode === "parent" || draft.mode === "sibling" ? draft.mode : "child",
  );
  const [label, setLabel] = React.useState("");
  const [avatarSeed, setAvatarSeed] = React.useState<string>(() => crypto.randomUUID());
  const parents =
    relation === "sibling" && draft.node
      ? value.edges
          .filter(
            (edge) =>
              edge.role === hierarchyRole && edge.target === draft.node!.id,
          )
          .map((edge) => edge.source)
      : [];
  const parentId =
    draft.mode === "canvas" || draft.mode === "child" || draft.mode === "parent"
      ? draft.node?.id
      : undefined;
  const parent = value.nodes.find((node) => node.id === parentId),
    outputs =
      mode === "canvas"
        ? (parent?.ports?.filter((port) => port.direction === (relation === "parent" ? "input" : "output")) ?? [])
        : [];
  const [sourcePort, setSourcePort] = React.useState(
    draft.sourcePortId ?? outputs[0]?.id ?? "",
  );
  const type = outputs.find((port) => port.id === sourcePort)?.type;
  const compatible =
      templates?.filter(
      (template) =>
          relation === "parent" ||
        !parent ||
        !template.accepts ||
        Boolean(type && template.accepts.includes(type)),
    ) ?? [];
  return (
    <form
      className="ui-graph-form"
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        onCreate(
          String(form.get("label") ?? ""),
          relation === "sibling"
            ? String(form.get("parent") ?? "") || undefined
            : parentId,
          sourcePort || undefined,
          String(form.get("template") ?? "") || undefined,
          relation === "sibling" ? draft.node?.id : undefined,
          form,
          relation,
        );
      }}
    >
      {mode === "diagram" && draft.node && (
        <GraphFormSelect label="Relationship" value={relation} onValueChange={(next) => { if (next === "child" || next === "parent" || next === "sibling") setRelation(next); }} options={[{value:"child",label:"Child"},{value:"parent",label:"Parent"},{value:"sibling",label:"Sibling"}]} disabled={pending} />
      )}
      <Field.Root>
        <Field.Label>Node name</Field.Label>
        <Field.Control
          autoFocus
          required
          name="label"
          placeholder={mode === "diagram" ? "Name this role" : "Name this node"}
          value={label}
          onChange={(event) => setLabel(event.currentTarget.value)}
          disabled={pending}
        />
      </Field.Root>
      {mode === "diagram" && <>
        <Field.Root><Field.Label>Role / label</Field.Label><Field.Control name="role" placeholder="Role or label" disabled={pending} /></Field.Root>
        <Field.Root><Field.Label>Avatar seed</Field.Label><div className="ui-graph-avatar-field"><Avatar name={label || "New position"} kind="human" seed={avatarSeed} aria-hidden="true" /><Field.Control name="avatarSeed" value={avatarSeed} onChange={(event) => setAvatarSeed(event.currentTarget.value)} disabled={pending} /></div></Field.Root>
      </>}
      {relation === "sibling" && parents.length > 0 && (
        <GraphFormSelect
          name="parent"
          label="Place under"
          options={parents.map((id) => ({
            value: id,
            label:
              value.nodes.find((node) => node.id === id)?.label ??
              "Unavailable parent",
            leading: <Avatar name={value.nodes.find((node) => node.id === id)?.label ?? "Unavailable parent"} seed={id} size="sm" aria-hidden="true" />,
          }))}
          defaultValue={parents[0]}
          disabled={pending}
        />
      )}
      {outputs.length > 0 && (
        <GraphFormSelect
          label={relation === "parent" ? "Input port" : "Output port"}
          value={sourcePort}
          onValueChange={setSourcePort}
          options={outputs.map((port) => ({
            value: port.id,
            label: port.label,
          }))}
          disabled={pending}
        />
      )}
      {templates?.length ? (
        compatible.length > 0 ? (
          <GraphFormSelect
            key={sourcePort}
            name="template"
            label="Node type"
            options={compatible.map((template) => ({
              value: template.id,
              label: template.label,
            }))}
            defaultValue={compatible[0].id}
            disabled={pending}
          />
        ) : (
          <p className="ui-graph-error">No node type accepts this output.</p>
        )
      ) : null}
      <div className="ui-graph-form-actions ui-graph-form-actions--equal">
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={pending}
          onClick={onCancel}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={pending || Boolean(templates?.length && !compatible.length)}
        >
          Create
        </Button>
      </div>
    </form>
  );
}
export const GraphSurface = React.forwardRef(SurfaceInner) as <
  N = unknown,
  E = unknown,
>(
  props: GraphSurfaceProps<N, E> & {
    ref?: React.Ref<GraphViewportHandle | null>;
  },
) => React.ReactElement;

function DocumentGraph({
  nodes,
  edges,
  onMeasure,
  onSelect,
  hostWidth,
  fit,
  align,
  editable,
}: {
  nodes: FlowNode[];
  edges: FlowEdge[];
  onMeasure: React.Dispatch<React.SetStateAction<Record<string, GraphSize>>>;
  onSelect: (id: string | undefined) => void;
  hostWidth: number;
  fit: "width" | "none";
  align: "center" | "start";
  editable: boolean;
}) {
  const root = React.useRef<HTMLDivElement>(null),
    [hoveredEdgeId, setHoveredEdgeId] = React.useState<string>();
  React.useLayoutEffect(() => {
    const measure = (elements: Element[]) => {
      const updates = elements
        .map((element) => {
          const box = element as HTMLElement,
            id = graphPublicId((element as HTMLElement).dataset.id ?? "");
          return { id, width: box.offsetWidth, height: box.offsetHeight };
        })
        .filter((item) => item.id && item.width > 0 && item.height > 0);
      onMeasure((current) => {
        let next = current;
        for (const item of updates)
          if (
            item.id &&
            (ownValue(current, item.id)?.width !== item.width ||
              ownValue(current, item.id)?.height !== item.height)
          ) {
            if (next === current) next = { ...current };
            Object.defineProperty(next, item.id, {
              value: { width: item.width, height: item.height },
              enumerable: true,
              configurable: true,
              writable: true,
            });
          }
        return next;
      });
    };
    const elements = [
      ...(root.current?.querySelectorAll(".ui-graph-document-node") ?? []),
    ];
    measure(elements);
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver((entries) =>
      measure(entries.map((entry) => entry.target)),
    );
    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [nodes.map((node) => node.id).join("|"), onMeasure]);
  // Leave room for the port actions, their gap from the node, and their touch targets.
  const gutter = editable ? 44 : 24;
  const minX = Math.min(0, ...nodes.map((node) => node.position.x - gutter)),
    minY = Math.min(0, ...nodes.map((node) => node.position.y - gutter));
  const width =
      Math.max(0, ...nodes.map((node) => node.position.x + node.width + gutter)) -
      minX,
    height =
      Math.max(
        0,
        ...nodes.map(
          (node) => node.position.y + (node.measured?.height ?? 104) + gutter,
        ),
      ) - minY;
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const paths = [...edges].sort((a, b) => (a.id === hoveredEdgeId ? 2 : Number(a.selected)) - (b.id === hoveredEdgeId ? 2 : Number(b.selected))).flatMap((edge) => {
    const source = byId.get(edge.source),
      target = byId.get(edge.target);
    if (!source || !target) return [];
    const sourceAnchors = source.data.anchors,
      targetAnchors = target.data.anchors;
    const start = resolveGraphAnchor(source.position, {
        width: source.width,
        height: source.measured?.height ?? 104,
      }, sourceAnchors.output),
      end = resolveGraphAnchor(target.position, {
        width: target.width,
        height: target.measured?.height ?? 104,
      }, targetAnchors.input);
    return [
      {
        edge,
        geometry: getGraphConnectorPath({
          source: start,
          target: end,
          direction: edge.data.direction,
          connector: edge.data.connector,
          points: edge.data.layoutPath,
        }),
      },
    ];
  });
  const scale = fit === "width" && hostWidth > 0 ? Math.max(0.65, Math.min(1, hostWidth / Math.max(width, 1))) : 1;
  const scaledWidth = width * scale, scaledHeight = height * scale;
  return (
    <div className="ui-graph-document-frame" style={{ width: scaledWidth, height: scaledHeight, marginInline: align === "center" && scaledWidth <= hostWidth ? "auto" : 0 }}>
    <div ref={root} className="ui-graph-document" style={{ width, height, transform: `scale(${scale})`, transformOrigin: "top left" }}>
      <svg
        width={width}
        height={height}
        viewBox={`${minX} ${minY} ${width} ${height}`}
        className="ui-graph-document-edges"
      >
        {paths.map(({ edge, geometry }) => (
          <g
            key={edge.id}
            className="ui-graph-document-edge"
            data-selected={edge.selected || undefined}
            data-hovered={hoveredEdgeId === edge.id || undefined}
            onMouseEnter={() => setHoveredEdgeId(edge.id)}
            onMouseLeave={() => setHoveredEdgeId(undefined)}
          >
            <EdgePath
              d={geometry.path}
              line={edge.data.graphEdge.line}
              status={edge.data.graphEdge.status}
              selected={edge.selected}
              style={edge.style}
              aria-hidden="true"
            />
            {edge.data.canMutate && (
              <path
                className="ui-graph-edge-hit"
                d={geometry.path}
                fill="none"
                stroke="transparent"
                strokeWidth={24}
                pointerEvents="stroke"
                role="button"
                tabIndex={0}
                aria-label={edge.ariaLabel}
                onClick={edge.data.onSelect}
                onFocus={() => {
                  setHoveredEdgeId(edge.id);
                }}
                onBlur={() => setHoveredEdgeId(undefined)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    edge.data.onSelect();
                  }
                }}
              />
            )}
          </g>
        ))}
      </svg>
      <div
        className="ui-graph-document-labels"
        style={{ left: -minX, top: -minY }}
      >
        {paths.map(({ edge, geometry }) => (
          <GraphEdgeLabel
            key={edge.id}
            data={{ ...edge.data, hovered: hoveredEdgeId === edge.id }}
            selected={edge.selected}
            label={geometry.label}
          />
        ))}
      </div>
      {nodes.map((node) => (
        <div
          key={node.id}
          className="ui-graph-document-node ui-graph-focus-node"
          data-id={node.id}
          tabIndex={0}
          role="group"
          aria-label={node.ariaLabel}
          onKeyDown={(event) => {
            if (
              event.target === event.currentTarget &&
              (event.key === "Enter" || event.key === " ")
            ) {
              event.preventDefault();
              onSelect(graphPublicId(node.id));
            }
          }}
          style={{
            position: "absolute",
            left: node.position.x - minX,
            top: node.position.y - minY,
            width: node.width,
          }}
          onClick={(event) => {
            if (
              !(event.target as HTMLElement).closest(
                'button,input,select,a,[role="button"]',
              )
            )
              onSelect(graphPublicId(node.id));
          }}
        >
          <NodeView data={node.data} selected={node.selected} />
        </div>
      ))}
    </div>
    </div>
  );
}
