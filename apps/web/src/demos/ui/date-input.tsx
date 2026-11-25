import * as React from "react";
import { DateInput, type DateInputValue } from "@/components/ui/date-input";

export function DateInputPreviewDemo() {
  const [value, setValue] = React.useState<DateInputValue>("2026-10-21");
  return <DateInput label="Due date" name="due-date" value={value} onValueChange={setValue} referenceDate="2026-10-20" placeholder="DD/MM/YYYY or tomorrow" />;
}
export function DateInputNumericDemo() { return <DateInput label="Review date" naturalLanguage={false} defaultValue="2026-10-21" name="review-date" />; }
export function DateInputLocaleDemo() { return <DateInput label="Review date" locale="en-US" defaultValue="2026-10-21" />; }
export function DateInputIsoDemo() { return <DateInput label="Review date" dateFormat="YYYY-MM-DD" defaultValue="2026-10-21" />; }
export function DateInputLanguageDemo() { return <DateInput label="Reminder date" name="reminder-date" referenceDate="2026-10-20" placeholder="Tomorrow or next Monday" />; }
export function DateInputRangeDemo() { return <DateInput label="Review period" mode="range" name="review-period" defaultValue={{ start: "2026-10-21", end: "2026-11-05" }} referenceDate="2026-10-20" />; }
export function DateInputIftaDemo() { return <DateInput label="Review date" fieldPlacement="ifta" defaultValue="2026-10-21" />; }
export function DateInputReadOnlyDemo() { return <DateInput label="Review date" readOnly defaultValue="2026-10-21" />; }
export function DateInputDisabledDemo() { return <DateInput label="Review date" disabled defaultValue="2026-10-21" />; }
export function DateInputCustomParserDemo() { return <DateInput label="Planning date" placeholder="DD/MM/YYYY or sprint end" parseDate={text => text.trim().toLowerCase() === "sprint end" ? "2026-10-30" : null} />; }
export function DateInputThumbnailDemo() {
  return <div style={{ width: "100%", maxWidth: 264 }}><DateInput label="Due date" defaultValue="2026-10-21" referenceDate="2026-10-20" /></div>;
}

export function DateInputShortYearDemo(){return <DateInput label="Review date" dateFormat="DD/MM/YY" defaultValue="2026-10-21" naturalLanguage={false}/>;}
