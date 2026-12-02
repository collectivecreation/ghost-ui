import { Markdown } from "@/components/ui/markdown";
import { useEffect, useState, type ReactNode } from "react";
import { Message, MessageBody, MessageContent, MessageFooter } from "@/components/ui/message";
import { ChatComposer } from "./chat-composer";
import { useDemoSourceUrl } from "./demo-source-url";

const RICH = "# Make workspace connection optional\n\nNew teams need a useful result before they commit to setup. Start with a sample workspace.\n\n## What we learned\n\n- 38% of teams leave at workspace connection.\n- Four of six interviewees asked to try the product first.\n\nNext: test the sample workspace with new self-serve teams for two weeks.";
const CODE = "```tsx\nconst receipt = await findReceipt(4815);\nreturn receipt;\n```";
const TABLE = "| Item | State |\n| --- | --- |\n| Receipt | Ready |\n| Delivery | Complete |";
const UNSAFE = "[External source](https://example.com) [Unsafe](javascript:alert(1))\n\n![Remote image](https://example.com/image.png)\n\n```ts\nconst partial = true;";
function PreviewWide({ children }: { children: ReactNode }) {
  return <div data-preview-wide>{children}</div>;
}

export default function Demo() {
  return <FormattedDocumentDemo />;
}

/** Local sample chunks; applications own their model transport and cancellation. */
export function StreamingDemo({ initialComplete = false }: { initialComplete?: boolean }) {
  const source = useDemoSourceUrl("mobile-rollout-plan.html");
  const response = `${RICH}\n\n### Experiment flag\n\n\`\`\`ts\nconst sampleWorkspace = { enabled: true, rollout: 0.1 };\n\`\`\`\n\n[Read the rollout plan](${source ?? "/examples/mobile-rollout-plan.html"})`;
  const [request, setRequest] = useState(initialComplete ? "What should we change in onboarding?" : "");
  const [text, setText] = useState("");
  const [phase, setPhase] = useState<"idle" | "generating" | "stopped" | "complete">(initialComplete ? "complete" : "idle");
  const [run, setRun] = useState(0);
  // The initial specimen follows the resolved asset URL after hydration.
  const displayedText = initialComplete && run === 0 ? response : text;

  useEffect(() => {
    if (phase !== "generating") return;
    let offset = 0;
    const timer = window.setInterval(() => {
      offset = Math.min(response.length, offset + 8);
      setText(response.slice(0, offset));
      if (offset === response.length) {
        window.clearInterval(timer);
        setPhase("complete");
      }
    }, 90);
    return () => window.clearInterval(timer);
  }, [phase, response, run]);

  return <PreviewWide><div data-markdown-conversation style={{ display: "grid", gap: "var(--space-4)", width: "100%", minWidth: 0 }}>
    {request ? <Message actor="user"><MessageContent><MessageBody>{request}</MessageBody></MessageContent></Message> : null}
    {phase !== "idle" ? <Message actor="assistant" status={phase === "generating" ? "streaming" : phase === "stopped" ? "stopped" : "complete"}>
      <MessageContent><MessageBody><Markdown streaming={phase === "generating" || phase === "stopped"}>{displayedText}</Markdown></MessageBody>
        {phase === "generating" && <span className="ui-sr-only" role="status">Assistant response is in progress.</span>}
        {phase === "stopped" ? <MessageFooter><span role="status" style={{ color: "var(--muted-foreground)", fontSize: "var(--font-size-xs)", lineHeight: "20px" }}>Stopped</span></MessageFooter> : null}
      </MessageContent>
    </Message> : null}
    <ChatComposer defaultValue="What should we change in onboarding?" feedbackPlacement="conversation" status={phase === "generating" ? "streaming" : "ready"} onSubmit={({ text: prompt }) => {
      setRequest(prompt); setText(""); setRun(value => value + 1); setPhase("generating");
    }} onStop={() => setPhase("stopped")} />
  </div></PreviewWide>;
}

export function RichProseDemo() {
  const source = useDemoSourceUrl("mobile-rollout-plan.html");
  return <PreviewWide><Markdown>{`${RICH}\n\n[Read the rollout plan](${source})`}</Markdown></PreviewWide>;
}

export function FormattedDocumentDemo() {
  return <PreviewWide><Markdown>{`${RICH}\n\n${CODE}\n\n${TABLE}`}</Markdown></PreviewWide>;
}

export function CodeDemo() {
  return <PreviewWide><Markdown>{CODE}</Markdown></PreviewWide>;
}

export function TableDemo() {
  return <PreviewWide><Markdown>{TABLE}</Markdown></PreviewWide>;
}

export function UnsafeStreamingDemo() {
  return <PreviewWide><Markdown streaming>{UNSAFE}</Markdown></PreviewWide>;
}
