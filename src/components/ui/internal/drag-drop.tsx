"use client";

import * as React from "react";
import { useDrag, useDrop, type DragResult } from "@react-aria/dnd";

type DragDropContextValue = {
  transportType: string;
  instanceId: string;
  activeId: string | null;
  setActiveId: React.Dispatch<React.SetStateAction<string | null>>;
  sources: React.MutableRefObject<Map<string, boolean>>;
  targets: React.MutableRefObject<Map<string, boolean>>;
  canDrop: (sourceId: string, targetId: string) => boolean;
  onDrop: (sourceId: string, targetId: string) => void;
};

const DragDropContext = React.createContext<DragDropContextValue | null>(null);

export interface DragDropProviderProps {
  children: React.ReactNode;
  canDrop: (sourceId: string, targetId: string) => boolean;
  onDrop: (sourceId: string, targetId: string) => void;
}

export function DragDropProvider({
  children,
  canDrop,
  onDrop,
}: DragDropProviderProps) {
  const instanceId = React.useId();
  const transportType = React.useMemo(
    () =>
      `application/x-ui-dnd-${instanceId.replace(/[^a-zA-Z0-9]/g, "").toLowerCase()}`,
    [instanceId],
  );
  const [activeId, setActiveId] = React.useState<string | null>(null);
  const sources = React.useRef(new Map<string, boolean>());
  const targets = React.useRef(new Map<string, boolean>());
  const latest = React.useRef({ canDrop, onDrop });
  latest.current = { canDrop, onDrop };

  const value = React.useMemo<DragDropContextValue>(
    () => ({
      transportType,
      instanceId,
      activeId,
      setActiveId,
      sources,
      targets,
      canDrop: (sourceId, targetId) =>
        latest.current.canDrop(sourceId, targetId),
      onDrop: (sourceId, targetId) => latest.current.onDrop(sourceId, targetId),
    }),
    [transportType, instanceId, activeId],
  );

  return (
    <DragDropContext.Provider value={value}>
      {children}
    </DragDropContext.Provider>
  );
}

function useDragDropContext() {
  const context = React.useContext(DragDropContext);
  if (!context)
    throw new Error(
      "Drag sources and targets must be inside a DragDropProvider.",
    );
  return context;
}

export function useDragDropState() {
  const { activeId } = useDragDropContext();
  return { activeId };
}

export interface DragSourceOptions {
  id: string;
  disabled?: boolean;
}

export function useDragSource({
  id,
  disabled = false,
}: DragSourceOptions): Pick<DragResult, "dragProps" | "isDragging"> {
  const context = useDragDropContext();
  const enterPressed = React.useRef(false);
  React.useLayoutEffect(() => {
    context.sources.current.set(id, disabled);
    return () => {
      context.sources.current.delete(id);
      context.setActiveId((active) => (active === id ? null : active));
    };
  }, [context.sources, context.setActiveId, id, disabled]);

  const result = useDrag({
    isDisabled: disabled,
    getItems: () => [
      {
        [context.transportType]: JSON.stringify({
          instanceId: context.instanceId,
          sourceId: id,
        }),
      },
    ],
    onDragStart: () => context.setActiveId(id),
    onDragEnd: () => context.setActiveId(null),
    getAllowedDropOperations: () => ["move"],
  });
  return {
    dragProps: {
      ...result.dragProps,
      onKeyDownCapture(event) {
        if (event.key === "Enter" && event.target === event.currentTarget) enterPressed.current = true;
        result.dragProps.onKeyDownCapture?.(event);
      },
      onKeyUpCapture(event) {
        // Adding an option can move focus here before the editor's Enter is released.
        if (event.key === "Enter") {
          const pressedHere = enterPressed.current;
          enterPressed.current = false;
          if (!pressedHere) return;
        }
        result.dragProps.onKeyUpCapture?.(event);
      },
      onBlur(event) {
        enterPressed.current = false;
        result.dragProps.onBlur?.(event);
      },
    },
    isDragging: result.isDragging,
  };
}

export interface DropTargetOptions {
  id: string;
  disabled?: boolean;
  ref: React.RefObject<HTMLElement | null>;
}

export function useDropTarget({
  id,
  disabled = false,
  ref,
}: DropTargetOptions) {
  const context = useDragDropContext();
  React.useLayoutEffect(() => {
    context.targets.current.set(id, disabled);
    return () => {
      context.targets.current.delete(id);
    };
  }, [context.targets, id, disabled]);

  const getDropOperation: NonNullable<Parameters<typeof useDrop>[0]["getDropOperation"]> = (types) => {
    const sourceId = context.activeId;
    if (
      !types.has(context.transportType) ||
      !sourceId ||
      context.sources.current.get(sourceId) !== false ||
      context.targets.current.get(id) !== false
    )
      return "cancel";
    return context.canDrop(sourceId, id) ? "move" : "cancel";
  };
  const result = useDrop({
    ref,
    isDisabled: disabled,
    getDropOperation,
    getDropOperationForPoint: getDropOperation,
    onDrop: async (event) => {
      const item = event.items.find(
        (candidate) =>
          candidate.kind === "text" &&
          candidate.types.has(context.transportType),
      );
      if (!item || item.kind !== "text") return;
      let payload: { instanceId?: string; sourceId?: string };
      try {
        payload = JSON.parse(
          await item.getText(context.transportType),
        ) as typeof payload;
      } catch {
        return;
      }
      const sourceId = payload.sourceId;
      if (
        payload.instanceId !== context.instanceId ||
        !sourceId ||
        sourceId !== context.activeId
      )
        return;
      if (
        context.sources.current.get(sourceId) !== false ||
        context.targets.current.get(id) !== false
      )
        return;
      if (!context.canDrop(sourceId, id)) return;
      context.onDrop(sourceId, id);
      context.setActiveId(null);
    },
  });
  return { dropProps: result.dropProps, isDropTarget: result.isDropTarget };
}
