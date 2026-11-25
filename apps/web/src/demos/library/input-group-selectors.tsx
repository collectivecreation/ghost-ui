import { InputGroup } from "@/components/ui/input-group";
import { Select } from "@/components/ui/select";

function Choice({ label, items, control = false }: { label: string; items: string[]; control?: boolean }) {
  return <Select.Root defaultValue={items[0]} items={items.map(value => ({ value, label:value }))}>
    <Select.Trigger variant="ghost" aria-label={label} className={control ? "ui-text-input-group-control" : undefined}><Select.Value /><Select.Icon /></Select.Trigger>
    <Select.Portal><Select.Positioner><Select.Popup>{items.map(item => <Select.Item key={item} value={item}><Select.ItemText>{item}</Select.ItemText><Select.ItemIndicator /></Select.Item>)}</Select.Popup></Select.Positioner></Select.Portal>
  </Select.Root>;
}

export default function SelectorInputGroupDemo() {
  return <div style={{ display: "grid", gap: 12, width: 320, maxWidth: "100%" }}>
    <InputGroup.Root variant="subtle">
      <InputGroup.Addon><Choice label="Currency" items={["USD", "EUR", "IDR"]} /></InputGroup.Addon>
      <InputGroup.Control aria-label="Amount" inputMode="decimal" defaultValue="100" />
      <InputGroup.Addon>per month</InputGroup.Addon>
    </InputGroup.Root>
    <InputGroup.Root variant="subtle" role="group" aria-label="On the days">
      <InputGroup.Addon><Choice label="Ordinal" items={["First", "Second", "Third", "Fourth", "Fifth", "Next to last", "Last"]} /></InputGroup.Addon>
      <Choice control label="Weekday" items={["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]} />
    </InputGroup.Root>
  </div>;
}
