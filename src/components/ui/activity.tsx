"use client";

import * as React from "react";
import { Ban, Check, ChevronDown, Circle, CircleAlert, CircleDashed, Sparkles, StickyNote } from "lucide-react";
import { Collapsible } from "./collapsible";
import { Button } from "./button";
import { Progress } from "./progress";
import { Shimmer } from "./shimmer";
import { Loader } from "./loader";
import { Avatar, type AvatarStatusTone } from "./avatar";
import type { ActivityEvent, ActivityState } from "./chat-model";
import "./activity.css";

export type { ActivityEvent, ActivityState } from "./chat-model";

const cx = (...values: (string | undefined | false)[]) =>
  values.filter(Boolean).join(" ");
function partClass<State>(
  base: string,
  extra?: string | ((state: State) => string | undefined),
) {
  return typeof extra === "function"
    ? (state: State) => cx(base, extra(state))
    : cx(base, extra);
}
const stateLabels: Record<ActivityState, string | undefined> = {
  pending: "pending",
  active: "in progress",
  complete: undefined,
  error: "error",
  cancelled: "cancelled",
};
type RenderState = ActivityState | "unknown";
function normalizeState(value: unknown): RenderState {
  return typeof value === "string" &&
    Object.prototype.hasOwnProperty.call(stateLabels, value)
    ? (value as ActivityState)
    : "unknown";
}
function stateLabel(value: unknown) {
  const state = normalizeState(value);
  return state === "unknown" ? "status unavailable" : stateLabels[state];
}
const ActivityStatusContext = React.createContext<ActivityState | undefined>(undefined);
const ActivityHierarchyContext = React.createContext(0);

export interface ActivityProps extends Omit<
  React.ComponentPropsWithoutRef<typeof Collapsible.Root>,
  "variant" | "onOpenChange"
> {
  status?: ActivityState;
  onOpenChange?: (open: boolean, details?: unknown) => void;
}

/** A collection of observable work. Add a trigger/content pair only when detail can expand. */
export const Activity = React.forwardRef<HTMLDivElement, ActivityProps>(
  function Activity(
    { status, className, children, defaultOpen = false, ...props },
    ref,
  ) {
    return (
      <ActivityStatusContext.Provider value={status}>
          <Collapsible.Root
            {...props}
            ref={ref}
            variant="plain"
            defaultOpen={defaultOpen}
            className={partClass("ui-activity", className)}
            data-status={status ? normalizeState(status) : undefined}
          >
            {status ? (
              <span
                className="ui-sr-only"
                role="status"
                aria-live="polite"
                aria-atomic="true"
              >
                Activity{" "}
                {status === "complete"
                  ? "complete"
                  : stateLabel(status)?.toLowerCase()}
              </span>
            ) : null}
            {children}
          </Collapsible.Root>
      </ActivityStatusContext.Provider>
    );
  },
);

const LineContext = React.createContext<{
  state?: RenderState;
  icon?: React.ReactNode;
}>({});
export interface ActivityLineProps extends React.HTMLAttributes<HTMLSpanElement> {
  state?: RenderState;
  icon?: React.ReactNode;
}

/** An inline row, never an implicit button. Compose its interaction through a native link or trigger. */
export const ActivityLine = React.forwardRef<
  HTMLSpanElement,
  ActivityLineProps
>(function ActivityLine({ state, icon, className, children, ...props }, ref) {
  const inheritedState = React.useContext(ActivityStatusContext);
  const hierarchyDepth = React.useContext(ActivityHierarchyContext);
  const value = state ?? inheritedState;
  const rendered = value === undefined ? undefined : normalizeState(value);
  return (
    <LineContext.Provider value={{ state: rendered, icon }}>
      <Shimmer
        {...props}
        ref={ref}
        className={cx("ui-activity-line", className)}
        data-state={rendered}
        active={rendered === "active"}
        variant={hierarchyDepth < 2 ? "gradient" : "default"}
      >
        {children}
        {rendered && rendered !== "complete" ? (
          <span className="ui-sr-only"> — {stateLabel(rendered)}</span>
        ) : null}
      </Shimmer>
    </LineContext.Provider>
  );
});

