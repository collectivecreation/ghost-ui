import { useState } from "react";
import { Button } from "@/components/ui/button";
import { FillInTheBlank, type FillInTheBlankPart } from "@/components/ui/fill-in-the-blank";

const parts: FillInTheBlankPart[] = [
  { type: "text", text: "A shipment needs a" },
  { type: "slot", id: "tracking", kind: "typed", label: "Tracking reference", required: true },
];
export function RequiredBlanksDemo() {
  const [saved, setSaved] = useState("");
  return <form style={{ width: "100%" }} onSubmit={event => { event.preventDefault(); setSaved(String(new FormData(event.currentTarget).get("tracking") ?? "")); }}>
    <FillInTheBlank parts={parts} onValuesChange={() => setSaved("")} aria-label="Shipment tracking reference">
      <Button type="submit" variant="solid">Save tracking reference</Button>
    </FillInTheBlank>
    {saved ? <p role="status">Tracking reference: {saved}</p> : null}
  </form>;
}
export function DisabledBlanksDemo() {
  return <FillInTheBlank parts={parts} defaultValues={{ tracking: "AB-1234" }} disabled aria-label="Locked tracking reference" />;
}
