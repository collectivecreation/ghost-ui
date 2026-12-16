import {
  FillInTheBlank,
  type FillInTheBlankPart,
} from "@/components/ui/fill-in-the-blank";

const parts: FillInTheBlankPart[] = [
  { type: "text", text: "To learn whether people can complete a task, run a" },
  {
    type: "slot",
    id: "method",
    kind: "choice",
    label: "Research method",
    options: [
      { value: "usability-test", label: "usability test", key: "A" },
      { value: "stakeholder-review", label: "stakeholder review", key: "B" },
      { value: "code-review", label: "code review", key: "C" },
    ],
  },
  { type: "text", text: "." },
];

export default function ChoiceBlanksDemo() {
  return (
    <form style={{ width: "100%" }} onSubmit={(event) => event.preventDefault()}>
      <FillInTheBlank parts={parts} aria-label="Choose a research method" />
    </form>
  );
}
