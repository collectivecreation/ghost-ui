"use client";

import * as React from "react";
import { Checkbox } from "../checkbox";
import { CheckboxGroup } from "../checkbox-group";
import { RadioGroup } from "../radio-group";

type SharedProps = Omit<React.ComponentPropsWithoutRef<"div">, "defaultValue" | "onChange"> & {
  name?: string;
  form?: string;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
};
type SingleProps = SharedProps & { type?: "single"; value?: string | null; defaultValue?: string | null; onValueChange?: (value: string | null) => void; max?: never };
type MultipleProps = SharedProps & { type: "multiple"; value?: string[]; defaultValue?: string[]; onValueChange?: (value: string[]) => void; max?: number };
export type SelectionGroupProps = SingleProps | MultipleProps;
type SelectionContextValue = {
  type: "single" | "multiple";
  disabled: boolean;
  readOnly: boolean;
  atLimit: (value: string) => boolean;
  name?: string;
  form?: string;
  required?: boolean;
};
const SelectionContext = React.createContext<SelectionContextValue | null>(null);
export function useOptionalSelectionItemContext() {
  return React.useContext(SelectionContext);
}
export function useSelectionItemContext() {
  const context = useOptionalSelectionItemContext();
  if (!context) throw new Error("Selection items require their group.");
  return context;
}
function assignRef<T>(ref: React.ForwardedRef<T>, node: T | null) {
  if (typeof ref === "function") ref(node);
  else if (ref) ref.current = node;
}
export function useFormReset(ref: React.RefObject<HTMLElement | null>, formId: string | undefined, reset: () => void, enabled = true) {
  React.useEffect(() => {
    if (!enabled) return;
    const form = formId ? document.getElementById(formId) : ref.current?.closest("form");
    if (!form) return;
    const handle = (event: Event) => queueMicrotask(() => { if (!event.defaultPrevented) reset(); });
    form.addEventListener("reset", handle, true);
    return () => form.removeEventListener("reset", handle, true);
  }, [ref, formId, reset, enabled]);
}
export const SelectionGroup = React.forwardRef<HTMLDivElement, SelectionGroupProps>(function SelectionGroup(props, ref) {
  return props.type === "multiple" ? <MultipleGroup {...props} ref={ref} /> : <SingleGroup {...props} ref={ref} />;
});
const SingleGroup = React.forwardRef<HTMLDivElement, SingleProps>(function SingleGroup(
  { type: _type, max: _max, value, defaultValue = null, onValueChange, disabled = false, readOnly = false, ...props }, ref,
) {
  const [current, setCurrent] = React.useState(defaultValue);
  const selected = value === undefined ? current : value;
  const defaults = React.useRef(defaultValue);
  const root = React.useRef<HTMLDivElement>(null);
  useFormReset(root, props.form, React.useCallback(() => { if (value === undefined) setCurrent(defaults.current); }, [value]));
  return <SelectionContext.Provider value={{ type: "single", disabled, readOnly, atLimit: () => false, name: props.name, form: props.form, required: props.required }}>
    <RadioGroup {...props} ref={node => { root.current = node; assignRef(ref, node); }} disabled={disabled} readOnly={readOnly} value={selected}
      onValueChange={(next: string | null) => { if (disabled || readOnly) return; if (value === undefined) setCurrent(next); onValueChange?.(next); }} />
  </SelectionContext.Provider>;
});
const MultipleGroup = React.forwardRef<HTMLDivElement, MultipleProps>(function MultipleGroup(
  { type: _type, max, value, defaultValue = [], onValueChange, disabled = false, readOnly = false, name, form, required, ...props }, ref,
) {
  const [current, setCurrent] = React.useState(defaultValue);
  const selected = value === undefined ? current : value;
  const defaults = React.useRef(defaultValue);
  const root = React.useRef<HTMLDivElement>(null);
  useFormReset(root, form, React.useCallback(() => { if (value === undefined) setCurrent(defaults.current); }, [value]));
  const full = max !== undefined && (!Number.isInteger(max) || max < 0 || selected.length >= max);
  return <SelectionContext.Provider value={{ type: "multiple", disabled, readOnly, atLimit: item => full && !selected.includes(item), name, form, required: required && selected.length === 0 }}>
    <CheckboxGroup {...props} ref={node => { root.current = node; assignRef(ref, node); }} disabled={disabled} value={selected} aria-required={required || undefined}
      onValueChange={next => {
        if (disabled || readOnly || (full && next.some(item => !selected.includes(item)))) return;
        if (value === undefined) setCurrent(next);
        onValueChange?.(next);
      }} />
  </SelectionContext.Provider>;
});

// The semantic owners keep their handlers, hidden inputs and state. These
// compositions supply their own surfaces instead of the owners' 18px glyphs.
function surface(element: React.ReactElement | undefined, props: React.HTMLAttributes<HTMLElement>) {
  const className = props.className?.split(/\s+/).filter(name => name !== "ui-radio" && name !== "ui-check").join(" ");
  return React.cloneElement(element ?? <span />, { ...props, className });
}
export const SelectionRadioItem = React.forwardRef<HTMLSpanElement, React.ComponentPropsWithoutRef<typeof RadioGroup.Item>>(function SelectionRadioItem({ render, ...props }, ref) {
  return <RadioGroup.Item {...props} ref={ref} nativeButton={false} render={nativeProps => surface(React.isValidElement(render) ? render : undefined, nativeProps)} />;
});
export const SelectionCheckboxItem = React.forwardRef<HTMLSpanElement, React.ComponentPropsWithoutRef<typeof Checkbox.Root>>(function SelectionCheckboxItem({ render, ...props }, ref) {
  const context = useOptionalSelectionItemContext();
  return <Checkbox.Root {...props} ref={ref} readOnly={props.readOnly || context?.readOnly} disabled={props.disabled || context?.disabled} nativeButton={false} render={nativeProps => surface(React.isValidElement(render) ? render : undefined, nativeProps)} />;
});