export const ActivityIcon = React.forwardRef<
  HTMLSpanElement,
  React.HTMLAttributes<HTMLSpanElement>
>(function ActivityIcon({ children, className, ...props }, ref) {
  const { state, icon } = React.useContext(LineContext);
  const defaultGlyph = state === "active" ? (
      <Loader type="dots" size={16} />
    ) : state === "pending" ? (
      <CircleDashed />
    ) : state === "error" ? (
      <CircleAlert />
    ) : state === "cancelled" ? (
      <Ban />
    ) : state === "complete" ? <Check /> : <Circle />;
  const glyph = children !== undefined ? children : icon !== undefined ? icon : defaultGlyph;
  if (glyph === null) return null;
  return (
    <span
      {...props}
      ref={ref}
      aria-hidden="true"
      className={cx("ui-activity-icon", className)}
    >
      {glyph}
    </span>
  );
});

const actorTones: Record<RenderState, AvatarStatusTone> = {
  pending: "neutral",
  active: "success",
  complete: "neutral",
  error: "danger",
  cancelled: "warning",
  unknown: "neutral",
};
const pulsingStates: ReadonlySet<RenderState> = new Set(["active", "error", "cancelled"]);

export interface ActivityActorProps
  extends Omit<React.HTMLAttributes<HTMLSpanElement>, "children"> {
  name: string;
  seed?: string;
  src?: string;
  kind?: "human" | "agent";
  state?: RenderState;
}

/** The actor avatar used as a row glyph. Run state moves to the status dot. */
export const ActivityActor = React.forwardRef<HTMLSpanElement, ActivityActorProps>(
  function ActivityActor(
    { name, seed, src, kind = "agent", state, className, ...props },
    ref,
  ) {
    const rendered = state === undefined ? undefined : normalizeState(state);
    return (
      <span
        {...props}
        ref={ref}
        aria-hidden="true"
        className={cx("ui-activity-actor", className)}
      >
        <Avatar
          name={name}
          seed={seed}
          src={src}
          kind={kind}
          size="xs"
          aria-hidden="true"
          status={
            rendered
              ? {
                  tone: actorTones[rendered],
                  pulse: pulsingStates.has(rendered),
                }
              : undefined
          }
        />
      </span>
    );
  },
);

export const ActivityTitle = React.forwardRef<
  HTMLSpanElement,
  React.HTMLAttributes<HTMLSpanElement>
>(function ActivityTitle({ className, children, ...props }, ref) {
  return (
    <span
      {...props}
      ref={ref}
      className={cx("ui-activity-title", className)}
    >
      {children}
    </span>
  );
});

export const ActivityDescription = React.forwardRef<
  HTMLSpanElement,
  React.HTMLAttributes<HTMLSpanElement>
>(function ActivityDescription({ className, ...props }, ref) {
  return (
    <span
      {...props}
      ref={ref}
      className={cx("ui-activity-description", className)}
    />
  );
});

/** A decorative trailing glyph for a row that opens a destination or detail. */
export const ActivityAffordance = React.forwardRef<
  HTMLSpanElement,
  React.HTMLAttributes<HTMLSpanElement>
>(function ActivityAffordance({ className, ...props }, ref) {
  return (
    <span
      {...props}
      ref={ref}
      aria-hidden="true"
      className={cx("ui-activity-affordance", className)}
    />
  );
});

export type ActivityGroupProps = React.HTMLAttributes<HTMLElement> & {
  as?: "div" | "ol";
};
export const ActivityGroup = React.forwardRef<HTMLElement, ActivityGroupProps>(
  function ActivityGroup({ as: Tag = "div", className, ...props }, ref) {
    const depth = React.useContext(ActivityHierarchyContext);
    return (
      <ActivityHierarchyContext.Provider value={depth + 1}>
        {React.createElement(Tag, {
          ...props,
          ref,
          className: cx("ui-activity-group", className),
        })}
      </ActivityHierarchyContext.Provider>
    );
  },
);

export const ActivityTrigger = React.forwardRef<
  HTMLButtonElement,
  React.ComponentPropsWithoutRef<typeof Collapsible.Trigger>
