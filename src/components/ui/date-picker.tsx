"use client";

import * as React from "react";
import { Check } from "lucide-react";
import { Button, IconButton } from "./button";
import { Combobox } from "./combobox";
import { Select } from "./select";
import { Separator } from "./separator";
import "./date-picker.css";

export type DatePickerMode = "single" | "range" | "multiple";
export type DatePickerRange = { start: string; end: string | null };
export type DatePickerValue = string | DatePickerRange | string[] | null;
export type DatePickerDisabledDate = (date: string) => boolean;
export type DatePickerPreset = { id: string; label: string; value: { start: string; end: string } };

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
export type DatePickerFormat = "locale" | "DD/MM/YYYY" | "MM/DD/YYYY" | "YYYY-MM-DD" | "DD/MM/YY" | "MM/DD/YY" | "YY-MM-DD";
export interface DatePickerFormatOptions { locale?: string; dateFormat?: DatePickerFormat }
const MIN_DATE = "0001-01-01";
const MAX_DATE = "9999-12-31";
const pad = (value: number) => String(value).padStart(2, "0");

function makeUtcDate(year: number, month: number, day: number) {
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month, day);
  return date;
}
function dateFromParts(year: number, month: number, day: number) { return `${String(year).padStart(4, "0")}-${pad(month)}-${pad(day)}`; }
function daysInMonth(year: number, month: number) { return makeUtcDate(year, month, 0).getUTCDate(); }

