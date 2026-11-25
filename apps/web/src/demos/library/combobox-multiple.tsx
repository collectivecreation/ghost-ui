import { Check, X } from "lucide-react";
import { Combobox } from "@/components/ui/combobox";
import { Field } from "@/components/ui/field";

const languages = ["JavaScript", "TypeScript", "Python", "Go", "Rust", "Swift"];

export default function MultipleSelectDemo() {
  return <div style={{ width: 360, maxWidth: "100%" }}>
    <Field.Root>
      <Field.Label>Programming languages</Field.Label>
      <Combobox.Root
        items={languages}
        multiple
        defaultValue={["TypeScript"]}
        onOpenChange={(open, details) => {
          if (!open && details.reason === "item-press") details.cancel();
        }}
      >
        <Combobox.InputGroup>
          <Combobox.Value>
            {(selected: string[]) => <Combobox.Chips aria-label={selected.length ? "Selected languages" : undefined}>
              {selected.map((language) => <Combobox.Chip key={language} aria-label={language} aria-description="Press Backspace or Delete to remove">
                {language}<Combobox.ChipRemove aria-label={`Remove ${language}`}><X size={14} aria-hidden="true" /></Combobox.ChipRemove>
              </Combobox.Chip>)}
              <Combobox.Input placeholder={selected.length ? "" : "e.g. TypeScript"} aria-description={selected.length ? `${selected.length} selected. Use Left Arrow to focus a selected item.` : undefined} />
            </Combobox.Chips>}
          </Combobox.Value>
        </Combobox.InputGroup>
        <Combobox.Portal><Combobox.Positioner><Combobox.Popup aria-label="Programming languages">
          <Combobox.Empty>No languages found.</Combobox.Empty>
          <Combobox.List>{(language: string) => <Combobox.Item key={language} value={language}>
            {language}<Combobox.ItemIndicator><Check size={14} aria-hidden="true" /></Combobox.ItemIndicator>
          </Combobox.Item>}</Combobox.List>
        </Combobox.Popup></Combobox.Positioner></Combobox.Portal>
      </Combobox.Root>
    </Field.Root>
  </div>;
}
