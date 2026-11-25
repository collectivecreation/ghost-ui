import { ActivityDemoTurn } from "./activity-demo-turn";
import { useState } from "react";
import { Circle, FileText, ListChecks, Terminal } from "lucide-react";
import {
  Activity, ActivityActor, ActivityContent, ActivityDescription, ActivityGroup, ActivityIcon,
  ActivityLine, ActivityList, ActivitySummary, ActivityTitle, ActivityTrigger,
  type ActivityEvent, type ActivityState,
} from "@/components/ui/activity";
import { Button } from "@/components/ui/button";
import { Snippet } from "@/components/ui/snippet";
import { Tool, ToolInput, ToolOutput } from "@/components/ui/tool";
import { ToolApproval } from "@/components/ui/tool-approval";
import { TodoList, type TodoGroup, type TodoItem } from "@/components/ui/todo-list";

const Turn = ActivityDemoTurn;

export function CompleteTurnDemo() {
  const [review, setReview] = useState(1);
  const [decision, setDecision] = useState<"pending" | "approved" | "denied">("pending");
  const [results, setResults] = useState<readonly { id: string; label: string; passed: boolean }[] | null>(null);
  const release = { version: "1.2.0", entry: "./dist/index.js", private: false };
  function runLocalChecks() {
    setResults([
      { id: "version", label: "Version is specified", passed: /^\d+\.\d+\.\d+$/.test(release.version) },
      { id: "entry", label: "Entry points to dist", passed: release.entry.startsWith("./dist/") },
      { id: "publish", label: "Package permits publication", passed: !release.private },
    ]);
  }
  const passed = results?.every(result => result.passed);
  return <Turn prompt="Check the release settings before I ship."
    answer={results ? passed ? "All three release settings are valid." : "A release setting needs attention." : decision === "denied" ? "The checks have not run." : "Review the settings, then choose whether to allow the local checks."}
    onReplay={() => { setReview(value => value + 1); setDecision("pending"); setResults(null); }}>
        <Activity>
          <ActivitySummary state={results ? passed ? "complete" : "error" : "pending"} statusText={results ? `${results.length} local checks` : "settings loaded"} icon={<ListChecks />}>Release review</ActivitySummary>
          <ActivityContent><ActivityList events={results
            ? results.map(result => ({ id: result.id, kind: "test", label: result.label, state: result.passed ? "complete" as const : "error" as const }))
            : [{ id: "settings", kind: "read", label: "Loaded release settings", state: "complete", icon: <FileText /> }]} /></ActivityContent>
        </Activity>
        <ToolApproval approvalId={`local-review-${review}`} state={decision} prompt="Allow three local configuration checks?" onApprove={() => setDecision("approved")} onDeny={() => setDecision("denied")}>
          <Snippet value={JSON.stringify(release, null, 2)} title="Release settings" language="json" variant="block" />
        </ToolApproval>
        {decision === "approved" && !results ? <Button type="button" size="sm" onClick={runLocalChecks}>Run local checks</Button> : null}

  </Turn>;
}

export function QueueDemo() {
  return <Turn prompt="Work through the release." answer="The migration guide is updated. Peer compatibility still needs attention.">
    {progress => {
      const items: readonly TodoItem[] = [
        { id: "notes", label: "Read release notes", status: "complete" },
        { id: "peers", label: "Check peer compatibility", status: "error", description: "The React peer range needs review." },
        { id: "guide", label: "Update migration guide", status: progress === 1 ? "complete" : "active" },
      ];
      const groups: readonly TodoGroup[] = [
        { id: "remaining", title: "To do", items: items.filter(item => item.status !== "complete") },
        { id: "completed", title: "Completed", items: items.filter(item => item.status === "complete") },
      ];
      return <TodoList title="Release work queue" groups={groups} defaultOpen />;
    }}
  </Turn>;
}