/** Date-only helpers use UTC only as a neutral arithmetic calendar. */
export function isValidDateOnly(value: string): boolean {
  const match = DATE_PATTERN.exec(value);
  if (!match) return false;
  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText), month = Number(monthText), day = Number(dayText);
  if (year < 1 || year > 9999 || month < 1 || month > 12 || day < 1) return false;
  const date = makeUtcDate(year, month - 1, day);
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}
export function resolveDateFormat(options: DatePickerFormatOptions = {}): string {
  if (options.dateFormat && options.dateFormat !== "locale") return options.dateFormat;
  return new Intl.DateTimeFormat(options.locale ?? "en-GB", { year: "numeric", month: "2-digit", day: "2-digit", calendar: "gregory", numberingSystem: "latn", timeZone: "UTC" })
    .formatToParts(makeUtcDate(2006, 10, 22)).map(part => part.type === "year" ? "YYYY" : part.type === "month" ? "MM" : part.type === "day" ? "DD" : part.value.replace(/[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "")).join("");
}
function withDateSeparators(value: string, format: string): string {
  const width=(format.match(/YYYY|YY|MM|DD/g)??[]).reduce((n,token)=>n+token.length,0);
  if (!new RegExp(`^\\d{${width}}$`).test(value)) return value;
  let offset = 0;
  return format.replace(/YYYY|YY|MM|DD/g, token => { const part = value.slice(offset, offset + token.length); offset += token.length; return part; });
}
export function parseDisplayDate(value: string, options: DatePickerFormatOptions = {}): string | null {
  const format = resolveDateFormat(options);
  const order = format.match(/YYYY|YY|MM|DD/g) ?? [];
  const escaped = format.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp("^" + escaped.replace(/YYYY|YY|MM|DD/g, token => `(\\d{${token.length}})`) + "$");
  const match = pattern.exec(withDateSeparators(value.trim().replace(/[\u061c\u200e\u200f]/g, ""), format));
  if (!match) return null;
  const parts = Object.fromEntries(order.map((token, index) => [token, match[index + 1]]));
  const iso = `${parts.YYYY ?? `20${parts.YY}`}-${parts.MM}-${parts.DD}`;
  return isValidDateOnly(iso) ? iso : null;
}
export function formatDisplayDate(value: string | null | undefined, options: DatePickerFormatOptions = {}): string {
  if (!value || !isValidDateOnly(value)) return "";
  const [year, month, day] = value.split("-");
  const format = resolveDateFormat(options);
  if (/(^|[^Y])YY([^Y]|$)/.test(format) && !year.startsWith("20")) return value;
  return format.replace(/YYYY|YY|MM|DD/g, token => token === "YYYY" ? year : token === "YY" ? year.slice(2) : token === "MM" ? month : day);
}
export function compareDateOnly(a: string, b: string) { return a < b ? -1 : a > b ? 1 : 0; }
export function addDateDays(value: string, amount: number): string {
  if (!isValidDateOnly(value) || !Number.isSafeInteger(amount)) return value;
  const [year, month, day] = value.split("-").map(Number);
  const date = makeUtcDate(year, month - 1, day);
  const minTime = makeUtcDate(1, 0, 1).getTime(), maxTime = makeUtcDate(9999, 11, 31).getTime();
  const target = date.getTime() + amount * 86400000;
  if (target <= minTime) return MIN_DATE;
  if (target >= maxTime) return MAX_DATE;
  date.setTime(target);
  const nextYear = date.getUTCFullYear();
  if (nextYear < 1) return MIN_DATE;
  if (nextYear > 9999) return MAX_DATE;
  return dateFromParts(nextYear, date.getUTCMonth() + 1, date.getUTCDate());
}
export function addDateMonths(value: string, amount: number): string {
  if (!isValidDateOnly(value) || !Number.isSafeInteger(amount)) return value;
  const [year, month, day] = value.split("-").map(Number);
  const absoluteMonth = year * 12 + month - 1 + Math.trunc(amount);
  const nextYear = Math.floor(absoluteMonth / 12);
  const nextMonth = absoluteMonth - nextYear * 12 + 1;
  if (nextYear < 1) return dateFromParts(1, 1, 1);
  if (nextYear > 9999) return dateFromParts(9999, 12, Math.min(day, 31));
  return dateFromParts(nextYear, nextMonth, Math.min(day, daysInMonth(nextYear, nextMonth)));
}
export function getCalendarDates(month: string): string[] {
  const first = isValidDateOnly(`${month.slice(0, 7)}-01`) ? `${month.slice(0, 7)}-01` : `${todayDate().slice(0, 7)}-01`;
  const [year, monthNumber] = first.split("-").map(Number);
  const mondayOffset = (makeUtcDate(year, monthNumber - 1, 1).getUTCDay() + 6) % 7;
  return Array.from({ length: 42 }, (_, index) => { const date=makeUtcDate(year,monthNumber-1,1+index-mondayOffset);return dateFromParts(date.getUTCFullYear(),date.getUTCMonth()+1,date.getUTCDate()); });
}

function isRangeValue(value: DatePickerValue): value is DatePickerRange { return typeof value === "object" && value !== null && !Array.isArray(value) && "start" in value; }
function todayDate(utc = false) { const date = new Date(); return dateFromParts(Math.min(9999, Math.max(1, utc ? date.getUTCFullYear() : date.getFullYear())), (utc ? date.getUTCMonth() : date.getMonth()) + 1, utc ? date.getUTCDate() : date.getDate()); }
function validBound(value: string | undefined) { return value === undefined || isValidDateOnly(value); }
function boundsAreValid(min?: string, max?: string) { return validBound(min) && validBound(max) && (!min || !max || compareDateOnly(min, max) <= 0); }
function inBounds(date: string, min?: string, max?: string, isDateDisabled?: DatePickerDisabledDate) {
  if (!isValidDateOnly(date) || !boundsAreValid(min, max)) return false;
  if (min && compareDateOnly(date, min) < 0) return false;
  if (max && compareDateOnly(date, max) > 0) return false;
  try { return !isDateDisabled?.(date); } catch { return false; }
}
function normalizeMonth(value: string | null | undefined) { return value && isValidDateOnly(value) ? `${value.slice(0, 7)}-01` : `${todayDate().slice(0, 7)}-01`; }
function boundedMonth(value: string, min?: string, max?: string) {
  const month = normalizeMonth(value);
  if (min && month < normalizeMonth(min)) return normalizeMonth(min);
  if (max && month > normalizeMonth(max)) return normalizeMonth(max);
  return month;
}
function rangeDateCount(start: string, end: string) {
  const time = (date: string) => makeUtcDate(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10))).getTime();
  return Math.round((time(end) - time(start)) / 86400000) + 1;
}
function rangeLabel(start: string, end: string, locale: string, style: "default" | "short" | "full" = "default") {
  const sameMonth = start.slice(0, 7) === end.slice(0, 7);
  const full = style === "full", short = style === "short" || (!full && !sameMonth);
  const formatter = new Intl.DateTimeFormat(locale, { day: "numeric", month: full ? "long" : "short", year: short ? "2-digit" : "numeric", timeZone: "UTC", calendar: "gregory", numberingSystem: "latn" });
  const date = (value: string) => makeUtcDate(Number(value.slice(0, 4)), Number(value.slice(5, 7)) - 1, Number(value.slice(8, 10)));
  const count = rangeDateCount(start, end);
  return `${formatter.formatRange(date(start), date(end)).replace(/\s*[–—]\s*/g, "–")} · ${short ? `${count}d` : `${count} ${count === 1 ? "day" : "days"}`}`;
}
/** The preview and every activation share the same inclusive minimum span. */
function rangeCandidate(anchor: string, target: string, minimum: number | undefined, maximum: number | undefined, min?: string, max?: string, unavailable?: DatePickerDisabledDate): { start: string; end: string } | null {
  if (!inBounds(anchor, min, max, unavailable) || !inBounds(target, min, max, unavailable)) return null;
  const direction = target < anchor ? -1 : 1;
  const length = rangeDateCount(target < anchor ? target : anchor, target < anchor ? anchor : target);
  const endpoint = length < (minimum ?? 1) ? addDateDays(anchor, direction * (Math.max(1, minimum ?? 1) - 1)) : target;
  const result = endpoint < anchor ? { start: endpoint, end: anchor } : { start: anchor, end: endpoint };
  const count = rangeDateCount(result.start, result.end);
  return inBounds(endpoint, min, max, unavailable) && count >= (minimum ?? 0) && (maximum === undefined || count <= maximum) ? result : null;
}
function validValue(value: DatePickerValue, mode: DatePickerMode) {
  if (value === null) return true;
  if (mode === "single") return typeof value === "string" && isValidDateOnly(value);
  if (mode === "multiple") return Array.isArray(value) && value.every(isValidDateOnly) && new Set(value).size === value.length;
  if (!isRangeValue(value) || !isValidDateOnly(value.start)) return false;
  return value.end === null || (isValidDateOnly(value.end) && compareDateOnly(value.start, value.end) <= 0);
}
// Search at most one year around the bounded candidate; month navigation exposes later availability.
function findInitialDate(value: DatePickerValue, min?: string, max?: string, isDateDisabled?: DatePickerDisabledDate, referenceDate = todayDate()) {
  const selected = typeof value === "string" ? value : isRangeValue(value) ? value.start : null;
  let candidate = selected && isValidDateOnly(selected) ? selected : referenceDate;
  if (min && compareDateOnly(candidate, min) < 0) candidate = min;
  if (max && compareDateOnly(candidate, max) > 0) candidate = max;
  if (inBounds(candidate, min, max, isDateDisabled)) return candidate;
  const lower = min ?? MIN_DATE, upper = max ?? MAX_DATE;
  const span = Math.max(0, Math.round((makeUtcDate(Number(upper.slice(0, 4)), Number(upper.slice(5, 7)) - 1, Number(upper.slice(8, 10))).getTime() - makeUtcDate(Number(lower.slice(0, 4)), Number(lower.slice(5, 7)) - 1, Number(lower.slice(8, 10))).getTime()) / 86400000));
  for (let offset = 1; offset <= Math.min(span, 366); offset += 1) {
    const forward = addDateDays(candidate, offset);
    if (compareDateOnly(forward, upper) <= 0 && inBounds(forward, min, max, isDateDisabled)) return forward;
    const backward = addDateDays(candidate, -offset);
    if (compareDateOnly(backward, lower) >= 0 && inBounds(backward, min, max, isDateDisabled)) return backward;
  }
  return candidate;
}
function findNearestAvailable(date: string, min?: string, max?: string, isDateDisabled?: DatePickerDisabledDate) {
  if (inBounds(date, min, max, isDateDisabled)) return date;
  const lower = min ?? MIN_DATE, upper = max ?? MAX_DATE;
  const span = Math.max(0, Math.round((makeUtcDate(Number(upper.slice(0, 4)), Number(upper.slice(5, 7)) - 1, Number(upper.slice(8, 10))).getTime() - makeUtcDate(Number(lower.slice(0, 4)), Number(lower.slice(5, 7)) - 1, Number(lower.slice(8, 10))).getTime()) / 86400000));
  for (let offset = 1; offset <= Math.min(span, 366); offset += 1) {
    const forward = addDateDays(date, offset);
    if (compareDateOnly(forward, upper) <= 0 && inBounds(forward, min, max, isDateDisabled)) return forward;
    const backward = addDateDays(date, -offset);
    if (compareDateOnly(backward, lower) >= 0 && inBounds(backward, min, max, isDateDisabled)) return backward;
  }
  return date;
}
function monthValue(year: number, month: number) { return dateFromParts(Math.min(9999, Math.max(1, year)), Math.min(12, Math.max(1, month)), 1); }
function setMonthPreservingDay(month: string, activeDate: string) { const year = Number(month.slice(0, 4)), monthNumber = Number(month.slice(5, 7)); return dateFromParts(year, monthNumber, Math.min(Number(activeDate.slice(8, 10)), daysInMonth(year, monthNumber))); }
function availableDateInMonth(month: string, preferred: string, min?: string, max?: string, isDateDisabled?: DatePickerDisabledDate) {
  const first = normalizeMonth(month), year = Number(first.slice(0, 4)), monthNumber = Number(first.slice(5, 7));
  const last = dateFromParts(year, monthNumber, daysInMonth(year, monthNumber));
  const lower = min && min > first ? min : first, upper = max && max < last ? max : last;
  const candidate = setMonthPreservingDay(first, preferred);
  if (!boundsAreValid(lower, upper)) return candidate;
  return findNearestAvailable(candidate < lower ? lower : candidate > upper ? upper : candidate, lower, upper, isDateDisabled);
}

