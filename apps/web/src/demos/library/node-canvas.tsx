import { usePortEndpoints } from "./graph-creative-layout";
import { useCallback, useEffect, useRef, useState } from "react";
import { Background, BackgroundVariant, getBezierPath, Handle, Position, ReactFlowProvider, useEdges, useEdgesState, useNodes, useNodesInitialized, useNodesState, useReactFlow, useUpdateNodeInternals, type Connection, type Edge, type EdgeProps, type Node, type NodeProps, type OnConnectEnd } from "@xyflow/react";
import { Maximize, Minus, Plus } from "lucide-react";
import { Button, IconButton } from "../../../../../src/components/ui/button";
import { ButtonGroup } from "../../../../../src/components/ui/button-group";
import { Textarea } from "../../../../../src/components/ui/textarea";
import { DropdownMenu } from "../../../../../src/components/ui/dropdown-menu";
import { NodeCard } from "../../../../../src/components/ui/node-card";
import { Select } from "../../../../../src/components/ui/select";
import { NodePath } from "../../../../../src/components/ui/node-path";
import { NodePort, NodePortGroup } from "../../../../../src/components/ui/node-port";
import { NodeCanvas, NodeCanvasControls, canAddNodeCanvasPort, type NodeCanvasPortLimits } from "../../../../../src/components/ui/node-canvas";
import { DraftNodeCard, type DraftContent } from "./node-canvas-draft";
import "./graph-creative-demo.css";
import "./node-canvas-refinement.css";

type Port = { maxConnections?: number; id: string; label: string; direction: "input" | "output"; type: "text" | "image" };
type CreativeNodeData = { portLimits?: NodeCanvasPortLimits; created?: boolean; draft?: { pending?: PendingPort; initialType: "text" | "image"; onSave: (content: DraftContent) => boolean; onCancel: () => void }; title: string; kind: "brief" | "reference" | "generate"; image?: string; description?: string; ports: Port[]; brief?: string; showBrief?: boolean; compact?: boolean; stacked?: boolean; readOnly?: boolean; onBriefChange?: (value: string) => void; generationState?: string; onGenerate?: () => void; onCancel?: () => void; model?: string; onModelChange?: (value: string) => void; aspect?: string; onAspectChange?: (value: string) => void };
type CreativeNode = Node<CreativeNodeData, "creative" | "draft">;
type CreativeEdge = Edge<{ preview?: boolean; status?: "idle" | "running" | "success" | "error" }, "creative">;
export type ImageGenerator = (signal: AbortSignal) => Promise<string>;
const simulateGeneration: ImageGenerator = signal => new Promise((resolve, reject) => {
  const timer = window.setTimeout(() => resolve("/graph-examples/studio-direction.jpg"), 2500);
  signal.addEventListener("abort", () => { window.clearTimeout(timer); reject(new DOMException("Canceled", "AbortError")); }, { once: true });
});

export function useCreativeGeneration(generator: ImageGenerator = simulateGeneration, initialOutput?: string) {
  const [state, setState] = useState<"idle" | "running" | "success" | "error" | "canceled">(initialOutput ? "success" : "idle");
  const [output, setOutput] = useState<string | undefined>(initialOutput);
  const active = useRef<{ id: number; controller: AbortController } | undefined>(undefined);
  const sequence = useRef(0);
  useEffect(() => () => { const current = active.current; active.current = undefined; current?.controller.abort(); }, []);
  const cancel = useCallback(() => { const current = active.current; if (!current) return; active.current = undefined; setState("canceled"); current.controller.abort(); }, []);
  const run = useCallback((brief?: string) => {
    if (brief !== undefined && !brief.trim()) { setState("error"); return; }
    active.current?.controller.abort();
    const task = { id: ++sequence.current, controller: new AbortController() };
    active.current = task; setState("running");
    void generator(task.controller.signal).then(result => {
      if (active.current?.id !== task.id || task.controller.signal.aborted) return;
      setOutput(result); setState("success"); active.current = undefined;
    }, () => {
      if (active.current?.id !== task.id || task.controller.signal.aborted) return;
      setState("error"); active.current = undefined;
    });
  }, [generator]);
  return { state, output, run, cancel };
}

