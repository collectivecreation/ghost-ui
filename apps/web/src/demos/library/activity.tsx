import { ActivityDemoTurn } from "./activity-demo-turn";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

import {
  Activity,
  ActivityContent,
  ActivityExplanation,
  type ActivityEventNode,
  ActivityList,
  type ActivityEvent,
  type ActivityState,
  ActivitySummary,
} from "@/components/ui/activity";

const active: ActivityEvent[] = [
  {
    id: "lookup",
    kind: "lookup",
    state: "complete",
    label: "Find matching order",
  },
  {
    id: "read",
    kind: "read",
    state: "active",
    label: "Read receipt details",
    progress: { value: 3, max: 5 },
  },
];

const cancelled: ActivityEvent[] = [
  {
    id: "cancelled",
    kind: "lookup",
    state: "cancelled",
    label: "Search stopped",
    meta: "0 results",
    description: "No changes were made.",
  },
];

const Turn = ActivityDemoTurn;

function ActivityPreview({
  events,
  state = "complete",
  label = "Activity",
  defaultOpen = true,
  statusText,
  icon,
  prompt = "Review the release.",
  compact = false,
}: {
  events: ActivityEvent[];
  state?: ActivityState;
  label?: string;
  defaultOpen?: boolean;
  statusText?: string | null;
  icon?: ReactNode;
  prompt?: string;
  compact?: boolean;
}) {
  const tree = (
    <Activity status={state} defaultOpen={defaultOpen}>
      <ActivitySummary state={state} statusText={statusText} icon={icon}>{label}</ActivitySummary>
      <ActivityContent><ActivityList events={events} /></ActivityContent>
    </Activity>
  );
  if (compact) return <div data-preview-wide style={{ width: 320, maxWidth: "100%" }}>{tree}</div>;
  return <Turn prompt={prompt} answer={state === "active" ? "The lookup is still in progress." : state === "cancelled" ? "The lookup stopped. No changes were made." : "The recorded lookup details are shown above."}>{tree}</Turn>;
}

const stepLabels = [
  "Install @base-ui/react",
  "Replace the Radix imports",
  "Rename asChild to render",
  "Run the type checker",
];

const answer = "Migrated Dialog and AlertDialog. The type checker passes.";
/** One turn: user message, the task tree inside the agent message, streamed answer, replay. */
export default function Demo() {
  return <Turn prompt="Migrate the dialog components to Base UI." answer={answer} workDuration={3200}>{progress => <MigrationActivity progress={progress} />}</Turn>;
}

function MigrationActivity({ progress }: { progress: number }) {
  const completed = Math.min(stepLabels.length, Math.floor(progress * stepLabels.length));
  const state = completed === stepLabels.length ? "complete" : "active";
  const events: ActivityEventNode[] = stepLabels.map((label, index) => ({
    id: label, kind: "task", label,
    state: index < completed ? "complete" : index === completed ? "active" : "pending",
  }));
  return <Activity status={state} defaultOpen>
    <ActivitySummary state={state} statusText={`${completed} of ${stepLabels.length} done`}
      icon={<Progress.Clock value={completed} max={stepLabels.length} label="Migration steps complete" showCount={false} tabIndex={-1} aria-hidden="true" />}>
      Migrate to Base UI
    </ActivitySummary>
    <ActivityContent><ActivityList events={events} aria-label="Migration steps" /></ActivityContent>
  </Activity>;
}

export function Thumbnail() {
  return (
    <ActivityPreview
      events={active}
      state="active"
      label="Reviewing the release"
      statusText="2 steps"
      compact
    />
  );
}

export function ActiveProgressDemo() {
  return <Turn prompt="Find my receipt." answer="I found the receipt and checked its details." workDuration={3200}>{progress => <ReceiptProgress progress={progress} />}</Turn>;
}