>(function ActivityTrigger({ children, className, ...props }, ref) {
  return (
    <Collapsible.Trigger
      render={<Button variant="ghost" size="xs" />}
      {...props}
      ref={ref}
      className={partClass("ui-activity-trigger", className)}
    >
      {children}
      <ChevronDown
        className="ui-activity-trigger__chevron"
        aria-hidden="true"
      />
    </Collapsible.Trigger>
  );
});

export const ActivityContent = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<typeof Collapsible.Panel>
>(function ActivityContent({ children, className, ...props }, ref) {
  const depth = React.useContext(ActivityHierarchyContext);
  return (
    <ActivityHierarchyContext.Provider value={Math.max(2, depth + 1)}>
    <Collapsible.Panel
      {...props}
      ref={ref}
      className={partClass("ui-activity-content", className)}
    >
      <div className="ui-activity-content__inner">{children}</div>
    </Collapsible.Panel>
    </ActivityHierarchyContext.Provider>
  );
});

export interface ActivitySummaryProps extends React.ComponentPropsWithoutRef<
  typeof Collapsible.Trigger
> {
  state?: ActivityState;
  statusText?: string | null;
  icon?: React.ReactNode;
}
/** Convenience summary for a run. ActivityTrigger remains available for arbitrary row compositions. */
export const ActivitySummary = React.forwardRef<
  HTMLButtonElement,
  ActivitySummaryProps
>(function ActivitySummary(
  { state = "pending", statusText, icon, children, className, ...props },
  ref,
) {
  const rendered = normalizeState(state);
  // Status is carried by the glyph, color and shimmer. Visible text is caller meta only.
  const text = statusText === null ? null : statusText;
  return (
    <ActivityTrigger
      {...props}
      ref={ref}
      className={partClass("ui-activity__summary", className)}
    >
      <ActivityLine
        state={state}
        icon={icon}
        className="ui-activity__summary-line"
      >
        <ActivityIcon
          className={`ui-activity__glyph ui-activity__glyph--${rendered}`}
        />
        <span className="ui-activity-copy">
          <ActivityTitle className="ui-activity__summary-label">
            {children}
          </ActivityTitle>
          {text ? (
            <ActivityDescription className="ui-activity__summary-state">
              {text}
            </ActivityDescription>
          ) : null}
        </span>
      </ActivityLine>
    </ActivityTrigger>
  );
});

export interface ActivityEventNode extends ActivityEvent {
  duration?: string;
  icon?: React.ReactNode;
  children?: readonly ActivityEventNode[];
}
export interface ActivityListProps extends React.HTMLAttributes<HTMLOListElement> {
  events?: readonly ActivityEventNode[];
  nested?: boolean;
}
export function ActivityList({
  events,
  nested = false,
  children,
  className,
  ...props
}: ActivityListProps) {
  return (
    <ActivityGroup
      as="ol"
      {...props}
      className={cx(
        "ui-activity__list",
        nested && "ui-activity__list--nested",
        className,
      )}
    >
      {events?.map((event) => (
        <ActivityItem key={event.id} event={event} />
      ))}
      {children}
    </ActivityGroup>
  );
}
export interface ActivityItemProps extends React.LiHTMLAttributes<HTMLLIElement> {
  event: ActivityEventNode;
}
function safeProgress(progress: ActivityEvent["progress"]) {
  const max = progress?.max;
  const value = progress?.value;
  return typeof max === "number" &&
    Number.isFinite(max) &&
    max > 0 &&
    typeof value === "number" &&
    Number.isFinite(value)
    ? { max, value: Math.min(max, Math.max(0, value)) }
    : null;
}
export interface ActivityEventRowProps
  extends Omit<React.HTMLAttributes<HTMLSpanElement>, "title"> {
  event: ActivityEventNode;
  /** Prefix the event with its sender; use a verb phrase for the event label. */
  title?: React.ReactNode;
}
/** The canonical row for one recorded event. List and message surfaces share this owner. */
export const ActivityEventRow = React.forwardRef<
  HTMLSpanElement,
  ActivityEventRowProps
