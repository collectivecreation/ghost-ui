import { useId, useState, type ComponentProps } from "react";
import { FileText, MessageSquare } from "lucide-react";
import { Astroid } from "@/components/ui/internal/astroid";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { Popover } from "@/components/ui/popover";
import "./popover-examples.css";

type Side = "top" | "right" | "bottom" | "left";

function SourcePanel({
  initialFocus,
  style,
}: Pick<ComponentProps<typeof Popover.Popup>, "initialFocus" | "style">) {
  return (
    <Popover.Popup initialFocus={initialFocus} style={style}>
      <Popover.Arrow />
      <Popover.Header>
        <Popover.Title>Source details</Popover.Title>
        <Popover.Close aria-label="Close source details" />
        <Popover.Description>Product brief · Workspace</Popover.Description>
      </Popover.Header>
      <Popover.Core>
        <p>
          Start with a small pilot. Test the onboarding flow with five new users
          before the wider rollout.
        </p>
      </Popover.Core>
    </Popover.Popup>
  );
}

function SourceDetails({
  initiallyOpen = false,
  side = "bottom",
}: {
  initiallyOpen?: boolean;
  side?: Side;
}) {
  return (
    <div className={initiallyOpen ? "popover-demo" : "popover-example"}>
      <Popover.Root defaultOpen={initiallyOpen}>
        <Popover.Trigger
          render={<Button variant="outline" leadingIcon={<FileText />} />}
        >
          Source details
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Positioner side={side} positionMethod="fixed">
            <SourcePanel initialFocus={initiallyOpen ? false : undefined} />
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}

export function PlacementExample() {
  return (
    <div className="popover-examples popover-placements">
      {(["top", "right", "bottom", "left"] as const).map((side) => (
        <Popover.Root key={side}>
          <Popover.Trigger render={<Button variant="outline" />}>
            {side[0].toUpperCase() + side.slice(1)}
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Positioner side={side}>
              <SourcePanel />
            </Popover.Positioner>
          </Popover.Portal>
        </Popover.Root>
      ))}
    </div>
  );
}

function QuickFollowUp() {
  const [answer, setAnswer] = useState(
    "Run a small pilot with five new users. Review where they get stuck, then update the onboarding flow before launch.",
  );
  return (
    <Popover.Root>
      <Popover.Trigger
        render={<Button variant="outline" leadingIcon={<Astroid />} />}
      >
        Refine answer
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner>
          <Popover.Popup>
            <Popover.Arrow />
            <Popover.Header>
              <Popover.Title>Refine answer</Popover.Title>
              <Popover.Close aria-label="Close answer refinements" />
            </Popover.Header>
            <Popover.Core>
              <p className="popover-answer" aria-live="polite">
                {answer}
              </p>
            </Popover.Core>
            <Popover.Footer>
              <Button
                variant="outline"
                onClick={() =>
                  setAnswer(
                    "Test onboarding with five new users before launch.",
                  )
                }
              >
                Shorten
              </Button>
              <Button
                variant="outline"
                onClick={() =>
                  setAnswer(
                    "• Test with five new users.\n• Review where they get stuck.\n• Update onboarding before launch.",
                  )
                }
              >
                Use bullets
              </Button>
            </Popover.Footer>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

function FeedbackForm() {
  const id = useId();
  const [open, setOpen] = useState(false),
    [feedback, setFeedback] = useState(""),
    [saved, setSaved] = useState("");
  return (
    <div className="popover-example">
      <Popover.Root mobilePresentation="drawer" open={open} onOpenChange={setOpen}>
        <Popover.Trigger
          render={<Button variant="outline" leadingIcon={<MessageSquare />} />}
        >
          Give feedback
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Positioner>
            <Popover.Popup>
              <Popover.Arrow />
              <Popover.Header>
                <Popover.Title>Give feedback</Popover.Title>
                <Popover.Close aria-label="Close feedback" />
              </Popover.Header>
              <Popover.Core>
                <form
                  id={id}
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (!feedback.trim()) return;
                    setSaved(feedback.trim());
                    setFeedback("");
                    setOpen(false);
                  }}
                >
                  <Field.Root>
                    <Field.Label>Your feedback</Field.Label>
                    <Textarea
                      value={feedback}
                      onChange={(event) => setFeedback(event.target.value)}
                      placeholder="What could be better?"
                    />
                  </Field.Root>
                </form>
              </Popover.Core>
              <Popover.Footer>
                <Button
                  type="submit"
                  form={id}
                  variant="solid"
                  disabled={!feedback.trim()}
                >
                  Save feedback
                </Button>
              </Popover.Footer>
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
      {saved && (
        <p role="status" className="popover-feedback">
          Feedback saved: {saved}
        </p>
      )}
    </div>
  );
}

const sources = [
  ["Product brief", "Start with a small pilot before the wider rollout."],
  ["Research plan", "Recruit five people who have not used the product."],
  ["Interview notes", "Participants want to see an example before they begin."],
  ["Onboarding audit", "The first setup step asks for too much information."],
  ["Support themes", "New users often ask where to find their first project."],
  [
    "Usability findings",
    "A shorter setup helped participants reach their first result.",
  ],
  [
    "Launch checklist",
    "Resolve the two blocking issues before inviting the next group.",
  ],
  [
    "Pilot summary",
    "Repeat the test after the onboarding changes are in place.",
  ],
];

function LongContent() {
  return (
    <Popover.Root>
      <Popover.Trigger
        render={<Button variant="outline" leadingIcon={<FileText />} />}
      >
        Sources
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner>
          <Popover.Popup>
            <Popover.Arrow />
            <Popover.Header>
              <Popover.Title>Sources</Popover.Title>
              <Popover.Close aria-label="Close sources" />
              <Popover.Description>
                8 documents used in this answer
              </Popover.Description>
            </Popover.Header>
            <Popover.Core
              className="popover-source-list"
              role="region"
              aria-label="Answer sources"
              tabIndex={0}
            >
              {sources.map(([name, excerpt]) => (
                <div key={name}>
                  <h3>{name}</h3>
                  <p>{excerpt}</p>
                </div>
              ))}
            </Popover.Core>
            <Popover.Footer>
              <Popover.Close render={<Button variant="outline" />}>
                Done
              </Popover.Close>
            </Popover.Footer>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

export function ContentExamples() {
  return (
    <div className="popover-examples">
      <SourceDetails />
      <QuickFollowUp />
      <FeedbackForm />
      <LongContent />
    </div>
  );
}
export function Thumbnail() {
  return <SourceDetails />;
}

function CompactPreview() {
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  return (
    <div ref={setContainer} className="popover-demo popover-thumbnail">
      <Popover.Root defaultOpen>
        <Popover.Trigger
          render={<Button variant="outline" leadingIcon={<FileText />} />}
        >
          Source details
        </Popover.Trigger>
        {container && (
          <Popover.Portal container={container}>
            <Popover.Positioner side="bottom" positionMethod="absolute">
              <SourcePanel initialFocus={false} style={{ width: 248 }} />
            </Popover.Positioner>
          </Popover.Portal>
        )}
      </Popover.Root>
    </div>
  );
}

export default function Demo({ thumbnail = false }: { thumbnail?: boolean }) {
  return thumbnail ? <CompactPreview /> : <SourceDetails initiallyOpen />;
}
