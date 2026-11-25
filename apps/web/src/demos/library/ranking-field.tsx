import { useState } from "react";

import { Field } from "@/components/ui/field";
import { RankingField, type RankingOption } from "@/components/ui/ranking-field";

const initialOptions: RankingOption[] = [
  { id: "sources", label: "Cite sources" },
  { id: "workspace", label: "Use workspace context" },
  { id: "approval", label: "Ask before taking action" },
];

export function SortableListDemo() {
  const [value, setValue] = useState(initialOptions.map((option) => option.id));
  return (
    <Field.Root fullWidth>
      <Field.Label>Rank your assistant’s priorities</Field.Label>
      <RankingField options={initialOptions} value={value} onValueChange={(next) => setValue([...next])} aria-label="Assistant priorities" />
    </Field.Root>
  );
}

export function CustomOptionsDemo() {
  const [options, setOptions] = useState<RankingOption[]>(initialOptions);
  const [value, setValue] = useState(initialOptions.map((option) => option.id));
  return (
    <Field.Root fullWidth>
      <Field.Label>Rank your assistant’s priorities</Field.Label>
      <RankingField allowCustomOptions options={options} value={value} onOptionsChange={(next) => setOptions([...next])} onValueChange={(next) => setValue([...next])} aria-label="Assistant priorities with custom options" />
    </Field.Root>
  );
}

export function ControlledOrderDemo() {
  const [value, setValue] = useState<readonly string[]>(["approval", "sources", "workspace"]);
  return <Field.Root fullWidth><Field.Label>Assistant priorities</Field.Label><RankingField options={initialOptions} value={value} onValueChange={setValue} aria-label="Controlled assistant priorities" /></Field.Root>;
}

export function DisabledFormDemo() {
  return <form style={{ display: "grid", gap: "var(--space-4)" }}><Field.Root fullWidth><Field.Label>Editable order</Field.Label><RankingField options={initialOptions} defaultValue={["workspace", "sources", "approval"]} name="priorities" aria-label="Editable assistant priorities" /></Field.Root><Field.Root fullWidth><Field.Label>Saved order</Field.Label><RankingField options={initialOptions} defaultValue={["workspace", "sources", "approval"]} name="savedPriorities" disabled aria-label="Saved assistant priorities" /></Field.Root></form>;
}

export type RankingFieldDemoVariant = "sortable" | "custom";

export default function Demo({ variant = "sortable" }: { variant?: RankingFieldDemoVariant }) {
  return variant === "custom" ? <CustomOptionsDemo /> : <SortableListDemo />;
}

export function Thumbnail() {
  return <RankingField options={initialOptions.slice(0, 2)} aria-label="Assistant priorities" />;
}

