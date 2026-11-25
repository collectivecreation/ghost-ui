import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  FillInTheBlank,
  type FillInTheBlankPart,
  type FillInTheBlankValues,
} from "@/components/ui/fill-in-the-blank";

function CriterionExercise({
  initialValues = {},
  initialChecked = false,
  revealHint = false,
}: {
  initialValues?: FillInTheBlankValues;
  initialChecked?: boolean;
  revealHint?: boolean;
}) {
  const [values, setValues] = useState(initialValues);
  const [checked, setChecked] = useState(initialChecked);
  const actionCorrect = values.action?.trim().toLowerCase() === "action";
  const outcomeCorrect = values.outcome?.trim().toLowerCase() === "outcome";
  const allCorrect = actionCorrect && outcomeCorrect;
  const parts: FillInTheBlankPart[] = [
    { type: "text", text: "An acceptance criterion links a user" },
    {
      type: "slot",
      id: "action",
      kind: "typed",
      label: "Action",
      status: checked
        ? allCorrect
          ? "correct"
          : actionCorrect
            ? undefined
            : "incorrect"
        : undefined,
    },
    { type: "text", text: "to an observable" },
    {
      type: "slot",
      id: "outcome",
      kind: "typed",
      label: "Outcome",
      status: checked
        ? allCorrect
          ? "correct"
          : outcomeCorrect
            ? undefined
            : "incorrect"
        : undefined,
      hint: "The correct answer is “outcome”.",
      showHint: checked && revealHint && !outcomeCorrect,
    },
    { type: "text", text: "." },
  ];
  return (
    <FillInTheBlank
      parts={parts}
      values={values}
      onValuesChange={(next) => {
        setValues(next);
        setChecked(false);
      }}
      aria-label="Complete the acceptance criterion"
    >
      <Button
        type="button"
        variant="solid"
        disabled={!values.action?.trim() || !values.outcome?.trim()}
        onClick={() => setChecked(true)}
      >
        Check answer
      </Button>
    </FillInTheBlank>
  );
}

export function CheckedBlanksDemo() {
  return <CriterionExercise />;
}
export function CorrectBlanksDemo() {
  return (
    <CriterionExercise
      initialValues={{ action: "action", outcome: "outcome" }}
      initialChecked
    />
  );
}
export function IncorrectBlanksDemo() {
  return (
    <CriterionExercise
      initialValues={{ action: "action", outcome: "output" }}
      initialChecked
    />
  );
}
export function HintBlanksDemo() {
  return (
    <CriterionExercise
      initialValues={{ action: "action", outcome: "output" }}
      initialChecked
      revealHint
    />
  );
}
