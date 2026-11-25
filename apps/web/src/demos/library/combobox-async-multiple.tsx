import { useMemo, useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import { Field } from "@/components/ui/field";
import { usePeopleSearch } from "./combobox-async-source";

export default function AsyncMultipleDemo() {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const search = usePeopleSearch(query);
  const items = useMemo(() => [...new Set([...search.results, ...selected])], [search.results, selected]);

  return <div style={{ width: 360, maxWidth: "100%" }}><Field.Root>
    <Field.Label>Add reviewers</Field.Label>
    <Combobox.Root
      items={items}
      filteredItems={search.status === "ready" ? search.results : []}
      filter={null}
      multiple
      value={selected}
      onValueChange={setSelected}
      onInputValueChange={(value, details) => { if (!details.isItemPress) setQuery(value); }}
      onOpenChange={(open, details) => { if (!open && details.reason === "item-press") details.cancel(); }}
    >
      <Combobox.InputGroup>
        <Combobox.Value>{(people: string[]) => <Combobox.Chips aria-label={people.length ? "Selected reviewers" : undefined}>
          {people.map((person) => <Combobox.Chip key={person} aria-label={person} aria-description="Press Backspace or Delete to remove">
            {person}<Combobox.ChipRemove aria-label={`Remove ${person}`}><X size={14} aria-hidden="true" /></Combobox.ChipRemove>
          </Combobox.Chip>)}
          <Combobox.Input placeholder={people.length ? "" : "e.g. Alex"} />
        </Combobox.Chips>}</Combobox.Value>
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