const defaultSubagentSnapshot: SubagentSnapshot = {
    parent: { id: "release-review", actorId: "release", name: "Release assistant", state: "complete", events: [{ id: "draft", kind: "work", label: "Drafted the recommendation", state: "complete" }] },
    children: [
      { id: "research", parentRunId: "release-review", actorId: "research", name: "Research agent", state: "cancelled", events: [{ id: "region", kind: "tool", label: "Review regional notes", state: "cancelled" }], result: "Two regions checked. The third region was not reached.", resultFinal: false },
      { id: "checks", parentRunId: "release-review", actorId: "checks", name: "Compatibility agent", state: "complete", events: [{ id: "exports", kind: "tool", label: "Check exported names", state: "complete" }], result: "The existing public exports remain available.", resultFinal: true },
    ],
  };

export function SubagentsDemo({ snapshot = defaultSubagentSnapshot }: { snapshot?: SubagentSnapshot } = {}) {
  return <SubagentsView key={snapshot.parent.id} snapshot={snapshot} />;
}
function stateMeta(state: RunState) {
  return state === "unknown" ? "status unavailable" : state === "pending" ? "queued" : state === "error" ? "failed" : state === "cancelled" ? "stopped" : null;
}
function resultMeta(run: ParentRun) {
  if (run.result === undefined) return null;
  const final = run.state === "complete" && run.resultFinal === true;
  return final ? "final result" : run.state === "active" || run.state === "pending" ? "preview only" : run.state === "complete" ? "partial result" : "retained partial output";
}
function SubagentsView({ snapshot }: { snapshot: SubagentSnapshot }) {
  const issues = validateSubagentSnapshot(snapshot);
  const parentState = snapshot.parent.state === "unknown" ? undefined : snapshot.parent.state;
  return <Turn prompt="Review the release with the team." answer="Each agent run keeps its own status and retained results."><Activity defaultOpen>
    {issues.length ? <ActivityTrigger><ActivityLine><ActivityIcon /><ActivityTitle>Run records unavailable</ActivityTitle></ActivityLine></ActivityTrigger> : snapshot.parent.state === "unknown"
      ? <ActivityTrigger><ActivityLine><ActivityIcon><ActivityActor name={snapshot.parent.name} seed={snapshot.parent.actorId} /></ActivityIcon><ActivityTitle>{snapshot.parent.name} is reviewing the release</ActivityTitle><ActivityDescription>status unavailable</ActivityDescription>{snapshot.parent.result !== undefined ? <ActivityDescription>partial result</ActivityDescription> : null}</ActivityLine></ActivityTrigger>
      : <ActivitySummary state={parentState} statusText={stateMeta(snapshot.parent.state)} icon={<ActivityActor name={snapshot.parent.name} seed={snapshot.parent.actorId} state={snapshot.parent.state} />}>{snapshot.parent.name} {snapshot.parent.state === "complete" ? "reviewed the release" : "is reviewing the release"}</ActivitySummary>}
    <ActivityContent keepMounted>
      {issues.length ? <p role="alert">{issues.join("; ")}</p> : null}
      {issues.length ? null : <ActivityList events={snapshot.parent.events} />}
      {!issues.length ? <RunResult run={snapshot.parent} /> : null}
      {issues.length ? null : snapshot.children.map(run => {
        const state = run.state === "unknown" ? undefined : run.state;
        return <Activity key={run.id} data-run-id={run.id} defaultOpen>
          <ActivityTrigger><ActivityLine state={state}>
            <ActivityIcon><ActivityActor name={run.name} seed={run.actorId} state={run.state} /></ActivityIcon>
            <ActivityTitle>{run.name}</ActivityTitle>
            {stateMeta(run.state) ? <ActivityDescription>{stateMeta(run.state)}</ActivityDescription> : null}
            {resultMeta(run) ? <ActivityDescription>{resultMeta(run)}</ActivityDescription> : null}
          </ActivityLine></ActivityTrigger>
          <ActivityContent keepMounted><ActivityList events={run.events} /><RunResult run={run} /></ActivityContent>
        </Activity>;
      })}
    </ActivityContent>
  </Activity></Turn>;
}

