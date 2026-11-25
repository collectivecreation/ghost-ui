import { useState } from "react";
import { DatePicker } from "@/components/ui/date-picker";

export default function Demo() {
  const [value, setValue] = useState<string | null>("2026-10-21");
  return <DatePicker name="target-date" value={value} onValueChange={(next) => setValue(typeof next === "string" ? next : null)} min="2026-01-01" max="2027-12-31" />;
}
