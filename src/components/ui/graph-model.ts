import type { GraphChange, GraphEdge, GraphNode, GraphOptions, GraphPoint, GraphPositions, GraphProjection, GraphProjectionOptions, GraphValue } from "./graph-types";
export type * from "./graph-types";

const fail = (message: string): never => { throw new Error(message); };
const text = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;
const point = (p: GraphPoint): boolean => !!p && Number.isFinite(p.x) && Number.isFinite(p.y);
const own = (o: object, key: string) => Object.prototype.hasOwnProperty.call(o, key);
const hierarchy = (options: GraphOptions = {}) => options.hierarchyRole === undefined ? "reporting" : options.hierarchyRole;
const same = (a: readonly unknown[], b: readonly unknown[]) => a.length === b.length && a.every((item, i) => item === b[i]);

function adjacency<N,E>(value: GraphValue<N,E>, role: string | null) {
  const next = new Map<string, string[]>();
  for (const edge of value.edges) if (edge.role === role) {
    const children = next.get(edge.source);
    if (children) children.push(edge.target); else next.set(edge.source, [edge.target]);
  }
  return next;
}

export function assertGraphValue<N,E>(value: GraphValue<N,E>, options: GraphOptions = {}): void {
  if (!value || !Array.isArray(value.nodes) || !Array.isArray(value.edges)) fail("Graph must contain node and edge arrays");
  const nodes = new Map<string, GraphNode<N>>();
  for (const node of value.nodes) {
    if (!node || !text(node.id) || !text(node.label)) fail("Nodes need nonempty IDs and labels");
    if (nodes.has(node.id)) fail(`Duplicate node ID: ${node.id}`);
    nodes.set(node.id, node);
    if (node.ports !== undefined && !Array.isArray(node.ports)) fail(`Invalid ports on ${node.id}`);
    const ports = new Set<string>();
    for (const port of node.ports ?? []) {
      if (!port || !text(port.id) || !text(port.label) || !["input", "output"].includes(port.direction) || ports.has(port.id)
        || port.type !== undefined && !text(port.type)
        || port.accepts !== undefined && (!Array.isArray(port.accepts) || !port.accepts.every(text))
        || port.maxConnections !== undefined && (!Number.isInteger(port.maxConnections) || port.maxConnections < 0)) fail(`Invalid port on ${node.id}`);
      ports.add(port.id);
    }
  }
  const identities = new Set<string>(), relations = new Set<string>(), counts = new Map<string, number>();
  for (const edge of value.edges) {
    if (!edge || !text(edge.id) || !text(edge.role) || identities.has(edge.id)) fail("Edges need unique IDs and nonempty roles");
    identities.add(edge.id);
    const source = nodes.get(edge.source), target = nodes.get(edge.target);
    if (!source || !target) fail(`Edge ${edge.id} has a missing endpoint`);
    if (edge.source === edge.target) fail(`Edge ${edge.id} is a self link`);
    if (edge.label !== undefined && typeof edge.label !== "string") fail(`Invalid label on ${edge.id}`);
    if (edge.line !== undefined && !["solid", "dashed", "dotted"].includes(edge.line)) fail(`Invalid line on ${edge.id}`);
    const output = source!.ports?.find(p => p.id === edge.sourcePort), input = target!.ports?.find(p => p.id === edge.targetPort);
    if (edge.sourcePort !== undefined && (!output || output.direction !== "output") || edge.targetPort !== undefined && (!input || input.direction !== "input")) fail(`Invalid port on ${edge.id}`);
    if (input?.accepts && (!output?.type || !input.accepts.includes(output.type))) fail("The selected input does not accept this output.");
    const relation = JSON.stringify([edge.role, edge.source, edge.target, edge.sourcePort ?? null, edge.targetPort ?? null]);
    if (relations.has(relation)) fail(`Duplicate relationship on ${edge.id}`);
    relations.add(relation);
    for (const [node, port] of [[source, output], [target, input]] as const) if (port) {
      const key = JSON.stringify([node!.id, port.id]), count = (counts.get(key) ?? 0) + 1;
      counts.set(key, count);
      if (port.maxConnections !== undefined && count > port.maxConnections) fail(`Port ${port.id} exceeds capacity`);
    }
  }
  const role = hierarchy(options), acyclic = options.acyclicRoles ?? (role === null ? [] : [role]);
  for (const role of acyclic) {
    const next = adjacency(value, role), indegree = new Map(value.nodes.map(n => [n.id, 0]));
    for (const children of next.values()) for (const id of children) indegree.set(id, indegree.get(id)! + 1);
    const queue = [...indegree].filter(([, degree]) => degree === 0).map(([id]) => id);
    for (let i = 0; i < queue.length; i++) for (const child of next.get(queue[i]) ?? []) {
      const degree = indegree.get(child)! - 1; indegree.set(child, degree); if (degree === 0) queue.push(child);
    }
    if (queue.length !== value.nodes.length) fail(`Cycle in role ${role}`);
  }
}

