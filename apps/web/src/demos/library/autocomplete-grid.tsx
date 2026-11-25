import { Field } from "@/components/ui/field";
import * as React from "react";
import { Autocomplete } from "@/components/ui/autocomplete";
import { DemoFrame, GRID_OPTIONS } from "./autocomplete-shared";

export default function GridLayoutDemo() {
  const inputId = React.useId(); const [query, setQuery] = React.useState("");
  const filtered = React.useMemo(() => GRID_OPTIONS.filter((item) => item.toLowerCase().includes(query.toLowerCase())), [query]);
  const rows = React.useMemo(() => { const result: string[][] = []; for (let index = 0; index < filtered.length; index += 3) result.push(filtered.slice(index, index + 3)); return result; }, [filtered]);
  return <DemoFrame><Field.Label htmlFor={inputId}>Browse teams</Field.Label><Autocomplete.Root items={GRID_OPTIONS} filteredItems={filtered} value={query} onValueChange={setQuery} grid openOnInputClick>
    <Autocomplete.Input id={inputId} placeholder="Filter teams…" /><Autocomplete.Portal><Autocomplete.Positioner><Autocomplete.Popup aria-label="Teams grid"><Autocomplete.List>{rows.map((row, rowIndex) => <Autocomplete.Row key={rowIndex}>{row.map((item) => <Autocomplete.Item key={item} value={item}>{item}</Autocomplete.Item>)}</Autocomplete.Row>)}</Autocomplete.List><Autocomplete.Empty>No teams match that search.</Autocomplete.Empty></Autocomplete.Popup></Autocomplete.Positioner></Autocomplete.Portal>
  </Autocomplete.Root></DemoFrame>;
}
