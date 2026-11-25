"use client";

import * as React from "react";
import { Progress as BaseProgress } from "@base-ui/react/progress";
import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

import { styled } from "./base-styled";
import { labelPresentationClassName } from "./internal/label-presentation";
import { Tooltip, TooltipContent } from "./tooltip";

import "./label.css";
import "./progress.css";

export type ProgressCircleSize = "sm" | "md" | "lg";
export type ProgressClockShape = "circle" | "rounded-square";

type NumericValue = number | null | undefined;

/** Attach the canonical tooltip to the existing element without adding a button or wrapper. */
function ProgressTooltip({ children, content }: {
  children: React.ReactElement<{ id?: string; children?: React.ReactNode }>;
  content: React.ReactNode;
}) {
  const [open, setOpen] = React.useState(false);
  const generatedId = React.useId();
  const triggerId = children.props.id ?? generatedId;
  return <Tooltip.Root open={open} onOpenChange={setOpen} triggerId={triggerId}>
    <Tooltip.Trigger
      id={triggerId}
      delay={0}
      closeOnClick={false}
      onClick={() => setOpen(true)}
      render={React.cloneElement(children, undefined, children.props.children, <TooltipContent>{content}</TooltipContent>)}
    />
  </Tooltip.Root>;
}

function finite(value: NumericValue, fallback: number) {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function formatNumber(value: number) {
  return Number.isInteger(value) ? String(value) : String(Number(value.toFixed(2)));
}

function normalizeProgress(value: NumericValue, max: NumericValue) {
  const safeMax = Math.max(0, finite(max, 0));
  const rawValue = finite(value, 0);
  const safeValue = safeMax > 0 ? Math.min(safeMax, Math.max(0, rawValue)) : 0;
  return {
    max: safeMax,
    value: safeValue,
    rawValue,
    percent: safeMax > 0 ? safeValue / safeMax : 0,
    complete: safeMax > 0 && rawValue >= safeMax,
    hasTarget: safeMax > 0,
  };
}

function progressSector(percent: number, radius = 6) {
  if (percent <= 0) return "";
  const angle = percent * Math.PI * 2 - Math.PI / 2;
  const x = 9 + radius * Math.cos(angle);
  const y = 9 + radius * Math.sin(angle);
  const largeArcFlag = percent > 0.5 ? 1 : 0;
  return `M 9 9 L 9 ${9 - radius} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x} ${y} Z`;
}

export interface ProgressClockProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Completed work, or null for processing without a known amount. */
  value: number | null;
  /** Target for measured work. A non-positive or missing target renders an empty clock. */
  max?: number;
  /** The task represented by the clock. */
  label: string;
  shape?: ProgressClockShape;
  /** Shows the completed/target counter beside the clock. */
  showCount?: boolean;
}

