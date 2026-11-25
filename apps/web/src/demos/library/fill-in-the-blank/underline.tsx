import { FillInTheBlank, type FillInTheBlankPart } from "@/components/ui/fill-in-the-blank";

const typed: FillInTheBlankPart[] = [
  { type: "text", text: "An acceptance criterion links a user" },
  { type: "slot", id: "action", kind: "typed", label: "Action" },
  { type: "text", text: "to an observable" },
  { type: "slot", id: "outcome", kind: "typed", label: "Outcome" },
  { type: "text", text: "." },
];
const choice: FillInTheBlankPart[] = [
  { type: "text", text: "To learn whether people can complete a task, run a" },
  { type: "slot", id: "method", kind: "choice", label: "Research method", options: [
    { value: "usability-test", label: "usability test" },
    { value: "stakeholder-review", label: "stakeholder review" },
    { value: "code-review", label: "code review" },
  ] },
  { type: "text", text: "." },
];

export function UnderlineTypedDemo() {
  return <FillInTheBlank variant="underline" parts={typed} defaultValues={{ action: "action" }} aria-label="Complete the acceptance criterion" />;
}
export function UnderlineChoiceDemo() {
  return <FillInTheBlank variant="underline" parts={choice} aria-label="Choose a research method" />;
}
