import { Field } from "@/components/ui/field";
import * as React from "react";
import { Autocomplete } from "@/components/ui/autocomplete";
import { DemoFrame } from "./autocomplete-shared";

function fuzzyMatch(item: unknown, query: string) {
  const candidate = String(item).toLowerCase(); let queryIndex = 0;
  for (const character of candidate) if (character === query.toLowerCase()[queryIndex]) queryIndex += 1;
  return queryIndex === query.length;
}

export default function FuzzyMatchingDemo() {
  const inputId = React.useId();
  return <DemoFrame><Field.Label htmlFor={inputId}>Find a teammate</Field.Label><Autocomplete.Root items={["Alex Chen", "Jordan Lee", "Maya Patel", "Morgan Reyes", "Priya Shah"]} filter={fuzzyMatch} openOnInputClick>
    <Autocomplete.Input id={inputId} placeholder="Try “mp” for Maya Patel…" /><Autocomplete.Portal><Autocomplete.Positioner><Autocomplete.Popup aria-label="Fuzzy teammate suggestions"><Autocomplete.List>{(item: string) => <Autocomplete.Item key={item} value={item}>{item}</Autocomplete.Item>}</Autocomplete.List><Autocomplete.Empty>No teammates match that pattern.</Autocomplete.Empty></Autocomplete.Popup></Autocomplete.Positioner></Autocomplete.Portal>
  </Autocomplete.Root></DemoFrame>;
}
