import { useState } from "react";
import { Accordion } from "@/components/ui/accordion";

type DemoVariant = "single" | "multiple" | "disabled" | "inline" | "long-title" | "inline-long-title";

const questions = [
  {
    value: "about",
    title: "What is Base UI?",
    answer: "Base UI gives you accessible behavior without a preset visual style.",
  },
  {
    value: "start",
    title: "How do I get started?",
    answer: "Read the Quick start guide, then add the components your app needs.",
  },
  {
    value: "project",
    title: "Can I use it for my project?",
    answer: "Yes. You can use it without a paid license.",
  },
] as const;

const longQuestions = [
  {
    value: "retention",
    title: "How long does this workspace retain conversation history and uploaded files?",
    answer: "Workspace owners can set a retention period for conversations and files.",
  },
  {
    value: "access",
    title: "What happens to shared conversations when a member loses access to this workspace?",
    answer: "The member loses access. Shared conversations remain available to the workspace.",
  },
  {
    value: "permissions",
    title: "How can workspace owners update the default permissions for future conversations?",
    answer: "Change the default permissions in workspace settings.",
  },
] as const;

export default function Demo({ variant = "single", hoverBackground = true }: { variant?: DemoVariant; hoverBackground?: boolean }) {
  const [openItems, setOpenItems] = useState<string[]>([]);
  const longTitle = variant === "long-title" || variant === "inline-long-title";
  const inline = variant === "inline" || variant === "inline-long-title";

  return (
    <section aria-label={longTitle ? "Workspace questions" : "Base UI questions"} style={{ width: "100%", minWidth: 0, maxWidth: longTitle ? 320 : undefined }}>
      <Accordion.Root
        hoverBackground={hoverBackground}
        variant={inline ? "inline" : "default"}
        multiple={variant === "multiple"}
        value={openItems}
        onValueChange={setOpenItems}
      >
        {(longTitle ? longQuestions : questions).map((question) => (
          <Accordion.Item
            key={question.value}
            value={question.value}
            disabled={variant === "disabled" && question.value === "project"}
          >
            <Accordion.Header>
              <Accordion.Trigger>{question.title}</Accordion.Trigger>
            </Accordion.Header>
            <Accordion.Panel>
              <p style={{ margin: 0 }}>{question.answer}</p>
            </Accordion.Panel>
          </Accordion.Item>
        ))}
      </Accordion.Root>
    </section>
  );
}

export function ControlledDemo() {
  const [openItems, setOpenItems] = useState<string[]>(["about"]);
  return <section aria-label="Controlled workspace questions">
    <Accordion.Root value={openItems} onValueChange={setOpenItems}>
      {questions.slice(0, 2).map((question) => <Accordion.Item key={question.value} value={question.value}>
        <Accordion.Header><Accordion.Trigger>{question.title}</Accordion.Trigger></Accordion.Header>
        <Accordion.Panel><p style={{ margin: 0 }}>{question.answer}</p></Accordion.Panel>
      </Accordion.Item>)}
    </Accordion.Root>
  </section>;
}