// One reducer owns proposals and committed changes; validation cannot drift from application.
function reduce<N,E>(value: GraphValue<N,E>, change: GraphChange<N,E>, options: GraphOptions): GraphValue<N,E> {
  if (!change || typeof change !== "object") fail("Malformed graph change");
  const nodes = value.nodes, edges = value.edges;
  const nodeAt = (id: string) => { const index = nodes.findIndex(n => n.id === id); return index < 0 ? fail("Stale node") : index; };
  const edgeAt = (id: string) => { const index = edges.findIndex(e => e.id === id); return index < 0 ? fail("Stale edge") : index; };
  const replaceEdge = (index: number, edge: GraphEdge<E>) => {
    const previous = edges[index];
    if ((Object.keys(edge) as (keyof GraphEdge<E>)[]).every(key => edge[key] === previous[key])) return value;
    const result = [...edges]; result[index] = edge; return { ...value, edges: result };
  };
  switch (change.type) {
    case "insert": {
      if (!change.node || nodes.some(n => n.id === change.node.id)) fail("Invalid or duplicate inserted node");
      if (change.position !== undefined && !point(change.position)) fail("Invalid position");
      const index = change.beforeNodeId == null ? nodes.length : nodeAt(change.beforeNodeId), result = [...nodes];
      if (change.edge && change.edge.source !== change.node.id && change.edge.target !== change.node.id) fail("Inserted edge must connect the new node");
      result.splice(index, 0, change.node);
      if (!change.edge) { if (change.beforeEdgeId != null) fail("An edge insertion anchor needs an edge"); return { nodes: result, edges }; }
      const edgeIndex = change.beforeEdgeId == null ? edges.length : edges.findIndex(edge => edge.id === change.beforeEdgeId);
      if (edgeIndex < 0) fail("Stale edge anchor");
      if (change.beforeEdgeId != null) { const anchor = edges[edgeIndex]; if (anchor.source !== change.edge.source || anchor.role !== change.edge.role) fail("Invalid edge insertion anchor"); }
      const nextEdges = [...edges]; nextEdges.splice(edgeIndex, 0, change.edge); return { nodes: result, edges: nextEdges };
    }
    case "rename": { const index = nodeAt(change.nodeId); if (!text(change.label)) fail("Label must not be empty"); if (nodes[index].label === change.label) return value; const result = [...nodes]; result[index] = { ...nodes[index], label: change.label }; return { ...value, nodes: result }; }
    case "update-node": { const index = nodeAt(change.nodeId), previous = nodes[index]; if (change.label !== undefined && !text(change.label)) fail("Label must not be empty"); if (change.label === previous.label && (!own(change, "data") || change.data === previous.data)) return value; const result = [...nodes]; result[index] = { ...previous, ...(change.label !== undefined ? { label: change.label } : {}), ...(own(change, "data") ? { data: change.data } : {}) }; return { ...value, nodes: result }; }
    case "connect": return { ...value, edges: [...edges, change.edge] };
    case "reconnect": {
      if (!["source", "target"].includes(change.endpoint)) fail("Invalid endpoint");
      nodeAt(change.nodeId); const index = edgeAt(change.edgeId);
      return replaceEdge(index, { ...edges[index], [change.endpoint]: change.nodeId, [change.endpoint === "source" ? "sourcePort" : "targetPort"]: change.portId });
    }
    case "move": { nodeAt(change.parentId); const index = edgeAt(change.edgeId); if (edges[index].role !== hierarchy(options)) fail("Only hierarchy edges can move branches"); if (edges[index].source === change.parentId) return value; return replaceEdge(index, { ...edges[index], source: change.parentId, sourcePort: undefined }); }
    case "update-edge": {
      const index = edgeAt(change.edgeId), edge = { ...edges[index] };
      for (const key of ["label", "role", "line"] as const) if (own(change, key)) Object.assign(edge, { [key]: change[key] });
      return replaceEdge(index, edge);
    }
    case "reorder": {
      const index = edgeAt(change.edgeId), edge = edges[index]; if (change.beforeEdgeId === edge.id) return value;
      if (change.beforeEdgeId !== null) { const anchor = edges[edgeAt(change.beforeEdgeId)]; if (anchor.source !== edge.source || anchor.role !== edge.role) fail("Invalid sibling anchor"); }
      const result = edges.filter(e => e !== edge), before = change.beforeEdgeId === null ? result.map(e => e.source === edge.source && e.role === edge.role).lastIndexOf(true) + 1 : result.findIndex(e => e.id === change.beforeEdgeId);
      result.splice(before, 0, edge); return same(result, edges) ? value : { ...value, edges: result };
    }
    case "reorder-root": {
      nodeAt(change.nodeId); const incoming = new Set(edges.filter(e => e.role === hierarchy(options)).map(e => e.target));
      const roots = nodes.filter(n => !incoming.has(n.id)); if (incoming.has(change.nodeId)) fail("Node is not a root");
      if (change.beforeNodeId === change.nodeId) return value;
      if (change.beforeNodeId !== null && !roots.some(n => n.id === change.beforeNodeId)) fail("Invalid root anchor");
      const reordered = roots.filter(n => n.id !== change.nodeId), node = nodes.find(n => n.id === change.nodeId)!;
      reordered.splice(change.beforeNodeId === null ? reordered.length : reordered.findIndex(n => n.id === change.beforeNodeId), 0, node);
      let i = 0; const result = nodes.map(n => incoming.has(n.id) ? n : reordered[i++]); return same(result, nodes) ? value : { ...value, nodes: result };
    }
    case "disconnect": { edgeAt(change.edgeId); return { ...value, edges: edges.filter(e => e.id !== change.edgeId) }; }
    case "remove": { nodeAt(change.nodeId); return { nodes: nodes.filter(n => n.id !== change.nodeId), edges: edges.filter(e => e.source !== change.nodeId && e.target !== change.nodeId) }; }
    case "position": {
      if (!Array.isArray(change.moves)) fail("Malformed position batch"); const seen = new Set<string>();
      for (const move of change.moves) { if (!move) fail("Malformed position"); nodeAt(move.nodeId); if (seen.has(move.nodeId) || !point(move.position) || move.from !== undefined && !point(move.from)) fail("Invalid position batch"); seen.add(move.nodeId); }
      return value;
    }
    default: return fail("Unknown graph change");
  }
}