function ProgressClock({
  value,
  max = 0,
  label,
  shape = "circle",
  showCount = true,
  className,
  ...props
}: ProgressClockProps) {
  const indeterminate = value === null;
  const state = normalizeProgress(value, max);
  const fillClipId = `progress-clock-fill-${React.useId()}`;
  const valueText = indeterminate ? `${label}: in progress` : state.hasTarget
    ? `${label}: ${formatNumber(state.value)} of ${formatNumber(state.max)}${state.complete ? ", complete" : ""}`
    : `${label}: no target, 0 of 0`;

  return (
    <ProgressTooltip content={valueText}>
    <div
      className={cn("ui-progress-clock", className)}
      data-shape={shape}
      data-indeterminate={indeterminate || undefined}
      data-complete={!indeterminate && state.complete ? "true" : "false"}
      data-empty={!indeterminate && (!state.hasTarget || state.value === 0) ? "true" : "false"}
      tabIndex={0}
      {...props}
    >
      <div
        className="ui-progress-clock__meter"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={state.hasTarget ? state.max : undefined}
        aria-valuenow={!indeterminate && state.hasTarget ? state.value : undefined}
        aria-valuetext={valueText}
      >
        <svg className="ui-progress-clock__graphic" viewBox="0 0 18 18" aria-hidden="true" focusable="false">
          <defs><clipPath id={fillClipId}>{shape === "rounded-square"
            ? <rect x="3" y="3" width="12" height="12" rx="2" />
            : <circle cx="9" cy="9" r="6" />}</clipPath></defs>
          {shape === "rounded-square" ? <>
            <rect className="ui-progress-clock__outline" x="0.5" y="0.5" width="17" height="17" rx="4.5" />
            <rect className="ui-progress-clock__inner" x="3" y="3" width="12" height="12" rx="2" />
            {state.complete ? <rect className="ui-progress-clock__square-fill" x="3" y="3" width="12" height="12" rx="2" /> : state.percent > 0 ? <path className="ui-progress-clock__square-fill ui-progress-clock__sector" d={progressSector(state.percent, 9)} clipPath={`url(#${fillClipId})`} /> : null}
          </> : <>
            <circle className="ui-progress-clock__outline" cx="9" cy="9" r="8.5" />
            <circle className="ui-progress-clock__inner" cx="9" cy="9" r="6" />
            {state.complete ? <circle className="ui-progress-clock__circle-fill" cx="9" cy="9" r="6" /> : state.percent > 0 ? <path className="ui-progress-clock__circle-fill ui-progress-clock__sector" d={progressSector(state.percent)} clipPath={`url(#${fillClipId})`} /> : null}
          </>}
          {indeterminate ? <g clipPath={`url(#${fillClipId})`}>
            <path className="ui-progress-clock__circle-fill ui-progress-clock__sector ui-progress-processing__rotor" d={progressSector(0.28, shape === "rounded-square" ? 9 : 6)} />
          </g> : null}
          {!indeterminate && state.complete && <Check className="ui-progress-clock__check" x={4} y={4} width={10} height={10} strokeWidth={2} aria-hidden="true" />}
        </svg>
      </div>
      {showCount && !indeterminate ? <span className="ui-progress-clock__count" aria-hidden="true">{formatNumber(state.value)} / {formatNumber(state.max)}</span> : null}
    </div>
    </ProgressTooltip>
  );
}

export interface ProgressCircleProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Completed work, or null for processing without a known amount. */
  value: number | null;
  /** Target for measured work. A non-positive target renders an empty ring. */
  max?: number;
  /** Accessible name for the percentage display. */
  label?: string;
  size?: ProgressCircleSize;
  /** Shows the rounded percentage in the center of the ring. */
  showValue?: boolean;
}

function ProgressCircle({
  value,
  max = 100,
  label = "Progress",
  size = "md",
  showValue = true,
  className,
  ...props
}: ProgressCircleProps) {
  const indeterminate = value === null;
  const state = normalizeProgress(value, max);
  const percentage = Math.round(state.percent * 100);
  const valueText = indeterminate ? `${label}: in progress` : state.hasTarget
    ? `${label}: ${formatNumber(state.value)} of ${formatNumber(state.max)}, ${percentage}%`
    : `${label}: no target, 0%`;
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - state.percent);

  return (
    <ProgressTooltip content={valueText}>
    <div className={cn("ui-progress-circle", `ui-progress-circle--${size}`, className)} data-indeterminate={indeterminate || undefined} tabIndex={0} {...props}>
      <div
        className="ui-progress-circle__meter"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={state.hasTarget ? state.max : undefined}
        aria-valuenow={!indeterminate && state.hasTarget ? state.value : undefined}
        aria-valuetext={valueText}
      >
        <svg className="ui-progress-circle__graphic" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
          <circle className="ui-progress-circle__track" cx="50" cy="50" r={radius} pathLength="100" />
          {indeterminate ? <circle className="ui-progress-circle__indicator ui-progress-processing__rotor" cx="50" cy="50" r={radius} pathLength="100" strokeDasharray="28 72" /> : <circle
            className="ui-progress-circle__indicator"
            cx="50"
            cy="50"
            r={radius}
            pathLength="100"
            strokeDasharray="100"
            strokeDashoffset={state.percent === 0 ? 100 : (dashOffset / circumference) * 100}
          />}
        </svg>
        {showValue && !indeterminate ? <span className="ui-progress-circle__value" aria-hidden="true">{percentage}%</span> : null}
      </div>
    </div>
    </ProgressTooltip>
  );
}

