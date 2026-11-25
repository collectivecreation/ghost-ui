import { InputGroup } from "@/components/ui/input-group";
import { ChevronDown } from "lucide-react";
import { Combobox } from "@/components/ui/combobox";
import { Field } from "@/components/ui/field";
import { Separator } from "@/components/ui/separator";

const produce = [
  { value: "Fruits", items: ["Apple", "Banana", "Mango", "Orange"] },
  { value: "Vegetables", items: ["Carrot", "Lettuce", "Spinach"] },
];

export default function GroupedDemo() {
  return <div style={{ width: 360, maxWidth: "100%" }}><Field.Root>
    <Field.Label>Select produce</Field.Label>
    <Combobox.Root items={produce}>
      <Combobox.InputGroup>
        <Combobox.Input placeholder="e.g. Mango" />
        <InputGroup.Addon><Combobox.Trigger aria-label="Open produce list"><ChevronDown size={14} aria-hidden="true" /></Combobox.Trigger></InputGroup.Addon>
      </Combobox.InputGroup>
      <Combobox.Portal><Combobox.Positioner><Combobox.Popup aria-label="Produce">
        <Combobox.Empty>No produce found.</Combobox.Empty>
        <Combobox.List>{(group: { value: string; items: string[] }, index: number) => <Combobox.Group key={group.value} items={group.items}>
          {index > 0 && <Combobox.Separator render={<Separator />} />}
          <Combobox.GroupLabel>{group.value}</Combobox.GroupLabel>
          <Combobox.Collection>{(item: string) => <Combobox.Item key={item} value={item}>{item}<Combobox.ItemIndicator /></Combobox.Item>}</Combobox.Collection>
        </Combobox.Group>}</Combobox.List>
      </Combobox.Popup></Combobox.Positioner></Combobox.Portal>
    </Combobox.Root>
  </Field.Root></div>;
}
