import { useState } from "react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Activity, ActivityContent, ActivitySummary } from "@/components/ui/activity";
import { ChatComposer } from "./chat-composer";
import { Snippet } from "@/components/ui/snippet";
import { Tool, ToolError, ToolInput, ToolOutput } from "@/components/ui/tool";
import { ToolApproval } from "@/components/ui/tool-approval";
import { Message, MessageBody, MessageContent } from "@/components/ui/message";

const result = <p>Receipt details are ready for review.</p>;
function PreviewWide({ children }: { children: ReactNode }) {
  return <div data-preview-wide>{children}</div>;
}

export default function Demo() {
  return <ApprovalAboveComposerDemo />;
}

type RequestKind = "file" | "email";
function RequestApproval({ kind = "file" }: { kind?: RequestKind }) {
  const [state, setState] = useState<"pending" | "approved" | "denied">("pending");
  const prompt = kind === "email" ? "Send the weekly update?" : "Save weekly update?";
  const payload = kind === "email" ? <><small>Gmail · to product-team@example.com</small><Snippet value="The workspace experiment is ready for review. Start with a sample workspace, then ask teams to connect their account." title="Weekly product update · 21 October" contentType="text" variant="block" /></> : "docs/weekly-update.md";
  return <ToolApproval approvalId={`weekly-${kind}`} prompt={prompt} state={state} onApprove={() => setState("approved")} onDeny={() => setState("denied")}>{payload}</ToolApproval>;
}

export function MessageApprovalDemo() {
  return <PreviewWide><Message actor="assistant"><MessageContent><MessageBody style={{ display: "grid", gap: "var(--space-3)" }}><p>The weekly update is drafted.</p><RequestApproval kind="email" /></MessageBody></MessageContent></Message></PreviewWide>;
}
export function ApprovalAboveComposerDemo() {
  return <PreviewWide><div style={{ display: "grid", gap: "var(--space-3)" }}><RequestApproval kind="email" /><ChatComposer onSubmit={() => undefined} /></div></PreviewWide>;
}
export function ActivityApprovalDemo() {
  return <PreviewWide><Activity defaultOpen status="pending"><ActivitySummary state="pending">Preparing the weekly update</ActivitySummary><ActivityContent><RequestApproval kind="email" /></ActivityContent></Activity></PreviewWide>;
}

export function RunningDemo() {
  return <PreviewWide><Tool name="Find receipt" state="running" defaultOpen><ToolInput>Searching the order history.</ToolInput></Tool></PreviewWide>;
}

export function CompletedDemo() {
  return <PreviewWide><Tool name="Find receipt" state="output-ready"><ToolOutput>{result}</ToolOutput></Tool></PreviewWide>;
}

export function ApprovalDemo() {
  const [state, setState] = useState<"pending" | "approved" | "denied">("pending");
  return <PreviewWide><Tool name="Share receipt" state={state === "pending" ? "approval-required" : "approval-resolved"} defaultOpen><ToolApproval approvalId="share-receipt" state={state} onApprove={() => setState("approved")} onDeny={() => setState("denied")}>Allow the assistant to share this receipt with the support team?</ToolApproval></Tool></PreviewWide>;
}

export function ApprovalWithComposerDemo() {
  const [state, setState] = useState<"pending" | "approved" | "denied">("pending");
  const [sent, setSent] = useState(false);
  return (
    <PreviewWide>
      <ChatComposer defaultValue="" onSubmit={() => setSent(true)} secondary={
        <ToolApproval prompt="Save weekly update?" approvalId="save-weekly-update" state={state} onApprove={() => setState("approved")} onDeny={() => setState("denied")}>docs/weekly-update.md</ToolApproval>
      } />
      {sent ? <p role="status">Message sent.</p> : null}
    </PreviewWide>
  );
}

export function FailureDemo() {
  const [attempts, setAttempts] = useState(0);
  const failed = attempts === 0;
  return <PreviewWide><Tool name="Find receipt" state={failed ? "error" : "output-ready"} defaultOpen>{failed ? <ToolError><span>Receipt lookup failed. Try again.</span><Button type="button" variant="text" size="xs" onClick={() => setAttempts((value) => value + 1)}>Try again</Button></ToolError> : <ToolOutput>{result}</ToolOutput>}</Tool></PreviewWide>;
}

export function CancelledDemo() {
  return <PreviewWide><Tool name="Find receipt" state="cancelled" defaultOpen><ToolOutput>The lookup stopped before it changed anything.</ToolOutput></Tool></PreviewWide>;
}

export function CustomResultDemo() {
  return <PreviewWide><Tool name="Find receipt" state="output-ready" defaultOpen><ToolOutput><Snippet value={"order_id: 4815\nstatus: ready"} contentType="text" title="Receipt result" variant="block" /></ToolOutput></Tool></PreviewWide>;
}

export function PendingApprovalDemo() {
  const [state, setState] = useState<"pending" | "approved" | "denied">("pending");
  return <ToolApproval prompt="Save weekly update?" approvalId="standalone-weekly" actionsPlacement="content" state={state} onApprove={() => setState("approved")} onDeny={() => setState("denied")}>docs/weekly-update.md</ToolApproval>;
}
export function FailedApprovalDemo() {
  const [failed, setFailed] = useState(true);
  return <ToolApproval prompt="Save weekly update?" approvalId="failed-weekly" state={failed ? "failed" : "pending"} error="The decision could not be submitted." onRetry={() => setFailed(false)} onApprove={() => { throw new Error("The decision could not be submitted."); }} onDeny={() => { throw new Error("The decision could not be submitted."); }}>docs/weekly-update.md</ToolApproval>;
}
export function FailedApprovalComposerDemo() {
  const [state, setState] = useState<"failed" | "pending" | "approved" | "denied">("failed");
  return <PreviewWide><ChatComposer onSubmit={() => undefined} secondary={<ToolApproval prompt="Save weekly update?" approvalId="failed-layer-weekly" state={state} error="The decision could not be submitted." onRetry={() => setState("pending")} onApprove={() => setState("approved")} onDeny={() => setState("denied")}>docs/weekly-update.md</ToolApproval>} /></PreviewWide>;
}
export function ExpiredApprovalDemo() { return <ToolApproval approvalId="expired-weekly" state="expired">docs/weekly-update.md</ToolApproval>; }
export function SubmittingApprovalDemo() { return <ToolApproval approvalId="submitting-weekly" state="submitting">docs/weekly-update.md</ToolApproval>; }
export function LongApprovalDemo() {
  const [state, setState] = useState<"pending" | "approved" | "denied">("pending");
  return <ToolApproval prompt="Save weekly customer feedback and rollout review?" approvalId="long-weekly" state={state} onApprove={() => setState("approved")} onDeny={() => setState("denied")}>docs/research/weekly-customer-feedback-and-rollout-review.md</ToolApproval>;
}

export function ScopedApprovalDemo() {
  const [state, setState] = useState<"pending" | "approved" | "denied">("pending");
  const [scope, setScope] = useState("");
  const options = [
    { id: "once", label: "Allow once" },
    { id: "session", label: "Allow for this session" },
    { id: "workspace", label: "Always allow in this workspace" },
  ];
  return <PreviewWide><ToolApproval approvalId="scoped-weekly" prompt="Save weekly update?" state={state} approveOptions={options} onApprove={optionId => { setScope(options.find(option => option.id === optionId)?.label ?? ""); setState("approved"); }} onDeny={() => setState("denied")}>
    <Card.Root density="compact"><code>docs/weekly-update.md</code></Card.Root>
  </ToolApproval>{scope ? <p role="status">{scope}</p> : null}</PreviewWide>;
}
