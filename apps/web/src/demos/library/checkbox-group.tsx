import { useId, useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { CheckboxGroup } from "@/components/ui/checkbox-group";
import { Button } from "@/components/ui/button";
import { Fieldset } from "@/components/ui/fieldset";

const apples = [
  { value: "fuji", label: "Fuji" },
  { value: "gala", label: "Gala" },
  { value: "granny-smith", label: "Granny Smith" },
];

export default function Demo({ variant = "default" }: { variant?: "default" | "interactive" }) {
  const labelId = useId();
  const [selected, setSelected] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState<string[] | null>(null);
  return (
    <form
      aria-label="Apple preferences"
      onSubmit={(event) => { event.preventDefault(); setSubmitted(selected); }}
      style={{ width: 260, maxWidth: "100%" }}
    >
      <Fieldset.Root>
      <span id={labelId} className="ui-label ui-form-label">Apples</span>
      <CheckboxGroup variant={variant} aria-labelledby={labelId} value={selected} onValueChange={setSelected}>
        <CheckboxGroup.Rows inset={0}>
          {apples.map((apple) => (
            <Checkbox.Row key={apple.value}>
              <Checkbox.Root aria-label={apple.label} value={apple.value}>
                <Checkbox.Indicator />
              </Checkbox.Root>
              <span aria-hidden="true">{apple.label}</span>
            </Checkbox.Row>
          ))}
        </CheckboxGroup.Rows>
      </CheckboxGroup>
      </Fieldset.Root>
      <div style={{ display: "grid", gap: "var(--space-2)", marginTop: "var(--space-2)" }}>
        <Button type="submit">Save choices</Button>
        {submitted && <output aria-live="polite">Saved: {submitted.length ? submitted.join(", ") : "none"}</output>}
      </div>
    </form>
  );
}

export function InteractiveDemo() {
  return <Demo variant="interactive" />;
}