export function getGraphChangeError<N,E>(value: GraphValue<N,E>, change: GraphChange<N,E>, options: GraphOptions = {}): string | null {
  assertGraphValue(value, options);
  try { const next = reduce(value, change, options); assertGraphValue(next, options); return null; }
  catch (error) { return error instanceof Error ? error.message : "Malformed graph change"; }
}
export function applyGraphChange<N,E>(value: GraphValue<N,E>, change: GraphChange<N,E>, options: GraphOptions = {}): GraphValue<N,E> {
  assertGraphValue(value, options);
  try { const next = reduce(value, change, options); if (next !== value) assertGraphValue(next, options); return next; } catch { return value; }
}
export function getGraphProjection<N,E>(value: GraphValue<N,E>, options: GraphProjectionOptions = {}): GraphProjection<N,E> {
  assertGraphValue(value, options);
  const role = hierarchy(options), incoming = new Set(value.edges.filter(e => e.role === role).map(e => e.target));
  const known = new Set(value.nodes.map(n => n.id));
  const roots = [...new Set(options.rootIds ?? value.nodes.filter(n => !incoming.has(n.id)).map(n => n.id))];
  if (roots.some(id => !known.has(id))) fail("Unknown projection root");
  const next = adjacency(value, role), visible = new Set<string>(), stack = [...roots];
  while (stack.length) { const id = stack.pop()!; if (visible.has(id)) continue; visible.add(id); if (!options.collapsedIds?.has(id)) for (const child of next.get(id) ?? []) stack.push(child); }
  return { nodes: value.nodes.filter(n => visible.has(n.id)), edges: value.edges.filter(e => visible.has(e.source) && visible.has(e.target) && !(options.collapsedIds?.has(e.source) && e.role === role)), rootIds: roots, visibleIds: visible };
}
export function getGraphDescendants<N,E>(value: GraphValue<N,E>, nodeId: string, hierarchyRole: string | null = "reporting"): ReadonlySet<string> {
  const next = adjacency(value, hierarchyRole), seen = new Set<string>([nodeId]), stack = [nodeId];
  while (stack.length) for (const child of next.get(stack.pop()!) ?? []) if (!seen.has(child)) { seen.add(child); stack.push(child); }
  seen.delete(nodeId); return seen;
}
export function applyGraphPositions<N,E>(positions: GraphPositions, change: GraphChange<N,E>): GraphPositions {
  if (change.type === "remove") { if (!own(positions, change.nodeId)) return positions; const result = { ...positions }; delete (result as Record<string, GraphPoint>)[change.nodeId]; return result; }
  const moves = change.type === "position" ? change.moves : change.type === "insert" && change.position !== undefined ? [{ nodeId: change.node.id, position: change.position }] : [];
  if (!Array.isArray(moves)) return positions;
  const seen = new Set<string>();
  for (const move of moves) {
    if (!move || !text(move.nodeId) || seen.has(move.nodeId) || !point(move.position) || move.from !== undefined && (!point(move.from) || !own(positions, move.nodeId) || positions[move.nodeId].x !== move.from.x || positions[move.nodeId].y !== move.from.y)) return positions;
    seen.add(move.nodeId);
  }
  if (moves.every(m => own(positions, m.nodeId) && positions[m.nodeId].x === m.position.x && positions[m.nodeId].y === m.position.y)) return positions;
  const result = { ...positions };
  for (const move of moves) Object.defineProperty(result, move.nodeId, { value: { ...move.position }, enumerable: true, configurable: true, writable: true });
  return result;
}
