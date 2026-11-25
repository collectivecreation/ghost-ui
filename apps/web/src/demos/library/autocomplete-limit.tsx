import { Field } from "@/components/ui/field";
import * as React from "react";
import { Autocomplete } from "@/components/ui/autocomplete";
import { DemoFrame, PLAIN_OPTIONS } from "./autocomplete-shared";

export default function LimitResultsDemo() {
  const inputId = React.useId();
  return <DemoFrame><Field.Label htmlFor={inputId}>Search all fruits</Field.Label><Autocomplete.Root items={PLAIN_OPTIONS} limit={5} openOnInputClick>
    <Autocomplete.Input id={inputId} placeholder="Refine to see more…" /><Autocomplete.Portal><Autocomplete.Positioner><Autocomplete.Popup aria-label="Limited fruit suggestions"><Autocomplete.Status>First 5 results. Type to narrow.</Autocomplete.Status><Autocomplete.List>{(item: string) => <Autocomplete.Item key={item} value={item}>{item}</Autocomplete.Item>}</Autocomplete.List><Autocomplete.Empty>No fruits match that search.</Autocomplete.Empty></Autocomplete.Popup></Autocomplete.Positioner></Autocomplete.Portal>
  </Autocomplete.Root></DemoFrame>;
}
