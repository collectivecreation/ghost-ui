import { FillInTheBlank, type FillInTheBlankOption, type FillInTheBlankPart } from "@/components/ui/fill-in-the-blank";

const options: FillInTheBlankOption[] = [
  { value: "task", label: "task" },
  { value: "state", label: "state" },
  { value: "copy", label: "copy" },
];
const parts: FillInTheBlankPart[] = [
  { type: "text", text: "A useful review checks the" },
  { type: "slot", id: "first", kind: "choice", label: "First focus", options },
  { type: "text", text: "before the" },
  { type: "slot", id: "second", kind: "choice", label: "Second focus", options },
  { type: "text", text: "." },
];

export default function MultipleChoiceBlanksDemo() {
  return <FillInTheBlank parts={parts} defaultValues={{ first: "task" }} aria-label="Choose two review focuses" />;
}
