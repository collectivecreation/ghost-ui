import { Graph, layout } from "@dagrejs/dagre";
import { graphEngineId } from "./graph-id";
import type { GraphLayout, GraphLayoutFunction, GraphPoint, GraphSize } from "./graph-types";

function isPoint(value: unknown): value is GraphPoint {
  return !!value && typeof value === "object" && "x" in value && "y" in value
    && typeof value.x === "number" && Number.isFinite(value.x) && typeof value.y === "number" && Number.isFinite(value.y);
}

/** Measured DAG layout. Caller IDs and model order never become engine keys or policy. */
export const layoutDiagram: GraphLayoutFunction = (value, sizes, options): GraphLayout => {
  const role = options.hierarchyRole === undefined ? "reporting" : options.hierarchyRole;
  const nodeGap = options.nodeGap ?? 56, levelGap = options.levelGap ?? 64;
  if (![nodeGap, levelGap].every(n => Number.isFinite(n) && n >= 0)) throw new Error("Diagram layout gaps must be finite, nonnegative numbers.");
  const structural = value.edges.filter(edge => edge.role === role);
  const byId = new Map(value.nodes.map(node => [node.id, node]));
  if (byId.size !== value.nodes.length) throw new Error("Diagram layout needs unique node IDs.");
  const children = new Map<string, string[]>(), incoming = new Set<string>();
  for (const edge of structural) {
    if (!byId.has(edge.source) || !byId.has(edge.target)) throw new Error("Diagram layout received an unknown endpoint.");
    const list = children.get(edge.source) ?? [];
    if (!list.includes(edge.target)) list.push(edge.target);
    children.set(edge.source, list); incoming.add(edge.target);
  }
  const roots = value.nodes.filter(node => !incoming.has(node.id)).map(node => node.id);
  const ordered: string[] = [], seen = new Set<string>(), depths = new Map<string, number>();
  for (const start of [...roots, ...byId.keys()]) {
    const stack = [{ id: start, depth: 0 }];
    while (stack.length) {
      const { id, depth } = stack.pop()!;
      if (seen.has(id)) continue;
      seen.add(id); ordered.push(id); depths.set(id, depth);
      const next = children.get(id) ?? [];
      for (let i = next.length - 1; i >= 0; i--) stack.push({ id: next[i], depth: depth + 1 });
    }
  }
  const dimensions = new Map<string, GraphSize>();
  for (const id of ordered) {
    const size = Object.hasOwn(sizes, id) ? sizes[id] : { width: 224, height: 104 };
    if (!size || ![size.width, size.height].every(n => Number.isFinite(n) && n > 0)) throw new Error(`Diagram node ${id} needs positive, finite dimensions.`);
    dimensions.set(id, size);
  }
  if (options.align === "start") {
    const indent = options.nodeGap ?? 32, rowGap = options.levelGap ?? 24;
    let y = 24;
    const positions = Object.fromEntries(ordered.map(id => {
      const position = { x: 24 + depths.get(id)! * indent, y };
      y += dimensions.get(id)!.height + rowGap;
      return [id, position];
    }));
    const anchors: NonNullable<GraphLayout["anchors"]> = Object.fromEntries(ordered.map(id => [id, {
      input: { side: "left", offset: 0.5 },
      output: { side: "bottom", offset: Math.min(indent / 2, dimensions.get(id)!.width / 2) / dimensions.get(id)!.width },
    }]));
    const paths = Object.fromEntries(structural.map(edge => {
      const source = positions[edge.source], target = positions[edge.target];
      const start = { x: source.x + Math.min(indent / 2, dimensions.get(edge.source)!.width / 2), y: source.y + dimensions.get(edge.source)!.height };
      const end = { x: target.x, y: target.y + dimensions.get(edge.target)!.height / 2 };
      return [edge.id, [start, { x: start.x, y: end.y }, end]];
    }));
    return { positions, anchors, paths };
  }
  const graph = new Graph({ directed: true, multigraph: true });
  graph.setGraph({ rankdir: options.direction === "right" ? "LR" : "TB", nodesep: nodeGap, ranksep: levelGap, marginx: 24, marginy: 24 });
  graph.setDefaultEdgeLabel(() => ({}));
  for (const [id, size] of dimensions) graph.setNode(graphEngineId(id), { ...size });
  // Multiple named edges retain identity; they must never overwrite each other.
  for (const edge of structural) graph.setEdge(graphEngineId(edge.source), graphEngineId(edge.target), {}, graphEngineId(edge.id));
  // Crossing optimization can reverse explicit sibling order; retain input traversal order.
  layout(graph, { disableOptimalOrderHeuristic: true });
  const positions = Object.fromEntries(ordered.map(id => {
    const node = graph.node(graphEngineId(id)), size = dimensions.get(id)!;
    if (!node || !Number.isFinite(node.x) || !Number.isFinite(node.y)) throw new Error(`Diagram layout failed for ${id}.`);
    return [id, { x: node.x - size.width / 2, y: node.y - size.height / 2 }];
  }));
  const paths = Object.fromEntries(structural.map(edge => {
    const data = graph.edge({ v: graphEngineId(edge.source), w: graphEngineId(edge.target), name: graphEngineId(edge.id) });
    const points: unknown = data?.points;
    if (!Array.isArray(points) || !points.every(isPoint)) throw new Error(`Diagram routing failed for ${edge.id}.`);
    return [edge.id, points.map(point => ({ x: point.x, y: point.y }))];
  }));
  return { positions, paths };
};