export function resolveCreativeConnection(connection: Connection | CreativeEdge, nodes: readonly CreativeNode[], edges: readonly CreativeEdge[]) {
  const source = nodes.find(node => node.id === connection.source), target = nodes.find(node => node.id === connection.target);
  if (!source || !target || source.id === target.id || source.data.draft || target.data.draft || source.data.readOnly || target.data.readOnly) return;
  const sourcePort = source.data.ports.find(port => port.id === connection.sourceHandle);
  const targetPort = target.data.ports.find(port => port.id === connection.targetHandle);
  if (connection.sourceHandle && !sourcePort || connection.targetHandle && !targetPort) return;
  const type = sourcePort?.type ?? targetPort?.type;
  if (!type || sourcePort && (sourcePort.direction !== "output" || sourcePort.type !== type) || targetPort && (targetPort.direction !== "input" || targetPort.type !== type)) return;
  const committed = edges.filter(edge => !edge.data?.preview);
  const duplicatePairType = (type: string) => committed.some(edge => {
    const edgeSource = nodes.find(node => node.id === edge.source), edgeTarget = nodes.find(node => node.id === edge.target);
    const edgeType = edgeSource?.data.ports.find(port => port.id === edge.sourceHandle)?.type ?? edgeTarget?.data.ports.find(port => port.id === edge.targetHandle)?.type;
    return edgeType === type && ((edge.source === connection.source && edge.target === connection.target) || (edge.source === connection.target && edge.target === connection.source));
  });
  if (duplicatePairType(type)) return;
  const resolvePort = (node: CreativeNode, direction: Port["direction"], requested?: Port) => {
    const canGrow = canAddNodeCanvasPort(node.data.ports, direction, node.data.portLimits);
    const ceiling = direction === "input" ? node.data.portLimits?.inputs : node.data.portLimits?.outputs;
    if (ceiling !== undefined && node.data.ports.filter(port => port.direction === direction).length > ceiling) return;
    const count = (port: Port) => committed.filter(edge => direction === "input" ? edge.target === node.id && edge.targetHandle === port.id : edge.source === node.id && edge.sourceHandle === port.id).length;
    const capacity = (port: Port) => {
      if (port.maxConnections !== undefined && (!Number.isSafeInteger(port.maxConnections) || port.maxConnections < 0)) throw new Error("Port connection capacity must be a nonnegative safe integer.");
      return port.maxConnections ?? (direction === "input" ? 1 : Infinity);
    };
    const matching = node.data.ports.filter(port => port.direction === direction && port.type === type);
    const port = requested ?? matching.find(port => count(port) < capacity(port)) ?? matching[0];
    if (port && count(port) < capacity(port)) return { node, port };
    if (port && capacity(port) === 0 || !canGrow) return;
    let index = node.data.ports.length + 1;
    while (node.data.ports.some(port => port.id === `${direction}-${index}`)) index++;
    const added: Port = { ...port, id: `${direction}-${index}`, label: type === "text" ? "Text" : "Image", direction, type };
    return { node: { ...node, data: { ...node.data, ports: [...node.data.ports, added] } }, port: added };
  };
  const from = resolvePort(source, "output", sourcePort), to = resolvePort(target, "input", targetPort);
  if (!from || !to) return;
  return { nodes: nodes.map(node => node.id === from.node.id ? from.node : node.id === to.node.id ? to.node : node), connection: { source: source.id, sourceHandle: from.port.id, target: target.id, targetHandle: to.port.id } satisfies Connection };
}
export function canConnectCreative(connection: Connection | CreativeEdge, nodes: readonly CreativeNode[], edges: readonly CreativeEdge[]) {
  return Boolean(resolveCreativeConnection(connection, nodes, edges));
}
export type PendingPort = { nodeId: string; portId: string; direction: "input" | "output"; type: "text" | "image" };
export function getCreativeDraftViewport(viewport: { x: number; y: number; zoom: number }, position: { x: number; y: number }, bounds: { width: number; height: number }, image = false) {
  const zoom = Math.max(.8, Math.min(viewport.zoom, 1));
  const x = position.x * zoom + viewport.x, y = position.y * zoom + viewport.y;
  return {
    x: viewport.x + Math.max(8 - x, Math.min(0, bounds.width - 8 - x - 320 * zoom)),
    y: viewport.y + Math.max(8 - y, Math.min(0, bounds.height - 8 - y - (image ? 450 : 380) * zoom)),
    zoom,
  };
}
export function createCreativeNode(content: DraftContent, position: { x: number; y: number }, nodes: readonly CreativeNode[], edges: readonly CreativeEdge[], pending?: PendingPort, portLimits?: NodeCanvasPortLimits) {
  if (!content.title.trim() || (content.type === "text" ? !content.text.trim() : !content.image) || !Number.isFinite(position.x) || !Number.isFinite(position.y)) return;
  const direction = pending?.direction === "output" ? "input" : "output";
  const node: CreativeNode = { id: crypto.randomUUID(), type: "creative", position, data: { portLimits, created: true, title: content.title.trim(), kind: content.type === "text" ? "brief" : "reference", brief: content.type === "text" ? content.text.trim() : undefined, image: content.type === "image" ? content.image : undefined, ports: canAddNodeCanvasPort([], direction, portLimits) ? [{ id: "content", label: content.type === "text" ? "Text" : "Image", direction, type: content.type }] : [] } };
  const connection: Connection | undefined = pending ? pending.direction === "output" ? { source: pending.nodeId, sourceHandle: pending.portId, target: node.id, targetHandle: "content" } : { source: node.id, sourceHandle: "content", target: pending.nodeId, targetHandle: pending.portId } : undefined;
  if (connection) {
    const resolved = resolveCreativeConnection(connection, [...nodes, node], edges);
    if (!resolved) return;
    return { node: resolved.nodes.find(item => item.id === node.id)!, nodes: resolved.nodes.filter(item => item.id !== node.id), connection: resolved.connection };
  }
  return { node, nodes, connection };
}
export function getCreativeDraftEdge(nodes: readonly CreativeNode[]): CreativeEdge | undefined {
  const draft = nodes.find(node => node.data.draft), pending = draft?.data.draft?.pending;
  return draft && pending ? { id: "draft-connection", type: "creative", ...(pending.direction === "output" ? { source: pending.nodeId, sourceHandle: pending.portId, target: draft.id, targetHandle: "content" } : { source: draft.id, sourceHandle: "content", target: pending.nodeId, targetHandle: pending.portId }), data: { preview: true }, selectable: false, deletable: false, style: { strokeDasharray: "5 4" } } : undefined;
}
function CreativePortActions({ nodeId, port, open, onOpenChange, anchor }: { nodeId: string; port: Port; open?: boolean; onOpenChange?: (open: boolean) => void; anchor?: () => HTMLSpanElement | null }) {
  const nodes = useNodes<CreativeNode>(), edges = useEdges<CreativeEdge>().filter(edge => !edge.data?.preview);
  const { getNodes, getEdges, setEdges, setNodes } = useReactFlow<CreativeNode, CreativeEdge>();
  const attached = (edge: CreativeEdge) => edge.source === nodeId && edge.sourceHandle === port.id || edge.target === nodeId && edge.targetHandle === port.id;
  const candidates = nodes.filter(node => !node.data.draft).flatMap(node => node.data.ports.map(other => ({ node, port: other }))).filter(other => other.port.direction !== port.direction && other.port.type === port.type).map(other => ({ label: `${other.node.data.title} · ${other.port.label}`, connection: port.direction === "output" ? { source: nodeId, sourceHandle: port.id, target: other.node.id, targetHandle: other.port.id } : { source: other.node.id, sourceHandle: other.port.id, target: nodeId, targetHandle: port.id } })).filter(item => canConnectCreative(item.connection, nodes, edges));
  const connected = edges.some(attached);
  const hasReference = nodes.some(node => node.id === "reference");
  return <DropdownMenu.Root open={open} onOpenChange={onOpenChange}><DropdownMenu.Portal><DropdownMenu.Positioner align="end" anchor={anchor}><DropdownMenu.Popup aria-label={`${port.label} actions`}>{connected ? <DropdownMenu.Item onClick={() => setEdges(current => current.filter(item => !attached(item)))}>Disconnect</DropdownMenu.Item> : candidates.length ? candidates.map(item => <DropdownMenu.Item key={`${item.connection.source}:${item.connection.sourceHandle}:${item.connection.target}:${item.connection.targetHandle}`} onClick={() => { const result = resolveCreativeConnection(item.connection, getNodes(), getEdges()); if (result) { setNodes(result.nodes); setEdges(current => [...current, { ...result.connection, id: crypto.randomUUID(), type: "creative" }]); } }}>Connect {item.label}</DropdownMenu.Item>) : <DropdownMenu.Item disabled>No compatible port</DropdownMenu.Item>}{nodeId === "brief" && !hasReference && <DropdownMenu.Item onClick={() => setNodes(current => current.some(node => node.id === "reference") ? current : [...current, { ...referenceNode, position: { x: current.find(node => node.id === "brief")?.position.x ?? 24, y: Math.max(...current.map(node => node.position.y + (node.measured?.height ?? 220))) + 48 }, data: { ...referenceNode.data, stacked: current.find(node => node.id === "generate")?.data.stacked } }])}>Add visual reference</DropdownMenu.Item>}{nodeId === "reference" && <DropdownMenu.Item onClick={() => { setEdges(current => current.filter(item => item.source !== nodeId && item.target !== nodeId)); setNodes(current => current.filter(node => node.id !== nodeId)); }}>Remove visual reference</DropdownMenu.Item>}</DropdownMenu.Popup></DropdownMenu.Positioner></DropdownMenu.Portal></DropdownMenu.Root>;
}
function CreativeNodeView({ id, data, selected, renderPortActions }: NodeProps<CreativeNode> & {
  renderPortActions?: (nodeId: string, port: Port, open: boolean, onOpenChange: (open: boolean) => void, anchor: () => HTMLSpanElement | null) => React.ReactNode;
}) {
  const [activePort, setActivePort] = useState<string | null>(null);
  const updateInternals = useUpdateNodeInternals();
  const edges = useEdges<CreativeEdge>();
  const indicatorRefs = useRef(new Map<string, HTMLSpanElement | null>());
  const indicatorRef = (portId: string) => (node: HTMLSpanElement | null) => { if (node) indicatorRefs.current.set(portId, node); else indicatorRefs.current.delete(portId); };
  const geometry = data.ports.map(port => `${port.id}:${port.direction}:${data.stacked}`).join("|");
  const prior = useRef(geometry);
  useEffect(() => { if (prior.current !== geometry) { prior.current = geometry; updateInternals(id); } }, [geometry, id, updateInternals]);
  return <NodeCard.Root variant="outline" selected={selected} data-compact={data.compact || undefined} data-aspect={data.aspect?.startsWith("Square") ? "square" : "landscape"} data-model={data.model} className={`graph-creative-demo__node${data.kind === "generate" ? " graph-creative-demo__node--generator" : ""}`}>
    <NodeCard.Header><NodeCard.Title>{data.title}</NodeCard.Title></NodeCard.Header>
    <NodeCard.Content>
      {data.kind === "brief" && (data.showBrief === false ? <p>{data.brief}</p> : <Textarea aria-label="Creative brief" className="nodrag nopan" readOnly={data.readOnly} value={data.brief ?? ""} onChange={event => data.onBriefChange?.(event.target.value)} rows={3} />)}
      {data.image && <img src={data.image} alt={data.created ? data.title : data.kind === "reference" ? "Water lilies and reflections in a painted pond" : "Generated bright workspace with natural textures"} draggable={false} />}
      {data.kind !== "generate" && data.description && <p>{data.description}</p>}
      {data.kind === "generate" && !data.compact && <>
        <div className="graph-creative-demo__settings">
          <Select.Root value={data.model ?? "Studio image"} disabled={data.readOnly || data.generationState === "running"} onValueChange={value => value && data.onModelChange?.(value)} items={["Studio image", "Editorial image"].map(value => ({ label: value, value }))}>
            <Select.Trigger aria-label="Image model"><Select.Value /><Select.Icon /></Select.Trigger><Select.Portal><Select.Positioner><Select.Popup>{["Studio image", "Editorial image"].map(value => <Select.Item key={value} value={value}><Select.ItemText>{value}</Select.ItemText><Select.ItemIndicator /></Select.Item>)}</Select.Popup></Select.Positioner></Select.Portal>
          </Select.Root>
          <Select.Root value={data.aspect ?? "Landscape · 16:9"} disabled={data.readOnly || data.generationState === "running"} onValueChange={value => value && data.onAspectChange?.(value)} items={["Landscape · 16:9", "Square · 1:1"].map(value => ({ label: value, value }))}>
            <Select.Trigger aria-label="Image aspect ratio"><Select.Value /><Select.Icon /></Select.Trigger><Select.Portal><Select.Positioner><Select.Popup>{["Landscape · 16:9", "Square · 1:1"].map(value => <Select.Item key={value} value={value}><Select.ItemText>{value}</Select.ItemText><Select.ItemIndicator /></Select.Item>)}</Select.Popup></Select.Positioner></Select.Portal>
          </Select.Root>
        </div>
        <div className="graph-creative-demo__footer node-canvas-generate"><span role="status" className={data.generationState === "error" ? undefined : "creative-demo-sr"}>{data.generationState === "running" ? "Generating…" : data.generationState === "error" ? "Could not generate. Try again." : data.generationState === "canceled" ? "Canceled. Previous image kept." : ""}</span><Button size="lg" variant="solid" loading={data.generationState === "running"} disabled={data.readOnly || !data.brief?.trim()} onClick={data.onGenerate}>{data.generationState === "running" ? "Generating…" : "Generate"}</Button>{data.generationState === "running" && <Button size="sm" variant="ghost" onClick={data.onCancel}>Stop</Button>}</div>
      </>}
    </NodeCard.Content>
    <NodePortGroup side={data.stacked ? "top" : "left"} gap={data.stacked ? 112 : 44}>{data.ports.filter(port => port.direction === "input").map(port => { const connected = edges.some(edge => edge.target === id && edge.targetHandle === port.id); return <NodePort key={port.id} onActivate={renderPortActions && !data.readOnly ? () => setActivePort(port.id) : undefined} className="nodrag nopan" label={port.type === "text" ? "Text" : "Image"} direction={port.direction} variant={data.compact ? "icon" : "core"} dataType={port.type} connected={connected} indicatorRef={indicatorRef(port.id)} menuOpen={activePort === port.id} handle={<Handle id={port.id} type="target" position={data.stacked ? Position.Top : Position.Left} />}>{renderPortActions?.(id, port, activePort === port.id, open => setActivePort(open ? port.id : null), () => indicatorRefs.current.get(port.id) ?? null)}</NodePort>; })}</NodePortGroup>
    <NodePortGroup side={data.stacked ? "bottom" : "right"}>{data.ports.filter(port => port.direction === "output").map(port => { const connected = edges.some(edge => edge.source === id && edge.sourceHandle === port.id); return <NodePort key={port.id} onActivate={renderPortActions && !data.readOnly ? () => setActivePort(port.id) : undefined} className="nodrag nopan" label={port.label} direction={port.direction} variant={data.compact ? "icon" : "core"} dataType={port.type} connected={connected} indicatorRef={indicatorRef(port.id)} menuOpen={activePort === port.id} handle={<Handle id={port.id} type="source" position={data.stacked ? Position.Bottom : Position.Right} />}>{renderPortActions?.(id, port, activePort === port.id, open => setActivePort(open ? port.id : null), () => indicatorRefs.current.get(port.id) ?? null)}</NodePort>; })}</NodePortGroup>
  </NodeCard.Root>;
}
function EditableCreativeNodeView(props: NodeProps<CreativeNode>) {
  return <CreativeNodeView {...props} renderPortActions={(id, port, open, onOpenChange, anchor) => <CreativePortActions nodeId={id} port={port} open={open} onOpenChange={onOpenChange} anchor={anchor} />} />;
}
function CreativeDraftView({ data }: NodeProps<CreativeNode>) {
  if (!data.draft) return null;
  return <div className="node-canvas-draft-shell"><DraftNodeCard {...data.draft} />{data.ports.map(port => <NodePortGroup key={port.id} side={port.direction === "input" ? "left" : "right"}><NodePort label={port.label} direction={port.direction} variant="core" dataType={port.type} connected handle={<Handle id={port.id} type={port.direction === "input" ? "target" : "source"} position={port.direction === "input" ? Position.Left : Position.Right} isConnectable={false} />} /></NodePortGroup>)}</div>;
}

