"use client";

import * as React from "react";
import { Button, IconButton } from "./button";
import { DatePicker, compareDateOnly, formatDisplayDate, isValidDateOnly, type DatePickerFormat, type DatePickerRange, type DatePickerValue } from "./date-picker";
import type { FieldPlacement } from "./field";
import { Field } from "./field";
import { InputGroup } from "./input-group";
import { Popover } from "./popover";
import { dateInputFormat, maskDateInput, parseDateInput } from "./date-input.utils";
import "./date-input.css";

export { parseDateInput } from "./date-input.utils";
export type { DateInputParseOptions } from "./date-input.utils";

export type DateInputValue = string | DatePickerRange | null;

export type DateInputParseContext = { referenceDate: string; locale: string; dateFormat: DatePickerFormat };
export interface DateInputProps {
  mode?: "single" | "range"; value?: DateInputValue; defaultValue?: DateInputValue;
  onValueChange?: (value: DateInputValue) => void; onValidityChange?: (valid: boolean) => void;
  min?: string; max?: string; isDateDisabled?: (date: string) => boolean;
  disabled?: boolean; readOnly?: boolean; invalid?: boolean; locale?: string; dateFormat?: DatePickerFormat;
  naturalLanguage?: boolean; referenceDate?: string; parseDate?: (text: string, context: DateInputParseContext) => string | null;
  label?: React.ReactNode; fieldPlacement?: FieldPlacement; name?: string; placeholder?: string;
  defaultOpen?: boolean; open?: boolean; onOpenChange?: (open: boolean) => void;
  commitMode?: "immediate" | "explicit"; display?: "popover" | "inline"; numberOfMonths?: 1 | 2; variant?: "outline" | "subtle"; className?: string;
  inputProps?: Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "defaultValue" | "onChange" | "name" | "type">;
}

function CalendarIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" strokeWidth="2"><rect x="3" y="5" width="18" height="16" rx="3" fill="none" /><path d="M7 3v4M17 3v4M3 10h18" fill="none" /></svg>; }
function rangeValue(value: DatePickerValue): value is DatePickerRange { return typeof value === "object" && value !== null && "start" in value; }
function localDateOnly() { const today = new Date(); return `${String(today.getFullYear()).padStart(4, "0")}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`; }
function endpoint(value: DatePickerValue, mode: "single" | "range", part: "start" | "end") { return mode === "range" ? rangeValue(value) ? part === "start" ? value.start : value.end : null : typeof value === "string" ? value : null; }

