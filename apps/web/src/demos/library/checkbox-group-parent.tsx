import { useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { CheckboxGroup } from "@/components/ui/checkbox-group";

const apples = [
  { value: "fuji", label: "Fuji", disabled: false },
  { value: "gala", label: "Gala", disabled: false },
  { value: "granny-smith", label: "Granny Smith", disabled: true },
];
const selectableApples = apples.filter((apple) => !apple.disabled);

export default function ParentCheckboxDemo() {
  const [selected, setSelected] = useState<string[]>(["fuji"]);
  return (
    <div style={{ width: 260, maxWidth: "100%" }}>
      <CheckboxGroup aria-label="Apples" value={selected} onValueChange={setSelected} allValues={selectableApples.map((apple) => apple.value)}>
        <CheckboxGroup.Rows inset={0}>
          <Checkbox.Row>
            <Checkbox.Root
              aria-label="Apples"
              parent
            >
              <Checkbox.Indicator />
            </Checkbox.Root>
            <span aria-hidden="true">Apples</span>
          </Checkbox.Row>
          {apples.map((apple) => <Checkbox.Row key={apple.value} style={{ paddingInlineStart: "var(--space-6)" }}>
            <Checkbox.Root aria-label={apple.label} value={apple.value} disabled={apple.disabled}><Checkbox.Indicator /></Checkbox.Root>
            <span aria-hidden="true">{apple.label}</span>
          </Checkbox.Row>)}
        </CheckboxGroup.Rows>
      </CheckboxGroup>
    </div>
  );
}