function ChevronLeft() { return <svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" strokeWidth="2"><path d="m14 6-6 6 6 6" fill="none" /></svg>; }
function ChevronRight() { return <svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" strokeWidth="2"><path d="m10 6 6 6-6 6" fill="none" /></svg>; }
function ChevronDown() { return <svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" strokeWidth="2"><path d="m6 9 6 6 6-6" fill="none" /></svg>; }

export interface DatePickerProps {
  mode?: DatePickerMode; value?: DatePickerValue; defaultValue?: DatePickerValue;
  onValueChange?: (value: DatePickerValue) => void; onValidityChange?: (valid: boolean) => void;
  min?: string; max?: string; minSelectedDates?: number; maxSelectedDates?: number; isDateDisabled?: DatePickerDisabledDate;
  disabled?: boolean; invalid?: boolean; locale?: string; commitMode?: "immediate" | "explicit";
  numberOfMonths?: 1 | 2; name?: string; className?: string; label?: React.ReactNode; footer?: React.ReactNode;
  /** Let the enclosing overlay/card own border and padding. */
  embedded?: boolean;
  /** Caller-resolved ISO ranges. Uses the same review and validation as calendar selection. */
  presets?: readonly DatePickerPreset[];
  /** Footer selector by default. A two-calendar sidebar falls back to the footer in compact layouts. */
  presetPlacement?: "footer" | "sidebar";
}

export interface DayOfMonthPickerProps {
  /** Bare date grid, optionally placed on one subtle surface. */
  variant?: "bare" | "subtle";
  value?: readonly number[];
  defaultValue?: readonly number[];
  onValueChange?: (value: number[]) => void;
  disabled?: boolean;
  label?: string;
  className?: string;
}

/** Selects recurring month-day integers; these are not civil dates. */
export function DayOfMonthPicker({ variant = "bare", value, defaultValue = [], onValueChange, disabled = false, label = "Days of the month", className }: DayOfMonthPickerProps) {
  const [internal, setInternal] = React.useState<number[]>([...defaultValue]);
  const selected = [...new Set((value ?? internal).filter(day => Number.isInteger(day) && day >= 1 && day <= 31))].sort((a, b) => a - b);
  const [active, setActive] = React.useState(1);
  const refs = React.useRef<Array<HTMLButtonElement | null>>([]);
  const choose = (day: number) => {
    const next = [...selected.filter(item => item !== day), ...(selected.includes(day) ? [] : [day])].sort((a, b) => a - b);
    if (value === undefined) setInternal(next);
    onValueChange?.(next);
  };
  return <div role="group" aria-label={label} data-variant={variant} className={["ui-day-of-month-picker", className].filter(Boolean).join(" ")} onKeyDown={event => {
    const offset = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : event.key === "ArrowDown" ? 7 : event.key === "ArrowUp" ? -7 : 0;
    if (!offset && event.key !== "Home" && event.key !== "End") return;
    event.preventDefault();
    const next = event.key === "Home" ? 1 : event.key === "End" ? 31 : Math.max(1, Math.min(31, active + offset));
    setActive(next);
    refs.current[next - 1]?.focus();
  }}>
    {Array.from({ length: 31 }, (_, index) => index + 1).map(day => <Button key={day} ref={node => { refs.current[day - 1] = node; }} type="button" size="sm" variant={selected.includes(day) ? "solid" : "ghost"} aria-pressed={selected.includes(day)} aria-label={`Day ${day}`} disabled={disabled} tabIndex={active === day ? 0 : -1} onFocus={() => setActive(day)} onClick={() => choose(day)}>{day}</Button>)}
  </div>;
}

type CalendarProps = {
  disabled?: boolean; today?: string; id: string; month: string; locale: string; selected: DatePickerValue; mode: DatePickerMode; min?: string; max?: string;
  isDateDisabled?: DatePickerDisabledDate; activeDate: string; hoverDate: string | null; panelIndex: number; minSelectedDates?: number; maxSelectedDates?: number;
  dayRefs: React.MutableRefObject<Map<string, HTMLButtonElement>>; onActiveDateChange: (date: string) => void;
  onHoverDateChange: (date: string | null) => void; onSelect: (date: string) => void; onMonthChange: (month: string) => void;
  descriptionId?: string;
}

const monthItems = (locale: string) => Array.from({ length: 12 }, (_, i) => ({ value: String(i + 1), label: new Intl.DateTimeFormat(locale, { month: "long", timeZone: "UTC", calendar: "gregory", numberingSystem: "latn" }).format(makeUtcDate(2024, i, 1)) }));
function MonthYearCombobox({ id, month, locale, disabled, min, max, onMonthChange }: { id: string; month: string; locale: string; disabled: boolean; min?: string; max?: string; onMonthChange: (month: string) => void }) {
  const [yearQuery, setYearQuery] = React.useState("");
  const [yearOpen, setYearOpen] = React.useState(false);
  const yearList = React.useRef<HTMLDivElement>(null);
  const year = Number(month.slice(0, 4)), monthNumber = Number(month.slice(5, 7));
  const names = monthItems(locale);
  const lower = min ? Number(min.slice(0, 4)) : 1, upper = max ? Number(max.slice(0, 4)) : 9999;
  const first = Math.max(lower, Math.min(year - 30, upper - 60));
  const yearValues = new Set(Array.from({ length: Math.max(0, Math.min(61, upper - first + 1)) }, (_, i) => first + i));
  if (/^\d{1,4}$/.test(yearQuery)) { const candidate = Number(yearQuery); if (candidate >= lower && candidate <= upper) yearValues.add(candidate); }
  const years = [...yearValues].sort((a, b) => a - b).map(value => ({ value: String(value), label: yearQuery && Number(yearQuery) === value ? yearQuery : String(value) }));
  const availableMonths = names.filter(item => { const next = monthValue(year, Number(item.value)); return next === boundedMonth(next, min, max); });
  React.useEffect(() => {
    if (!yearOpen || yearQuery) return;
    const frame = requestAnimationFrame(() => {
      const list = yearList.current, selected = list?.querySelector<HTMLElement>(`[data-year="${year}"]`);
      if (list && selected) list.scrollTop += selected.getBoundingClientRect().top - list.getBoundingClientRect().top;
    });
    return () => cancelAnimationFrame(frame);
  }, [yearOpen, yearQuery, year]);
  const labelMonth = names[monthNumber - 1].label;
  const changeMonth = (next: number) => onMonthChange(monthValue(year, next));
  const changeYear = (next: number) => onMonthChange(monthValue(next, monthNumber));
  return <div className="ui-date-picker-month-year" aria-label={`Calendar ${id}`}>
    <Combobox.Root items={availableMonths} value={String(monthNumber)} onValueChange={value => { if (value) changeMonth(Number(value)); }}>
      <Combobox.Trigger render={<Button type="button" variant="ghost" size="sm" className="ui-date-picker-month-trigger" disabled={disabled} aria-label={`Choose month, ${labelMonth}`} />}>{labelMonth}<ChevronDown /></Combobox.Trigger>
      <Combobox.Portal><Combobox.Positioner><Combobox.Popup className="ui-date-picker-search-popup ui-date-picker-month-popup" aria-label="Choose month"><Combobox.InputGroup><Combobox.Input aria-label="Search months" placeholder="Search months" /></Combobox.InputGroup><Combobox.List>{(item: { value: string; label: string }) => <Combobox.Item key={item.value} value={item.value}>{item.label}<Combobox.ItemIndicator><Check aria-hidden="true" /></Combobox.ItemIndicator></Combobox.Item>}</Combobox.List><Combobox.Empty>No months found.</Combobox.Empty></Combobox.Popup></Combobox.Positioner></Combobox.Portal>
    </Combobox.Root>
    <Combobox.Root items={years} value={String(year)} open={yearOpen} onOpenChange={open => { setYearOpen(open); setYearQuery(""); }} inputValue={yearQuery} onInputValueChange={setYearQuery} onValueChange={value => { if (value) changeYear(Number(value)); }}>
      <Combobox.Trigger render={<Button type="button" variant="ghost" size="sm" className="ui-date-picker-year-trigger" disabled={disabled} aria-label={`Choose year, ${year}`} />}>{year}<ChevronDown /></Combobox.Trigger>
      <Combobox.Portal><Combobox.Positioner><Combobox.Popup className="ui-date-picker-search-popup ui-date-picker-year-popup" aria-label="Choose year"><Combobox.InputGroup><Combobox.Input aria-label="Search years" placeholder="Year" inputMode="numeric" /></Combobox.InputGroup><Combobox.List ref={yearList} className="ui-date-picker-year-list">{(item: { value: string; label: string }) => <Combobox.Item key={item.value} value={item.value} data-year={item.value}>{item.label}<Combobox.ItemIndicator><Check aria-hidden="true" /></Combobox.ItemIndicator></Combobox.Item>}</Combobox.List><Combobox.Empty>No years found.</Combobox.Empty></Combobox.Popup></Combobox.Positioner></Combobox.Portal>
    </Combobox.Root>
  </div>;
}

function Calendar({ disabled = false, today, id, month, locale, selected, mode, min, max, minSelectedDates, maxSelectedDates, isDateDisabled, activeDate, hoverDate, panelIndex, dayRefs, onActiveDateChange, onHoverDateChange, onSelect, onMonthChange, descriptionId }: CalendarProps) {
  const monthNumber = Number(month.slice(5, 7)), year = Number(month.slice(0, 4));
  const monthLabel = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC", calendar: "gregory", numberingSystem: "latn" }).format(makeUtcDate(year, monthNumber - 1, 1));
  const dates = getCalendarDates(month), selectedStart = typeof selected === "string" ? selected : isRangeValue(selected) ? selected.start : null, selectedEnd = isRangeValue(selected) ? selected.end : null;
  const anchor = isRangeValue(selected) && selected.end === null ? selected.start : null;
  const previewTarget = hoverDate ?? ((minSelectedDates ?? 0) > 1 ? anchor : null);
  const preview = mode === "range" && anchor && previewTarget ? rangeCandidate(anchor, previewTarget, minSelectedDates, maxSelectedDates, min, max, isDateDisabled) : null;
  const previewStart = preview?.start ?? null, previewFinish = preview?.end ?? null;
  const committedStart = isRangeValue(selected) && selected.end ? (compareDateOnly(selected.start, selected.end) <= 0 ? selected.start : selected.end) : null;
  const committedEnd = isRangeValue(selected) && selected.end ? (compareDateOnly(selected.start, selected.end) <= 0 ? selected.end : selected.start) : null;
  const headingId = `${id}-month-${panelIndex}-${month.slice(0, 7).replace("-", "")}`;
  const mondayIndex = (date: string) => (makeUtcDate(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10))).getUTCDay() + 6) % 7;
  function keyDown(event: React.KeyboardEvent<HTMLButtonElement>, date: string) {
    let next: string | null = null;
    if (event.key === "ArrowLeft") next = addDateDays(date, -1); if (event.key === "ArrowRight") next = addDateDays(date, 1);
    if (event.key === "ArrowUp") next = addDateDays(date, -7); if (event.key === "ArrowDown") next = addDateDays(date, 7);
    if (event.key === "Home") next = addDateDays(date, -mondayIndex(date)); if (event.key === "End") next = addDateDays(date, 6 - mondayIndex(date));
    if (event.key === "PageUp") next = addDateMonths(date, event.shiftKey ? -12 : -1); if (event.key === "PageDown") next = addDateMonths(date, event.shiftKey ? 12 : 1);
    if (next && next !== date) { event.preventDefault(); onActiveDateChange(next); return; }
    if (event.key === "Enter" || event.key === " ") { event.preventDefault(); if (inBounds(date, min, max, isDateDisabled)) onSelect(date); }
  }
  const changeMonth = (delta: number) => onMonthChange(addDateMonths(month, delta));
  return <section className="ui-date-picker-calendar" aria-labelledby={headingId} data-panel={panelIndex}>
    <div className="ui-date-picker-calendar-header"><div className="ui-date-picker-panel-toolbar"><MonthYearCombobox id={headingId} month={month} locale={locale} disabled={disabled} min={min} max={max} onMonthChange={onMonthChange} /><h3 id={headingId} className="ui-date-picker-calendar-title">{monthLabel}</h3></div><div className="ui-date-picker-nav"><IconButton type="button" variant="ghost" size="icon-sm" icon={<ChevronLeft />} disabled={disabled || month === "0001-01-01" || boundedMonth(addDateMonths(month, -1), min, max) === month} aria-label={`Previous month (${monthLabel})`} onClick={() => changeMonth(-1)} /><IconButton type="button" variant="ghost" size="icon-sm" icon={<ChevronRight />} disabled={disabled || month === "9999-12-01" || boundedMonth(addDateMonths(month, 1), min, max) === month} aria-label={`Next month (${monthLabel})`} onClick={() => changeMonth(1)} /></div></div>
    <div className="ui-date-picker-weekdays" role="row" aria-hidden="true">{["M", "T", "W", "T", "F", "S", "S"].map((day, index) => <span key={`${day}-${index}`}>{day}</span>)}</div>
    <div className="ui-date-picker-grid" role="grid" aria-labelledby={headingId}>{Array.from({ length: 6 }, (_, week) => <div role="row" className="ui-date-picker-week" key={week}>{dates.slice(week * 7, week * 7 + 7).map((date, columnIndex) => {
      const index = week * 7 + columnIndex, inMonth = date.slice(0, 7) === month.slice(0, 7), selectable = inBounds(date, min, max, isDateDisabled), dateDisabled = disabled || !selectable || (!inMonth && !isValidDateOnly(date));
      const selectedDates = Array.isArray(selected) ? selected : [];
      const isStart = inMonth && date === committedStart, isEnd = inMonth && date === committedEnd;
      const isSelected = inMonth && (mode === "multiple" ? selectedDates.includes(date) : mode === "range" ? (date === (isRangeValue(selected) ? selected.start : null) || date === selectedEnd) : date === selectedStart);
      const isPreview = inMonth && Boolean(previewStart && previewFinish && compareDateOnly(date, previewStart) >= 0 && compareDateOnly(date, previewFinish) <= 0);
      const isCommittedRange = inMonth && Boolean(committedStart && committedEnd && compareDateOnly(date, committedStart) >= 0 && compareDateOnly(date, committedEnd) <= 0);
      const isActive = inMonth && date === activeDate;
      const dayLabel = isValidDateOnly(date) ? new Intl.DateTimeFormat(locale, { dateStyle: "full", timeZone: "UTC", calendar: "gregory", numberingSystem: "latn" }).format(makeUtcDate(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10)))) : date;
      const atLimit = mode === "multiple" && maxSelectedDates !== undefined && selectedDates.length >= maxSelectedDates && !selectedDates.includes(date);
      const unavailableEnd = mode === "range" && anchor !== null && rangeCandidate(anchor, date, minSelectedDates, maxSelectedDates, min, max, isDateDisabled) === null;
      const cellClasses = ["ui-date-picker-cell", !inMonth ? "is-outside" : "", isCommittedRange ? "is-in-range" : "", isPreview ? "is-hover-range" : "", date === previewStart ? "is-hover-start" : "", date === previewFinish ? "is-hover-end" : "", isPreview && columnIndex === 0 && date !== previewStart ? "is-hover-row-start" : "", isPreview && columnIndex === 6 && date !== previewFinish ? "is-hover-row-end" : "", isCommittedRange && columnIndex === 0 && date !== committedStart ? "is-range-row-start" : "", isCommittedRange && columnIndex === 6 && date !== committedEnd ? "is-range-row-end" : "", isStart ? "is-range-start" : "", isEnd ? "is-range-end" : ""].filter(Boolean).join(" ");
      return <div className={cellClasses} data-preview-start={date === previewStart ? "true" : undefined} data-preview-end={date === previewFinish ? "true" : undefined} role="gridcell" aria-selected={isSelected} key={`${panelIndex}-${date}-${index}`}>
        <button type="button" className="ui-date-picker-day" data-date={date} data-active={isActive ? "true" : undefined} data-selected={isSelected ? "true" : undefined} data-today={date === today ? "true" : undefined} aria-label={dayLabel} aria-describedby={anchor && (minSelectedDates ?? 0) > 1 ? descriptionId : undefined} aria-pressed={isSelected} aria-disabled={dateDisabled || atLimit || unavailableEnd} disabled={dateDisabled} tabIndex={isActive && !dateDisabled ? 0 : -1} ref={element => { const key = `${panelIndex}:${date}`; if (element && isActive) dayRefs.current.set(key, element); else if (!element) dayRefs.current.delete(key); }} onClick={() => { onActiveDateChange(date); if (!dateDisabled) onSelect(date); }} onFocus={() => { if (selectable) onHoverDateChange(date); }} onPointerEnter={event => { if (event.pointerType === "mouse" && selectable) onHoverDateChange(date); }} onPointerLeave={event => { if (event.pointerType === "mouse") onHoverDateChange(null); }} onKeyDown={event => keyDown(event, date)}>{isValidDateOnly(date) ? Number(date.slice(8, 10)) : ""}</button>
      </div>;
    })}</div>)}</div>
    {!dates.some(date => date.slice(0, 7) === month.slice(0, 7) && inBounds(date, min, max, isDateDisabled)) && <p className="ui-date-picker-availability" role="status">No available dates this month.</p>}
  </section>;
}

