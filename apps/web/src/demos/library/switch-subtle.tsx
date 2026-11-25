import { useState } from "react";
import { Switch } from "@/components/ui/switch";

export default function Demo() {
  const [airplaneMode, setAirplaneMode] = useState(true);
  return (
    <div style={{ display: "grid", gap: 12, minWidth: 0, maxWidth: "100%" }}>
      <Switch.Row style={{ width: "100%", justifyContent: "space-between" }}>
        <Switch.Root
          checked={airplaneMode}
          data-variant="subtle"
          onCheckedChange={setAirplaneMode}
        >
          <Switch.Thumb />
        </Switch.Root>
        Use conversation context
      </Switch.Row>
    </div>
  );
}
