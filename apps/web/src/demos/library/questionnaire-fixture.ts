import type { QuestionDefinition } from "@/components/ui/questionnaire";

export const designQuestions: readonly QuestionDefinition[] = [
  {
    id: "design-today",
    title: "How's your product's design today?",
    kind: "single",
    required: true,
    custom: { placeholder: "Type your answer…", maxLength: 120 },
    options: [
      { value: "consistent", label: "Solid, we keep it consistent" },
      { value: "slipping", label: "Slipping as we ship" },
      { value: "patchwork", label: "A patchwork by now" },
      { value: "ai-built", label: "AI-built, needs a human eye" },
      { value: "early", label: "Barely any design yet" },
    ],
  },
  {
    id: "design-cost",
    title: "What's costing you most?",
    kind: "single",
    required: true,
    options: [
      { value: "slower-shipping", label: "Shipping takes too long" },
      { value: "feature-regressions", label: "Every new feature makes it worse" },
      { value: "inconsistent", label: "The product feels inconsistent" },
      { value: "team-alignment", label: "The team cannot align on decisions" },
    ],
  },
  {
    id: "design-needed",
    title: "What do you need?",
    kind: "multiple",
    required: true,
    minSelections: 1,
    options: [
      { value: "design-system", label: "Design system" },
      { value: "mvp", label: "MVP" },
      { value: "feature", label: "A key feature" },
      { value: "ui-refresh", label: "UI refresh" },
      { value: "ux-audit", label: "UX audit" },
      { value: "not-sure", label: "Not sure yet" },
    ],
  },
] as const;
