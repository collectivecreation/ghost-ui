"use client";

import * as React from "react";
import { ChevronDown, ShieldQuestion, Wrench } from "lucide-react";

import type { ToolPart } from "./chat-model";
import {
  Activity,
  ActivityContent,
  ActivityGroup,
  ActivityTrigger,
  ActivityDescription,
  ActivityIcon,
  ActivityLine,
  ActivityTitle,
} from "./activity";
import { Button } from "./button";
import { ButtonGroup } from "./button-group";
import { Card } from "./card";
import { DropdownMenu } from "./dropdown-menu";
import { Loader } from "./loader";
import "./tool.css";

export type ToolState = ToolPart["state"];
export type ToolApprovalState =
  | "pending"
  | "submitting"
  | "approved"
  | "denied"
  | "failed"
  | "expired";

const stateLabels: Record<ToolState | "unknown", string> = {
  "input-streaming": "Receiving input",
  "input-ready": "Input ready",
  "approval-required": "Approval required",
  "approval-resolved": "Approval recorded",
  running: "Running",
  "output-ready": "Result ready",
  error: "Failed",
  cancelled: "Cancelled",
  unknown: "Unsupported state",
};

function stateLabel(value: unknown): string {
  return typeof value === "string" &&
    Object.prototype.hasOwnProperty.call(stateLabels, value)
    ? stateLabels[value as ToolState | "unknown"]
    : stateLabels.unknown;
}

function asState(value: unknown): ToolState | "unknown" {
  return typeof value === "string" &&
    Object.prototype.hasOwnProperty.call(stateLabels, value)
    ? (value as ToolState)
    : "unknown";
}

function activityLineState(state: ToolState | "unknown") {
  if (state === "error") return "error" as const;
  if (state === "cancelled") return "cancelled" as const;
  if (state === "output-ready" || state === "approval-resolved")
    return undefined;
  if (state === "running" || state === "input-streaming")
    return "active" as const;
  return "pending" as const;
}

export interface ToolProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  "title" | "part"
> {
  part?: Pick<ToolPart, "name" | "state" | "input" | "output" | "error">;
  name?: string;
  state?: ToolState;
  input?: unknown;
  output?: unknown;
  error?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details?: unknown) => void;
  children?: React.ReactNode;
}

export const Tool = React.forwardRef<HTMLDivElement, ToolProps>(function Tool(
  {
    part,
    name,
    state,
    input: _input,
    output: _output,
    error,
    open,
    defaultOpen = false,
    onOpenChange,
    className,
    children,
    ...props
  },
  ref,
) {
  const resolvedName = name ?? part?.name ?? "Tool";
  const resolvedState = asState(state ?? part?.state);
  const resolvedError = error ?? part?.error;
  const childParts = React.Children.toArray(children);
  const suppliedHeader = childParts.find(
    (child) => React.isValidElement(child) && child.type === ToolHeader,
  );
  const suppliedError = childParts.some(
    (child) => React.isValidElement(child) && child.type === ToolError,
  );
  const approvals = childParts.filter(
    (child) => React.isValidElement(child) && child.type === ToolApproval,
  );
  const contentChildren = childParts.filter(
    (child) => child !== suppliedHeader && !approvals.includes(child),
  );
  return (
    <Activity
      {...props}
      ref={ref}
      className={["ui-tool", className].filter(Boolean).join(" ")}
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange}
      data-tool-state={resolvedState}
      aria-label={props["aria-label"] ?? `${resolvedName} tool`}
    >
      <span className="ui-sr-only" role="status" aria-live="polite">
        {stateLabel(resolvedState)}
      </span>
      {suppliedHeader ??
        (contentChildren.length || resolvedError ? (
          <ToolHeader name={resolvedName} state={resolvedState} />
        ) : (
          <ToolLine
            name={resolvedName}
            state={resolvedState}
            className="ui-tool__header"
          />
        ))}
      <ActivityContent className="ui-tool__content">
        {contentChildren}
        {resolvedError && !suppliedError ? (
          <ToolError>{resolvedError}</ToolError>
        ) : null}
      </ActivityContent>
      {approvals.length ? <ActivityGroup>{approvals}</ActivityGroup> : null}
    </Activity>
  );
});