type RunState = ActivityState | "unknown";
type ParentRun = { id: string; actorId: string; name: string; state: RunState; events: readonly ActivityEvent[]; result?: string; resultFinal?: boolean };
type SubagentRun = ParentRun & { parentRunId: string };
type SubagentSnapshot = { parent: ParentRun; children: readonly SubagentRun[] };

function RunResult({ run }: { run: ParentRun }) {
  if (run.result === undefined) return null;
  const final = run.state === "complete" && run.resultFinal === true;
  const stopped = run.state === "error" || run.state === "cancelled";
  const title = stopped ? "Retained partial output" : run.state === "active" || run.state === "pending" ? "Preview only" : run.state === "complete" && run.resultFinal === false ? "Partial result" : "Finality unavailable";
  return <Snippet value={run.result} title={final ? "Result" : title} contentType="text" variant="block" />;
}

function validateSubagentSnapshot(snapshot: SubagentSnapshot) {
  const issues: string[] = [];
  const ids = new Set<string>();
  for (const run of [snapshot.parent, ...snapshot.children]) {
    if (typeof run.id !== "string" || !run.id.trim()) issues.push("A run is missing its ID");
    else if (ids.has(run.id)) issues.push(`Duplicate run ID: ${run.id}`);
    if (typeof run.id === "string") ids.add(run.id);
    if (typeof run.actorId !== "string" || !run.actorId.trim() || typeof run.name !== "string" || !run.name.trim() || !["pending", "active", "complete", "error", "cancelled", "unknown"].includes(run.state)) issues.push(`Run ${run.id || "(empty)"} has malformed identity or state`);
    if (run.result !== undefined && typeof run.result !== "string" || run.resultFinal !== undefined && typeof run.resultFinal !== "boolean") issues.push(`Run ${run.id || "(empty)"} has malformed result facts`);
    const eventIds = new Set<string>();
    for (const event of run.events) {
      if (typeof event.id !== "string" || !event.id.trim() || eventIds.has(event.id) || typeof event.label !== "string" || !event.label.trim() || typeof event.kind !== "string" || !event.kind.trim()) issues.push(`Run ${run.id || "(empty)"} has malformed or duplicate event identity`);
      if (!Object.prototype.hasOwnProperty.call({ pending: true, active: true, complete: true, error: true, cancelled: true }, event.state)) issues.push(`Run ${run.id || "(empty)"} has an event with an invalid status`);
      if (typeof event.id === "string") eventIds.add(event.id);
    }
  }
  for (const child of snapshot.children) if (typeof child.parentRunId !== "string" || child.parentRunId !== snapshot.parent.id) issues.push(`Run ${child.id} belongs to a different parent`);
  return issues;
}

export function ProcessOutputDemo() {
  return <Turn prompt="Check package compatibility." answer="The compatibility output is available for inspection."><Tool name="Package compatibility process" state="cancelled" defaultOpen>
    <ToolInput><Snippet value="npm run check:compatibility" title="Command" language="bash" variant="block" /></ToolInput>
    <ToolOutput><Snippet value={"Checking public exports…\nChecking React peers…\nProcess stopped before an exit code was reported."} title="Retained process output" contentType="text" variant="block" /></ToolOutput>
  </Tool></Turn>;
}