export const DatePicker = React.forwardRef<HTMLDivElement, DatePickerProps>(function DatePicker({ mode = "single", value, defaultValue = mode === "multiple" ? [] : null, onValueChange, onValidityChange, min, max, minSelectedDates, maxSelectedDates, isDateDisabled, disabled = false, invalid = false, locale = "en-GB", commitMode, numberOfMonths, name, className, label, footer, embedded = false, presets, presetPlacement = "footer" }, ref) {
  const id = React.useId(), isControlled = value !== undefined;
  const [internalValue, setInternalValue] = React.useState<DatePickerValue>(defaultValue);
  const selected = isControlled ? value ?? null : internalValue;
  const selectedValid = validValue(selected, mode);
  const effectiveCommitMode = commitMode ?? (mode === "range" || mode === "multiple" ? "explicit" : "immediate");
  const monthCount = numberOfMonths ?? (mode === "range" ? 2 : 1);
  const [clockReady, setClockReady] = React.useState(false);
  // Hydration starts from one UTC seed, then resolves the browser-local date.
  const initial = findInitialDate(selectedValid ? selected : null, min, max, isDateDisabled, todayDate(true));
  const [activeDates, setActiveDates] = React.useState(() => [initial, availableDateInMonth(addDateMonths(normalizeMonth(initial), 1), initial, min, max, isDateDisabled)]);
  const [months, setMonths] = React.useState(() => [normalizeMonth(initial), boundedMonth(addDateMonths(normalizeMonth(initial), 1), min, max)]);
  const monthsRef = React.useRef(months);
  monthsRef.current = months;
  const [hoverDate, setHoverDate] = React.useState<string | null>(null);
  const [presetChoice, setPresetChoice] = React.useState<string | null>(null);
  const [presetOpen, setPresetOpen] = React.useState(false);
  const customFocus = React.useRef(false);
  const [draft, setDraft] = React.useState<DatePickerValue>(selected);
  const dayRefs = React.useRef<Map<string, HTMLButtonElement>>(new Map());
  const rootRef = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => rootRef.current as HTMLDivElement);
  const boundsInvalid = !boundsAreValid(min, max);
  const countConfigInvalid = (minSelectedDates !== undefined && (!Number.isSafeInteger(minSelectedDates) || minSelectedDates < 0)) || (maxSelectedDates !== undefined && (!Number.isSafeInteger(maxSelectedDates) || maxSelectedDates < 0)) || (minSelectedDates !== undefined && maxSelectedDates !== undefined && minSelectedDates > maxSelectedDates) || (mode === "single" && (minSelectedDates !== undefined || maxSelectedDates !== undefined));
  const countOf = (v: DatePickerValue) => typeof v === "string" ? 1 : isRangeValue(v) ? (v.end ? rangeDateCount(v.start, v.end) : 0) : Array.isArray(v) ? v.length : 0;
  const datesAreAvailable = (v: DatePickerValue) => {
    if (!validValue(v, mode)) return false;
    const dates = typeof v === "string" ? [v] : isRangeValue(v) ? [v.start, ...(v.end ? [v.end] : [])] : Array.isArray(v) ? v : [];
    return dates.every(date => inBounds(date, min, max, isDateDisabled));
  };
  const privateMinimum = mode !== "single" && (minSelectedDates ?? 0) > 0;
  const current = effectiveCommitMode === "explicit" || privateMinimum ? draft : selected;
  const currentCount = countOf(current), selectedCount = countOf(selected);
  const countValid = countConfigInvalid ? false : (minSelectedDates === undefined || currentCount >= minSelectedDates) && (maxSelectedDates === undefined || currentCount <= maxSelectedDates);
  const selectedCountValid = countConfigInvalid ? false : (minSelectedDates === undefined || selectedCount >= minSelectedDates) && (maxSelectedDates === undefined || selectedCount <= maxSelectedDates);
  const valueValid = datesAreAvailable(current);
  const validity = !invalid && !boundsInvalid && !countConfigInvalid && selectedValid && valueValid && countValid;
  const hasError = invalid || boundsInvalid || countConfigInvalid || !selectedValid || !datesAreAvailable(selected);
  React.useEffect(() => {
    setClockReady(true);
    setDraft(selected);
    const next = findInitialDate(selectedValid ? selected : null, min, max, isDateDisabled);
    const month = normalizeMonth(next);
    const existingPanel = monthsRef.current.slice(0, monthCount === 2 ? 2 : 1).findIndex(item => item === month);
    const panel = existingPanel < 0 ? 0 : existingPanel;
    setActiveDates(dates => dates.map((date, index) => index === panel ? next : availableDateInMonth(monthsRef.current[index], date, min, max, isDateDisabled)));
    setMonths(items => items.map((item, index) => boundedMonth(existingPanel < 0 && index === 0 ? month : item, min, max)));
  }, [selected, selectedValid, mode, min, max, isDateDisabled, locale, monthCount]);
  React.useEffect(() => { onValidityChange?.(validity); }, [validity, onValidityChange]);

  const emit = (next: DatePickerValue, allowUnderMinimum = false) => {
    if (disabled || !validValue(next, mode) || !datesAreAvailable(next) || boundsInvalid || countConfigInvalid) return;
    const count = countOf(next);
    if (maxSelectedDates !== undefined && count > maxSelectedDates) return;
    if (!allowUnderMinimum && minSelectedDates !== undefined && count < minSelectedDates) return;
    if (!isControlled) setInternalValue(next);
    onValueChange?.(next);
  };
  const focusDate = (date: string, panel: number) => {
    if (disabled) return;
    const next = isValidDateOnly(date) ? findNearestAvailable(date, min, max, isDateDisabled) : activeDates[panel];
    setActiveDates(dates => dates.map((date, index) => index === panel ? next : date));
    setMonths(currentMonths => currentMonths.map((month, index) => index === panel ? normalizeMonth(next) : month));
    requestAnimationFrame(() => dayRefs.current.get(`${panel}:${next}`)?.focus());
  };
  const selectDate = (date: string) => {
    if (disabled || invalid || boundsInvalid || countConfigInvalid || !inBounds(date, min, max, isDateDisabled)) return;
    if (mode === "single") { if (effectiveCommitMode === "explicit") setDraft(date); else emit(date); return; }
    if (mode === "multiple") {
      const dates = Array.isArray(current) ? current : [];
      const next = dates.includes(date) ? dates.filter(item => item !== date).sort() : [...dates, date].sort();
      if (maxSelectedDates !== undefined && next.length > maxSelectedDates) return;
      setDraft(next);
      if (effectiveCommitMode === "immediate") emit(next);
      return;
    }
    const range = isRangeValue(current) ? current : null;
    const next = range && !range.end ? rangeCandidate(range.start, date, minSelectedDates, maxSelectedDates, min, max, isDateDisabled) : { start: date, end: null };
    if (!next) return;
    setDraft(next);
    if (effectiveCommitMode === "immediate") emit(next, !next.end && !privateMinimum);
  };
  const changePanelMonth = (index: number, next: string) => {
    if (disabled) return;
    const month = boundedMonth(next, min, max);
    setMonths(items => items.map((item, panel) => panel === index ? month : item));
    setActiveDates(dates => dates.map((date, panel) => panel === index ? availableDateInMonth(month, date, min, max, isDateDisabled) : date));
  };
  const draftComplete = mode === "single" ? typeof draft === "string" : mode === "range" ? isRangeValue(draft) && draft.end !== null : Array.isArray(draft);
  const canApply = !disabled && !invalid && !boundsInvalid && !countConfigInvalid && selectedValid && draftComplete && validValue(draft, mode) && datesAreAvailable(draft) && (minSelectedDates === undefined || countOf(draft) >= minSelectedDates) && (maxSelectedDates === undefined || countOf(draft) <= maxSelectedDates);
  const cancel = () => setDraft(selected);
  const apply = () => { if (canApply) emit(draft); };
  const currentStart = typeof current === "string" ? current : isRangeValue(current) ? current.start : null;
  const currentEnd = isRangeValue(current) ? current.end : null;
  const rangeDays = currentStart && currentEnd ? countOf(current) : null;
  const formValid = selectedValid && datesAreAvailable(selected) && !boundsInvalid && !countConfigInvalid && selectedCountValid && (!isRangeValue(selected) || selected.end !== null);
  const visibleCount = mode === "range" && numberOfMonths === undefined ? 2 : monthCount;
  const panelMonths = visibleCount === 2 ? [months[0], months[1] || addDateMonths(months[0], 1)] : [months[0]];
  const hasPresets = mode === "range" && Boolean(presets?.length);
  const presetItems = (presets ?? []).map(item => {
    const range = item.value, count = range && isValidDateOnly(range.start) && isValidDateOnly(range.end) ? rangeDateCount(range.start, range.end) : 0;
    const reason = !range || !validValue(range, "range") || !range.end || !item.id || !item.label || presets!.filter(other => other.id === item.id).length !== 1 ? "Invalid preset" : !datesAreAvailable(range) ? "Outside allowed dates" : (minSelectedDates !== undefined && count < minSelectedDates) || (maxSelectedDates !== undefined && count > maxSelectedDates) ? "Outside the selected-day limits" : "";
    return { ...item, range, value: item.id, reason };
  });
  const matchingPresets = presetItems.filter(item => !item.reason && isRangeValue(current) && current.start === item.range.start && current.end === item.range.end);
  const matchingPreset = matchingPresets.find(item => item.id === presetChoice) ?? matchingPresets[0];
  let customRangeId = `${id}-custom-range`;
  while (presetItems.some(item => item.id === customRangeId)) customRangeId += "-";
  const customRangeItem = { id: customRangeId, value: customRangeId, label: "Custom range", reason: "" };
  const presetGroups = [{ value: "presets", items: presetItems }, { value: "custom", items: [customRangeItem] }];
  const choosePreset = (presetId: string | null) => {
    if (presetId === customRangeId) { customFocus.current = true; setPresetOpen(false); return; }
    const item = presetItems.find(item => item.id === presetId);
    if (!item || item.reason || disabled || invalid || boundsInvalid || countConfigInvalid) return;
    setDraft(item.range);
    setPresetChoice(item.id);
    setHoverDate(null);
    const startMonth = normalizeMonth(item.range.start), endMonth = normalizeMonth(item.range.end);
    const second = endMonth === startMonth ? boundedMonth(addDateMonths(startMonth, 1), min, max) : endMonth;
    setMonths([startMonth, second]);
    setActiveDates([item.range.start, availableDateInMonth(second, item.range.end, min, max, isDateDisabled)]);
    if (effectiveCommitMode === "immediate") emit(item.range);
  };
  const pendingRange = mode === "range" && isRangeValue(current) && !current.end;
  const candidate = pendingRange ? rangeCandidate(current.start, hoverDate ?? current.start, minSelectedDates, maxSelectedDates, min, max, isDateDisabled) : null;
  const rangeSummary = rangeDays ? `${formatDisplayDate(currentStart, { locale })} – ${formatDisplayDate(currentEnd, { locale })} · ${rangeDays} days` : pendingRange && (minSelectedDates ?? 0) > 1 ? candidate ? `${formatDisplayDate(candidate.start, { locale })} – ${formatDisplayDate(candidate.end, { locale })} · ${minSelectedDates}-day minimum` : `A ${minSelectedDates}-day minimum is unavailable in this direction.` : "Select an end date";
  const selectionUnavailable = disabled || invalid || boundsInvalid || countConfigInvalid;
  const sidebar = hasPresets && presetPlacement === "sidebar" && visibleCount === 2;
  const completeRange = isRangeValue(current) && current.end && validValue(current, "range") ? current : null;
  const presetLabel = completeRange ? rangeLabel(completeRange.start, completeRange.end!, locale) : pendingRange ? "Select an end date" : "Select range";
  const shortPresetLabel = completeRange ? rangeLabel(completeRange.start, completeRange.end!, locale, "short") : presetLabel;
  const accessibleRange = completeRange ? rangeLabel(completeRange.start, completeRange.end!, locale, "full") : pendingRange ? rangeSummary : "Select range";
  const rangeFeedback = pendingRange && (minSelectedDates ?? 0) > 1 ? rangeSummary : rangeDays && !countValid ? currentCount < (minSelectedDates ?? 0) ? `Select at least ${minSelectedDates} days.` : `Select no more than ${maxSelectedDates} days.` : null;
  const hasCountLimits = minSelectedDates !== undefined || maxSelectedDates !== undefined;
  const countGuidance = [minSelectedDates !== undefined ? `Minimum ${minSelectedDates} ${mode === "range" ? "days" : "dates"}` : null, maxSelectedDates !== undefined ? `Maximum ${maxSelectedDates} ${mode === "range" ? "days" : "dates"}` : null, mode === "multiple" && currentCount < (minSelectedDates ?? 0) ? `Select ${(minSelectedDates ?? 0) - currentCount} more ${(minSelectedDates ?? 0) - currentCount === 1 ? "date" : "dates"}` : null].filter(Boolean).join(" · ");
  const presetTrigger = <Button type="button" variant="ghost" size="sm" className="ui-date-picker-preset-trigger" disabled={selectionUnavailable} aria-label={`Preset range, ${accessibleRange}`} />;
  const presetTriggerContent = <><span className="ui-date-picker-preset-label">{presetLabel}</span><span className="ui-date-picker-preset-label-short" aria-hidden="true">{shortPresetLabel}</span><ChevronDown /></>;
  const presetPopupProps = { className: "ui-date-picker-preset-popup", "aria-label": "Preset ranges", onKeyDown: (event: React.KeyboardEvent) => { if (event.key === "Escape") event.stopPropagation(); }, finalFocus: () => { if (!customFocus.current) return true; customFocus.current = false; return dayRefs.current.get(`0:${activeDates[0]}`) ?? true; } };
  return <div ref={rootRef} className={["ui-date-picker", className].filter(Boolean).join(" ")} data-embedded={embedded?"true":undefined} data-mode={mode} data-display="inline" data-month-count={visibleCount} data-presets={hasPresets ? "true" : undefined} data-preset-placement={hasPresets ? sidebar ? "sidebar" : "footer" : undefined} data-invalid={validity ? undefined : "true"} onKeyDown={event => { if (event.key === "Escape" && (effectiveCommitMode === "explicit" || privateMinimum) && !event.defaultPrevented) { event.preventDefault(); event.stopPropagation(); cancel(); } }}>
    <div className="ui-date-picker-inline" role="region" aria-label={typeof label === "string" ? label : mode === "range" ? "Choose date range" : mode === "multiple" ? "Choose dates" : "Choose date"}>
      {sidebar && <div className="ui-date-picker-presets" role="group" aria-label="Preset ranges">{presetItems.map((item, index) => <Button key={`${item.id}-${index}`} type="button" variant="ghost" size="sm" className="ui-date-picker-preset" disabled={selectionUnavailable || Boolean(item.reason)} aria-pressed={matchingPreset?.id === item.id} aria-label={item.reason ? `${item.label}: ${item.reason}` : item.label} onClick={() => choosePreset(item.id)}>{item.label}<span className="ui-date-picker-preset-indicator">{matchingPreset?.id === item.id && <Check aria-hidden="true" />}</span></Button>)}</div>}
      <div className="ui-date-picker-content" data-mode={mode}>
        <div className="ui-date-picker-panels" data-base-ui-swipe-ignore="" data-month-count={visibleCount}>{panelMonths.map((month, index) => <Calendar key={index} today={clockReady ? todayDate() : undefined} disabled={selectionUnavailable} id={id} month={month} locale={locale} selected={current} mode={mode} min={min} max={max} minSelectedDates={minSelectedDates} maxSelectedDates={maxSelectedDates} isDateDisabled={isDateDisabled} activeDate={activeDates[index]} hoverDate={hoverDate} panelIndex={index} dayRefs={dayRefs} onActiveDateChange={date => focusDate(date, index)} onHoverDateChange={setHoverDate} onSelect={selectDate} onMonthChange={next => changePanelMonth(index, next)} descriptionId={`${id}-summary`} />)}</div>
        {footer != null && <div className="ui-date-picker-custom-footer">{footer}</div>}
        {hasCountLimits && !countConfigInvalid && !hasPresets && <p className="ui-date-picker-availability ui-date-picker-count-guidance">{countGuidance}</p>}
        {(effectiveCommitMode === "explicit" || hasPresets) && <div className="ui-date-picker-footer">
          {hasPresets && <>
            <div className="ui-date-picker-preset-selector">{presetItems.length > 8 ? <Combobox.Root items={presetGroups} value={matchingPreset?.id ?? null} onValueChange={choosePreset} open={presetOpen} onOpenChange={setPresetOpen}>
              <Combobox.Trigger render={presetTrigger}>{presetTriggerContent}</Combobox.Trigger>
              <Combobox.Portal><Combobox.Positioner side="bottom" align="start"><Combobox.Popup {...presetPopupProps}>
                <Combobox.InputGroup><Combobox.Input aria-label="Search ranges" placeholder="Search ranges" /></Combobox.InputGroup>
                <Combobox.List>{(group: typeof presetGroups[number], index: number) => <Combobox.Group key={group.value} items={group.items}>
                  {index > 0 && <Combobox.Separator render={<Separator />} />}
                  <Combobox.Collection>{(item: typeof customRangeItem) => <Combobox.Item key={item.id} value={item.id} disabled={Boolean(item.reason)} aria-label={item.reason ? `${item.label}: ${item.reason}` : item.label}>{item.label}<Combobox.ItemIndicator><Check aria-hidden="true" /></Combobox.ItemIndicator></Combobox.Item>}</Combobox.Collection>
                </Combobox.Group>}</Combobox.List>
                <Combobox.Empty>No ranges found.</Combobox.Empty>
              </Combobox.Popup></Combobox.Positioner></Combobox.Portal>
            </Combobox.Root> : <Select.Root items={[...presetItems, customRangeItem]} value={matchingPreset?.id ?? null} onValueChange={choosePreset} open={presetOpen} onOpenChange={setPresetOpen} disabled={selectionUnavailable}>
              <Select.Trigger variant="ghost" compact render={presetTrigger}>{presetTriggerContent}</Select.Trigger>
              <Select.Portal><Select.Positioner side="bottom" align="start"><Select.Popup {...presetPopupProps}>
                <Select.List>{presetItems.map(item => <Select.Item key={item.id} value={item.id} disabled={Boolean(item.reason)} aria-label={item.reason ? `${item.label}: ${item.reason}` : item.label}><Select.ItemText>{item.label}</Select.ItemText><Select.ItemIndicator><Check aria-hidden="true" /></Select.ItemIndicator></Select.Item>)}
                  <Select.Separator render={<Separator />} />
                  <Select.Item value={customRangeId}><Select.ItemText>Custom range</Select.ItemText></Select.Item>
                </Select.List>
              </Select.Popup></Select.Positioner></Select.Portal>
            </Select.Root>}</div>
            {sidebar && <span className="ui-date-picker-range-summary ui-date-picker-preset-summary" aria-hidden="true">{presetLabel}</span>}
          </>}
          {mode === "range" && !hasPresets && <span className="ui-date-picker-range-summary" aria-hidden="true"><span className="ui-date-picker-preset-label">{presetLabel}</span><span className="ui-date-picker-preset-label-short">{shortPresetLabel}</span></span>}
          {mode === "multiple" && hasCountLimits && <span className="ui-date-picker-range-summary" aria-hidden="true">{currentCount} selected</span>}
          {effectiveCommitMode === "explicit" && <div className="ui-date-picker-commit-actions"><Button type="button" variant="ghost" size="sm" disabled={disabled} onClick={cancel}>Cancel</Button><Button type="button" variant="solid" size="sm" disabled={!canApply} onClick={apply}>Apply</Button></div>}
        </div>}
        {!hasPresets && effectiveCommitMode === "explicit" && (mode === "range" || (mode === "multiple" && hasCountLimits)) && <span className="ui-date-picker-selection-status" role="status" id={`${id}-summary`}>{mode === "range" ? accessibleRange : `${currentCount} selected. ${countGuidance}`}</span>}
        {hasPresets && <><span className="ui-date-picker-selection-status" role="status" id={`${id}-summary`}>{accessibleRange}</span>{rangeFeedback && <p className="ui-date-picker-availability">{rangeFeedback}</p>}</>}
        {effectiveCommitMode === "immediate" && privateMinimum && !countValid && (!hasPresets || draft !== selected) && <div className="ui-date-picker-private-review">{!hasPresets && <p className="ui-date-picker-availability" role="status" id={`${id}-summary`}>{mode === "multiple" ? `Select ${Math.max(0, (minSelectedDates ?? 0) - currentCount)} more dates.` : rangeSummary}</p>}{draft !== selected && <Button type="button" variant="ghost" size="sm" onClick={cancel}>Cancel</Button>}</div>}
      </div>
    </div>
    {hasError && <p className="ui-error ui-error--caption" role="alert">{boundsInvalid ? "The date range is not available." : countConfigInvalid ? "The date selection requirements are not available." : "Choose a valid date within the available range."}</p>}
    {name && (mode === "range" ? <><input type="hidden" name={`${name}-start`} value={formValid && isRangeValue(selected) ? selected.start : ""} disabled={disabled || !formValid || !isRangeValue(selected)} /><input type="hidden" name={`${name}-end`} value={formValid && isRangeValue(selected) ? selected.end ?? "" : ""} disabled={disabled || !formValid || !isRangeValue(selected) || !selected.end} /></> : mode === "multiple" ? (formValid && Array.isArray(selected) ? selected : []).map(date => <input key={date} type="hidden" name={name} value={date} disabled={disabled} />) : <input type="hidden" name={name} value={formValid && typeof selected === "string" ? selected : ""} disabled={disabled || !formValid || typeof selected !== "string"} />)}
  </div>;
});

DatePicker.displayName = "DatePicker";
