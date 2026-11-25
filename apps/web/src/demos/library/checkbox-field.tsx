import { useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";

export default function CheckboxField() {
  return (
    <Field.Root>
      <Checkbox.Row>
        <Checkbox.Root>
          <Checkbox.Indicator />
        </Checkbox.Root>
        <span className="ui-checkbox-field-copy">
          <Field.Label nativeLabel={false} render={<span />}>Send weekly updates</Field.Label>
          <Field.Description render={<span />}>Receive the Monday summary by email.</Field.Description>
        </span>
      </Checkbox.Row>
    </Field.Root>
  );
}

export function InvalidCheckboxDemo() {
  const [checked, setChecked] = useState(false);
  return <Field.Root invalid={!checked}>
    <Checkbox.Row>
      <Checkbox.Root checked={checked} onCheckedChange={setChecked} aria-invalid={!checked}><Checkbox.Indicator /></Checkbox.Root>
      <span className="ui-checkbox-field-copy">
        <Field.Label nativeLabel={false} render={<span />}>I have permission to share this file</Field.Label>
        {!checked && <Field.Error match render={<span />}>Confirm permission before sharing.</Field.Error>}
      </span>
    </Checkbox.Row>
  </Field.Root>;
}
