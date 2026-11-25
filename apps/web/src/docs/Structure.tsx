import { TreeView, type TreeViewItem } from "../../../../src/components/ui/tree-view";
import { Snippet } from "../../../../src/components/ui/snippet";

export interface StructureProps { value?: string; items?: TreeViewItem[]; label?: string; }

/** Parse historical text outlines. New pages pass actual public component parts. */
export function structureItems(value: string): TreeViewItem[] {
  const roots: TreeViewItem[] = [];
  const stack: { depth: number; item: TreeViewItem }[] = [];
  for (const [index, line] of value.split("\n").entries()) {
    const prefix = line.match(/^[\s│├└─]*/)?.[0] ?? "";
    const label = line.slice(prefix.length).trim();
    if (!label) continue;
    const depth = prefix.length;
    const item: TreeViewItem = { id: `part-${index}`, label, code: true };
    while (stack.length && stack[stack.length - 1].depth >= depth) stack.pop();
    const parent = stack[stack.length - 1]?.item;
    if (parent) (parent.children ??= []).push(item); else roots.push(item);
    stack.push({ depth, item });
  }
  return roots;
}

export function Structure({ value = "", items, label = "Structure" }: StructureProps) {
  const tree = items ?? structureItems(typeof value === "string" ? value : "");
  const expanded: string[] = [];
  function visit(nodes: TreeViewItem[]) { for (const node of nodes) { if (node.children?.length) { expanded.push(node.id); visit(node.children); } } }
  visit(tree);
  return <div className="web-structure not-typeset"><Snippet value="" variant="basic" className="web-structure-snippet"><TreeView className="web-structure-tree" items={tree} variant="code" defaultExpandedIds={expanded} aria-label={label} emptyLabel="No structure to display." /></Snippet></div>;
}
