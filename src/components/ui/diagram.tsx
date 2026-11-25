"use client";

import * as React from "react";
import { GraphSurface } from "./graph-surface-internal";
import { NodeCard } from "./node-card";
import { layoutDiagram } from "./diagram-layout";
import type { GraphLayoutFunction } from "./graph-types";
import type { GraphSurfaceProps } from "./graph-surface-internal";

export { layoutDiagram, NodeCard };
export { getGraphConnectorPath } from "./graph-connectors";
export type { GraphConnector, GraphConnectorOptions, GraphConnectorPath } from "./graph-connectors";
export * from "./graph-types";
export {
  assertGraphValue,
  getGraphChangeError,
  applyGraphChange,
  getGraphProjection,
  getGraphDescendants,
  applyGraphPositions,
} from "./graph-model";

export type DiagramProps<N = unknown, E = unknown> = Omit<React.HTMLAttributes<HTMLDivElement>, "onChange"> &
  Omit<
    GraphSurfaceProps<N, E>,
    "mode" | "nativeProps" | "rootRef" | "positions" | "defaultPositions" | "acyclicRoles"
  > & {
    align?: "center" | "start";
    fit?: "width" | "none";
    collapsible?: boolean;
    layout?: GraphLayoutFunction<N, E>;
  };

function DiagramInner<N, E>(props: DiagramProps<N, E>, ref: React.ForwardedRef<HTMLDivElement>) {
  const {
    value,
    editable,
    onChange,
    getChangePermission,
    renderNode,
    nodeWidth,
    createNode,
    createEdge,
    nodeTemplates,
    relationshipTypes,
    connectionRole,
    selectedNodeId,
    onSelectedNodeIdChange,
    onEditNode,
    renderNodeFooter,
    hierarchyRole,
    collapsedIds,
    defaultCollapsedIds,
    onCollapsedIdsChange,
    search,
    onSearchChange,
    direction,
    layout,
    nodeGap,
    levelGap,
    viewport,
    connector,
    align,
    fit,
    collapsible,
    routes,
    children: _children,
    ...nativeProps
  } = props;
  return (
    <GraphSurface
      value={value}
      editable={editable}
      onChange={onChange}
      getChangePermission={getChangePermission}
      renderNode={renderNode}
      nodeWidth={nodeWidth}
      createNode={createNode}
      createEdge={createEdge}
      nodeTemplates={nodeTemplates}
      relationshipTypes={relationshipTypes}
      connectionRole={connectionRole}
      selectedNodeId={selectedNodeId}
      onSelectedNodeIdChange={onSelectedNodeIdChange}
      onEditNode={onEditNode}
      renderNodeFooter={renderNodeFooter}
      hierarchyRole={hierarchyRole}
      collapsedIds={collapsedIds}
      defaultCollapsedIds={defaultCollapsedIds}
      onCollapsedIdsChange={onCollapsedIdsChange}
      search={search}
      onSearchChange={onSearchChange}
      direction={direction}
      layout={layout ?? layoutDiagram}
      nodeGap={nodeGap}
      levelGap={levelGap}
      mode="diagram"
      viewport={viewport}
      connector={connector}
      align={align}
      fit={fit}
      collapsible={collapsible}
      routes={routes}
      nativeProps={nativeProps}
      rootRef={ref}
    />
  );
}

export const Diagram = React.forwardRef(DiagramInner) as <N = unknown, E = unknown>(
  props: DiagramProps<N, E> & React.RefAttributes<HTMLDivElement>,
) => React.ReactElement;
export default Diagram;
