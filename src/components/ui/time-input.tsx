"use client";

import * as React from "react";
import { Clock3 } from "lucide-react";
import { Button, IconButton } from "./button";
import { Field, type FieldPlacement } from "./field";
import { InputGroup } from "./input-group";
import { Popover } from "./popover";
import { TimePicker, isAllowedTimeOnly, isValidTimeOnly, isValidTimeConfiguration, type TimeOnlyValue, type TimeOnlyConstraints } from "./time-picker";
import "./time-input.css";

export interface TimeInputProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "onChange" | "defaultValue"> {
  value?: TimeOnlyValue;
  defaultValue?: TimeOnlyValue;
  onValueChange?: (value: TimeOnlyValue) => void;
  onValidityChange?: (valid: boolean) => void;
  min?: string;
  max?: string;
  minuteStep?: number;
  hourCycle?: 12 | 24;
  showSeconds?: boolean;
  required?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  invalid?: boolean;
  label?: React.ReactNode;
  fieldPlacement?: FieldPlacement;
  variant?: "outline" | "subtle";
  name?: string;
  form?: string;
  placeholder?: string;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  inputProps?: Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "defaultValue" | "onChange" | "name" | "type" | "disabled" | "readOnly" | "required">;
}

function maskTimeText(text: string, hourCycle: 12 | 24, showSeconds: boolean): string {
  const period = hourCycle === 12 ? text.match(/\s*([ap]m?)\s*$/i)?.[1]?.toUpperCase() : undefined;
  const time = period ? text.replace(/\s*[ap]m?\s*$/i, "") : text;
  const parts = showSeconds ? 3 : 2;
  if (/[^\d:\s]/.test(time) || time.replace(/\D/g, "").length > parts * 2 || time.split(":").length > parts || time.split(":").some(part => part.trim().length > 2) && time.includes(":")) return text;
  const suffix = period ? ` ${period}` : "";
  const colonIndex = time.indexOf(":");
  if (colonIndex >= 0) {
    return time.split(":").map(part => part.replace(/\D/g, "").slice(0, 2)).join(":") + suffix;
  }
  const digits = time.replace(/\D/g, "");
  return (digits.match(/.{1,2}/g)?.join(":") ?? "") + suffix;
}

function maskCaret(text: string, caret: number, masked: string): number {
  if (/[apm]/i.test(text.slice(0, caret))) return masked.length;
  const digitsBeforeCaret = (text.slice(0, caret).match(/\d/g) ?? []).length;
  if (!digitsBeforeCaret) return 0;
  let seen = 0;
  let result = masked.length;
  for (let index = 0; index < masked.length; index++) {
    if (/\d/.test(masked[index])) {
      seen++;
      if (seen === digitsBeforeCaret) { result = index + 1; break; }
    }
  }
  if (text.slice(0, caret).includes(":") && masked[result] === ":") result++;
  return result;
}

function normalizeTypedTime(text: string, hourCycle: 12 | 24, showSeconds: boolean): string | null {
  const match = (showSeconds ? /^(\d{1,2}):(\d{1,2}):(\d{1,2})(?:\s*(AM|PM))?$/i : /^(\d{1,2}):(\d{1,2})(?:\s*(AM|PM))?$/i).exec(text.trim());
  if (!match) return null;
  const period = match[showSeconds ? 4 : 3];
  let hour = Number(match[1]);
  if (hourCycle === 12) {
    if (!period || hour < 1 || hour > 12) return null;
    hour = hour % 12 + (period.toUpperCase() === "PM" ? 12 : 0);
  } else if (period) return null;
  return `${String(hour).padStart(2, "0")}:${match[2].padStart(2, "0")}${showSeconds ? `:${match[3].padStart(2, "0")}` : ""}`;
}

function displayTime(value: TimeOnlyValue, hourCycle: 12 | 24, showSeconds: boolean): string {
  if (!value || hourCycle === 24 || !isValidTimeOnly(value, showSeconds)) return value ?? "";
  const hour = Number(value.slice(0, 2));
  return `${String(hour % 12 || 12).padStart(2, "0")}${value.slice(2)} ${hour < 12 ? "AM" : "PM"}`;
}

function isAllowedExternal(value: TimeOnlyValue, constraints: TimeOnlyConstraints): boolean {
  return value === null || isAllowedTimeOnly(value, constraints);
}