export type TestState = "pending" | "running" | "passed" | "failed" | "skipped" | "cancelled" | "unknown";
export type TestOutcome = "passed" | "failed" | "unknown";
export type TestLifecycle = "pending" | "running" | "finished" | "error" | "cancelled" | "unknown";
export type TestRecord = { id: string; name: string; state: TestState; detail?: string };
export type TestSuite = { id: string; name: string; state?: TestLifecycle; outcome?: TestOutcome; tests: readonly TestRecord[] };
export type TestRunSnapshot = { runId: string; state: TestLifecycle; outcome?: TestOutcome; expectedTotal?: number; suites: readonly TestSuite[] };
const defaultTestSnapshot: TestRunSnapshot = { runId: "compatibility-1", state: "finished", outcome: "failed", expectedTotal: 4, suites: [{ id: "exports", name: "Package compatibility", state: "finished", outcome: "failed", tests: [
  { id: "public-exports", name: "Public exports", state: "passed" },
  { id: "peer", name: "React peer range", state: "failed", detail: "Expected the peer range to include React 19.\nReceived: ^18.0.0" },
  { id: "optional", name: "Optional integration", state: "skipped" },
  { id: "remote", name: "Remote transport", state: "unknown" },
] }] };
const testStates: Record<TestState, ActivityState | undefined> = { pending: "pending", running: "active", passed: "complete", failed: "error", skipped: undefined, cancelled: "cancelled", unknown: undefined };
function validateTestSnapshot(run: TestRunSnapshot) {
  const issues: string[] = [];
  const ids = new Set<string>();
  let count = 0;
  for (const suite of run.suites) {
    if (typeof suite.id !== "string" || !suite.id.trim() || ids.has(suite.id)) issues.push(`Missing or duplicate suite ID: ${suite.id || "(empty)"}`);
    if (typeof suite.id === "string") ids.add(suite.id);
    if (typeof suite.name !== "string" || !suite.name.trim() || suite.state !== undefined && !["pending", "running", "finished", "error", "cancelled", "unknown"].includes(suite.state) || suite.outcome !== undefined && !["passed", "failed", "unknown"].includes(suite.outcome)) issues.push(`Suite ${suite.id || "(empty)"} has malformed facts`);
    const testIds = new Set<string>();
    for (const test of suite.tests) {
      count++;
      if (typeof test.id !== "string" || !test.id.trim() || testIds.has(test.id)) issues.push(`Missing or duplicate test ID in ${suite.id}: ${test.id || "(empty)"}`);
      if (typeof test.id === "string") testIds.add(test.id);
      if (typeof test.name !== "string" || !test.name.trim() || !Object.prototype.hasOwnProperty.call(testStates, test.state) || test.detail !== undefined && typeof test.detail !== "string") issues.push(`Test ${test.id || "(empty)"} has malformed facts`);
    }
  }
  if (typeof run.runId !== "string" || !run.runId.trim()) issues.push("Run is missing its ID");
  if (!["pending", "running", "finished", "error", "cancelled", "unknown"].includes(run.state) || run.outcome !== undefined && !["passed", "failed", "unknown"].includes(run.outcome)) issues.push("Run has malformed lifecycle or outcome");
  if (run.expectedTotal !== undefined && (!Number.isInteger(run.expectedTotal) || run.expectedTotal < count || run.state === "finished" && run.expectedTotal !== count)) issues.push("Expected total does not match the recorded tests");
  return issues;
}
function testCounts(tests: readonly TestRecord[]) {
  const counts: Record<TestState, number> = { pending: 0, running: 0, passed: 0, failed: 0, skipped: 0, cancelled: 0, unknown: 0 };
  for (const test of tests) if (Object.prototype.hasOwnProperty.call(counts, test.state)) counts[test.state]++;
  return counts;
}
type TestPresentation = { state?: ActivityState; label: string };
function testOutcome(snapshot: Pick<TestSuite, "state" | "outcome">, counts: Record<TestState, number>, children: readonly TestPresentation[] = []): TestPresentation {
  if (snapshot.state === "error") return { state: "error", label: "operational error" };
  if (snapshot.state === "cancelled") return { state: "cancelled", label: "cancelled" };
  if (snapshot.state === "pending") return { state: "pending", label: "pending" };
  if (snapshot.state === "running") return { state: "active", label: "running" };
  if (snapshot.state !== "finished") return { label: "status unavailable" };
  if (snapshot.outcome === "failed") return { state: "error", label: "failed" };
  if (snapshot.outcome !== "passed") return { label: "finished; outcome unavailable" };
  if (counts.failed > 0 || children.some(child => child.state === "error" || child.state === "cancelled")) return { state: "error", label: "claimed pass conflicts with observed results" };
  const unresolved = counts.pending + counts.running + counts.unknown + counts.cancelled > 0 || children.some(child => child.state !== "complete");
  return unresolved ? { label: "finished; outcome unavailable" } : { state: "complete", label: "passed" };
}
export function TestResultsDemo({ snapshot = defaultTestSnapshot }: { snapshot?: TestRunSnapshot } = {}) {
  return <TestResultsView key={snapshot.runId} snapshot={snapshot} />;
}
function TestResultsView({ snapshot }: { snapshot: TestRunSnapshot }) {
  const issues = validateTestSnapshot(snapshot);
  const counts = testCounts(snapshot.suites.flatMap(suite => suite.tests));
  const suites = snapshot.suites.map(suite => ({ suite, outcome: testOutcome(suite, testCounts(suite.tests)) }));
  const outcome = testOutcome(snapshot, counts, suites.map(entry => entry.outcome));
  const stats = `${counts.passed} passed, ${counts.failed} failed, ${counts.skipped} skipped${counts.cancelled ? `, ${counts.cancelled} cancelled` : ""}, ${counts.unknown} unknown`;
  const showOutcome = outcome.label !== "passed" && outcome.label !== "failed";
  return <Turn prompt="Run the compatibility tests." answer="The recorded steps are shown above for review."><Activity data-test-run-id={snapshot.runId} defaultOpen>
    <ActivityTrigger><ActivityLine state={issues.length ? undefined : outcome.state}>
      <ActivityIcon><Terminal /></ActivityIcon><ActivityTitle>Compatibility test results</ActivityTitle>
      {issues.length ? <ActivityDescription>Invalid test snapshot</ActivityDescription> : <>
        {showOutcome ? <ActivityDescription>{outcome.label}</ActivityDescription> : null}
        <ActivityDescription>{stats}</ActivityDescription>
      </>}
    </ActivityLine></ActivityTrigger>
    <ActivityContent keepMounted>
      {issues.length ? <p role="alert">Test snapshot rejected: {issues.join("; ")}</p> : null}
      {!issues.length ? suites.map(({ suite, outcome: suiteOutcome }) => <Activity key={suite.id} data-suite-id={suite.id} defaultOpen>
        <ActivityTrigger><ActivityLine state={suiteOutcome.state}><ActivityIcon /><ActivityTitle>{suite.name}</ActivityTitle><ActivityDescription>{suiteOutcome.label}</ActivityDescription></ActivityLine></ActivityTrigger>
        <ActivityContent><ActivityGroup as="ol">{suite.tests.map(test => <li key={test.id}>
          <ActivityLine state={testStates[test.state]}><ActivityIcon>{test.state === "skipped" || test.state === "unknown" ? <Circle /> : undefined}</ActivityIcon><ActivityTitle>{test.name}</ActivityTitle><ActivityDescription>{test.state === "unknown" ? "status unavailable" : test.state}</ActivityDescription></ActivityLine>
          {test.detail ? <Snippet value={test.detail} title="Failure detail" contentType="text" variant="block" /> : null}
        </li>)}</ActivityGroup></ActivityContent>
      </Activity>) : null}
    </ActivityContent>
  </Activity></Turn>;
}

export function StackTraceDemo() {
  return <Turn prompt="Why did the peer check fail?" answer="The stack trace identifies the failed peer check."><Activity defaultOpen>
    <ActivitySummary state="error" statusText="package check failed">Unsupported peer range</ActivitySummary>
    <ActivityContent>
      <ActivityLine><ActivityIcon><FileText /></ActivityIcon><ActivityTitle>release/check.ts</ActivityTitle><ActivityDescription>line 17</ActivityDescription></ActivityLine>
      <Snippet value={"CompatibilityError: React 19 is outside the declared peer range\n  at checkPeerRange (release/check.ts:17:9)\n  at reviewRelease (release/review.ts:42:3)"} title="Recorded stack trace" contentType="text" variant="block" />
    </ActivityContent>
  </Activity></Turn>;
}