function ReceiptProgress({ progress }: { progress: number }) {
  const value = Math.round(progress * 5);
  const state = value === 5 ? "complete" : "active";
  return <Activity status={state} defaultOpen>
    <ActivitySummary state={state}>Receipt lookup</ActivitySummary>
    <ActivityContent><ActivityList events={[active[0], { ...active[1], state, progress: { value, max: 5 } }]} /></ActivityContent>
  </Activity>;
}

export function NestedActivityDemo() {
  const events: ActivityEventNode[] = [
    {
      id: "review",
      kind: "review",
      state: "active",
      label: "Reviewing the receipt",
      children: [
        {
          id: "gather",
          kind: "gather",
          state: "complete",
          label: "Gathering context",
        },
        {
          id: "search",
          kind: "search",
          state: "active",
          label: "Searching the web",
        },
      ],
    },
    {
      id: "synthesize",
      kind: "synthesize",
      state: "pending",
      label: "Preparing the answer",
    },
  ];
  return <Turn prompt="Find my receipt." answer="I found the receipt and matched it to the order.">{progress => <Activity status={progress === 1 ? "complete" : "active"} defaultOpen>
    <ActivitySummary state={progress === 1 ? "complete" : "active"}>Receipt lookup</ActivitySummary>
    <ActivityContent><ActivityList events={events.map(event => ({ ...event, state: progress === 1 ? "complete" : event.state, label: progress === 1 ? event.id === "review" ? "Reviewed the receipt" : "Prepared the answer" : event.label, children: event.children?.map(child => ({ ...child, state: progress === 1 ? "complete" : child.state, label: progress === 1 ? child.id === "gather" ? "Gathered context" : "Searched the web" : child.label })) }))} /></ActivityContent>
  </Activity>}</Turn>;
}

export function ErrorRecoveryDemo() {
  const [retried, setRetried] = useState(false);
  const events: ActivityEvent[] = retried
    ? [
        {
          id: "retry",
          kind: "retry",
          state: "complete",
          label: "Receipt found",
          meta: "2nd attempt",
          description: "The second attempt succeeded.",
        },
      ]
    : [
        {
          id: "request",
          kind: "request",
          state: "error",
          label: "Receipt lookup failed",
          meta: "8s",
          description: "The service did not respond.",
        },
      ];
  return (
    <Turn prompt="Find my receipt." answer={retried ? "I found the receipt on the second attempt." : "The receipt service did not respond. You can try again."} onReplay={() => setRetried(false)}>
      <Activity status={retried ? "complete" : "error"} defaultOpen>
        <ActivitySummary state={retried ? "complete" : "error"}>
          Receipt lookup
        </ActivitySummary>
        <ActivityContent>
          <ActivityList events={events} />
          {!retried ? (
            <Button type="button" variant="outline" size="xs" onClick={() => setRetried(true)}>
              Try again
            </Button>
          ) : null}
        </ActivityContent>
      </Activity>
    </Turn>
  );
}

export function CancelledDemo() {
  return (
    <ActivityPreview
      events={cancelled}
      state="cancelled"
      label="Receipt lookup stopped"
      statusText={null}
      prompt="Find my receipt."
    />
  );
}

export function ReasoningSummaryDemo() {
  return (
    <Turn prompt="How did you check the order?" answer="I compared the order number with the receipt date.">
      <ActivityExplanation kind="reasoning-summary" source="provider-summary">
        I compared the order number with the receipt date.
      </ActivityExplanation>
    </Turn>
  );
}

export function MixedExecutionExplanationDemo() {
  return <Turn prompt="Find my receipt." answer="The receipt matches the order date and account.">
    {progress => <Activity status={progress === 1 ? "complete" : "active"} defaultOpen>
      <ActivitySummary state={progress === 1 ? "complete" : "active"}>Receipt lookup</ActivitySummary>
      <ActivityContent>
        <ActivityList events={[active[0], { ...active[1], state: progress === 1 ? "complete" : "active", progress: { value: Math.round(progress * 5), max: 5 } }, { id: "account-note", kind: "note", state: "complete", label: "Matched the account", description: "The receipt is from the same account as the order." }]} />
      </ActivityContent>
    </Activity>}
  </Turn>;
}
