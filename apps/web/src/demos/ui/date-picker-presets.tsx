import { DatePicker, type DatePickerPreset } from "@/components/ui/date-picker";

// Example reference: 21 October 2026. Current periods use full calendar periods.
export const dateRangePresets: DatePickerPreset[] = [
  { id: "last-7", label: "Last 7 days", value: { start: "2026-10-15", end: "2026-10-21" } },
  { id: "this-week", label: "This week", value: { start: "2026-10-19", end: "2026-10-25" } },
  { id: "last-30", label: "Last 30 days", value: { start: "2026-09-22", end: "2026-10-21" } },
  { id: "last-month", label: "Last month", value: { start: "2026-09-01", end: "2026-09-30" } },
  { id: "this-month", label: "This month", value: { start: "2026-10-01", end: "2026-10-31" } },
  { id: "last-12-months", label: "Last 12 months", value: { start: "2025-10-22", end: "2026-10-21" } },
  { id: "last-year", label: "Last year", value: { start: "2025-01-01", end: "2025-12-31" } },
  { id: "this-year", label: "This year", value: { start: "2026-01-01", end: "2026-12-31" } },
];

export default function DatePickerPresetsDemo() {
  return <DatePicker mode="range" name="preset-period" presets={dateRangePresets} defaultValue={dateRangePresets[0].value} />;
}

export function DatePickerCompactPresetsDemo() {
  return <DatePicker mode="range" numberOfMonths={1} name="compact-period" presets={dateRangePresets} />;
}

export function DatePickerSidebarPresetsDemo() {
  return <DatePicker mode="range" presetPlacement="sidebar" name="sidebar-period" presets={dateRangePresets} defaultValue={dateRangePresets[0].value} />;
}
