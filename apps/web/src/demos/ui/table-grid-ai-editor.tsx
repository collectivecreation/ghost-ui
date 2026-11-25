import * as React from "react";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { InputGroup } from "@/components/ui/input-group";
import { Popover } from "@/components/ui/popover";
import { Field } from "@/components/ui/field";
import type { RunSnapshot } from "./data-grid-run-state";

export type AITone = NonNullable<RunSnapshot["tone"]>;
export type AISummaryLength = NonNullable<RunSnapshot["length"]>;

const tones: readonly { value: AITone; label: string }[] = [
  { value: "neutral", label: "Neutral" },
  { value: "friendly", label: "Friendly" },
  { value: "confident", label: "Confident" },
];
const lengths: readonly { value: AISummaryLength; label: string }[] = [
  { value: "concise", label: "Concise" },
  { value: "standard", label: "Standard" },
  { value: "detailed", label: "Detailed" },
];

export function AICellEditor({
  trigger,
  disabled = false,
  outputLabel,
  defaultInstruction,
  presets = true,
  onRun,
}: {
  trigger: React.ReactNode;
  disabled?: boolean;
  outputLabel: string;
  defaultInstruction: string;
  presets?: boolean;
  onRun: (instruction: string, tone: AITone, length: AISummaryLength) => void;
}) {
  const [open, setOpen] = React.useState(false);
  const promptId = React.useId();
  const [instruction, setInstruction] = React.useState(defaultInstruction);
  const [tone, setTone] = React.useState<AITone>("neutral");
  const [length, setLength] = React.useState<AISummaryLength>("standard");
  const textarea = React.useRef<HTMLTextAreaElement | null>(null);
  const fitPrompt = React.useCallback((node: HTMLTextAreaElement | null) => {
    if (!node) return;
    node.style.height = "auto";
    node.style.height = `${Math.min(240, Math.max(84, node.scrollHeight))}px`;
  }, []);
  React.useLayoutEffect(() => { fitPrompt(textarea.current); }, [instruction, open, fitPrompt]);

  return (
    <Popover.Root
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setInstruction(defaultInstruction);
          setTone("neutral");
          setLength("standard");
        }
        setOpen(next);
      }}
    >
      <Popover.Trigger render={trigger as React.ReactElement} disabled={disabled} />
      <Popover.Portal>
        <Popover.Positioner align="end">
          <Popover.Popup style={{ width: 352, maxWidth: "calc(100vw - 32px)" }}>
            <Popover.Arrow />
            <Popover.Title className="ui-sr-only">AI change</Popover.Title>
            <div style={{ display: "grid", gap: "var(--space-3)" }}>
              <Field.Root name="instruction" fullWidth>
                <Field.Label htmlFor={promptId}>Describe your change</Field.Label>
              <InputGroup.Root layout="multiline" style={{ resize: "none" }}>
                <InputGroup.Multiline
                  id={promptId}
                  aria-describedby={`${promptId}-hint`}
                  ref={(node) => { textarea.current = node; fitPrompt(node); }}
                  style={{ resize: "none", maxHeight: 240, overflowY: "auto" }}
                  autoFocus
                  rows={3}
                  aria-label="Describe your change"
                  placeholder="Describe your change"
                  value={instruction}
                  onChange={(event) => setInstruction(event.currentTarget.value)}
                />
              </InputGroup.Root>
                <Field.Description id={`${promptId}-hint`}>{outputLabel}</Field.Description>
              </Field.Root>
              <div style={{ display: "flex", gap: "var(--space-2)", flexWrap: "wrap" }}>
                {presets && <PresetMenu label="Tone" value={tone} options={tones} onChange={setTone} />}
                {presets && <PresetMenu label="Summary length" value={length} options={lengths} onChange={setLength} />}
              </div>
              <footer style={{ display: "flex", justifyContent: "flex-end", gap: "var(--space-2)" }}>
                <Button size="xs" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
                <Button
                  size="xs"
                  variant="solid"
                  disabled={!instruction.trim() || disabled}
                  onClick={() => {
                    onRun(instruction.trim(), tone, length);
                    setOpen(false);
                  }}
                >
                  Run
                </Button>
              </footer>
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

function PresetMenu<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  const selected = options.find((option) => option.value === value)?.label ?? value;
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger render={<Button size="xs" variant="outline" trailingIcon={<ChevronDown aria-hidden="true" />} />}>{label}: {selected}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Positioner align="start">
          <DropdownMenu.Popup>
            <DropdownMenu.RadioGroup value={value} onValueChange={(next) => next && onChange(next as T)}>
              {options.map((option) => (
                <DropdownMenu.RadioItem key={option.value} value={option.value}>
                  {option.label}
                  <DropdownMenu.RadioItemIndicator />
                </DropdownMenu.RadioItem>
              ))}
            </DropdownMenu.RadioGroup>
          </DropdownMenu.Popup>
        </DropdownMenu.Positioner>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
