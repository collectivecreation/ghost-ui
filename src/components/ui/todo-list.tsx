"use client";

import * as React from "react";
import { CircleAlert, CircleCheck, CircleDashed } from "lucide-react";
import { Progress } from "./progress";
import {
  Activity,
  ActivityContent,
  ActivityDescription,
  ActivityIcon,
  ActivityLine,
  ActivityList,
  ActivityTitle,
  ActivityTrigger,
  type ActivityEventNode,
  type ActivityState,
} from "./activity";
import "./todo-list.css";

export type TodoStatus = "pending" | "active" | "complete" | "error" | "cancelled";

export type TodoItem = {
  id: string;
  label: string;
  status: TodoStatus;
  description?: string;
  /** Subtasks become deeper activity nodes under this item. */
  items?: readonly TodoItem[];
};

export interface TodoGroup {
  id: string;
  title: string;
  items: readonly TodoItem[];
}

export interface TodoListProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  "title"
> {
  title: string;
  items?: readonly TodoItem[];
  /** Partition the same task records into labeled sections. Takes precedence over items. */
  groups?: readonly TodoGroup[];
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details?: unknown) => void;
}

const states: readonly TodoStatus[] = ["pending", "active", "complete", "error", "cancelled"];

function flatten(items: readonly TodoItem[]): TodoItem[] {
  return items.flatMap((item) => [item, ...flatten(item.items ?? [])]);
}

function deriveState(items: readonly TodoItem[]): ActivityState | undefined {
  const found = items.map((item) => item.status);
  if (found.some((status) => !states.includes(status))) return undefined;
  if (found.includes("error")) return "error";
  if (found.includes("active")) return "active";
  if (found.includes("pending")) return "pending";
  return found.every((status) => status === "cancelled") ? "cancelled" : "complete";
}

function toEvent(item: TodoItem): ActivityEventNode {
  return {
    id: item.id,
    kind: "task",
    label: item.label,
    // Runtime status is validated by ActivityItem; callers own the data.
    state: item.status as ActivityState,
    description: item.description,
    children: item.items?.map(toEvent),
  };
}

function groupGlyph(items: readonly TodoItem[]) {
  if (items.some((item) => item.status === "error")) return <CircleAlert />;
  if (items.every((item) => item.status === "complete")) return <CircleCheck />;
  return <CircleDashed />;
}

export const AgentTodoList = React.forwardRef<HTMLDivElement, TodoListProps>(
  function AgentTodoList(
    {
      title,
      items,
      groups,
      open,
      defaultOpen = false,
      onOpenChange,
      className,
      ...props
    },
    ref,
  ) {
    const sections = groups ?? [{ id: "items", title: undefined, items: items ?? [] }];
    const topLevel = sections.flatMap((section) => section.items);
    const allItems = flatten(topLevel);
    if (allItems.length === 0) return null;
    // The plan presents its top-level steps; subtasks are detail beneath them.
    const completed = topLevel.filter((item) => item.status === "complete").length;
    const total = topLevel.length;
    const status = deriveState(allItems);
    return (
      <Activity
        {...props}
        ref={ref}
        open={open}
        defaultOpen={defaultOpen}
        onOpenChange={onOpenChange}
        className={["ui-todo-list", className].filter(Boolean).join(" ")}
        data-todo-layout={groups ? "queue" : "plan"}
        data-status={status}
      >
        <ActivityTrigger>
          <ActivityLine state={status} className="ui-todo-list__summary-line">
            <ActivityIcon>
              <Progress.Clock
                value={completed}
                max={total}
                label={`${title} tasks complete`}
                showCount={false}
                tabIndex={-1}
                aria-hidden="true"
              />
            </ActivityIcon>
            <span className="ui-activity-copy">
              <ActivityTitle>{title}</ActivityTitle>
              <ActivityDescription>
                {completed} of {total} done
              </ActivityDescription>
            </span>
          </ActivityLine>
        </ActivityTrigger>
        <span
          className="ui-sr-only"
          role="progressbar"
          aria-label={`${title} tasks complete`}
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={completed}
          aria-valuetext={`${completed} of ${total}`}
        />
        <ActivityContent>
          {groups
            ? groups
                .filter((group) => group.items.length > 0)
                .map((group) => (
                  <Activity
                    key={group.id}
                    className="ui-todo-list__group"
                    data-group-id={group.id}
                    defaultOpen
                  >
                    <ActivityTrigger>
                      <ActivityLine
                        className="ui-todo-list__group-line"
                        icon={groupGlyph(flatten(group.items))}
                      >
                        <ActivityIcon />
                        <ActivityTitle>{group.title}</ActivityTitle>
                        <ActivityDescription>
                          {group.items.length}
                        </ActivityDescription>
                      </ActivityLine>
                    </ActivityTrigger>
                    <ActivityContent>
                      <ActivityList
                        events={group.items.map(toEvent)}
                        aria-label={`${group.title} tasks`}
                      />
                    </ActivityContent>
                  </Activity>
                ))
            : <ActivityList events={topLevel.map(toEvent)} aria-label={`${title} tasks`} />}
        </ActivityContent>
      </Activity>
    );
  },
);

/** Compatibility name. AgentTodoList owns the same implementation. */
export const TodoList = AgentTodoList;
export type AgentTodoListProps = TodoListProps;
