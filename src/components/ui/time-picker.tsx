"use client";

import * as React from "react";
import "./foundation.css";
import "./time-picker.css";

export type TimeOnlyValue = string | null;

export interface TimeOnlyConstraints {
  min?: string;
  max?: string;
  minuteStep?: number;
  required?: boolean;
  showSeconds?: boolean;
}

export function isValidTimeOnly(value: unknown, showSeconds = false): value is string {
  return typeof value === "string" && (showSeconds
    ? /^([01]\d|2[0-3]):[0-5]\d:[0-5]\d$/
    : /^([01]\d|2[0-3]):[0-5]\d$/).test(value);
}

export function isValidMinuteStep(step: number | undefined): boolean {
  return step === undefined || (Number.isInteger(step) && step > 0 && step <= 60 && 60 % step === 0);
}

const pad = (value: number) => String(value).padStart(2, "0");
const secondsOf = (value: string) => {
  const [hour, minute, second = 0] = value.split(":").map(Number);
  return hour * 3600 + minute * 60 + second;
};
const timeOf = (seconds: number, showSeconds = false) => `${pad(Math.floor(seconds / 3600))}:${pad(Math.floor(seconds / 60) % 60)}${showSeconds ? `:${pad(seconds % 60)}` : ""}`;

export function isValidTimeConfiguration({ min, max, minuteStep = 1, showSeconds = false }: TimeOnlyConstraints): boolean {
  if (!isValidMinuteStep(minuteStep)) return false;
  if (min !== undefined && !isValidTimeOnly(min, showSeconds)) return false;
  if (max !== undefined && !isValidTimeOnly(max, showSeconds)) return false;
  if (min !== undefined && max !== undefined && min > max) return false;
  const start = min ? secondsOf(min) : 0, end = max ? secondsOf(max) : 86399;
  const minute = Math.floor(start / 60);
  const first = minute % minuteStep === 0 ? (showSeconds ? start : minute * 60) : (minute + minuteStep - minute % minuteStep) * 60;
  return first <= end;
}

export function isAllowedTimeOnly(value: unknown, constraints: TimeOnlyConstraints = {}): value is string {
  if (!isValidTimeOnly(value, constraints.showSeconds) || !isValidTimeConfiguration(constraints)) return false;
  const { min, max, minuteStep = 1 } = constraints;
  return (!min || value >= min) && (!max || value <= max) && Number(value.slice(3, 5)) % minuteStep === 0;
}

export function timeOnlyError(value: unknown, constraints: TimeOnlyConstraints = {}): string | null {
  if (!isValidTimeConfiguration(constraints)) return "Time options are not available.";
  if (value == null || value === "") return constraints.required ? "Choose a time." : null;
  if (!isValidTimeOnly(value, constraints.showSeconds)) return `Enter a time in 24-hour ${constraints.showSeconds ? "HH:mm:ss" : "HH:mm"} format.`;
  if (!isAllowedTimeOnly(value, constraints)) return "Choose a time within the available range and minute step.";
  return null;
}

export interface TimePickerProps extends TimeOnlyConstraints, Omit<React.HTMLAttributes<HTMLDivElement>, "onChange" | "defaultValue"> {
  value?: TimeOnlyValue;
  defaultValue?: TimeOnlyValue;
  onValueChange?: (value: string) => void;
  hourCycle?: 12 | 24;
  disabled?: boolean;
  readOnly?: boolean;
}

type TimeMatch = { hour?: number; minute?: number; second?: number; period?: number };

// Search minutes, not all 86,400 seconds; a changed hour can clamp its lower units at a bound.
function nearestTime(target: number, constraints: TimeOnlyConstraints, match: TimeMatch = {}): string | null {
  const { min, max, minuteStep = 1, showSeconds = false } = constraints;
  const lower = min ? secondsOf(min) : 0, upper = max ? secondsOf(max) : 86399;
  let best: number | null = null;
  for (let hour = 0; hour < 24; hour++) {
    if (match.hour !== undefined && hour !== match.hour || match.period !== undefined && Math.floor(hour / 12) !== match.period) continue;
    for (let minute = 0; minute < 60; minute += minuteStep) {
      if (match.minute !== undefined && minute !== match.minute) continue;
      const base = hour * 3600 + minute * 60;
      const first = Math.max(0, lower - base), last = Math.min(showSeconds ? 59 : 0, upper - base);
      if (first > last) continue;
      const second = match.second ?? Math.max(first, Math.min(last, target % 60));
      if (second < first || second > last) continue;
      const candidate = base + second;
      if (best === null || Math.abs(candidate - target) < Math.abs(best - target)) best = candidate;
    }
  }
  return best === null ? null : timeOf(best, showSeconds);
}

