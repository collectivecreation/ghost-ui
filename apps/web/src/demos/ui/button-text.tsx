import { useState } from "react";
import { Button } from "@/components/ui/button";

export default function ButtonText() {
  const [restored, setRestored] = useState(false);
  return <div style={{ display: "flex", alignItems: "center", gap: "var(--space-3)" }}><Button variant="text" size="xs" onClick={() => setRestored(true)}>{restored ? "Restored" : "Restore draft"}</Button><Button variant="text" size="xs" disabled>Unavailable</Button></div>;
}
