import type { GraphLayoutFunction } from "../../../../../src/components/ui/graph-types";

export function createOutlineLayout({ indent = 32, rowGap = 16, trunkInset = 12 }: { indent?: number; rowGap?: number; trunkInset?: number } = {}): GraphLayoutFunction {
  if (!Number.isFinite(indent) || indent <= 0 || !Number.isFinite(rowGap) || rowGap < 0 || !Number.isFinite(trunkInset) || trunkInset <= 0)
    throw new Error("Outline indent and trunk inset must be positive; row gap must be nonnegative.");
  return (value, sizes, options) => {
    if (options.direction === "right") throw new Error("Outline layout supports down direction only.");
    const nodes = new Map(value.nodes.map(node => [node.id, node]));
    if (nodes.size !== value.nodes.length) throw new Error("Outline layout needs unique node IDs.");
    const edgeIds = new Set<string>(), children = new Map<string, string[]>(), parent = new Map<string, string>();
    for (const edge of value.edges) {
      if (edgeIds.has(edge.id)) throw new Error(`Outline layout needs unique edge IDs: ${edge.id}`);
      edgeIds.add(edge.id);
      if (!nodes.has(edge.source) || !nodes.has(edge.target)) throw new Error(`Outline layout received an unknown endpoint: ${edge.id}`);
      if (edge.role !== (options.hierarchyRole ?? "reporting")) continue;
      if (parent.has(edge.target)) throw new Error(`Outline layout is a forest; ${edge.target} has more than one parent.`);
      parent.set(edge.target, edge.source);
      children.set(edge.source, [...(children.get(edge.source) ?? []), edge.target]);
    }
    const roots = value.nodes.filter(node => !parent.has(node.id)).map(node => node.id);
    const positions: Record<string, { x: number; y: number }> = Object.create(null);
    const anchors: Record<string, { input: { side: "top"; offset: number }; output: { side: "bottom"; offset: number } }> = Object.create(null);
    const paths: Record<string, { x: number; y: number }[]> = Object.create(null);
    let y = 24;
    const visiting = new Set<string>(), visited = new Set<string>();
    const walk = (id: string, depth: number) => {
      if (visiting.has(id)) throw new Error("Outline layout does not support cycles.");
      if (visited.has(id)) throw new Error(`Outline layout cannot place ${id} more than once.`);
      visiting.add(id);
      const size = Object.hasOwn(sizes, id) ? sizes[id] : undefined;
      if (!size || ![size.width, size.height].every(number => Number.isFinite(number) && number > 0) || trunkInset >= size.width)
        throw new Error(`Outline node ${id} needs positive finite dimensions wider than its trunk inset.`);
      positions[id] = { x: 24 + depth * indent, y };
      anchors[id] = { input: { side: "top", offset: 0.5 }, output: { side: "bottom", offset: 0.5 } };
      const source = { x: positions[id].x + size.width / 2, y: y + size.height };
      y += size.height + rowGap;
      for (const child of children.get(id) ?? []) {
        const before = y;
        walk(child, depth + 1);
        const childSize = sizes[child];
        const target = { x: positions[child].x + childSize.width / 2, y: positions[child].y };
        const trunkX = positions[id].x + trunkInset;
        const edge = value.edges.find(item => item.source === id && item.target === child && item.role === (options.hierarchyRole ?? "reporting"))!;
        paths[edge.id] = [source, { x: trunkX, y: source.y }, { x: trunkX, y: target.y }, target];
        if (y === before) throw new Error("Outline traversal failed to advance.");
      }
      visiting.delete(id); visited.add(id);
    };
    for (const root of roots) walk(root, 0);
    if (visited.size !== value.nodes.length) throw new Error("Outline layout does not support cycles or disconnected cyclic components.");
    return { positions, anchors, paths };
  };
}