interface WheelOption { label: string; value: number; time: string | null }

function TimeWheel({ label, value, options, disabled, readOnly, onChoose }: {
  label: string; value: number; options: WheelOption[]; disabled: boolean; readOnly: boolean; onChoose: (time: string) => void;
}) {
  const id = React.useId();
  const listRef = React.useRef<HTMLDivElement>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const frame = React.useRef<number | undefined>(undefined);
  const target = React.useRef<number | null>(null);
  const latest = React.useRef({ value, options, onChoose });
  latest.current = { value, options, onChoose };
  const [preview, setPreview] = React.useState(value);
  const typed = React.useRef({ text: "", at: 0 });
  const available = options.filter(option => option.time !== null);
  const index = options.findIndex(option => option.value === value);

  function align() {
    const list = listRef.current;
    if (!list) return;
    setPreview(latest.current.value);
    const current = latest.current.options.findIndex(option => option.value === latest.current.value);
    const row = list.firstElementChild as HTMLElement | null;
    if (!row?.offsetHeight) return;
    target.current = current * row.offsetHeight;
    list.scrollTop = target.current;
  }

  React.useEffect(() => {
    clearTimeout(timer.current);
    frame.current = requestAnimationFrame(align);
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(align) : null;
    if (listRef.current) observer?.observe(listRef.current);
    return () => { clearTimeout(timer.current); if (frame.current !== undefined) cancelAnimationFrame(frame.current); observer?.disconnect(); };
  }, [index, disabled, readOnly, options.map(option => option.time !== null).join("")]);

  function choose(option: WheelOption | undefined) {
    clearTimeout(timer.current);
    if (disabled || readOnly || !option?.time) { align(); return; }
    latest.current.onChoose(option.time);
    if (frame.current !== undefined) cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(align);
  }

  return <section className="ui-time-picker-column">
    <h3 id={id} className="ui-time-picker-label">{label}</h3>
    <div ref={listRef} role="spinbutton" tabIndex={disabled ? -1 : 0} aria-labelledby={id}
      aria-valuemin={available[0]?.value} aria-valuemax={available.at(-1)?.value} aria-valuenow={preview}
      aria-valuetext={options.find(option => option.value === preview)?.label} aria-disabled={disabled || undefined} aria-readonly={readOnly || undefined}
      className="ui-time-picker-list" data-base-ui-swipe-ignore="" data-disabled={disabled || undefined} data-readonly={readOnly || undefined}
      onScroll={event => {
        const list = event.currentTarget, height = (list.firstElementChild as HTMLElement | null)?.offsetHeight;
        if (!height || target.current !== null && Math.abs(list.scrollTop - target.current) < 1) return;
        target.current = null;
        if (disabled || readOnly) { align(); return; }
        const next = Math.max(0, Math.min(options.length - 1, Math.round(list.scrollTop / height)));
        setPreview(options[next].value);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => {
          const choices = latest.current.options;
          const closest = choices.reduce<WheelOption | undefined>((best, option, optionIndex) => option.time && (!best || Math.abs(optionIndex - next) < Math.abs(choices.indexOf(best) - next)) ? option : best, undefined);
          choose(closest);
        }, 120);
      }}
      onKeyDown={event => {
        if (disabled || readOnly || event.altKey || event.ctrlKey || event.metaKey) return;
        const position = available.findIndex(option => option.value === value);
        const delta = event.key === "ArrowUp" ? 1 : event.key === "ArrowDown" ? -1 : event.key === "PageUp" ? 5 : event.key === "PageDown" ? -5 : 0;
        if (delta || event.key === "Home" || event.key === "End") {
          event.preventDefault();
          choose(available[event.key === "Home" ? 0 : event.key === "End" ? available.length - 1 : Math.max(0, Math.min(available.length - 1, position + delta))]);
        } else if (/^[0-9ap]$/i.test(event.key)) {
          event.preventDefault();
          typed.current.text = Date.now() - typed.current.at < 700 ? typed.current.text + event.key : event.key;
          typed.current.at = Date.now();
          let option = available.find(item => Number.isNaN(Number(typed.current.text)) ? item.label.toLowerCase().startsWith(typed.current.text.toLowerCase()) : Number(item.label) === Number(typed.current.text));
          if (!option) { typed.current.text = event.key; option = available.find(item => item.label.toLowerCase().startsWith(event.key.toLowerCase()) || Number(item.label) === Number(event.key)); }
          choose(option);
        } else if (event.key === "Enter" || event.key === " ") { event.preventDefault(); choose(options.find(option => option.value === value)); }
      }}>
      {options.map(option => <div key={option.value} aria-hidden="true" className="ui-time-picker-option" data-value={option.value}
        data-selected={option.value === preview || undefined} data-disabled={!option.time || undefined}
        onClick={() => { listRef.current?.focus({ preventScroll: true }); choose(option); }}>{option.label}</div>)}
    </div>
  </section>;
}