>(function ActivityEventRow({ event, title, className, ...props }, ref) {
  const progress = safeProgress(event.progress);
  const percent = progress
    ? Math.round((progress.value / progress.max) * 100)
    : undefined;
  const state = normalizeState(event.state);
  const label = event.label || "Operation";
  return (
    <ActivityLine
      {...props}
      ref={ref}
      state={event.state}
      icon={event.icon}
      className={cx("ui-activity__row", className)}
    >
      <ActivityIcon>
        {event.icon === undefined && progress ? (
          <Progress.Clock
            className="ui-activity-progress"
            value={progress.value}
            max={progress.max}
            label={`${label} progress`}
            showCount={false}
            tabIndex={-1}
            aria-hidden="true"
          />
        ) : undefined}
      </ActivityIcon>
      <span className="ui-activity-copy">
        {title ? (
          <span className="ui-activity-sentence">
            <ActivityTitle className="ui-activity__summary-label">{title}</ActivityTitle>{" "}
            <ActivityDescription className="ui-activity__summary-state">{label.replace(/^[A-Z][a-z]+\b/, word => word[0].toLowerCase() + word.slice(1))}</ActivityDescription>
          </span>
        ) : (
          <ActivityTitle>{label}</ActivityTitle>
        )}
        {percent !== undefined ? (
          <ActivityDescription>{percent}%</ActivityDescription>
        ) : null}
        {event.meta ? (
          <ActivityDescription>{event.meta}</ActivityDescription>
        ) : null}
        {!event.label ? (
          <ActivityDescription>{stateLabel(state)}</ActivityDescription>
        ) : null}
        {event.duration ? (
          <ActivityDescription>{event.duration}</ActivityDescription>
        ) : null}
      </span>
      {progress ? (
        <span
          className="ui-sr-only"
          role="progressbar"
          aria-label={`${label} progress`}
          aria-valuemin={0}
          aria-valuemax={progress.max}
          aria-valuenow={progress.value}
          aria-valuetext={`${percent}%`}
        />
      ) : null}
    </ActivityLine>
  );
});
export const ActivityItem = React.forwardRef<HTMLLIElement, ActivityItemProps>(
  function ActivityItem({ event, className, ...props }, ref) {
    const state = normalizeState(event.state);
    return (
      <li
        {...props}
        ref={ref}
        className={cx("ui-activity__item", className)}
        data-state={state}
        data-event-id={event.id}
        data-event-kind={
          typeof event.kind === "string" ? event.kind : undefined
        }
      >
        <ActivityEventRow event={event} />
        {event.description ? (
          <div className="ui-activity__item-copy">
            <ActivityDescription>{event.description}</ActivityDescription>
          </div>
        ) : null}
        {event.children?.length ? (
          <ActivityList
            events={event.children}
            nested
            aria-label={`${event.label || "Operation"} nested operations`}
          />
        ) : null}
      </li>
    );
  },
);

export type ActivityExplanationProps = React.HTMLAttributes<HTMLDivElement> &
  (
    | {
        kind: "reasoning-summary";
        source: "provider-summary" | "application-summary";
      }
    | { kind: "note"; source?: never }
  );
export function ActivityExplanation({
  kind,
  source,
  children,
  className,
  ...props
}: ActivityExplanationProps) {
  const classified =
    kind === "reasoning-summary" &&
    (source === "provider-summary" || source === "application-summary");
  const valid = kind === "note" || classified;
  const label = !valid
    ? "Reasoning summary unavailable"
    : kind === "reasoning-summary"
      ? "Reasoning summary"
      : "Note";
  return (
    <div
      {...props}
      className={cx("ui-activity__explanation", className)}
      data-kind={kind}
      data-source={classified ? source : undefined}
    >
      <ActivityLine state={valid ? "complete" : "error"}>
        <ActivityIcon>
          {valid ? (
            kind === "reasoning-summary" ? (
              <Sparkles />
            ) : (
              <StickyNote />
            )
          ) : (
            <CircleAlert />
          )}
        </ActivityIcon>
        <ActivityTitle>{label}</ActivityTitle>
      </ActivityLine>
      {valid ? (
        <div className="ui-activity__explanation-copy">{children}</div>
      ) : null}
    </div>
  );
}
