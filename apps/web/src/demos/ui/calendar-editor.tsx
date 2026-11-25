import * as React from "react";
import { Button, IconButton } from "@/components/ui/button";
import { Banner } from "@/components/ui/banner";
import { UserRound, UserRoundMinus, Copy, Check, CornerDownRight, X } from "lucide-react";
import { Autocomplete } from "@/components/ui/autocomplete";
import { Toggle } from "@/components/ui/toggle";
import { Avatar } from "@/components/ui/avatar";
import { TagInput } from "@/components/ui/tag-input";
import { DateInput } from "@/components/ui/date-input";
import { DayOfMonthPicker, isValidDateOnly } from "@/components/ui/date-picker";
import { Dialog } from "@/components/ui/dialog";
import { Drawer } from "@/components/ui/drawer";
import { TimeInput } from "@/components/ui/time-input";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { copySnippetValue } from "@/components/ui/snippet-copy";
import { InputGroup } from "@/components/ui/input-group";
import { Separator } from "@/components/ui/separator";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import type { CalendarEvent, CalendarSlot, CalendarResource, CalendarParticipant } from "@/components/ui/calendar.types";
import { addCalendarDays, calendarDateInZone, resolveCalendarLocalDateTime, validateCalendarData } from "@/components/ui/calendar.utils";

export type RepeatFrequency = "daily" | "weekly" | "monthly" | "yearly";
export type CalendarRecurrence = {
  frequency: RepeatFrequency;
  interval: number;
  weekdays?: number[];
  monthlyMode?: "each" | "on-the-days";
  monthDays?: number[];
  ordinal?: "first" | "second" | "third" | "fourth" | "fifth" | "next-to-last" | "last";
  weekday?: number;
  month?: number;
  monthDay?: number;
  weekdaysOnly?: boolean;
  until?: string;
};
export type DemoCalendarEvent = CalendarEvent & { calendarId?: string; repeat?: string; recurrence?: CalendarRecurrence; url?: string; eventTimeZone?: string };
export type CalendarEditorDraft = { event?: DemoCalendarEvent; slot: CalendarSlot };
const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const weekdayValues = weekdays.map((label, index) => ({ value: String(index), label }));
const ordinalValues = ["first", "second", "third", "fourth", "fifth", "next-to-last", "last"].map(value => ({ value, label: value.replaceAll("-", " ").replace(/^./, letter => letter.toUpperCase()) }));
const frequencyValues = [{ value: "daily", label: "day" }, { value: "weekly", label: "week" }, { value: "monthly", label: "month" }, { value: "yearly", label: "year" }];
const frequencyChoices = frequencyValues.map(({ value }) => ({ value, label: value[0].toUpperCase() + value.slice(1) }));
const people = [{ id: "mina", label: "Mina Patel" }, { id: "alex", label: "Alex Rivera" }, { id: "jo", label: "Jo Kim" }, { id: "sam", label: "Sam Okafor" }, { id: "lee", label: "Lee Chen" }];
const locations = ["Google Meet", "Zoom", "Jakarta office"];
const months = Array.from({ length: 12 }, (_, index) => ({ value: String(index + 1), label: new Intl.DateTimeFormat("en", { month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2024, index, 1))) }));
const presets = [{ value: "none", label: "Never" }, { value: "daily", label: "Daily" }, { value: "weekly", label: "Weekly" }, { value: "monthly", label: "Monthly" }, { value: "yearly", label: "Yearly" }, { value: "weekdays", label: "Every weekday" }, { value: "custom", label: "Custom" }];

const sideFieldStyle:React.CSSProperties={gridTemplateColumns:"subgrid",gridColumn:"1 / -1",alignItems:"start"};