export const TimePicker = React.forwardRef<HTMLDivElement, TimePickerProps>(function TimePicker({
  value, defaultValue = null, onValueChange, min, max, minuteStep = 1, required, showSeconds = false, hourCycle = 24,
  disabled = false, readOnly = false, className, style, ...props
}, ref) {
  const constraints = { min, max, minuteStep, required, showSeconds };
  const controlled = value !== undefined;
  const [internalValue, setInternalValue] = React.useState<TimeOnlyValue>(defaultValue);
  const [clock, setClock] = React.useState(0);
  React.useEffect(() => { const now = new Date(); setClock(now.getHours() * 3600 + now.getMinutes() * 60 + (showSeconds ? now.getSeconds() : 0)); }, [showSeconds]);
  const selected = controlled ? value ?? null : internalValue;
  const valid = isValidTimeConfiguration(constraints) && (selected === null || isAllowedTimeOnly(selected, constraints));
  const current = valid ? selected ?? nearestTime(clock, constraints) : null;
  const [hour, minute, second = 0] = (current ?? "00:00").split(":").map(Number);
  const period = Math.floor(hour / 12);
  function choose(next: string) {
    if (disabled || readOnly || !isAllowedTimeOnly(next, constraints)) return;
    if (!controlled) setInternalValue(next);
    if (next !== selected) onValueChange?.(next);
  }
  const columns = 2 + Number(showSeconds) + Number(hourCycle === 12);
  const wheels: { label: string; value: number; options: WheelOption[] }[] = current ? [
    { label: "Hours", value: hourCycle === 12 ? hour % 12 || 12 : hour, options: Array.from({ length: hourCycle }, (_, index) => {
      const display = hourCycle === 12 ? index + 1 : index, actual = hourCycle === 12 ? display % 12 + period * 12 : display;
      return { label: pad(display), value: display, time: nearestTime(actual * 3600 + minute * 60 + second, constraints, { hour: actual }) };
    }) },
    { label: "Minutes", value: minute, options: Array.from({ length: 60 / minuteStep }, (_, index) => {
      const next = index * minuteStep;
      return { label: pad(next), value: next, time: nearestTime(hour * 3600 + next * 60 + second, constraints, { hour, minute: next }) };
    }) },
    ...(showSeconds ? [{ label: "Seconds", value: second, options: Array.from({ length: 60 }, (_, next) => ({ label: pad(next), value: next, time: nearestTime(hour * 3600 + minute * 60 + next, constraints, { hour, minute, second: next }) })) }] : []),
    ...(hourCycle === 12 ? [{ label: "Period", value: period, options: ["AM", "PM"].map((label, next) => ({ label, value: next, time: nearestTime((hour % 12 + next * 12) * 3600 + minute * 60 + second, constraints, { period: next }) })) }] : []),
  ] : [];
  return <div {...props} ref={ref} className={["ui-time-picker", className].filter(Boolean).join(" ")}
    style={{ "--time-picker-columns": columns, ...style } as React.CSSProperties} data-invalid={!valid || undefined} data-disabled={disabled || undefined} data-preview={selected === null || undefined}>
    {!current ? <p className="ui-error ui-error--caption" role="alert">Time options are not available.</p> : <div className="ui-time-picker-columns">
      {wheels.map(wheel => <TimeWheel key={wheel.label} {...wheel} disabled={disabled} readOnly={readOnly} onChoose={choose} />)}
    </div>}
  </div>;
});

TimePicker.displayName = "TimePicker";