export function getCreativeEdgePath(props: Parameters<typeof getBezierPath>[0] & { source: string }, reference?: CreativeNode) {
  const { sourceX, sourceY, targetX, targetY, sourcePosition } = props;
  // Keep the brief wire outside the intermediate reference card in the narrow stack.
  if (props.source === "brief" && sourcePosition === Position.Bottom && reference && reference.position.y > sourceY && reference.position.y < targetY) {
    const lane = Math.min(sourceX, targetX, reference.position.x) - 16;
    return `M ${sourceX} ${sourceY} L ${sourceX} ${sourceY + 24} L ${lane} ${sourceY + 24} L ${lane} ${targetY - 24} L ${targetX} ${targetY - 24} L ${targetX} ${targetY}`;
  }
  return getBezierPath(props)[0];
}
function CreativeEdgeView(props: EdgeProps<CreativeEdge>) {
  const nodes = useNodes<CreativeNode>();
  const reference = nodes.find(node => node.id === "reference");
  const portType = (nodeId: string | undefined, portId: string | null | undefined) => nodes.find(node => node.id === nodeId)?.data.ports.find(port => port.id === (portId ?? ""))?.type;
  const edgeType = portType(props.source, props.sourceHandleId) ?? portType(props.target, props.targetHandleId);
  const d = getCreativeEdgePath(props, reference);
  return <><NodePath d={d} status={props.data?.status} selected={props.selected} flow={props.data?.preview ? undefined : "pulse"} flowColor="var(--link)" markerEnd={props.markerEnd} style={props.style} dataType={edgeType} /><path d={d} fill="none" stroke="transparent" strokeWidth={24} pointerEvents="stroke" className="react-flow__edge-interaction" /></>;
}
const nodeTypes = { creative: CreativeNodeView };
const editableNodeTypes = { creative: EditableCreativeNodeView, draft: CreativeDraftView };
const edgeTypes = { creative: CreativeEdgeView };
const briefNode = (brief: string): CreativeNode => ({ id: "brief", type: "creative", position: { x: 24, y: 116 }, data: { title: "Brief", kind: "brief", brief, ports: [{ id: "text", label: "Brief", direction: "output", type: "text" }] } });
const referenceNode: CreativeNode = { id: "reference", type: "creative", position: { x: 24, y: 330 }, data: { title: "Reference", kind: "reference", image: "/graph-examples/studio-reference.jpg", description: "Existing visual direction", ports: [{ id: "image", label: "Reference", direction: "output", type: "image" }] } };
const generatorNode: CreativeNode = { id: "generate", type: "creative", position: { x: 500, y: 104 }, data: { title: "Image generation", kind: "generate", image: "/graph-examples/studio-direction.jpg", description: "Landscape · 16:9", ports: [{ id: "prompt", label: "Prompt", direction: "input", type: "text" }, { id: "reference", label: "Reference", direction: "input", type: "image" }, { id: "image", label: "Image", direction: "output", type: "image" }] } };
const edge = (id: string, source: string, sourceHandle: string, target: string, targetHandle: string, status: "idle" | "running" | "success" | "error" = "idle"): CreativeEdge => ({ id, source, sourceHandle, target, targetHandle, type: "creative", data: { status } });

