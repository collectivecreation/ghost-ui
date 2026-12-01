import { Activity, ActivityContent, ActivityList, ActivitySummary, type ActivityEvent } from "@/components/ui/activity";
import { Citation, CitationProvider, type SourceRecord } from "@/components/ui/citation";
import { Markdown } from "@/components/ui/markdown";
import { PendingApprovalDemo } from "@web/demos/library/tool";
import { TodoListThumbnail } from "@web/demos/library/todo-list";
import { useDemoSourceUrl } from "@web/demos/library/demo-source-url";

export { TodoListThumbnail as AgentTodoListThumbnail, PendingApprovalDemo as ToolApprovalThumbnail };

export function CitationThumbnail() {
  const planUrl = useDemoSourceUrl("mobile-rollout-plan.html");
  const slaUrl = useDemoSourceUrl("staging-support-sla.html");
  const sources: SourceRecord[] = [
    { id: "research", type: "document", title: "Activation research", document: { name: "activation-research.pdf", page: 6 }, snippet: "Teams paused at workspace connection before seeing a useful result." },
    { id: "plan", type: "url", title: "Mobile rollout plan", url: planUrl, snippet: "The staged rollout starts with 10% of eligible accounts." },
    { id: "sla", type: "url", title: "Staging support SLA", url: slaUrl, snippet: "Support coverage is on call during each rollout window." },
  ];
  return <div style={{ width: "100%", maxInlineSize: 280 }}><CitationProvider sources={sources} citationOrder={sources.map(source => source.id)}><p>Try a sample workspace. <Citation sourceIds={sources.map(source => source.id)} /></p></CitationProvider></div>;
}

const releaseEvents: ActivityEvent[] = [
  { id: "review", kind: "read", state: "complete", label: "Read launch-review.pdf" },
  { id: "staging", kind: "read", state: "active", label: "Reading staging-notes.csv…" },
];
export function ActivityThumbnail() {
  return <div style={{ width: "100%", maxInlineSize: 280 }}><Activity status="active" defaultOpen><ActivitySummary state="active">Reviewing the release</ActivitySummary><ActivityContent><ActivityList events={releaseEvents} /></ActivityContent></Activity></div>;
}

export function MarkdownThumbnail() {
  return <div style={{ width: "100%", maxInlineSize: 280 }}><Markdown>{"## Rollout plan\n\nTest the *sample workspace* with [new teams](https://example.com/teams) first.\n\n- Keep setup optional\n- Show results early\n\n> Start with a useful answer."}</Markdown></div>;
}
