import { useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { Select } from "@/components/ui/select";
import "./model-select.css";
import { TooltipHint } from "@/components/ui/tooltip";

export const MODEL_OPTIONS = [
  { value: "chatgpt-sol-6-1", label: "Sol 6.1" },
  { value: "chatgpt-sol-6", label: "Sol 6" },
  { value: "chatgpt-luna-6", label: "Luna 6" },
] as const;

export interface ModelOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface ModelSelectProps {
  disabled?: boolean;
  value?: string | null;
  onValueChange?: (value: string | null) => void;
  options?: readonly ModelOption[];
}

export function ModelSelect({ disabled, value: controlledValue, onValueChange, options = MODEL_OPTIONS }: ModelSelectProps = {}) {
  const [uncontrolledValue, setUncontrolledValue] = useState<string | null>(() => options.find((item) => !item.disabled)?.value ?? null);
  const value = controlledValue === undefined ? uncontrolledValue : controlledValue;
  const fullLabel = options.find((item) => item.value === value)?.label ?? "Choose a model";
  const change = (next: string | null) => {
    if (controlledValue === undefined && next) setUncontrolledValue(next);
    onValueChange?.(next);
  };

  return <Select.Root items={options} value={value} onValueChange={change} disabled={disabled}>
    <TooltipHint content={fullLabel}><Select.Trigger compact variant="ghost" className="model-select__trigger" aria-label="Model" aria-description={fullLabel}>
      <Select.Value placeholder="Choose a model" />
      <Select.Icon><ChevronDown size={14} aria-hidden="true" /></Select.Icon>
    </Select.Trigger></TooltipHint>
    <Select.Portal><Select.Positioner><Select.Popup className="model-select__popup" aria-label="Models">
      {options.map((item) => <Select.Item key={item.value} value={item.value} disabled={item.disabled}>
        <Select.ItemText>{item.label}</Select.ItemText>
        <Select.ItemIndicator><Check size={14} aria-hidden="true" /></Select.ItemIndicator>
      </Select.Item>)}
    </Select.Popup></Select.Positioner></Select.Portal>
  </Select.Root>;
}
