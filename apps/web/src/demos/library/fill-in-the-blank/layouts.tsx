import { FillInTheBlank, type FillInTheBlankPart } from "@/components/ui/fill-in-the-blank";

const parts: FillInTheBlankPart[] = [
  { type: "text", text: "To learn whether people can complete a task, run a" },
  { type: "slot", id: "method", kind: "choice", label: "Research method", options: [
    { value: "usability-test", label: "usability test" },
    { value: "stakeholder-review", label: "stakeholder review" },
    { value: "code-review", label: "code review" },
    { value: "survey", label: "survey" },
    { value: "interview", label: "interview" },
    { value: "analytics-review", label: "analytics review" },
  ] },
  { type: "text", text: "." },
];

export function WrapChoicesDemo() {
  return <FillInTheBlank choiceLayout="wrap" parts={parts} aria-label="Choose a research method" />;
}
export function VerticalChoicesDemo() {
  return <FillInTheBlank choiceLayout="vertical" parts={parts} aria-label="Choose a research method" />;
}
export function ScrollChoicesDemo() {
  return <FillInTheBlank choiceLayout="scroll" parts={parts} aria-label="Choose a research method" />;
}
