import { FillInTheBlank, type FillInTheBlankPart } from "@/components/ui/fill-in-the-blank";

const parts: FillInTheBlankPart[] = [
  { type: "text", text: "A component keeps its" },
  { type: "slot", id: "owner", kind: "choice", label: "Owner", placeholder: "Choose an owner", options: [
    { value: "behavior", label: "behavior" },
    { value: "state", label: "state" },
    { value: "theme", label: "theme" },
  ] },
  { type: "text", text: "with one canonical source." },
];

export default function ChoiceSelectDemo() {
  return <FillInTheBlank parts={parts} choicePresentation="select" aria-label="Choose a component owner" />;
}