export interface ToolHeaderProps extends Omit<
  React.ComponentPropsWithoutRef<typeof ActivityTrigger>,
  "children"
> {
  name: string;
  state: ToolState | "unknown";
  glyphState?: "pending" | "active" | "complete" | "error" | "cancelled";
  icon?: React.ReactNode;
}

export const ToolHeader = React.forwardRef<HTMLButtonElement, ToolHeaderProps>(
  function ToolHeader(
    { name, state, glyphState, icon, className, ...props },
    ref,
  ) {
    return (
      <ActivityTrigger
        {...props}
        ref={ref}
        className={["ui-tool__header", className].filter(Boolean).join(" ")}
      >
        <ToolLine
          name={name}
          state={state}
          glyphState={glyphState}
          icon={icon}
        />
      </ActivityTrigger>
    );
  },
);

function ToolLine({
  name,
  state,
  glyphState,
  icon,
  className,
}: Pick<ToolHeaderProps, "name" | "state" | "glyphState" | "icon"> & {
  className?: string;
}) {
  state = asState(state);
  return (
    <ActivityLine
      className={className}
      state={glyphState ?? activityLineState(state)}
    >
      <ActivityIcon>
        {icon ??
          (state === "approval-required" ? (
            <ShieldQuestion />
          ) : activityLineState(state) ? undefined : (
            <Wrench />
          ))}
      </ActivityIcon>
      <ActivityTitle className="ui-tool__name">{name}</ActivityTitle>
      {state === "unknown" ? (
        <ActivityDescription>
          status unavailable
        </ActivityDescription>
      ) : null}
    </ActivityLine>
  );
}

export interface ToolInputProps extends React.HTMLAttributes<HTMLDivElement> {
  children?: React.ReactNode;
}

export const ToolInput = React.forwardRef<HTMLDivElement, ToolInputProps>(
  function ToolInput({ children, className, ...props }, ref) {
    if (children == null) return null;
    return (
      <Card.Root
        {...props}
        render={<section />}
        density="compact"
        data-ai-surface=""
        ref={ref}
        className={["ui-tool__section", "ui-tool__input", className]
          .filter(Boolean)
          .join(" ")}
        aria-label={props["aria-label"] ?? "Tool input"}
      >
        <h3>Input</h3>
        <div className="ui-ai-card-content">{children}</div>
      </Card.Root>
    );
  },
);

export interface ToolOutputProps extends React.HTMLAttributes<HTMLDivElement> {
  children?: React.ReactNode;
}

export const ToolOutput = React.forwardRef<HTMLDivElement, ToolOutputProps>(
  function ToolOutput({ children, className, ...props }, ref) {
    if (children == null) return null;
    return (
      <Card.Root
        {...props}
        render={<section />}
        density="compact"
        data-ai-surface=""
        ref={ref}
        className={["ui-tool__section", "ui-tool__output", className]
          .filter(Boolean)
          .join(" ")}
        aria-label={props["aria-label"] ?? "Tool output"}
      >
        <h3>Result</h3>
        <div className="ui-ai-card-content">{children}</div>
      </Card.Root>
    );
  },
);

export interface ToolErrorProps extends React.HTMLAttributes<HTMLDivElement> {
  children?: React.ReactNode;
}

export const ToolError = React.forwardRef<HTMLDivElement, ToolErrorProps>(
  function ToolError({ children, className, ...props }, ref) {
    return (
      <div
        {...props}
        ref={ref}
        className={["ui-tool__error", className].filter(Boolean).join(" ")}
        role={props.role ?? "alert"}
      >
        {children ?? "The tool failed."}
      </div>
    );
  },
);

export interface ToolApprovalOption {
  id: string;
  label: string;
  disabled?: boolean;
}

