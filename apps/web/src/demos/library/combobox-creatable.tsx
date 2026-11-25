import { InputGroup } from "@/components/ui/input-group";
import { useMemo, useState } from "react";
import { ChevronDown, Plus } from "lucide-react";
import { Combobox } from "@/components/ui/combobox";
import { Field } from "@/components/ui/field";

export default function CreatableDemo() {
  const [labels, setLabels] = useState(["Bug", "Design", "Documentation"]);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const trimmed = query.trim();
  const canCreate = trimmed.length > 0 && !labels.some((label) => label.toLowerCase() === trimmed.toLowerCase());
  const items = useMemo(() => canCreate ? [...labels, trimmed] : labels, [labels, trimmed, canCreate]);

  return <div style={{ width: 360, maxWidth: "100%" }}><Field.Root>
    <Field.Label>Issue label</Field.Label>
    <Combobox.Root items={items} value={selected} onValueChange={(value) => {
      if (value && !labels.includes(value)) setLabels((current) => [...current, value]);
      setSelected(value);
      setQuery("");
    }} inputValue={query} onInputValueChange={setQuery}>
      <Combobox.InputGroup>
        <Combobox.Input placeholder="Search or create a label" />
        <InputGroup.Addon><Combobox.Trigger aria-label="Open labels"><ChevronDown size={14} aria-hidden="true" /></Combobox.Trigger></InputGroup.Addon>
      </Combobox.InputGroup>
      <Combobox.Portal><Combobox.Positioner><Combobox.Popup aria-label="Issue labels">
        <Combobox.Empty>No labels found.</Combobox.Empty>
        <Combobox.List>{(item: string) => <Combobox.Item key={item} value={item}>
          {canCreate && item === trimmed ? <><Plus size={14} aria-hidden="true" /> Create “{item}”</> : item}
          <Combobox.ItemIndicator />
        </Combobox.Item>}</Combobox.List>
      </Combobox.Popup></Combobox.Positioner></Combobox.Portal>
    </Combobox.Root>
    {selected && <p role="status" style={{ margin: 0 }}>Selected: {selected}</p>}
  </Field.Root></div>;
}