export type ProgressBackgroundVariant = "card" | "tab";

export interface ProgressBackgroundProps extends React.HTMLAttributes<HTMLDivElement> {
  /** A determinate surface fill or a timed tab fill. */
  variant?: ProgressBackgroundVariant;
  /** Null represents unknown work without a numeric percentage. */
  value?: number | null;
  max?: number;
  label?: string;
  /** Starts or restarts the timed fill when it becomes true. */
  active?: boolean;
  /** Duration of an active timed fill in milliseconds. */
  duration?: number;
  /** Pauses a timed fill without losing elapsed time. */
  paused?: boolean;
  /** Runs when an active timed fill reaches its end, including reduced motion. */
  onComplete?: () => void;
  children?: React.ReactNode;
}

export interface ProgressTimerOptions {
  active?: boolean;
  duration?: number;
  paused?: boolean;
  /** Restart elapsed time when the caller changes the current item's identity. */
  resetKey?: unknown;
  onComplete?: () => void;
}

/** Shared elapsed clock for timed surfaces. Selection and pause policy stay caller-owned. */
export function useProgressTimer({ active = true, duration = 5000, paused = false, resetKey, onComplete }: ProgressTimerOptions = {}) {
  const durationMs = Math.max(0, finite(duration, 0));
  const [percent, setPercent] = React.useState(0);
  const elapsedRef = React.useRef(0);
  const activeRef = React.useRef(false);
  const previousRef = React.useRef({ durationMs, resetKey });
  const completedRef = React.useRef(false);
  const onCompleteRef = React.useRef(onComplete);

  React.useEffect(() => { onCompleteRef.current = onComplete; }, [onComplete]);
  React.useEffect(() => {
    const previous = previousRef.current;
    if (!active || !activeRef.current || previous.durationMs !== durationMs || !Object.is(previous.resetKey, resetKey)) {
      elapsedRef.current = 0;
      completedRef.current = false;
      setPercent(0);
    }
    previousRef.current = { durationMs, resetKey };
    activeRef.current = active;
    if (!active || paused || completedRef.current) return;

    let frame: number | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const startedAt = Date.now();
    const elapsedAtStart = elapsedRef.current;
    const cancelFrame = () => { if (frame !== undefined) cancelAnimationFrame(frame); };
    const finish = () => {
      if (completedRef.current) return;
      completedRef.current = true;
      elapsedRef.current = durationMs;
      setPercent(100);
      if (timer !== undefined) clearTimeout(timer);
      cancelFrame();
      onCompleteRef.current?.();
    };
    const tick = () => {
      elapsedRef.current = Math.min(durationMs, elapsedAtStart + Math.max(0, Date.now() - startedAt));
      if (elapsedRef.current >= durationMs) finish();
      else {
        setPercent(elapsedRef.current / durationMs * 100);
        frame = requestAnimationFrame(tick);
      }
    };
    const remaining = Math.max(0, durationMs - elapsedAtStart);
    if (remaining === 0) finish();
    else {
      timer = setTimeout(finish, remaining);
      if (typeof requestAnimationFrame === "function") frame = requestAnimationFrame(tick);
    }
    return () => {
      if (timer !== undefined) clearTimeout(timer);
      cancelFrame();
      if (!completedRef.current) elapsedRef.current = Math.min(durationMs, elapsedAtStart + Math.max(0, Date.now() - startedAt));
    };
  }, [active, durationMs, paused, resetKey]);
  return percent;
}

