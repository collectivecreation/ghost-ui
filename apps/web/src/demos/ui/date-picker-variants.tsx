import * as React from "react";
import { Popover } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { TimeInput } from "@/components/ui/time-input";
import DatePickerPresetsDemo from "./date-picker-presets";

export function DatePickerPreviewDemo() { return <DatePickerPresetsDemo />; }

export function DatePickerSingleMonthRangeDemo() { return <DatePicker numberOfMonths={1} mode="range" defaultValue={{ start: "2026-10-21", end: "2026-11-05" }} />; }
export function DatePickerDisabledDemo() { return <DatePicker disabled defaultValue="2026-10-21" />; }
export function DatePickerBoundsDemo() { return <DatePicker defaultValue="2026-10-21" min="2026-10-19" max="2026-10-30" isDateDisabled={date => ["2026-10-24", "2026-10-25"].includes(date)} />; }
export function DatePickerThumbnailDemo() {
  return <div style={{ width: 286, maxWidth: "100%", zoom: 0.75 }}><DatePicker defaultValue="2026-10-21" /></div>;
}

export function DatePickerMultipleDemo() {
  const [dates, setDates] = React.useState<string[]>(["2026-10-21", "2026-10-24", "2026-10-28"]);
  return <DatePicker mode="multiple" name="session-dates" value={dates} onValueChange={next => { if (Array.isArray(next)) setDates(next); }} />;
}
export function DatePickerLimitedRangeDemo() {
  return <DatePicker mode="range" numberOfMonths={1} name="limited-period" min="2026-10-19" max="2026-10-30" minSelectedDates={3} maxSelectedDates={7} defaultValue={{ start: "2026-10-21", end: "2026-10-25" }} />;
}
export function DatePickerLimitedMultipleDemo() {
  return <DatePicker mode="multiple" name="limited-dates" min="2026-10-19" max="2026-10-30" minSelectedDates={2} maxSelectedDates={4} defaultValue={["2026-10-21", "2026-10-24", "2026-10-28"]} />;
}
export function DatePickerSingleTimeDemo() {
  const [time, setTime] = React.useState<string | null>("09:00");
  return <DatePicker defaultValue="2026-10-21" name="meeting-date" footer={<TimeInput label="Time" name="meeting-time" value={time} onValueChange={setTime} minuteStep={5} />} />;
}
export function DatePickerRangeTimeDemo() {
  const [startTime, setStartTime] = React.useState<string | null>("09:00");
  const [endTime, setEndTime] = React.useState<string | null>("17:00");
  return <DatePicker mode="range" name="event-period" defaultValue={{ start: "2026-10-21", end: "2026-11-05" }} footer={<div style={{ display: "flex", flexDirection: "column", gap: "var(--space-3)" }}>
    <TimeInput style={{ flex: 1, minWidth: 0 }} label="Start time" name="event-start-time" value={startTime} onValueChange={setStartTime} minuteStep={5} />
    <TimeInput style={{ flex: 1, minWidth: 0 }} label="End time" name="event-end-time" value={endTime} onValueChange={setEndTime} minuteStep={5} />
  </div>} />;
}
export function DatePickerMultipleTimeDemo() {
  const [time, setTime] = React.useState<string | null>("09:00");
  return <DatePicker mode="multiple" name="workshop-dates" defaultValue={["2026-10-21", "2026-10-24", "2026-10-28"]} footer={<TimeInput label="Time for each date" name="workshop-time" value={time} onValueChange={setTime} minuteStep={5} />} />;
}

export function DatePickerEmbeddedDemo() {
  const [date,setDate]=React.useState("2026-10-21"),[open,setOpen]=React.useState(false);
  return <Popover.Root open={open} onOpenChange={setOpen}><Popover.Trigger render={<Button variant="outline"/>}>{date}</Popover.Trigger><Popover.Portal><Popover.Positioner><Popover.Popup><Popover.Arrow/><Popover.Core><DatePicker embedded value={date} onValueChange={value=>{if(typeof value==="string"){setDate(value);setOpen(false);}}}/></Popover.Core></Popover.Popup></Popover.Positioner></Popover.Portal></Popover.Root>;
}
