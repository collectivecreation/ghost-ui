import { Field } from "@/components/ui/field";
import * as React from "react";
import { Autocomplete } from "@/components/ui/autocomplete";
import { DemoFrame, VIRTUAL_OPTIONS } from "./autocomplete-shared";

const MemoizedItem = React.memo(function MemoizedItem({ item }: { item: string }) { return <Autocomplete.Item value={item}>{item}</Autocomplete.Item>; });

export default function MemoizedItemsDemo() {
  const inputId = React.useId(); const [query, setQuery] = React.useState("");
  const filtered = React.useMemo(() => VIRTUAL_OPTIONS.filter((item) => item.toLowerCase().includes(query.toLowerCase())).slice(0, 1000), [query]);
  return <DemoFrame><Field.Label htmlFor={inputId}>Search memoized items</Field.Label><Autocomplete.Root items={VIRTUAL_OPTIONS} filteredItems={filtered} value={query} onValueChange={setQuery} openOnInputClick>
    <Autocomplete.Input id={inputId} placeholder="Search a large list…" /><Autocomplete.Portal><Autocomplete.Positioner><Autocomplete.Popup aria-label="Memoized saved searches"><Autocomplete.List>{(item: string) => <MemoizedItem key={item} item={item} />}</Autocomplete.List><Autocomplete.Empty>No saved searches match that query.</Autocomplete.Empty></Autocomplete.Popup></Autocomplete.Positioner></Autocomplete.Portal>
  </Autocomplete.Root></DemoFrame>;
}
