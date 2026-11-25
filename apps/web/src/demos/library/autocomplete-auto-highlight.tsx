import { Field } from "@/components/ui/field";
import * as React from "react";
import { Autocomplete } from "@/components/ui/autocomplete";
import { DemoFrame } from "./autocomplete-shared";

export default function AutoHighlightDemo() {
  const inputId = React.useId(); const [highlighted, setHighlighted] = React.useState<string | undefined>();
  return <DemoFrame><Field.Label htmlFor={inputId}>Choose a destination</Field.Label><Autocomplete.Root items={["Amsterdam", "Berlin", "Copenhagen", "Lisbon", "Oslo"]} autoHighlight openOnInputClick onItemHighlighted={(item) => setHighlighted(item as string | undefined)}>
    <Autocomplete.Input id={inputId} placeholder="Type a city…" /><Autocomplete.Portal><Autocomplete.Positioner><Autocomplete.Popup aria-label="Destination suggestions"><Autocomplete.List>{(item: string) => <Autocomplete.Item key={item} value={item}>{item}</Autocomplete.Item>}</Autocomplete.List><Autocomplete.Empty>No destinations match that search.</Autocomplete.Empty></Autocomplete.Popup></Autocomplete.Positioner></Autocomplete.Portal>
  </Autocomplete.Root>{highlighted && <p className="ui-sr-only" role="status">Highlighted: {highlighted}</p>}</DemoFrame>;
}