export const DateInput = React.forwardRef<HTMLDivElement, DateInputProps>(function DateInput(props, ref) {
  const { mode = "single", value, defaultValue = null, onValueChange, onValidityChange, min, max, isDateDisabled, disabled = false, readOnly = false, invalid = false, locale = "en-GB", dateFormat = "locale", naturalLanguage = true, referenceDate, parseDate, label, fieldPlacement = "top", name, placeholder, defaultOpen = false, open: openProp, onOpenChange, commitMode, display = "popover", numberOfMonths = mode === "range" ? 2 : 1, variant = "outline", className, inputProps = {} } = props;
  const isDisabled = disabled || Boolean(inputProps.disabled), isReadOnly = readOnly || Boolean(inputProps.readOnly);
  const rootRef = React.useRef<HTMLDivElement>(null), inputRefs = React.useRef<Record<string, HTMLInputElement | null>>({});
  const composing = React.useRef(false);
  const startInputId = React.useId(), endInputId = React.useId();
  const errorId = React.useId();
  React.useImperativeHandle(ref, () => rootRef.current as HTMLDivElement);
  const controlled = value !== undefined;
  const [internal, setInternal] = React.useState<DateInputValue>(defaultValue);
  const committed = controlled ? value ?? null : internal;
  const [draft, setDraft] = React.useState({ start: formatDisplayDate(endpoint(committed, mode, "start"), { locale, dateFormat }), end: formatDisplayDate(endpoint(committed, mode, "end"), { locale, dateFormat }) });
  const [internalOpen, setInternalOpen] = React.useState(defaultOpen);
  const open = openProp ?? internalOpen;
  const explicit = commitMode ?? (mode === "range" ? "explicit" : "immediate");
  const formatOptions = { locale, dateFormat };
  const parse = (text: string) => {
    try {
      const context: DateInputParseContext = { referenceDate: referenceDate ?? localDateOnly(), locale, dateFormat };
      const custom = !isDisabled && !isReadOnly ? parseDate?.(text, context) : null;
      if (!isDisabled && !isReadOnly && parseDate && custom !== null && custom !== undefined) return isValidDateOnly(custom) ? custom : null;
    } catch { return null; }
    return parseDateInput(text, { ...formatOptions, naturalLanguage, referenceDate });
  };
  const start = parse(draft.start), end = mode === "range" ? parse(draft.end) : null;
  const minValid = min === undefined || isValidDateOnly(min), maxValid = max === undefined || isValidDateOnly(max);
  const boundsValid = minValid && maxValid && (!min || !max || compareDateOnly(min, max) <= 0);
  const allowed = (date: string | null) => Boolean(date && isValidDateOnly(date) && boundsValid && (!min || compareDateOnly(date, min) >= 0) && (!max || compareDateOnly(date, max) <= 0) && (() => { try { return !isDateDisabled?.(date); } catch { return false; } })());
  const committedStart = endpoint(committed, mode, "start"), committedEnd = endpoint(committed, mode, "end");
  const dirty = draft.start !== formatDisplayDate(committedStart, formatOptions) || draft.end !== formatDisplayDate(committedEnd, formatOptions);
  const invalidCommitted = mode === "single" ? committed !== null && (typeof committed !== "string" || !allowed(committed)) : committed !== null && (!rangeValue(committed) || !allowed(committed.start) || Boolean(committed.end && (!allowed(committed.end) || compareDateOnly(committed.start, committed.end) > 0)));
  const rangeValid = mode !== "range" || Boolean(start && end && compareDateOnly(start, end) <= 0);
  const empty = !draft.start.trim() && !draft.end.trim();
  const valid = !invalid && boundsValid && (!invalidCommitted || dirty) && (mode === "single" ? !draft.start || allowed(start) : empty || Boolean(start && end && rangeValid && allowed(start) && allowed(end)));
  const committedValid = mode === "single" ? committed === null || (typeof committed === "string" && allowed(committed)) : Boolean(committedStart && committedEnd && allowed(committedStart) && allowed(committedEnd) && compareDateOnly(committedStart, committedEnd) <= 0);
  const formReady = valid && !(explicit === "explicit" && dirty);
  const calendarValue: DatePickerValue = mode === "range" ? (start ? { start, end } : null) : start;
  const canApply = !isDisabled && !isReadOnly && valid && (mode === "single" ? Boolean(start) || !draft.start : Boolean(start && end));
  React.useEffect(() => { onValidityChange?.(valid); }, [valid, onValidityChange]);
  React.useEffect(() => {
    for (const input of Object.values(inputRefs.current)) input?.setCustomValidity(formReady ? "" : explicit === "explicit" && dirty ? "Apply or cancel the pending date change before submitting." : "Enter a valid date in the selected range.");
  }, [formReady, explicit, dirty]);
  React.useEffect(() => {
    setDraft({ start: formatDisplayDate(endpoint(committed, mode, "start"), formatOptions), end: formatDisplayDate(endpoint(committed, mode, "end"), formatOptions) });
  }, [committed, mode, locale, dateFormat, min, max]);
  React.useEffect(() => { if (isDisabled && open) changeOpen(false); }, [isDisabled]);

  function changeOpen(next: boolean) {
    if ((isDisabled || isReadOnly) && next) return;
    if (!next && (explicit === "explicit" || !valid)) resetDraft();
    if (openProp === undefined) setInternalOpen(next);
    onOpenChange?.(next);
  }
  function resetDraft() {
    setDraft({ start: formatDisplayDate(endpoint(committed, mode, "start"), formatOptions), end: formatDisplayDate(endpoint(committed, mode, "end"), formatOptions) });
  }
  function commit(next: DateInputValue) {
    if (isDisabled || isReadOnly) return;
    if (mode === "single" && next !== null && (typeof next !== "string" || !allowed(next))) return;
    if (mode === "range" && (!rangeValue(next) || !allowed(next.start) || (next.end === null ? explicit !== "immediate" : !allowed(next.end) || compareDateOnly(next.start, next.end) > 0))) return;
    if (!controlled) setInternal(next);
    onValueChange?.(next);
    setDraft({ start: formatDisplayDate(endpoint(next, mode, "start"), formatOptions), end: formatDisplayDate(endpoint(next, mode, "end"), formatOptions) });
  }
  function commitTyped() {
    if (!valid || isDisabled || isReadOnly) return;
    const parsedStart = parse(draft.start), parsedEnd = mode === "range" ? parse(draft.end) : null;
    if (mode === "single") {
      if (!draft.start.trim()) { if (explicit === "immediate") commit(null); return; }
      if (explicit === "immediate" && parsedStart) {
        commit(parsedStart);
      }
    } else if (explicit === "immediate" && parsedStart && parsedEnd && compareDateOnly(parsedStart, parsedEnd) <= 0) commit({ start: parsedStart, end: parsedEnd });
  }
  function apply() {
    const parsedStart = parse(draft.start), parsedEnd = mode === "range" ? parse(draft.end) : null;
    if (!canApply) return;
    if (mode === "range") {
      if (!parsedStart || !parsedEnd || compareDateOnly(parsedStart, parsedEnd) > 0) return;
      commit({ start: parsedStart, end: parsedEnd });
    } else {
      if (draft.start.trim() && !parsedStart) return;
      commit(parsedStart);
    }
    if (display === "popover") changeOpen(false);
  }
  function changeText(part: "start" | "end", input: HTMLInputElement) {
    if (isDisabled || isReadOnly) return;
    if (composing.current) { setDraft(current => ({ ...current, [part]: input.value })); return; }
    input.setCustomValidity("");
    const selection = input.selectionStart ?? input.value.length;
    const masked = maskDateInput(input.value, selection, formatOptions);
    setDraft(current => ({ ...current, [part]: masked.text }));
    requestAnimationFrame(() => { if (input.isConnected) input.setSelectionRange(masked.caret, masked.caret); });
  }
  function handleCalendarChange(next: DatePickerValue) {
    if (Array.isArray(next)) return;
    if (explicit === "explicit") {
      if (typeof next === "string") setDraft({ start: formatDisplayDate(next, formatOptions), end: "" });
      else if (rangeValue(next)) setDraft({ start: formatDisplayDate(next.start, formatOptions), end: formatDisplayDate(next.end, formatOptions) });
      else setDraft({ start: "", end: "" });
      return;
    }
    commit(next);
    if (mode === "single") changeOpen(false);
  }
  function renderField(part: "start" | "end") {
    const endpointLabel = mode === "range" ? label != null ? <>{part === "start" ? "Start" : "End"} {label}</> : part === "start" ? "Start date" : "End date" : label ?? "Date";
    const text = part === "start" ? draft.start : draft.end;
    const parsed = parse(text);
    const endpointValid = !text || Boolean(parsed && allowed(parsed));
    const generatedId = part === "start" ? startInputId : endInputId;
    const { id: suppliedId, "aria-label": suppliedLabel, onBlur: suppliedBlur, onInput: suppliedInput, onKeyDown: suppliedKeyDown, onCompositionStart: suppliedCompositionStart, onCompositionEnd: suppliedCompositionEnd, ...nativeInputProps } = inputProps;
    const inputId = suppliedId ? mode === "range" ? `${suppliedId}-${part}` : suppliedId : generatedId;
    return <Field.Root key={part} placement={fieldPlacement} invalid={invalid || !boundsValid || !valid || !endpointValid || (mode === "range" && Boolean(start && end && !rangeValid))} disabled={isDisabled} className="ui-date-input-field">
      <Field.Label>{endpointLabel}</Field.Label>
      <InputGroup.Root variant={variant} className="ui-date-input-group">
        <InputGroup.Control {...nativeInputProps} id={inputId} ref={(node: HTMLInputElement | null) => { inputRefs.current[part] = node; }} type="text" inputMode={inputProps.inputMode ?? (naturalLanguage || /[a-z]/i.test(text) ? "text" : "numeric")} autoComplete={inputProps.autoComplete ?? "off"} disabled={isDisabled} readOnly={isReadOnly} name={undefined} placeholder={placeholder ?? inputProps.placeholder ?? dateInputFormat(formatOptions)} aria-label={suppliedLabel} aria-invalid={!valid || !endpointValid || undefined} aria-errormessage={!valid || !endpointValid ? errorId : undefined} value={text} onChange={event => { if ((event.nativeEvent as InputEvent).isComposing) { composing.current = true; setDraft(current => ({ ...current, [part]: event.currentTarget.value })); } else changeText(part, event.currentTarget); }} onCompositionStart={event => { composing.current = true; suppliedCompositionStart?.(event); }} onCompositionEnd={event => { composing.current = false; suppliedCompositionEnd?.(event); changeText(part, event.currentTarget); }} onBlur={event => { suppliedBlur?.(event); commitTyped(); }} onKeyDown={event => { suppliedKeyDown?.(event); if (event.defaultPrevented || composing.current || (event.nativeEvent as KeyboardEvent).isComposing) return; if (event.key === "Enter") { event.preventDefault(); commitTyped(); } if (event.key === "ArrowDown" && display === "popover") changeOpen(true); }} onInput={suppliedInput} data-date-input={part} />
        {part === "start" && display === "popover" && <InputGroup.Addon><Popover.Trigger render={<IconButton type="button" variant="ghost" size="icon" icon={<CalendarIcon />} aria-label="Open calendar" disabled={isDisabled || isReadOnly} />} /></InputGroup.Addon>}
      </InputGroup.Root>
    </Field.Root>;
  }
  const fields = <div className="ui-date-input-fields">{renderField("start")}{mode === "range" && renderField("end")}</div>;
  const calendar = <DatePicker embedded={display==="popover"} mode={mode} value={calendarValue} min={min} max={max} isDateDisabled={isDateDisabled} disabled={isDisabled || isReadOnly} invalid={invalid || !boundsValid} locale={locale} numberOfMonths={numberOfMonths} commitMode="immediate" onValueChange={handleCalendarChange} label={typeof label === "string" ? label : undefined} />;
  const rangeDays = start && end && rangeValid ? Math.round((new Date(`${end}T00:00:00Z`).getTime() - new Date(`${start}T00:00:00Z`).getTime()) / 86400000) + 1 : null;
  const actions = explicit === "explicit" && (dirty || (display === "popover" && open)) && <div className="ui-date-input-actions">{mode === "range" && <span role="status">{rangeDays ? `${formatDisplayDate(start, formatOptions)} – ${formatDisplayDate(end, formatOptions)} · ${rangeDays} days` : "Select an end date"}</span>}<div className="ui-date-input-action-buttons"><Button type="button" variant="ghost" disabled={isDisabled || isReadOnly} onClick={() => { resetDraft(); if (display === "popover") changeOpen(false); }}>Cancel</Button><Button type="button" variant="solid" disabled={!canApply} onClick={apply}>Apply</Button></div></div>;
  const popup = <Popover.Portal keepMounted><Popover.Positioner className="ui-date-input-positioner" sideOffset={8}><Popover.Popup className="ui-date-input-popup" data-mode={mode} role="dialog" aria-label={mode === "range" ? "Choose date range" : "Choose date"}><Popover.Arrow /><Popover.Core className="ui-date-input-popup-core">{calendar}{actions}</Popover.Core></Popover.Popup></Popover.Positioner></Popover.Portal>;
  const body = <div ref={rootRef} className={["ui-date-input", className].filter(Boolean).join(" ")} data-mode={mode} data-display={display} data-open={display === "popover" && open ? "true" : undefined} data-invalid={!valid || undefined} onKeyDown={event => { if (event.key === "Escape" && explicit === "explicit" && dirty) { resetDraft(); if (display === "popover") changeOpen(false); } }}>
    {fields}
    {!valid && <p id={errorId} className="ui-date-input-error" role="alert">{!boundsValid ? "The date range is not available." : mode === "range" ? "Enter a valid start and end date in order." : "Enter a valid date."}</p>}
    {display === "inline" ? <>{calendar}{actions}</> : <>{popup}{!open && actions}</>}
    {name && (mode === "range" ? <><input type="hidden" name={`${name}-start`} value={committedValid ? committedStart ?? "" : ""} disabled={isDisabled || !formReady || !committedValid || !committedStart} /><input type="hidden" name={`${name}-end`} value={committedValid ? committedEnd ?? "" : ""} disabled={isDisabled || !formReady || !committedValid || !committedEnd} /></> : <input type="hidden" name={name} value={committedValid && typeof committed === "string" ? committed : ""} disabled={isDisabled || !formReady || !committedValid || typeof committed !== "string"} />)}
  </div>;
  return display === "inline" ? body : <Popover.Root mobilePresentation="drawer" open={open} onOpenChange={next => changeOpen(next)}>{body}</Popover.Root>;
});
DateInput.displayName = "DateInput";
