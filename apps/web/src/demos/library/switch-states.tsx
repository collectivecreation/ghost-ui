import { useId, useState } from "react";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";

export function DisabledSwitchDemo() {
  return <Switch.Row><Switch.Root disabled checked aria-label="Automatic backup"><Switch.Thumb /></Switch.Root>Automatic backup</Switch.Row>;
}
export function LongLabelSwitchDemo() {
  return <Switch.Row data-align="start" style={{ maxWidth: "20rem" }}><Switch.Root defaultChecked><Switch.Thumb /></Switch.Root><span>Send a weekly summary of activity from every project that I follow</span></Switch.Row>;
}
export function SwitchFormDemo() {
  const id = useId();
  const [result, setResult] = useState("");
  return <form onSubmit={event => { event.preventDefault(); setResult(new FormData(event.currentTarget).has("summary") ? "Weekly summary enabled." : "Weekly summary disabled."); }} style={{ display: "grid", gap: "var(--space-4)", width: "min(100%, 20rem)" }}>
    <Switch.Row style={{ width: "100%" }}><Switch.Root id={id} name="summary" value="weekly" defaultChecked><Switch.Thumb /></Switch.Root>Weekly summary</Switch.Row>
    <Button type="submit" variant="solid" style={{ width: "100%" }}>Save preference</Button><span role="status">{result}</span>
  </form>;
}
