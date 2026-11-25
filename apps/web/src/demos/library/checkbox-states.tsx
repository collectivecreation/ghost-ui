import { Checkbox } from "@/components/ui/checkbox";

export default function CheckboxStates() {
  return (
    <div style={{ display: "grid", gap: 10, minWidth: 0 }}>
      <Checkbox.Row>
        <Checkbox.Root>
          <Checkbox.Indicator />
        </Checkbox.Root>
        Unchecked
      </Checkbox.Row>
      <Checkbox.Row>
        <Checkbox.Root defaultChecked>
          <Checkbox.Indicator />
        </Checkbox.Root>
        Checked
      </Checkbox.Row>
      <Checkbox.Row>
        <Checkbox.Root indeterminate>
          <Checkbox.Indicator />
        </Checkbox.Root>
        Mixed
      </Checkbox.Row>
    </div>
  );
}

export function DisabledExample() {
  return (
    <Checkbox.Row>
      <Checkbox.Root defaultChecked disabled>
        <Checkbox.Indicator />
      </Checkbox.Root>
      Saved preference
    </Checkbox.Row>
  );
}
