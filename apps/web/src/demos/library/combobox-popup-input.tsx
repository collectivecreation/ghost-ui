import { useId } from "react";
import { ChevronDown, Search } from "lucide-react";
import { Combobox } from "@/components/ui/combobox";
import { InputGroup } from "@/components/ui/input-group";
import { Field } from "@/components/ui/field";

const countries = ["Australia", "Canada", "Indonesia", "Japan", "United Kingdom", "United States"];

export default function InputInsidePopupDemo() {
  const labelId = useId();
  return <div style={{ width: 360, maxWidth: "100%" }}>
    <Field.Root>
      <Field.Label id={labelId}>Country</Field.Label>
      <Combobox.Root items={countries}>
        <Combobox.SelectTrigger aria-labelledby={labelId}>
          <Combobox.Value placeholder="Select country" />
          <ChevronDown size={14} aria-hidden="true" />
        </Combobox.SelectTrigger>
        <Combobox.Portal><Combobox.Positioner align="start"><Combobox.Popup aria-label="Select country">
          <Combobox.InputGroup>
            <InputGroup.Addon><Search aria-hidden="true" /></InputGroup.Addon>
            <Combobox.Input aria-label="Search countries" placeholder="e.g. Indonesia" />
          </Combobox.InputGroup>
          <Combobox.Empty>No countries found.</Combobox.Empty>
          <Combobox.List>{(country: string) => <Combobox.Item key={country} value={country}>{country}<Combobox.ItemIndicator /></Combobox.Item>}</Combobox.List>
        </Combobox.Popup></Combobox.Positioner></Combobox.Portal>
      </Combobox.Root>
    </Field.Root>
  </div>;
}
