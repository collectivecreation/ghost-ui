import { ActivityDemoTurn } from "./activity-demo-turn";
import { useState } from "react";
import { TodoList, type TodoGroup, type TodoItem } from "@/components/ui/todo-list";
import { Button } from "@/components/ui/button";
import { Activity, ActivitySummary, ActivityContent } from "@/components/ui/activity";
import { ChatComposer } from "./chat-composer";

const weekly: TodoItem[] = [
  { id: "gather", label: "Gather changes", status: "complete" },
  { id: "draft", label: "Draft summary", status: "active" },
  { id: "review", label: "Review next steps", status: "pending" },
];

const Turn = ActivityDemoTurn;

export function TodoListPreview() {
  return (
    <Turn prompt="Plan the weekly update." answer="Gather changes, draft the summary, then review the next steps.">
      <TodoList title="Weekly update" items={weekly} defaultOpen />
    </Turn>
  );
}

/** The plan above the editor is a caller-owned draft context, not a transcript message. */
export function TodoListComposerExample() {
  return <Turn prompt="Draft the weekly update." answer="The weekly plan is attached to your draft."
    composer={<ChatComposer onSubmit={() => undefined} secondary={<TodoList title="Weekly update" items={weekly} defaultOpen />} />}>{null}</Turn>;
}

export function TodoListThumbnail() {
  return (
    <div data-preview-wide style={{ width: "100%", maxInlineSize: 480 }}>
      <ChatComposer onSubmit={() => undefined} secondary={<TodoList title="Weekly update" items={weekly} />} />
    </div>
  );
}
export default TodoListThumbnail;

export function TodoListTranscriptExample() {
  return (
    <Turn prompt="Plan the rollout." answer="The rollout plan keeps its steps and subtasks together.">
      <TodoList title="Rollout plan" items={weekly} defaultOpen />
    </Turn>
  );
}

export function TodoListAboveComposerExample() {
  return <Turn prompt="Draft the weekly update." answer="The weekly plan stays above the draft editor."
    composer={<div style={{ display: "grid", gap: "var(--space-4)" }}><TodoList title="Weekly update" items={weekly} /><ChatComposer onSubmit={() => undefined} /></div>}>{null}</Turn>;
}

/** A plan inside a larger run is a child node of that run. */
export function TodoListActivityExample() {
  return (
    <Turn prompt="Prepare the weekly update." answer="The recorded steps are shown above for review.">
      <Activity defaultOpen status="active">
        <ActivitySummary state="active">Preparing the weekly update</ActivitySummary>
        <ActivityContent>
          <TodoList title="Weekly update" items={weekly} defaultOpen />
        </ActivityContent>
      </Activity>
    </Turn>
  );
}

export function TodoListGroupedExample() {
  const groups: readonly TodoGroup[] = [
    { id: "remaining", title: "To do", items: weekly.filter((item) => item.status !== "complete") },
    { id: "completed", title: "Completed", items: weekly.filter((item) => item.status === "complete") },
  ];
  return (
    <Turn prompt="Work through the release." answer="Gathered changes are complete. The draft and review remain in the queue.">
      <TodoList title="Release work queue" groups={groups} defaultOpen />
    </Turn>
  );
}

/** Subtasks become deeper activity nodes. */
export function TodoListNestedExample() {
  const items: TodoItem[] = [
    {
      id: "review",
      label: "Review the release",
      status: "active",
      items: [
        { id: "notes", label: "Read release notes", status: "complete" },
        { id: "peers", label: "Check peer ranges", status: "active" },
      ],
    },
  ];
  return (
    <Turn prompt="Review the release." answer="The release review is recorded above. Some work may still need attention.">
      <TodoList title="Release review" items={items} defaultOpen />
    </Turn>
  );
}

export function TodoListNotStartedExample() {
  return (
    <Turn prompt="Plan the release readiness." answer="The recorded steps are shown above for review.">
      <TodoList title="Release readiness" items={weekly.map((item) => ({ ...item, status: "pending" as const }))} />
    </Turn>
  );
}

export function TodoListInProgressExample() {
  return (
    <Turn prompt="Draft the weekly update." answer="The weekly update plan is recorded above; unfinished steps remain visible.">
      <TodoList title="Weekly update" items={weekly} />
    </Turn>
  );
}

export function TodoListCompleteExample() {
  return (
    <Turn prompt="Finish the weekly update." answer="The recorded steps are shown above for review.">
      <TodoList title="Weekly update" items={weekly.map((item) => ({ ...item, status: "complete" as const }))} />
    </Turn>
  );
}

export function TodoListExpandedExample() {
  return (
    <Turn prompt="Show the weekly update plan." answer="The recorded steps are shown above for review.">
      <TodoList title="Weekly update" items={weekly} defaultOpen />
    </Turn>
  );
}

export function TodoListLongLabelExample() {
  const items: TodoItem[] = [{ id: "long", status: "active", label: "Compare the rollout notes with the customer feedback and flag any change that needs an owner before the weekly update is shared" }];
  return (
    <Turn prompt="Review the rollout notes." answer="The review plan retains the full task description.">
      <div style={{ width: "100%", maxInlineSize: 360 }}>
        <TodoList title="Review plan" items={items} defaultOpen />
      </div>
    </Turn>
  );
}

/** The caller owns task state and can update it after its own action. */
export function TodoListCallerStateExample() {
  const [items, setItems] = useState(weekly);
  return (
    <Turn onReplay={() => setItems(weekly)} prompt="Draft the weekly update." answer="The weekly update plan is recorded above; unfinished steps remain visible.">
      <div style={{ display: "grid", gap: "var(--space-3)" }}>
        <TodoList title="Weekly update" items={items} defaultOpen />
        <Button type="button" size="sm" variant="ghost" onClick={() => setItems((current) => current.map((item) => item.id === "draft" ? { ...item, status: "complete" } : item))}>Confirm draft</Button>
      </div>
    </Turn>
  );
}

export function TodoListErrorExample() {
  return (
    <Turn prompt="Draft the weekly update." answer="The weekly update plan is recorded above; unfinished steps remain visible.">
      <TodoList title="Weekly update" items={[weekly[0], { ...weekly[1], status: "error", description: "Staging notes are unavailable. The gathered changes remain in the plan." }, weekly[2]]} defaultOpen />
    </Turn>
  );
}

export function TodoListCancelledExample() {
  return (
    <Turn prompt="Draft the weekly update." answer="The weekly update plan is recorded above; unfinished steps remain visible.">
      <TodoList title="Weekly update" items={[weekly[0], { ...weekly[1], status: "cancelled", description: "Drafting stopped before the file was saved." }, weekly[2]]} defaultOpen />
    </Turn>
  );
}