export interface ToolApprovalProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  "children"
> {
  state?: ToolApprovalState;
  /** Caller identity. A new request invalidates late results from the prior one. */
  approvalId?: string;
  onApprove?: (optionId?: string) => void | Promise<void>;
  onDeny?: () => void | Promise<void>;
  onRetry?: () => void | Promise<void>;
  error?: string;
  approveLabel?: string;
  /** Only choices the host can honor. The host owns scope and persistence. */
  approveOptions?: readonly ToolApprovalOption[];
  /** Header actions align right (default); content actions sit below the review target, aligned left. */
  actionsPlacement?: "header" | "content";
  /** A compact approval panel can attach to Composer.secondary. */
  layout?: "default" | "compact";
  /** The decision question shown in place of the generic pending heading. */
  prompt?: React.ReactNode;
  disabled?: boolean;
  children?: React.ReactNode;
}

export const ToolApproval = React.forwardRef<HTMLDivElement, ToolApprovalProps>(
  function ToolApproval(
    {
      state = "pending",
      approvalId,
      onApprove,
      onDeny,
      onRetry,
      error,
      approveLabel,
      approveOptions,
      actionsPlacement = "header",
      layout = "default",
      prompt,
      disabled = false,
      children,
      className,
      ...props
    },
    ref,
  ) {
    const mounted = React.useRef(true);
    const token = React.useRef(0);
    const lock = React.useRef<"approve" | "deny" | null>(null);
    const [pending, setPending] = React.useState<"approve" | "deny" | null>(
      null,
    );
    const [awaiting, setAwaiting] = React.useState(false);
    const [failure, setFailure] = React.useState<string | null>(null);
    const promptId = React.useId();
    const requestIdentity = approvalId ?? props.id;
    React.useEffect(() => {
      mounted.current = true;
      return () => {
        mounted.current = false;
        token.current += 1;
        lock.current = null;
      };
    }, []);
    React.useEffect(() => {
      token.current += 1;
      lock.current = null;
      setPending(null);
      setAwaiting(false);
      setFailure(null);
    }, [requestIdentity, state]);

    const terminal =
      state === "approved" || state === "denied" || state === "expired";
    const failed = state === "failed";
    const externalBusy = state === "submitting";
    const seen = new Set<string>();
    const options = (Array.isArray(approveOptions) ? approveOptions : []).filter((option): option is ToolApprovalOption => {
      if (!option || typeof option.id !== "string" || !option.id.trim() || typeof option.label !== "string" || !option.label.trim() || seen.has(option.id)) return false;
      seen.add(option.id);
      return true;
    });
    const decide = async (decision: "approve" | "deny", optionId?: string) => {
      if (
        terminal ||
        failed ||
        externalBusy ||
        disabled ||
        lock.current ||
        awaiting
      )
        return;
      if (decision === "approve" && approveOptions !== undefined && !options.some(option => option.id === optionId && !option.disabled)) return;
      const callback = decision === "approve" ? onApprove : onDeny;
      if (!callback) return;
      const currentToken = ++token.current;
      lock.current = decision;
      setPending(decision);
      setFailure(null);
      try {
        if (decision === "approve") await onApprove?.(optionId);
        else await onDeny?.();
        if (!mounted.current || currentToken !== token.current) return;
        // Retain the synchronous decision lock until caller acknowledgement.
        // React's awaiting state may not have rendered when this promise settles.
        setPending(null);
        setAwaiting(true);
      } catch (reason) {
        if (!mounted.current || currentToken !== token.current) return;
        lock.current = null;
        setPending(null);
        setAwaiting(false);
        setFailure(
          reason instanceof Error
            ? reason.message
            : "The decision could not be submitted.",
        );
      }
    };

    const retry = async () => {
      if (!failed || !onRetry || disabled || lock.current || pending) return;
      const currentToken = ++token.current;
      lock.current = "approve";
      setPending("approve");
      setFailure(null);
      try {
        await onRetry();
        if (!mounted.current || currentToken !== token.current) return;
        setPending(null);
        setAwaiting(true);
      } catch (reason) {
        if (!mounted.current || currentToken !== token.current) return;
        lock.current = null;
        setPending(null);
        setFailure(
          reason instanceof Error
            ? reason.message
            : "The decision could not be submitted.",
        );
      }
    };

    const label =
      state === "approved"
        ? "Approved"
        : state === "denied"
          ? "Denied"
          : state === "expired"
            ? "Expired"
            : externalBusy || pending
              ? "Submitting decision"
              : awaiting
                ? "Waiting for confirmation"
                : state === "failed"
                  ? "Approval failed"
                  : "Approval required";
    const busy = disabled || externalBusy || pending !== null || awaiting;
    const allowDisabled = busy || !onApprove || (approveOptions !== undefined && !options.some(option => !option.disabled));
    const allowText = approveLabel ?? "Allow";
    const menuOptions: readonly ToolApprovalOption[] = approveOptions === undefined ? [{ id: "once", label: "Allow once" }] : options;
    const allow = (
      <DropdownMenu.Root>
        <DropdownMenu.Trigger render={<Button type="button" variant="solid" size="xs" disabled={allowDisabled} trailingIcon={<ChevronDown />} />}>{allowText}</DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Positioner align="end">
            <DropdownMenu.Popup aria-label="Approval scope">
              {menuOptions.map(option => <DropdownMenu.Item key={option.id} disabled={allowDisabled || option.disabled} onClick={() => void decide("approve", approveOptions === undefined ? undefined : option.id)}>{option.label}</DropdownMenu.Item>)}
            </DropdownMenu.Popup>
          </DropdownMenu.Positioner>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    );
    const deny = <ButtonGroup aria-label="Decline"><Button type="button" variant={actionsPlacement === "content" ? "subtle" : "text"} size="xs" disabled={busy || !onDeny} onClick={() => void decide("deny")}>Deny</Button></ButtonGroup>;
    const approve = <ButtonGroup aria-label="Allow">{allow}</ButtonGroup>;
    const actions = !failed && !terminal ? (
      <ButtonGroup className="ui-tool__approval-actions" aria-label="Approval decision" aria-describedby={promptId}>
        {actionsPlacement === "header" ? <>{deny}{approve}</> : <>{approve}{deny}</>}
      </ButtonGroup>
    ) : null;
    const contentCard = actionsPlacement === "content" && React.isValidElement<{ children?: React.ReactNode; className?: string }>(children) && children.type === Card.Root;
    const content = contentCard ? React.cloneElement(children, {
      className: ["ui-tool__approval-card", children.props.className].filter(Boolean).join(" "),
      children: <>{children.props.children}{actions}</>,
    }) : children;
    return (
      <Card.Root
        {...props}
        render={<section />}
        variant="outline"
        density="compact"
        data-ai-surface=""
        ref={ref}
        className={["ui-tool__approval", className].filter(Boolean).join(" ")}
        aria-label={props["aria-label"] ?? "Tool approval"}
        aria-busy={externalBusy || pending !== null || awaiting || undefined}
        data-state={state}
        data-layout={layout}
        data-actions-placement={actionsPlacement}
      >
        <div className="ui-tool__approval-layout">
        <div className="ui-tool__approval-header">
          <strong id={promptId} role={terminal || awaiting || externalBusy || pending ? "status" : undefined}>
            {externalBusy || pending || awaiting ? <Loader size={14} /> : null}
            {state === "pending" && !pending && !awaiting && prompt ? prompt : label}
          </strong>
          {actionsPlacement === "header" ? actions : null}
        </div>
        {children ? <div className="ui-tool__approval-content ui-ai-card-content"><div className="ui-tool__approval-description">{content}</div>{actionsPlacement === "content" && !contentCard ? actions : null}</div> : null}
        {actionsPlacement === "content" && !children ? actions : null}
        {failure || failed ? (
          <ToolError>
            <span>{failure ?? error ?? "The decision could not be submitted."}</span>
            {failed && onRetry ? (
              <Button type="button" variant="text" size="xs" disabled={disabled || pending !== null || awaiting} onClick={() => void retry()}>Retry</Button>
            ) : null}
          </ToolError>
        ) : null}
        </div>
      </Card.Root>
    );
  },
);

Tool.displayName = "Tool";
ToolHeader.displayName = "ToolHeader";
ToolInput.displayName = "ToolInput";
ToolOutput.displayName = "ToolOutput";
ToolError.displayName = "ToolError";
ToolApproval.displayName = "ToolApproval";
