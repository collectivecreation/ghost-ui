import { InputGroup } from "@/components/ui/input-group";
import { useState } from "react";
import { Check, ChevronDown, X } from "lucide-react";
import { Combobox } from "@/components/ui/combobox";
import { Field } from "@/components/ui/field";

const FRUITS = ["Apple", "Banana", "Orange", "Pineapple", "Grape", "Mango", "Strawberry", "Blueberry"];
const UNAVAILABLE_FRUIT = "Kiwi (out of season)";

type FruitPickerProps = { disabled?: boolean; noMatches?: boolean };

function FruitPicker({ disabled = false, noMatches = false }: FruitPickerProps) {
  const [fruit, setFruit] = useState<string | null>(disabled ? "Apple" : null);
  const [inputValue, setInputValue] = useState<string | undefined>(noMatches ? "Papaya" : undefined);

  return (
    <div style={{ minWidth: 0, width: 360, maxWidth: "100%" }}>
      <Field.Root disabled={disabled}>
        <Field.Label>Choose a fruit</Field.Label>
        <Combobox.Root
          items={[...FRUITS, UNAVAILABLE_FRUIT]}
          value={fruit}
          onValueChange={setFruit}
          inputValue={inputValue}
          onInputValueChange={setInputValue}
          disabled={disabled}
          autoHighlight
        >
          <Combobox.InputGroup>
            <Combobox.Input placeholder="e.g. Apple" />
            <InputGroup.Addon><Combobox.Clear aria-label="Clear fruit"><X size={14} aria-hidden="true" /></Combobox.Clear>
            <Combobox.Trigger aria-label="Open fruit list"><ChevronDown size={14} aria-hidden="true" /></Combobox.Trigger></InputGroup.Addon>
          </Combobox.InputGroup>
          <Combobox.Portal>
            <Combobox.Positioner>
              <Combobox.Popup aria-label="Fruits">
                <Combobox.Empty>No fruits match that search.</Combobox.Empty>
                <Combobox.List>
                  {(item: string) => (
                    <Combobox.Item key={item} value={item} disabled={item === UNAVAILABLE_FRUIT}>
                      {item}
                      <Combobox.ItemIndicator><Check size={14} aria-hidden="true" /></Combobox.ItemIndicator>
                    </Combobox.Item>
                  )}
                </Combobox.List>
              </Combobox.Popup>
            </Combobox.Positioner>
          </Combobox.Portal>
        </Combobox.Root>
        <p className="ui-sr-only" role="status" aria-live="polite">
          {fruit ? `Selected: ${fruit}` : "No fruit selected"}
        </p>
      </Field.Root>
    </div>
  );
}

export default function Demo() { return <FruitPicker />; }
export function NoMatchesDemo() { return <FruitPicker noMatches />; }
export function DisabledControlDemo() { return <FruitPicker disabled />; }
