import { useState } from "react";
import { DatePicker, type DatePickerRange } from "@/components/ui/date-picker";

export default function Demo() {
  const [value, setValue] = useState<DatePickerRange>({ start: "2026-10-21", end: "2026-11-05" });
  return <DatePicker name="review-period" mode="range" value={value} onValueChange={(next) => { if (next && typeof next === "object" && !Array.isArray(next)) setValue(next); }} />;
}
