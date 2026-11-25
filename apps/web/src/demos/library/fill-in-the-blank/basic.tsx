import { FillInTheBlank, type FillInTheBlankPart } from "@/components/ui/fill-in-the-blank";

const parts: FillInTheBlankPart[] = [
  { type: "text", text: "An acceptance criterion links a user" },
  { type: "slot", id: "action", kind: "typed", label: "Action" },
  { type: "text", text: "to an observable" },
  { type: "slot", id: "outcome", kind: "typed", label: "Outcome" },
  { type: "text", text: "." },
];

export default function TypedBlanksDemo() {
  return <FillInTheBlank parts={parts} defaultValues={{ action: "action" }} aria-label="Complete the acceptance criterion" />;
}
