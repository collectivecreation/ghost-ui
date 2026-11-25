import { Field } from "@/components/ui/field";
import * as React from "react";
import { useVirtualizer, type Virtualizer } from "@tanstack/react-virtual";
import { Autocomplete } from "@/components/ui/autocomplete";
import { DemoFrame, VIRTUAL_OPTIONS } from "./autocomplete-shared";

type ListVirtualizer = Virtualizer<HTMLDivElement, Element>;

function VirtualizedOptions({ virtualizerRef }: { virtualizerRef: React.RefObject<ListVirtualizer | null> }) {
  const items = Autocomplete.useFilteredItems<string>();
  const viewportRef = React.useRef<HTMLDivElement>(null);
  const virtualizer = useVirtualizer({
    count: items.length,
    getScrollElement: () => viewportRef.current,
    estimateSize: () => 34,
    overscan: 5,
  });
  React.useImperativeHandle(virtualizerRef, () => virtualizer);
  const setViewport = React.useCallback((element: HTMLDivElement | null) => {
    viewportRef.current = element;
    if (element) virtualizer.measure();
  }, [virtualizer]);

  return (
    <div ref={setViewport} role="presentation" className="ui-autocomplete-window">
      <div role="presentation" className="ui-autocomplete-window-track" style={{ height: virtualizer.getTotalSize() }}>
        {virtualizer.getVirtualItems().map((row) => (
          <Autocomplete.Item
            key={row.key}
            index={row.index}
            value={items[row.index]}
            aria-setsize={items.length}
            aria-posinset={row.index + 1}
            className="ui-autocomplete-window-item"
            style={{ transform: `translateY(${row.start}px)`, height: row.size }}
          >
            {items[row.index]}
          </Autocomplete.Item>
        ))}
      </div>
    </div>
  );
}

export default function VirtualizedDemo() {
  const inputId = React.useId();
  const virtualizerRef = React.useRef<ListVirtualizer | null>(null);

  return (
    <DemoFrame>
      <Field.Label htmlFor={inputId}>Search saved searches</Field.Label>
      <Autocomplete.Root
        virtualized
        items={VIRTUAL_OPTIONS}
        openOnInputClick
        onItemHighlighted={(item, { reason, index }) => {
          if (item && reason === "keyboard") {
            virtualizerRef.current?.scrollToIndex(index, { align: "auto" });
          }
        }}
      >
        <Autocomplete.Input id={inputId} placeholder="Search 240 saved searches…" />
        <Autocomplete.Portal>
          <Autocomplete.Positioner>
            <Autocomplete.Popup aria-label="Virtualized saved searches" style={{ overflow: "hidden" }}>
              <Autocomplete.List><VirtualizedOptions virtualizerRef={virtualizerRef} /></Autocomplete.List>
              <Autocomplete.Empty>No saved searches match that query.</Autocomplete.Empty>
            </Autocomplete.Popup>
          </Autocomplete.Positioner>
        </Autocomplete.Portal>
      </Autocomplete.Root>
    </DemoFrame>
  );
}
