import { InputGroup } from "@/components/ui/input-group";
import * as React from "react";
import { X } from "lucide-react";
import { Autocomplete } from "@/components/ui/autocomplete";
import { Field } from "@/components/ui/field";

const TAGS = ["feature", "fix", "bug", "docs", "internal", "mobile", "component: accordion", "component: avatar", "component: button", "component: dialog"];

export default function Demo() {
  const inputId = React.useId();
  const [value, setValue] = React.useState("");

  return (
    <Field.Root fullWidth style={{ width: 360, maxWidth: "100%" }}>
      <Field.Label htmlFor={inputId}>Search tags</Field.Label>
      <Autocomplete.Root items={TAGS} value={value} onValueChange={setValue} openOnInputClick>
        <Autocomplete.InputGroup>
          <Autocomplete.Input id={inputId} placeholder="e.g. feature" />
          <InputGroup.Addon><Autocomplete.Clear aria-label="Clear search">
            <X size={14} aria-hidden="true" />
          </Autocomplete.Clear></InputGroup.Addon>
        </Autocomplete.InputGroup>
        <Autocomplete.Portal>
          <Autocomplete.Positioner>
            <Autocomplete.Popup aria-label="Search tags">
              <Autocomplete.List>
                {(item: string) => <Autocomplete.Item key={item} value={item}>{item}</Autocomplete.Item>}
              </Autocomplete.List>
              <Autocomplete.Empty>No tags found.</Autocomplete.Empty>
            </Autocomplete.Popup>
          </Autocomplete.Positioner>
        </Autocomplete.Portal>
      </Autocomplete.Root>
    </Field.Root>
  );
}