export function layoutCreativeStack(nodes: CreativeNode[], heights?: ReadonlyMap<string, number>): CreativeNode[] {
  if (nodes.some(node => !(heights?.get(node.id) ?? node.measured?.height))) return nodes;
  const order = { brief: 0, reference: 1, generate: 2 };
  let y = 24;
  const positions = new Map([...nodes].sort((a, b) => order[a.data.kind] - order[b.data.kind]).map(node => {
    const position = { x: 24, y };
    // Leave room for top ports and their 44px touch controls.
    y += (heights?.get(node.id) ?? node.measured!.height!) + 88;
    return [node.id, position] as const;
  }));
  return nodes.map(node => ({ ...node, position: positions.get(node.id)!, data: { ...node.data, stacked: true } }));
}

function CanvasExample({ renderers, compact = false, withReference = true, readOnly = false, empty = false, portLimits, generator = simulateGeneration }: { renderers: typeof nodeTypes | typeof editableNodeTypes; compact?: boolean; withReference?: boolean; readOnly?: boolean; empty?: boolean; portLimits?: NodeCanvasPortLimits; generator?: ImageGenerator }) {
  const [brief, setBrief] = useState("Paint the Mediterranean coast in soft light. Use water lilies as a color reference.");
  const generation = useCreativeGeneration(generator, "/graph-examples/studio-direction.jpg");
  const [model, setModel] = useState("Studio image"), [aspect, setAspect] = useState("Landscape · 16:9");
  const [nodes, setNodes, onNodesChange] = useNodesState<CreativeNode>(empty ? [] : [{ ...briefNode(brief), data: { ...briefNode(brief).data, showBrief: !compact, brief: compact ? "Soft studio light" : brief } }, ...(withReference ? [referenceNode] : []), generatorNode].map(node => ({ ...node, data: { ...node.data, readOnly: readOnly || compact, compact, portLimits } })));
  const [edges, setEdges, onEdgesChange] = useEdgesState<CreativeEdge>(empty ? [] : [edge("brief-generate", "brief", "text", "generate", "prompt"), ...(withReference ? [edge("reference-generate", "reference", "image", "generate", "reference", "success")] : [])]);
  const stage = useRef<HTMLDivElement>(null);
  const [stageWidth, setStageWidth] = useState(0);
  const initialized = useNodesInitialized();
  const stackedLayout = useRef<boolean | undefined>(undefined);
  const laidOutNodes = useRef("");
  const viewportLayout = useRef("");
  const topology = nodes.filter(node => !node.data.created).map(node => node.id).join("|");
  const measuredLayout = nodes.filter(node => !node.data.created).map(node => `${node.id}:${node.measured?.height ?? 0}`).join("|");
  const { fitView, getNodes, getEdges, screenToFlowPosition, getViewport, setViewport } = useReactFlow<CreativeNode, CreativeEdge>();
  const nodesRef = useRef(nodes); nodesRef.current = nodes;
  const uploads = useRef(new Map<string, string>());
  useEffect(() => {
    for (const [id, url] of uploads.current) if (!nodes.some(node => node.id === id)) { URL.revokeObjectURL(url); uploads.current.delete(id); }
  }, [nodes]);
  useEffect(() => () => { for (const url of uploads.current.values()) URL.revokeObjectURL(url); uploads.current.clear(); }, []);
  const closeDraft = useCallback(() => {
    setNodes(current => current.filter(node => node.id !== "draft"));
    requestAnimationFrame(() => stage.current?.querySelector<HTMLButtonElement>('button[data-add-card]')?.focus());
  }, [setNodes]);
  const openDraft = useCallback((position?: { x: number; y: number }, pending?: PendingPort) => {
    if (readOnly || compact) return;
    if (getNodes().some(node => node.id === "draft")) {
      stage.current?.querySelector<HTMLInputElement>('.node-canvas-draft input')?.focus(); return;
    }
    const bounds = stage.current?.querySelector<HTMLElement>(".ui-node-canvas")?.getBoundingClientRect();
    if (!bounds) return;
    const point = position ?? screenToFlowPosition({ x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 });
    const at = position ?? { x: point.x - 160, y: point.y - 180 };
    const save = (content: DraftContent) => {
      const current = getNodes();
      const position = current.find(node => node.id === "draft")?.position;
      if (!position) return false;
      const result = createCreativeNode(content, position, current, getEdges(), pending, portLimits);
      if (!result) return false;
      if (content.image?.startsWith("blob:")) uploads.current.set(result.node.id, content.image);
      setNodes(result.nodes.map(node => node.id === "draft" ? { ...result.node, data: { ...result.node.data, onBriefChange: value => setNodes(items => items.map(item => item.id === result.node.id ? { ...item, data: { ...item.data, brief: value } } : item)) } } : node));
      if (result.connection) setEdges(current => [...current, { ...result.connection!, id: crypto.randomUUID(), type: "creative" }]);
      requestAnimationFrame(() => stage.current?.querySelector<HTMLElement>(`.react-flow__node[data-id="${result.node.id}"]`)?.focus());
      return true;
    };
    setNodes(current => [...current, { id: "draft", type: "draft", position: at, zIndex: 2000, deletable: false, draggable: true, dragHandle: ".node-canvas-draft__drag-handle", data: { title: "New node", kind: "brief", ports: pending ? [{ id: "content", label: pending.type === "text" ? "Text" : "Image", direction: pending.direction === "output" ? "input" : "output", type: pending.type }] : [], created: true, draft: { pending, initialType: pending?.type ?? "text", onSave: save, onCancel: closeDraft } } }]);
    const currentViewport = getViewport();
    const nextViewport = getCreativeDraftViewport(currentViewport, at, bounds, pending?.type === "image");
    if (nextViewport.x !== currentViewport.x || nextViewport.y !== currentViewport.y || nextViewport.zoom !== currentViewport.zoom) void setViewport(nextViewport);
  }, [readOnly, compact, getNodes, getEdges, screenToFlowPosition, getViewport, setViewport, setNodes, setEdges, closeDraft, portLimits]);
  const commitConnection = useCallback((connection: Connection) => {
    const result = resolveCreativeConnection(connection, getNodes(), getEdges());
    if (!result) return;
    setNodes(result.nodes);
    setEdges(current => [...current, { ...result.connection, id: crypto.randomUUID(), type: "creative" }]);
  }, [getNodes, getEdges, setNodes, setEdges]);
  const onConnectEnd: OnConnectEnd = useCallback((event, connection) => {
    if (event.type === "touchcancel" || connection.isValid || !connection.fromNode || !connection.fromHandle) return;
    const pointer = "changedTouches" in event ? event.changedTouches[0] : event;
    if (!pointer) return;
    const target = document.elementFromPoint(pointer.clientX, pointer.clientY);
    if (!target || !stage.current?.contains(target)) return;
    const port = getNodes().find(node => node.id === connection.fromNode?.id)?.data.ports.find(item => item.id === connection.fromHandle?.id);
    if (!port) return;
    const nodeId = target.closest(".react-flow__node")?.getAttribute("data-id");
    if (nodeId) {
      if (target.closest(".react-flow__handle")) return;
      commitConnection(port.direction === "output" ? { source: connection.fromNode.id, sourceHandle: port.id, target: nodeId, targetHandle: null } : { source: nodeId, sourceHandle: null, target: connection.fromNode.id, targetHandle: port.id });
    } else if (target.classList.contains("react-flow__pane")) {
      openDraft(screenToFlowPosition({ x: pointer.clientX, y: pointer.clientY }), { nodeId: connection.fromNode.id, portId: port.id, direction: port.direction, type: port.type });
    }
  }, [openDraft, screenToFlowPosition, getNodes, commitConnection]);


  useEffect(() => { if (compact) return; setNodes(current => current.map(node => node.id === "brief" ? { ...node, data: { ...node.data, brief, onBriefChange: setBrief } } : node.id === "generate" ? { ...node, data: { ...node.data, image: generation.output, description: aspect, brief, generationState: generation.state, onGenerate: () => generation.run(brief), onCancel: generation.cancel, model, onModelChange: setModel, aspect, onAspectChange: setAspect } } : node)); }, [compact, brief, aspect, model, generation.output, generation.state, generation.run, generation.cancel, setNodes]);
  useEffect(() => {
    if (!stage.current) return;
    setStageWidth(stage.current.clientWidth);
    const observer = new ResizeObserver(entries => { const width = entries[0]?.contentRect.width; if (width) setStageWidth(current => Math.abs(width - current) > 1 ? width : current); });
    observer.observe(stage.current); return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!initialized || !stageWidth || nodesRef.current.filter(node => !node.data.created).some(node => !node.measured?.height)) return;
    const layoutKey = `${stageWidth}:${compact}:${aspect}:${measuredLayout}`;
    if (viewportLayout.current === layoutKey) return;
    viewportLayout.current = layoutKey;
    const stacked = !compact && stageWidth < 560;
    if (stackedLayout.current !== stacked || (stacked && laidOutNodes.current !== measuredLayout)) {
      stackedLayout.current = stacked;
      laidOutNodes.current = measuredLayout;
      const heights = new Map(nodesRef.current.map(node => [node.id, stage.current?.querySelector<HTMLElement>(`.react-flow__node[data-id="${node.id}"]`)?.offsetHeight ?? node.measured?.height ?? 0]));
      setNodes(current => {
        if (stacked) { const placed = layoutCreativeStack(current.filter(node => !node.data.created), heights); return current.map(node => node.data.created ? node : placed.find(item => item.id === node.id)!); }
        return current.map(node => {
          if (node.data.created) return node;
          const position = compact ? (node.id === "brief" ? { x: 24, y: 70 } : { x: 190, y: 32 }) : node.id === "brief" ? { x: 24, y: 80 } : node.id === "reference" ? { x: 24, y: 284 } : generatorNode.position;
          return { ...node, position, data: { ...node.data, stacked } };
        });
      });
    }
    const frame = requestAnimationFrame(() => {
      void fitView({ padding: 0.2, minZoom: 0.05, maxZoom: 1 });
    });
    return () => cancelAnimationFrame(frame);
  }, [initialized, stageWidth, compact, aspect, topology, measuredLayout, fitView, getNodes, setViewport, setNodes]);
  const isValid = useCallback((connection: Connection | CreativeEdge) => canConnectCreative(connection, nodesRef.current, edges), [edges]);
  const preview = getCreativeDraftEdge(nodes);
  return <div inert={compact || undefined} aria-hidden={compact || undefined} className={`graph-creative-demo${compact ? " graph-creative-demo__thumbnail" : ""}`}>
    {!compact && <div className="graph-creative-demo__heading">Spring campaign</div>}
    <div className="graph-creative-demo__stage" ref={stage}><NodeCanvas aria-label="Spring campaign image direction" nodes={nodes} edges={[...edges, ...(preview ? [preview] : [])].map<CreativeEdge>(item => ({ ...item, data: { ...item.data, status: item.data?.preview ? "idle" : generation.state === "running" ? "running" : "idle" } }))} onNodesChange={readOnly || compact ? undefined : onNodesChange} onEdgesChange={readOnly || compact ? undefined : onEdgesChange} onConnect={readOnly || compact ? undefined : commitConnection} onConnectEnd={readOnly || compact ? undefined : onConnectEnd} isValidConnection={isValid} nodeTypes={renderers} edgeTypes={edgeTypes} nodesDraggable={!readOnly && !compact} nodesConnectable={!readOnly && !compact} elementsSelectable={!compact} connectOnClick={false} minZoom={0.05} fitView fitViewOptions={{ padding: 0.2, minZoom: 0.05, maxZoom: 1 }}><Background variant={BackgroundVariant.Dots} gap={20} size={1} /></NodeCanvas>{!compact && <NodeCanvasControls onAddCard={readOnly ? undefined : () => openDraft()} />}</div>
  </div>;
}
export default function Demo({ portLimits }: { portLimits?: NodeCanvasPortLimits } = {}) { return <ReactFlowProvider><CanvasExample renderers={editableNodeTypes} portLimits={portLimits} /></ReactFlowProvider>; }
export function Thumbnail() {
  const scene = useRef<HTMLDivElement>(null), svg = useRef<SVGSVGElement>(null);
  const endpoints = usePortEndpoints(scene, svg);
  const [zoom, setZoom] = useState(0.82);
  const changeZoom = (delta: number) => setZoom(value => Math.min(1.4, Math.max(0.5, Math.round((value + delta) * 100) / 100)));
  const dot = .5 * zoom;
  return <div className="graph-creative-demo graph-creative-demo__thumbnail" style={{
    backgroundImage: `radial-gradient(circle, color-mix(in oklab, var(--muted-foreground) 60%, transparent) ${dot}px, transparent ${dot}px)`,
    backgroundSize: `${20 * zoom}px ${20 * zoom}px`,
  }}>
    <div className="graph-creative-demo__thumbnail-surface" style={{ transform: `scale(${zoom})` }}>
      <div ref={scene} className="graph-creative-demo__thumbnail-canvas" inert aria-hidden="true">
        <NodeCard.Root variant="outline" className="graph-creative-demo__thumbnail-node"><NodeCard.Header><NodeCard.Title>Brief</NodeCard.Title></NodeCard.Header><NodePortGroup side="right"><NodePort label="Brief" direction="output" variant="core" dataType="text" connected /></NodePortGroup></NodeCard.Root>
        <svg ref={svg} viewBox="0 0 160 200" preserveAspectRatio="none" aria-hidden="true"><NodePath d={`M ${endpoints?.sources[0]?.x ?? 0} ${endpoints?.sources[0]?.y ?? 100} L ${endpoints?.targets[0]?.x ?? 160} ${endpoints?.targets[0]?.y ?? 100}`} /></svg>
        <NodeCard.Root variant="outline" className="graph-creative-demo__thumbnail-node"><NodeCard.Header><NodeCard.Title>Image</NodeCard.Title></NodeCard.Header><NodePortGroup side="left"><NodePort label="Prompt" direction="input" variant="core" dataType="text" connected /></NodePortGroup></NodeCard.Root>
      </div>
    </div>
    <div className="ui-graph-controls graph-creative-demo__thumbnail-controls" role="group" aria-label="Canvas view">
      <Button variant="ghost">Add card</Button>
      <ButtonGroup aria-label="Zoom controls">
        <IconButton icon={<Plus />} size="icon" variant="ghost" aria-label="Zoom in" onClick={() => changeZoom(.1)} />
        <IconButton icon={<Minus />} size="icon" variant="ghost" aria-label="Zoom out" onClick={() => changeZoom(-.1)} />
      </ButtonGroup>
      <IconButton icon={<Maximize />} size="icon" variant="ghost" aria-label="Fit view" onClick={() => setZoom(.82)} />
      <span className="ui-graph-zoom">{Math.round(zoom * 100)}%</span>
    </div>
  </div>;
}
export function WithReference() { return <ReactFlowProvider><CanvasExample renderers={editableNodeTypes} withReference /></ReactFlowProvider>; }
export function ReadOnly() { return <ReactFlowProvider><CanvasExample renderers={nodeTypes} readOnly /></ReactFlowProvider>; }
export function WithoutReference() { return <ReactFlowProvider><CanvasExample renderers={editableNodeTypes} withReference={false} /></ReactFlowProvider>; }
export function EmptyCanvas() { return <ReactFlowProvider><CanvasExample renderers={editableNodeTypes} empty /></ReactFlowProvider>; }
