import { InputGroup } from "@/components/ui/input-group";
import * as React from "react";
import { ChevronDown } from "lucide-react";
import { useVirtualizer, type Virtualizer } from "@tanstack/react-virtual";
import { Combobox } from "@/components/ui/combobox";
import { Field } from "@/components/ui/field";

const projects = Array.from({ length: 240 }, (_, index) => `Project ${String(index + 1).padStart(3, "0")}`);
type ListVirtualizer = Virtualizer<HTMLDivElement, Element>;

function ProjectOptions({ virtualizerRef }: { virtualizerRef: React.RefObject<ListVirtualizer | null> }) {
  const items = Combobox.useFilteredItems<string>();
  const viewportRef = React.useRef<HTMLDivElement>(null);
  const virtualizer = useVirtualizer({ count: items.length, getScrollElement: () => viewportRef.current, estimateSize: () => 34, overscan: 5 });
  React.useImperativeHandle(virtualizerRef, () => virtualizer);
  const setViewport = React.useCallback((element: HTMLDivElement | null) => {
    viewportRef.current = element;
    if (element) virtualizer.measure();
  }, [virtualizer]);
  return <div ref={setViewport} role="presentation" className="ui-combobox-window">
    <div role="presentation" className="ui-combobox-window-track" style={{ height: virtualizer.getTotalSize() }}>
      {virtualizer.getVirtualItems().map((row) => <Combobox.Item
        key={row.key}
        index={row.index}
        value={items[row.index]}
        aria-setsize={items.length}
        aria-posinset={row.index + 1}
        className="ui-combobox-window-item"
        style={{ transform: `translateY(${row.start}px)`, height: row.size }}
      >{items[row.index]}<Combobox.ItemIndicator /></Combobox.Item>)}
    </div>
  </div>;
}

export default function VirtualizedDemo() {
  const virtualizerRef = React.useRef<ListVirtualizer | null>(null);
  return <div style={{ width: 360, maxWidth: "100%" }}><Field.Root>
    <Field.Label>Project</Field.Label>
    <Combobox.Root
      items={projects}
      virtualized
      onItemHighlighted={(item, { reason, index }) => {
        const virtualizer = virtualizerRef.current;
        if (!item || !virtualizer) return;
        if (reason === "none" || reason === "keyboard") {
          queueMicrotask(() => {
            virtualizer.scrollToIndex(index, { align: "auto" });
            setTimeout(() => virtualizer.scrollElement?.dispatchEvent(new Event("scroll")), 0);
          });
        }
      }}
    >
      <Combobox.InputGroup>
        <Combobox.Input placeholder="Find a project" />
        <InputGroup.Addon><Combobox.Trigger aria-label="Open projects"><ChevronDown size={14} aria-hidden="true" /></Combobox.Trigger></InputGroup.Addon>
      </Combobox.InputGroup>
      <Combobox.Portal><Combobox.Positioner><Combobox.Popup aria-label="Projects">
        <Combobox.Empty>No projects found.</Combobox.Empty>
        <Combobox.List><ProjectOptions virtualizerRef={virtualizerRef} /></Combobox.List>
      </Combobox.Popup></Combobox.Positioner></Combobox.Portal>
    </Combobox.Root>
  </Field.Root></div>;
}
