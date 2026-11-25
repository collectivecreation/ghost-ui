import { useId, useState } from "react";
import { RadioGroup } from "@/components/ui/radio-group";
import { Button } from "@/components/ui/button";
import { Fieldset } from "@/components/ui/fieldset";

const apples = [
  { value: "fuji", label: "Fuji" },
  { value: "gala", label: "Gala" },
  { value: "granny-smith", label: "Granny Smith", disabled: true },
];

export default function Demo({ variant = "default" }: { variant?: "default" | "interactive" }) {
  const labelId = useId();
  const [selected, setSelected] = useState<string>("fuji");
  const [submitted, setSubmitted] = useState<string | null>(null);
  return (
    <form
      aria-label="Apple preference"
      onSubmit={(event) => { event.preventDefault(); setSubmitted(selected); }}
      style={{ width: 260, maxWidth: "100%" }}
    >
      <Fieldset.Root>
      <span id={labelId} className="ui-label ui-form-label">Best apple</span>
      <RadioGroup variant={variant} aria-labelledby={labelId} value={selected} onValueChange={setSelected}>
        <RadioGroup.Rows inset={0}>
          {apples.map((apple) => (
            <RadioGroup.Row key={apple.value}>
              <RadioGroup.Item value={apple.value} disabled={apple.disabled}>
                <RadioGroup.Indicator />
              </RadioGroup.Item>
              {apple.label}
            </RadioGroup.Row>
          ))}
        </RadioGroup.Rows>
      </RadioGroup>
      </Fieldset.Root>
      <div style={{ display: "grid", gap: "var(--space-2)", marginTop: "var(--space-2)" }}>
        <Button type="submit">Save choice</Button>
        {submitted && <output aria-live="polite">Saved: {submitted}</output>}
      </div>
    </form>
  );
}

export function InteractiveDemo() {
  return <Demo variant="interactive" />;
}