type ChoiceProps = { label: string; value: string; options: readonly { value: string; label: string }[]; onChange: (value: string) => void; variant?: "outline" | "subtle" | "ghost"; className?: string; dependent?: boolean };
function ChoiceSelect({ label, value, options, onChange, variant = "subtle", className }: ChoiceProps) {
  return <Select.Root value={value} items={options} onValueChange={next => { if (typeof next === "string") onChange(next); }}><Select.Trigger variant={variant} className={className} aria-label={label}><Select.Value /><Select.Icon /></Select.Trigger><Select.Portal><Select.Positioner><Select.Popup>{options.map(option => <Select.Item key={option.value} value={option.value}><Select.ItemText>{option.label}</Select.ItemText><Select.ItemIndicator /></Select.Item>)}</Select.Popup></Select.Positioner></Select.Portal></Select.Root>;
}
function Choice(props: ChoiceProps) {
  return <Field.Root fullWidth placement="left" style={sideFieldStyle}><Field.Label>{props.dependent && <CornerDownRight className="ui-calendar-editor__branch" aria-hidden="true"/>}{props.label}</Field.Label><ChoiceSelect {...props} /></Field.Root>;
}
function weekdayIndex(date: string) { return (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7; }
function clock(value: string, zone: string) { return new Intl.DateTimeFormat("en-GB", { timeZone: zone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(value)); }
function defaultRecurrence(date: string): CalendarRecurrence {
  const day = Number(date.slice(8, 10)), weekday = weekdayIndex(date);
  return { frequency: "weekly", interval: 1, weekdays: [weekday], monthlyMode: "each", monthDays: [day], ordinal: day > 24 ? "last" : (["first", "second", "third", "fourth", "fifth"][Math.ceil(day / 7) - 1] as CalendarRecurrence["ordinal"]), weekday, month: Number(date.slice(5, 7)), monthDay: day, weekdaysOnly: false };
}

/** The caller owns editor fields, repeat metadata and persistence; Calendar only requests changes. */
export function CalendarEventEditor({ draft, timeZone, resources, onSave, onCancel, presentation }: { presentation?: "dialog" | "drawer"; draft: CalendarEditorDraft; timeZone: string; resources?: readonly CalendarResource[]; onSave: (event: DemoCalendarEvent) => void; onCancel: () => void }) {
  const formId = React.useId();
  const [narrow, setSheet] = React.useState(() => typeof window !== "undefined" && window.matchMedia("(max-width:640px), (pointer:coarse)").matches);
  const sheet = presentation ? presentation === "drawer" : narrow;
  React.useEffect(() => { const query = window.matchMedia("(max-width:640px), (pointer:coarse)"); const update = () => setSheet(query.matches); update(); query.addEventListener?.("change", update); return () => query.removeEventListener?.("change", update); }, []);
  const initialZone = draft.event?.eventTimeZone ?? timeZone;
  const attendees: CalendarParticipant[] = [...(draft.event?.participants ?? []), ...people.filter(person => !draft.event?.participants?.some(existing => existing.id === person.id))];
  const [title, setTitle] = React.useState(draft.event?.title ?? "Event title");
  const [allDay, setAllDay] = React.useState(draft.slot.allDay);
  const [startDate, setStartDate] = React.useState(draft.slot.allDay ? draft.slot.start : calendarDateInZone(Date.parse(draft.slot.start), initialZone));
  const [endDate, setEndDate] = React.useState(draft.slot.allDay ? addCalendarDays(draft.slot.end, -1) : calendarDateInZone(Date.parse(draft.slot.end), initialZone));
  const [startTime, setStartTime] = React.useState(draft.slot.allDay ? "09:00" : clock(draft.slot.start, initialZone));
  const [endTime, setEndTime] = React.useState(draft.slot.allDay ? "10:00" : clock(draft.slot.end, initialZone));
  const [zone, setZone] = React.useState(initialZone);
  const [location, setLocation] = React.useState(draft.event?.location ?? "Google Meet");
  const [url, setUrl] = React.useState(draft.event?.url ?? draft.event?.href ?? "");
  const [copyStatus, setCopyStatus] = React.useState<"idle" | "copied" | "failed">("idle");
  const [intervalFocused, setIntervalFocused] = React.useState(false);
  const [calendar, setCalendar] = React.useState(draft.event?.calendarId ?? "team");
  const [repeat, setRepeat] = React.useState(draft.event?.repeat ?? "none");
  const [rule, setRule] = React.useState<CalendarRecurrence>(() => ({ ...defaultRecurrence(startDate), ...draft.event?.recurrence }));
  const [repeatEnd, setRepeatEnd] = React.useState(draft.event?.recurrence?.until ? "date" : "never");
  const [untilValid,setUntilValid]=React.useState(true);
  const [until, setUntil] = React.useState(draft.event?.recurrence?.until ?? "");
  const [participants, setParticipants] = React.useState<CalendarParticipant[]>(() => draft.event?.participants ? [...draft.event.participants] : people.filter(person => ["mina", "alex"].includes(person.id)));
  const [notes, setNotes] = React.useState(draft.event?.notes ?? "");
  const [startValid, setStartValid] = React.useState(true), [endValid, setEndValid] = React.useState(true);
  const [startTimeValid, setStartTimeValid] = React.useState(true), [endTimeValid, setEndTimeValid] = React.useState(true);
  const [intervalText, setIntervalText] = React.useState(String(draft.event?.recurrence?.interval ?? 1));
  const [error, setError] = React.useState<string | null>(null);
  const repeatVisible = repeat !== "none";
  const custom = repeat === "custom";
  const frequency = custom ? rule.frequency : repeat as RepeatFrequency;
  const changeRule = (next: Partial<CalendarRecurrence>) => setRule(current => ({ ...current, ...next }));
  const save = (input: React.FormEvent) => {
    input.preventDefault(); setError(null);
    try {
      if (!startValid || !endValid || (!allDay && (!startTimeValid || !endTimeValid))) throw new Error("Enter valid start and end dates and times.");
      if (!title.trim() || !startDate || !endDate) throw new Error("Enter a title and both dates.");
      const interval = Number(intervalText);
      if (custom && (!/^\d+$/.test(intervalText) || !Number.isSafeInteger(interval) || interval < 1)) throw new Error("Every must be a positive whole number.");
      if (repeatVisible && repeatEnd === "date" && (!untilValid || !until || !isValidDateOnly(until))) throw new Error("Choose a valid repeat end date.");
      if (repeatVisible && repeatEnd === "date" && until < startDate) throw new Error("Repeat must end on or after the event start.");
      if (custom && frequency === "weekly" && (!rule.weekdays?.length || rule.weekdays.some(day => !Number.isInteger(day) || day < 0 || day > 6))) throw new Error("Choose at least one valid repeat day.");
      if (custom && frequency === "monthly" && rule.monthlyMode === "each" && (!rule.monthDays?.length || rule.monthDays.some(day => !Number.isInteger(day) || day < 1 || day > 31))) throw new Error("Choose one or more valid days of the month.");
      if (custom && frequency === "yearly" && (!Number.isInteger(rule.month) || rule.month! < 1 || rule.month! > 12)) throw new Error("Choose a month.");
      if ((custom && frequency === "monthly" && rule.monthlyMode === "on-the-days") || (custom && frequency === "yearly" && rule.weekdaysOnly)) {
        if (!ordinalValues.some(option => option.value === rule.ordinal) || !Number.isInteger(rule.weekday) || rule.weekday! < 0 || rule.weekday! > 6) throw new Error("Choose a valid ordinal and weekday.");
      }
      const safeUrl = url.trim();
      if (safeUrl) { const parsed = new URL(safeUrl,window.location.origin); if (parsed.protocol !== "http:" && parsed.protocol !== "https:") throw new Error("Link must use http or https."); }
      const instant = (date: string, time: string) => { const [hour, minute] = time.split(":").map(Number); if (!Number.isInteger(hour) || !Number.isInteger(minute)) throw new Error("Enter a valid time."); return new Date(resolveCalendarLocalDateTime(date, hour, minute, 0, 0, zone)).toISOString(); };
      const end = repeatEnd === "date" ? { until } : {};
      const recurrence: CalendarRecurrence | undefined = repeat === "none" ? undefined
        : repeat === "weekdays" ? { frequency: "weekly", interval: 1, weekdays: [0, 1, 2, 3, 4], ...end }
        : custom && frequency === "weekly" ? { frequency, interval, weekdays: [...(rule.weekdays ?? [])].sort((a, b) => a - b), ...end }
        : custom && frequency === "monthly" ? rule.monthlyMode === "on-the-days" ? { frequency, interval, monthlyMode: "on-the-days", ordinal: rule.ordinal, weekday: rule.weekday, ...end } : { frequency, interval, monthlyMode: "each", monthDays: [...(rule.monthDays ?? [])].sort((a, b) => a - b), ...end }
        : custom && frequency === "yearly" ? { frequency, interval, month: rule.month, ...(rule.weekdaysOnly ? { weekdaysOnly: true, ordinal: rule.ordinal, weekday: rule.weekday } : { monthDay: Number(startDate.slice(8, 10)) }), ...end }
        : custom ? { frequency, interval, ...end }
        : repeat === "daily" ? { frequency: "daily", interval: 1, ...end }
        : repeat === "weekly" ? { frequency: "weekly", interval: 1, weekdays: [weekdayIndex(startDate)], ...end }
        : repeat === "monthly" ? { frequency: "monthly", interval: 1, monthlyMode: "each", monthDays: [Number(startDate.slice(8, 10))], ...end }
        : { frequency: "yearly", interval: 1, month: Number(startDate.slice(5, 7)), monthDay: Number(startDate.slice(8, 10)), ...end };
      const event: DemoCalendarEvent = { ...draft.event, id: draft.event?.id ?? `event-${crypto.randomUUID()}`, title: title.trim(), allDay, start: allDay ? startDate : instant(startDate, startTime), end: allDay ? addCalendarDays(endDate, 1) : instant(endDate, endTime), location: location.trim() || undefined, href: safeUrl || undefined, url: safeUrl || undefined, notes, calendarId: calendar, repeat, recurrence, eventTimeZone: zone, ...(draft.slot.resourceId ? { resourceId: draft.slot.resourceId } : {}), participants, creator: draft.event?.creator ?? { kind: "user", id: "alex", label: "Alex Rivera" } };
      const validation = validateCalendarData({ events: [event], date: startDate, timeZone: zone, resources });
      if (!validation.valid) throw new Error(validation.errors[0]);
      onSave(event);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Check the event details."); }
  };
  const selectDays = (value: string[]) => changeRule({ weekdays: value.map(Number).sort((a, b) => a - b) });
  const dayOptions = (rule.weekdays ?? []).map(String);
  const multipleSelect = (label: string, value: string[], options: readonly { value: string; label: string }[], onChange: (values: string[]) => void) => <Field.Root fullWidth placement="left" style={sideFieldStyle}><Field.Label><CornerDownRight className="ui-calendar-editor__branch" aria-hidden="true"/>{label}</Field.Label><Select.Root multiple value={value} items={options} onValueChange={values => onChange(values as string[])}><Select.Trigger variant="subtle" aria-label={label}><Select.Value placeholder={`Choose ${label.toLowerCase()}`} /><Select.Icon /></Select.Trigger><Select.Portal><Select.Positioner><Select.Popup>{options.map(option => <Select.Item key={option.value} value={option.value}><Select.ItemText>{option.label}</Select.ItemText><Select.ItemIndicator /></Select.Item>)}</Select.Popup></Select.Positioner></Select.Portal></Select.Root></Field.Root>;
  const ordinalWeekday = <InputGroup.Root variant="subtle" role="group" aria-label="Ordinal and weekday">
    <InputGroup.Addon><ChoiceSelect label="Ordinal" variant="ghost" value={rule.ordinal ?? "first"} options={ordinalValues} onChange={ordinal => changeRule({ ordinal: ordinal as CalendarRecurrence["ordinal"] })} /></InputGroup.Addon>
    <ChoiceSelect label="Weekday" variant="ghost" className="ui-text-input-group-control" value={String(rule.weekday ?? weekdayIndex(startDate))} options={weekdayValues} onChange={weekday => changeRule({ weekday: Number(weekday) })} />
  </InputGroup.Root>;
  const recurrence = repeatVisible && <div className="ui-calendar-editor__repeat-fields">
    {custom && <>
      <Field.Root fullWidth placement="left" className="ui-calendar-editor__frequency" style={sideFieldStyle}><Field.Label><CornerDownRight className="ui-calendar-editor__branch" aria-hidden="true"/>Frequency</Field.Label>
        <InputGroup.Root variant="subtle">
          <InputGroup.Addon><ChoiceSelect label="Frequency" variant="ghost" value={rule.frequency} options={frequencyChoices} onChange={value => changeRule({ frequency: value as RepeatFrequency })} /></InputGroup.Addon>
          <InputGroup.Control aria-label="Repeat interval" inputMode="numeric" value={intervalFocused || !intervalText ? intervalText : `${intervalText}x`} onFocus={() => setIntervalFocused(true)} onBlur={() => setIntervalFocused(false)} onChange={event => { const next = event.target.value.replace(/x$/i, ""); if (/^\d*$/.test(next)) setIntervalText(next); }} />
          <InputGroup.Addon>per {frequencyValues.find(item => item.value === rule.frequency)?.label}</InputGroup.Addon>
        </InputGroup.Root>
      </Field.Root>
      {frequency === "weekly" && multipleSelect("On the days", dayOptions, weekdayValues, selectDays)}
      {frequency === "monthly" && <Tabs.Root variant="ghost" size="sm" value={rule.monthlyMode ?? "each"} onValueChange={value => changeRule({ monthlyMode: value as "each" | "on-the-days" })} orientation={sheet ? "horizontal" : "vertical"} className="ui-calendar-editor__monthly">
        <Tabs.List aria-label="Monthly repeat pattern"><Tabs.Tab value="each"><CornerDownRight className="ui-calendar-editor__branch" aria-hidden="true"/>Each</Tabs.Tab><Tabs.Tab value="on-the-days"><CornerDownRight className="ui-calendar-editor__branch" aria-hidden="true"/>On the days</Tabs.Tab></Tabs.List>
        <Tabs.Panel value="each"><DayOfMonthPicker variant="subtle" label="Days of the month" value={rule.monthDays ?? []} onValueChange={monthDays => changeRule({ monthDays })} /></Tabs.Panel>
        <Tabs.Panel value="on-the-days">{ordinalWeekday}</Tabs.Panel>
      </Tabs.Root>}
      {frequency === "yearly" && <>
        <Choice dependent label="On the month" value={String(rule.month ?? Number(startDate.slice(5, 7)))} options={months} onChange={month => changeRule({ month: Number(month) })} />
        <label className="ui-calendar-editor__switch"><span><CornerDownRight className="ui-calendar-editor__branch" aria-hidden="true"/>Days of the week</span><Switch.Root aria-label="Days of the week" checked={rule.weekdaysOnly ?? false} onCheckedChange={weekdaysOnly => changeRule({ weekdaysOnly })}><Switch.Thumb /></Switch.Root></label>
        {rule.weekdaysOnly && <div className="ui-calendar-editor__date-group" role="group" aria-label="On the days"><span><CornerDownRight className="ui-calendar-editor__branch" aria-hidden="true"/>On the days</span>{ordinalWeekday}</div>}
      </>}
    </>}
    <Choice dependent label="End repeat" value={repeatEnd} options={[{ value: "never", label: "Never" }, { value: "date", label: "On date" }]} onChange={setRepeatEnd} />
    {repeatEnd === "date" && <div className="ui-calendar-editor__date-group" role="group" aria-label="Repeat end date"><span><CornerDownRight className="ui-calendar-editor__branch" aria-hidden="true"/>End date</span><DateInput fieldPlacement="placeholder" label="Repeat end date" value={until || null} min={startDate} variant="subtle" onValidityChange={setUntilValid} onValueChange={value => setUntil(typeof value === "string" ? value : "")} /></div>}
  </div>;
  const protocol = url.match(/^https?:\/\//i)?.[0] ?? (/^[/#?]/.test(url) ? "" : "https://");
  const linkValue = url.replace(/^https?:\/\//i, "");
  const changeLink = (value: string) => {
    setUrl(!value || /^(https?:\/\/|[/#?])/i.test(value) || value.includes(":") ? value : `${protocol || "https://"}${value}`);
    setCopyStatus("idle");
  };
  const copyLink = async () => {
    try { const parsed = new URL(url, window.location.origin); if (!/^https?:$/.test(parsed.protocol)) throw new Error("Invalid link"); await copySnippetValue(parsed.href); setCopyStatus("copied"); }
    catch { setCopyStatus("failed"); }
  };
  const form = <form id={formId} className="ui-calendar-editor" onSubmit={save}>
    <Field.Root fullWidth placement="left" className="ui-calendar-editor__title" style={sideFieldStyle}><Field.Label>Title</Field.Label><Input aria-label="Title" autoFocus required variant="subtle" value={title} onChange={event => setTitle(event.target.value)} placeholder="Event title" /></Field.Root>
    <label className="ui-calendar-editor__switch"><span>All day</span><Switch.Root aria-label="All day" checked={allDay} onCheckedChange={setAllDay}><Switch.Thumb /></Switch.Root></label>
    <div className="ui-calendar-editor__dates">
    <div className="ui-calendar-editor__date-group" role="group" aria-label="Starts"><span>Starts</span><div className="ui-calendar-editor__date-values" data-all-day={allDay||undefined}><DateInput className="ui-calendar-editor__date" fieldPlacement="placeholder" label="Start date" value={startDate || null} variant="subtle" onValidityChange={setStartValid} onValueChange={value => setStartDate(typeof value === "string" ? value : "")} /><div className={allDay ? "ui-calendar-editor__time--hidden" : undefined}><TimeInput fieldPlacement="placeholder" label="Start time" required={!allDay} disabled={allDay} value={startTime || null} variant="subtle" onValueChange={value => setStartTime(value ?? "")} onValidityChange={setStartTimeValid} /></div></div></div>
    <div className="ui-calendar-editor__date-group" role="group" aria-label="Ends"><span>Ends</span><div className="ui-calendar-editor__date-values" data-all-day={allDay||undefined}><DateInput className="ui-calendar-editor__date" fieldPlacement="placeholder" label="End date" value={endDate || null} variant="subtle" onValidityChange={setEndValid} onValueChange={value => setEndDate(typeof value === "string" ? value : "")} /><div className={allDay ? "ui-calendar-editor__time--hidden" : undefined}><TimeInput fieldPlacement="placeholder" label="End time" required={!allDay} disabled={allDay} value={endTime || null} variant="subtle" onValueChange={value => setEndTime(value ?? "")} onValidityChange={setEndTimeValid} /></div></div></div>
    </div>
    <Choice label="Repeat" value={repeat} options={presets} onChange={setRepeat} />{recurrence}
    <div className="ui-calendar-editor__location"><Field.Root fullWidth placement="left" style={sideFieldStyle}><Field.Label>Location</Field.Label><Autocomplete.Root items={locations} value={location} onValueChange={setLocation} openOnInputClick><Autocomplete.InputGroup render={<InputGroup.Root variant="subtle"/>}><Autocomplete.Input aria-label="Location" /><Autocomplete.Trigger aria-label="Choose location" /></Autocomplete.InputGroup><Autocomplete.Portal><Autocomplete.Positioner><Autocomplete.Popup><Autocomplete.List>{(place:string)=><Autocomplete.Item key={place} value={place}>{place}</Autocomplete.Item>}</Autocomplete.List><Autocomplete.Empty>No saved locations.</Autocomplete.Empty></Autocomplete.Popup></Autocomplete.Positioner></Autocomplete.Portal></Autocomplete.Root></Field.Root><Field.Root fullWidth placement="left" style={sideFieldStyle}><Field.Label>Link</Field.Label><InputGroup.Root variant="subtle"><InputGroup.Addon>{protocol}</InputGroup.Addon><InputGroup.Control aria-label="Link" inputMode="url" value={linkValue} onChange={event => changeLink(event.target.value)} placeholder="example.com" /><InputGroup.Addon><IconButton type="button" variant="ghost" icon={copyStatus === "copied" ? <Check /> : <Copy />} aria-label={copyStatus === "copied" ? "Link copied" : "Copy link"} disabled={!url} onClick={copyLink} /></InputGroup.Addon></InputGroup.Root></Field.Root></div>
    <Separator />
    <Field.Root fullWidth placement="left" className="ui-calendar-editor__participants" style={sideFieldStyle}><Field.Label>Participants</Field.Label><TagInput placeholder="Search people" aria-label="Participants" layout="vertical" surfaceVariant="subtle" suggestions={attendees.map(person => person.id)} value={participants.map(person => person.id)} getValueLabel={id => attendees.find(person => person.id === id)?.label ?? id} renderLeading={id => { const person = attendees.find(person => person.id === id); return person && <Avatar name={person.label} src={person.avatar} seed={id} kind="human" size="sm" aria-hidden="true" />; }} validateValue={id => attendees.some(person => person.id === id)} onValueChange={ids => setParticipants(ids.flatMap(id => { const selected = participants.find(person => person.id === id); const known = attendees.find(person => person.id === id); return selected ? [selected] : known ? [known] : []; }))} renderActions={id => { const person = participants.find(item => item.id === id); if (!person) return null; return <Toggle type="button" size="sm" icon={<UserRound />} pressedIcon={<UserRoundMinus />} aria-label={`Optional attendee: ${person.label}`} pressed={person.optional ?? false} pressedAppearance="background" onPressedChange={optional => setParticipants(current => current.map(item => item.id === id ? { ...item, optional } : item))} />; }} /></Field.Root>
    <Separator />
    <Field.Root fullWidth placement="left" className="ui-calendar-editor__notes" style={sideFieldStyle}><Field.Label>Notes</Field.Label><Textarea variant="subtle" value={notes} rows={2} onChange={event => setNotes(event.target.value)} /></Field.Root>
    <Separator />
    <div className="ui-calendar-editor__footer"><Choice label="Calendar" value={calendar} options={[{ value: "team", label: "Product team" }, { value: "personal", label: "Personal" }]} onChange={setCalendar} /><Choice label="Timezone" value={zone} options={[...(!["Asia/Jakarta", "Asia/Singapore", "America/New_York"].includes(initialZone) ? [{ value: initialZone, label: initialZone }] : []), { value: "Asia/Jakarta", label: "Jakarta · GMT+7" }, { value: "Asia/Singapore", label: "Singapore · GMT+8" }, { value: "America/New_York", label: "New York" }]} onChange={setZone} /></div>
    <span role="status" aria-label="Link copy status" className="ui-sr-only">{copyStatus === "copied" ? "Link copied to clipboard." : copyStatus === "failed" ? "Could not copy the link. Try again." : ""}</span>
    {error && <Banner tone="warning" role="alert" width="fill">{error}</Banner>}
  </form>;
  const actions = <><Button type="button" className="ui-calendar__action" size={sheet ? "touch" : "base"} variant="ghost" onClick={onCancel}>Cancel</Button><Button type="submit" className="ui-calendar__action" size={sheet ? "touch" : "base"} form={formId} variant="solid" disabled={!title.trim() || !startDate || !endDate || !startValid || !endValid || (!allDay && (!startTimeValid || !endTimeValid))}>Save event</Button></>;
  if (sheet) return <Drawer.Root open onOpenChange={open => { if (!open) onCancel(); }} swipeDirection="down"><Drawer.VirtualKeyboardProvider><Drawer.Portal><Drawer.Viewport><Drawer.Backdrop /><Drawer.Popup className="ui-calendar__sheet"><Drawer.Content><Drawer.Header><Drawer.Title>{draft.event ? "Edit event" : "New event"}</Drawer.Title><Drawer.Description className="ui-sr-only">Set the event details, repeat pattern and participants.</Drawer.Description><Drawer.Close render={<IconButton variant="ghost" icon={<X />} aria-label="Close event editor" />} /></Drawer.Header><Drawer.Core>{form}</Drawer.Core><Drawer.Footer><div className="ui-calendar__sheet-actions">{actions}</div></Drawer.Footer></Drawer.Content></Drawer.Popup></Drawer.Viewport></Drawer.Portal></Drawer.VirtualKeyboardProvider></Drawer.Root>;
  return <Dialog.Root open onOpenChange={open => { if (!open) onCancel(); }}><Dialog.Portal><Dialog.Backdrop /><Dialog.Viewport><Dialog.Popup className="ui-calendar__dialog" style={{ width: "min(520px,100%)", maxHeight: "calc(100dvh - 2 * var(--space-6))" }}><Dialog.Header><Dialog.Title>{draft.event ? "Edit event" : "New event"}</Dialog.Title><Dialog.Close render={<IconButton variant="ghost" icon={<X />} aria-label="Close event editor" />} /></Dialog.Header><Dialog.Description className="ui-sr-only">Set the event details, repeat pattern and participants.</Dialog.Description><Dialog.Core>{form}</Dialog.Core><Dialog.Footer>{actions}</Dialog.Footer></Dialog.Popup></Dialog.Viewport></Dialog.Portal></Dialog.Root>;
}