export const TimeInput = React.forwardRef<HTMLDivElement, TimeInputProps>(function TimeInput(props, ref) {
  const {
    value,
    defaultValue = null,
    onValueChange,
    onValidityChange,
    min,
    max,
    minuteStep = 1,
    hourCycle = 24,
    showSeconds = false,
    required = false,
    disabled = false,
    readOnly = false,
    invalid = false,
    label = "Time",
    fieldPlacement = "top",
    variant = "outline",
    name,
    form,
    placeholder = `${showSeconds ? "HH:mm:ss" : "HH:mm"}${hourCycle === 12 ? " AM/PM" : ""}`,
    defaultOpen = false,
    open: openProp,
    onOpenChange,
    inputProps = {},
    className,
    ...rootProps
  } = props;
  const constraints = { min, max, minuteStep, required, showSeconds };
  const controlled = value !== undefined;
  const [internalValue, setInternalValue] = React.useState<TimeOnlyValue>(defaultValue);
  const committed = controlled ? value ?? null : internalValue;
  const [draft, setDraft] = React.useState(() => displayTime(committed, hourCycle, showSeconds));
  const [edited, setEdited] = React.useState(false);
  const [internalOpen, setInternalOpen] = React.useState(defaultOpen);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const composing = React.useRef(false);
  const inputId = React.useId();
  const errorId = React.useId();
  const open = !disabled && !readOnly && (openProp ?? internalOpen);
  const configValid = isValidTimeConfiguration(constraints);
  const externalValid = isAllowedExternal(committed, constraints);
  const normalizedDraft = normalizeTypedTime(draft, hourCycle, showSeconds);
  const draftAllowed = normalizedDraft !== null && isAllowedTimeOnly(normalizedDraft, constraints);
  const draftBlank = draft.length === 0;
  const valid = !invalid && configValid && (edited || externalValid) && (draftAllowed || (draftBlank && !required));
  const error = !configValid || (!edited && !externalValid) ? "Time options are not available." : required && draftBlank ? "Choose a time." : !draftBlank && !draftAllowed ? `Enter a valid time in ${hourCycle === 12 ? "12-hour" : "24-hour"} ${showSeconds ? "HH:mm:ss" : "HH:mm"}${hourCycle === 12 ? " AM/PM" : ""} format.` : null;
  const formReady = valid && !edited && !disabled && isAllowedTimeOnly(committed, constraints);

  React.useEffect(() => {
    setDraft(displayTime(committed, hourCycle, showSeconds));
    setEdited(false);
  }, [committed, hourCycle, showSeconds]);

  React.useEffect(() => { onValidityChange?.(valid); }, [valid, onValidityChange]);

  React.useEffect(() => {
    if (inputRef.current) inputRef.current.setCustomValidity(valid ? "" : error ?? "Enter a valid time.");
  }, [valid, error]);

  function commit(next: string) {
    if (disabled || readOnly || !isAllowedTimeOnly(next, constraints)) return;
    if (!controlled) setInternalValue(next);
    onValueChange?.(next);
    setDraft(displayTime(next, hourCycle, showSeconds));
    setEdited(controlled && committed !== next);
  }

  function changeOpen(next: boolean) {
    if ((disabled || readOnly) && next) return;
    if (openProp === undefined) setInternalOpen(next);
    onOpenChange?.(next);
  }

  function commitTyped() {
    if (!edited || disabled || readOnly) return;
    const next = normalizeTypedTime(draft, hourCycle, showSeconds);
    if (next && isAllowedTimeOnly(next, constraints)) commit(next);
  }

  function applyText(raw: string, caret: number) {
    const nextDraft = maskTimeText(raw, hourCycle, showSeconds);
    setDraft(nextDraft);
    const nextCaret = maskCaret(raw, caret, nextDraft);
    requestAnimationFrame(() => { if (inputRef.current?.isConnected && document.activeElement === inputRef.current) inputRef.current.setSelectionRange(nextCaret, nextCaret); });
    setEdited(true);
    if (!nextDraft && !required) {
      if (!controlled) setInternalValue(null);
      onValueChange?.(null);
      setEdited(controlled && committed !== null);
      return;
    }
    const normalized = /^(\d{2}:){1,2}\d{2}(?:\s*(AM|PM))?$/i.test(nextDraft) ? normalizeTypedTime(nextDraft, hourCycle, showSeconds) : null;
    if (normalized && isAllowedTimeOnly(normalized, constraints)) {
      if (!controlled) setInternalValue(normalized);
      onValueChange?.(normalized);
      setDraft(displayTime(normalized, hourCycle, showSeconds));
      setEdited(controlled && committed !== normalized);
    }
  }

  function handleInputChange(event: React.ChangeEvent<HTMLInputElement>) {
    if (disabled || readOnly) return;
    if (composing.current || (event.nativeEvent as InputEvent).isComposing) {
      setDraft(event.currentTarget.value);
      setEdited(true);
      return;
    }
    applyText(event.currentTarget.value, event.currentTarget.selectionStart ?? event.currentTarget.value.length);
  }

  const pickerValue = draftAllowed ? normalizedDraft : isAllowedTimeOnly(committed, constraints) ? committed : null;
  const typedLabel = typeof label === "string" || typeof label === "number" ? label : undefined;
  const { id: suppliedId, ...nativeInputProps } = inputProps;
  const input = <InputGroup.Control
    {...nativeInputProps}
    ref={inputRef}
    id={suppliedId ?? inputId}
    type="text"
    inputMode={inputProps.inputMode ?? (hourCycle === 12 ? "text" : "numeric")}
    autoComplete={inputProps.autoComplete ?? "off"}
    placeholder={placeholder}
    value={draft}
    required={required}
    form={form ?? inputProps.form}
    disabled={disabled}
    readOnly={readOnly}
    aria-label={inputProps["aria-label"] ?? (typedLabel ? undefined : "Time")}
    aria-invalid={!valid || undefined}
    aria-errormessage={error ? errorId : undefined}
    onChange={handleInputChange}
    onBlur={event => { inputProps.onBlur?.(event); commitTyped(); }}
    onCompositionStart={event => { composing.current = true; inputProps.onCompositionStart?.(event); }}
    onCompositionEnd={event => {
      composing.current = false;
      inputProps.onCompositionEnd?.(event);
      if (!disabled && !readOnly) applyText(event.currentTarget.value, event.currentTarget.selectionStart ?? event.currentTarget.value.length);
    }}
    onKeyDown={event => {
      inputProps.onKeyDown?.(event);
      if (event.defaultPrevented || composing.current || (event.nativeEvent as KeyboardEvent).isComposing) return;
      if (event.key === "Enter") { event.preventDefault(); commitTyped(); }
      if (event.key === "Escape" && event.currentTarget === document.activeElement && edited) {
        event.preventDefault();
        setDraft(displayTime(committed, hourCycle, showSeconds));
        setEdited(false);
      }
      if (event.key === "ArrowDown" && !disabled && !readOnly) { event.preventDefault(); changeOpen(true); }
    }}
    data-time-input
  />;

  const field = <Field.Root invalid={!valid} disabled={disabled} className="ui-time-input-field" placement={fieldPlacement}>
    {label != null ? <Field.Label required={required}>{label}</Field.Label> : null}
    <InputGroup.Root variant={variant} className="ui-time-input-group" data-invalid={!valid || undefined}>
      {input}
      <InputGroup.Addon><Popover.Trigger render={<IconButton type="button" variant="ghost" size="icon" icon={<Clock3 />} aria-label="Choose time" disabled={disabled || readOnly} />} /></InputGroup.Addon>
    </InputGroup.Root>
  </Field.Root>;

  const popup = <Popover.Portal keepMounted><Popover.Positioner side="right" align="center" sideOffset={8}><Popover.Popup className="ui-time-input-popup" role="dialog" aria-label="Choose time" onKeyDown={event => { if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); changeOpen(false); } }}><Popover.Arrow /><Popover.Core className="ui-time-input-popup-core"><TimePicker key={open ? "open" : "closed"} value={pickerValue} min={min} max={max} minuteStep={minuteStep} hourCycle={hourCycle} showSeconds={showSeconds} required={required} disabled={disabled} readOnly={readOnly} onValueChange={commit} /></Popover.Core><Popover.Footer className="ui-time-input-popup-footer"><Popover.Close render={<Button variant="solid" />}>Done</Popover.Close></Popover.Footer></Popover.Popup></Popover.Positioner></Popover.Portal>;

  return <Popover.Root mobilePresentation="drawer" open={open} onOpenChange={changeOpen}>
    <div {...rootProps} ref={ref} className={["ui-time-input", className].filter(Boolean).join(" ")} data-open={open ? "true" : undefined} data-invalid={!valid || undefined}>
      {field}
      {error ? <p id={errorId} className="ui-error ui-error--caption" role="alert">{error}</p> : null}
      {popup}
      {name ? <input type="hidden" name={name} form={form} value={formReady ? committed! : ""} disabled={!formReady} readOnly /> : null}
    </div>
  </Popover.Root>;
});

TimeInput.displayName = "TimeInput";