function ProgressBackground({
  variant = "card",
  value = 0,
  max = 100,
  label = "Progress",
  active = false,
  duration = 5000,
  paused = false,
  onComplete,
  children,
  className,
  style,
  ...props
}: ProgressBackgroundProps) {
  const indeterminate = variant === "card" && value === null;
  const state = normalizeProgress(value ?? undefined, max);
  const overflow = state.hasTarget && state.rawValue > state.max;
  const timedPercent = useProgressTimer({ active: variant === "tab" && active, duration, paused, onComplete });

  const valueText = indeterminate ? `${label}: in progress` : !state.hasTarget
    ? `${label}: no target, 0 of 0`
    : overflow
      ? `${formatNumber(state.rawValue)} of ${formatNumber(state.max)}, over target`
      : state.complete
        ? `${formatNumber(state.max)} of ${formatNumber(state.max)}, complete`
        : `${formatNumber(state.value)} of ${formatNumber(state.max)}`;

  return (
    <div
      className={cn("ui-progress-background", className)}
      data-variant={variant}
      data-overlay={variant === "card" && !children ? "true" : undefined}
      data-complete={!indeterminate && state.complete ? "true" : undefined}
      data-empty={!indeterminate && !state.hasTarget && variant === "card" ? "true" : undefined}
      data-zero={!indeterminate && state.percent === 0 ? "true" : undefined}
      data-overflow={!indeterminate && overflow ? "true" : undefined}
      data-indeterminate={indeterminate || undefined}
      data-active={active ? "true" : undefined}
      data-paused={paused ? "true" : undefined}
      style={{
        ...style,
        "--ui-progress-background-scale": variant === "tab" ? timedPercent / 100 : state.percent,
      } as React.CSSProperties}
      {...props}
    >
      {variant === "card" ? (
        <span className="ui-progress-background__fill" aria-hidden="true" />
      ) : active ? (
        <span className="ui-progress-background__fill" aria-hidden="true" />
      ) : null}
      {children ? <div className="ui-progress-background__content">{children}</div> : null}
      {variant === "card" ? (
        <span
          className="ui-sr-only ui-progress-background__sr-only"
          role="progressbar"
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={state.hasTarget ? state.max : undefined}
          aria-valuenow={!indeterminate && state.hasTarget ? state.value : undefined}
          aria-valuetext={valueText}
        />
      ) : null}
    </div>
  );
}

const BaseProgressRoot = styled(BaseProgress.Root, "ui-progress-root");
export interface ProgressRootProps extends React.ComponentPropsWithoutRef<typeof BaseProgress.Root> {
  /** Place the value beside the label (default), or to the right of the track. */
  valuePlacement?: "label" | "inline";
}
const ProgressRoot = React.forwardRef<HTMLDivElement, ProgressRootProps>(function ProgressRoot({ valuePlacement = "label", children, ...props }, ref) {
  return <ProgressTooltip content={<BaseProgress.Value aria-hidden={false}>{(formattedValue, value) => props["aria-valuetext"] ?? props.getAriaValueText?.(formattedValue ?? "", props.value) ?? (value === null || !Number.isFinite(value) ? "In progress" : formattedValue)}</BaseProgress.Value>}>
    <BaseProgressRoot tabIndex={0} {...props} ref={ref} data-value-placement={valuePlacement}>{children}</BaseProgressRoot>
  </ProgressTooltip>;
});
const ProgressLabel = styled(BaseProgress.Label, `ui-progress-label ${labelPresentationClassName(undefined)}`);
const ProgressValue = styled(BaseProgress.Value, "ui-progress-value ui-hint");
const ProgressTrack = styled(BaseProgress.Track, "ui-progress-track ui-track");
const ProgressIndicator = styled(BaseProgress.Indicator, "ui-progress-indicator ui-indicator");

/**
 * Base UI progress semantics plus reusable task progress visualizations.
 * The Root/Label/Value/Track/Indicator parts remain compatible with existing consumers.
 */
export const Progress = {
  ...BaseProgress,
  Root: ProgressRoot,
  Label: ProgressLabel,
  Value: ProgressValue,
  Track: ProgressTrack,
  Indicator: ProgressIndicator,
  Clock: ProgressClock,
  Circle: ProgressCircle,
  Background: ProgressBackground,
};
