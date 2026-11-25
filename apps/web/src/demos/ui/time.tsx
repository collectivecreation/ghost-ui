import * as React from "react";
import { TimeInput } from "@/components/ui/time-input";
import { TimePicker } from "@/components/ui/time-picker";

export function TimeInputDemo() {
  const [time, setTime] = React.useState<string | null>("09:00");
  return <TimeInput label="Start time" name="start-time" value={time} onValueChange={setTime} />;
}
export function TimeInputBoundsDemo() {
  return <TimeInput label="Delivery time" name="delivery-time" defaultValue="09:30" min="09:00" max="17:00" minuteStep={5} />;
}
export function TimeInputIftaDemo() {
  return <TimeInput label="Start time" defaultValue="09:00" fieldPlacement="ifta" />;
}
export function TimeInputReadOnlyDemo() {
  return <TimeInput label="Start time" defaultValue="09:00" readOnly name="start-time" />;
}
export function TimePickerDemo() {
  return <TimePicker defaultValue="09:00" minuteStep={5} />;
}
export function TimePickerBoundsDemo() {
  return <TimePicker defaultValue="09:30" min="09:30" max="17:00" minuteStep={15} />;
}
export function TimePickerPeriodDemo() {
  return <TimePicker defaultValue="14:30" hourCycle={12} minuteStep={5} />;
}
export function TimePickerSecondsDemo() {
  return <TimePicker defaultValue="09:30:15" showSeconds />;
}
export function TimePickerPeriodSecondsDemo() {
  return <TimePicker defaultValue="14:30:15" hourCycle={12} showSeconds />;
}
export function TimeInputPeriodDemo() {
  return <TimeInput label="Reminder time" name="reminder-time" defaultValue="14:30" hourCycle={12} />;
}
export function TimeInputSecondsDemo() {
  return <TimeInput label="Run at" name="run-at" defaultValue="09:30:15" showSeconds />;
}
export function TimeInputPeriodSecondsDemo() {
  return <TimeInput label="Run at" name="run-at" defaultValue="14:30:15" hourCycle={12} showSeconds />;
}
