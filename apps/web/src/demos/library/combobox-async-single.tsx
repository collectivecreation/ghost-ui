import { InputGroup } from "@/components/ui/input-group";
import { useMemo, useState } from "react";
import { ChevronDown, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import { Field } from "@/components/ui/field";
import { usePeopleSearch } from "./combobox-async-source";

export default function AsyncSingleDemo() {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const search = usePeopleSearch(query);
  const items = useMemo(() => selected && !search.results.includes(selected) ? [...search.results, selected] : search.results, [search.results, selected]);

  return <div style={{ width: 360, maxWidth: "100%" }}><Field.Root>
    <Field.Label>Assign reviewer</Field.Label>
    <Combobox.Root
      items={items}
      filteredItems={search.status === "ready" ? search.results : []}
      filter={null}
      value={selected}
      onValueChange={(value) => { setSelected(value); setQuery(""); }}
      onInputValueChange={(value, details) => { if (details.reason !== "item-press") setQuery(value); }}
    >
      <Combobox.InputGroup>
        <Combobox.Input placeholder="e.g. Alex" />
        <InputGroup.Addon><Combobox.Clear aria-label="Clear reviewer"><X size={14} aria-hidden="true" /></Combobox.Clear>
        <Combobox.Trigger aria-label="Open reviewers"><ChevronDown size={14} aria-hidden="true" /></Combobox.Trigger></InputGroup.Addon>
      </Combobox.InputGroup>
      <Combobox.Portal><Combobox.Positioner><Combobox.Popup aria-label="Reviewers" aria-busy={search.status === "loading" || undefined}>
        <Combobox.Status>
          {search.status === "idle" && "Type a name to search."}
          {search.status === "loading" && "Searching…"}
          {search.status === "error" && <>Search failed. <Button size="xs" variant="ghost" onClick={search.retry}>Retry</Button></>}
        </Combobox.Status>
        <Combobox.Empty>{search.status === "ready" ? "No reviewers found." : null}</Combobox.Empty>
        <Combobox.List>{(person: string) => <Combobox.Item key={person} value={person}>{person}<Combobox.ItemIndicator /></Combobox.Item>}</Combobox.List>
      </Combobox.Popup></Combobox.Positioner></Combobox.Portal>
    </Combobox.Root>
  </Field.Root></div>;
}
