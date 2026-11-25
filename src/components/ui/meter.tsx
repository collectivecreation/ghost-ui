"use client";

import * as React from "react";
import { Meter as BaseMeter } from "@base-ui/react/meter";

import { cn } from "@/lib/utils";

import { styled } from "./base-styled";
import "./meter.css";

type MeterRootProps = React.ComponentPropsWithoutRef<typeof BaseMeter.Root>;
type Scalar = { value: number; min: number; max: number };
const MeterScalarContext = React.createContext<Scalar | null>(null);

function finite(value: number | undefined, fallback: number) {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function formatNumber(value: number) {
  return Number.isInteger(value) ? String(value) : String(Number(value.toFixed(2)));
}

function normalizeBackground(value: number | undefined, max: number | undefined) {
  const rawValue = finite(value, 0);
  const safeMax = finite(max, 0);
  const hasTarget = safeMax > 0;
  const boundedValue = hasTarget ? Math.min(safeMax, Math.max(0, rawValue)) : 0;

  return {
    rawValue,
    max: hasTarget ? safeMax : 0,
    value: boundedValue,
    percent: hasTarget ? boundedValue / safeMax : 0,
    hasTarget,
    overflow: hasTarget && rawValue > safeMax,
    atCapacity: hasTarget && rawValue >= safeMax,
  };
}

export interface MeterBackgroundProps extends React.HTMLAttributes<HTMLDivElement> {
  /** The measured scalar. Values above max remain available to caller copy. */
  value?: number;
  /** A positive capacity, defaulting to 100. Non-positive or non-finite values are unavailable. */
  max?: number;
  /** Accessible name for the capacity measurement. */
  label?: string;
  children?: React.ReactNode;
}

const MeterBackground = React.forwardRef<HTMLDivElement, MeterBackgroundProps>(function MeterBackground({
  value = 0,
  max = 100,
  label = "Meter",
  children,
  className,
  style,
  "aria-valuetext": ariaValueText,
  ...props
}, forwardedRef) {
  const state = normalizeBackground(value, max);
  const valueText = ariaValueText ?? (
    !state.hasTarget
      ? `${label}: unavailable; no positive capacity target`
      : state.overflow
        ? `${formatNumber(state.rawValue)} of ${formatNumber(state.max)}, over capacity`
        : state.atCapacity
          ? `${formatNumber(state.max)} of ${formatNumber(state.max)}, at capacity`
          : `${formatNumber(state.value)} of ${formatNumber(state.max)}`
  );

  return (
    <div
      className={cn("ui-meter-background", className)}
      ref={forwardedRef}
      data-overflow={state.overflow ? "true" : undefined}
      data-at-capacity={state.atCapacity ? "true" : undefined}
      data-unavailable={!state.hasTarget ? "true" : undefined}
      style={{
        ...style,
        "--ui-meter-background-scale": state.percent,
      } as React.CSSProperties}
      {...props}
    >
      <span className="ui-meter-background__fill" aria-hidden="true" />
      {children ? <div className="ui-meter-background__content">{children}</div> : null}
      <span
        className="ui-sr-only ui-meter-background__sr-only"
        role={state.hasTarget ? "meter" : "status"}
        aria-label={label}
        aria-valuemin={state.hasTarget ? 0 : undefined}
        aria-valuemax={state.hasTarget ? state.max : undefined}
        aria-valuenow={state.hasTarget ? state.value : undefined}
        aria-valuetext={valueText}
      />
    </div>
  );
});
MeterBackground.displayName = "Meter.Background";

const StyledMeterRoot = styled(BaseMeter.Root, "ui-meter-root");
const MeterLabel = styled(BaseMeter.Label, "ui-meter-label");
const MeterValue = styled(BaseMeter.Value, "ui-meter-value");
const MeterTrack = styled(BaseMeter.Track, "ui-meter-track");
const MeterIndicator = styled(BaseMeter.Indicator, "ui-meter-indicator");

const MeterRoot = React.forwardRef<HTMLDivElement, MeterRootProps>(function MeterRootComponent(props, ref) {
  const min = props.min === undefined ? 0 : props.min;
  const max = props.max === undefined ? 100 : props.max;
  const scalar = { value: Number.isNaN(props.value) ? min : props.value, min, max };
  const unavailable = !Number.isFinite(min) || !Number.isFinite(max) || !Number.isFinite(max - min) || max <= min;
  const rootProps = unavailable ? {
    ...props,
    value: 0,
    min: 0,
    max: 1,
    role: "status" as const,
    "data-unavailable": "true",
    "aria-valuemin": undefined,
    "aria-valuemax": undefined,
    "aria-valuenow": undefined,
    "aria-valuetext": props["aria-valuetext"] ?? "Capacity unavailable",
  } : props;
  return <MeterScalarContext.Provider value={scalar}><StyledMeterRoot {...rootProps} ref={ref} /></MeterScalarContext.Provider>;
});
MeterRoot.displayName = "Meter.Root";

const MeterCallable = React.forwardRef<HTMLDivElement, MeterRootProps>(function Meter(props, ref) {
  return <MeterRoot {...props} ref={ref} />;
});
MeterCallable.displayName = "Meter";

export interface MeterSegmentedTrackProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Number of equal visual segments; invalid values use the safe default of eight. */
  count?: number;
}
const MeterSegmentedTrack = React.forwardRef<HTMLDivElement, MeterSegmentedTrackProps>(function MeterSegmentedTrack({ count = 8, className, ...props }, ref) {
  const scalar = React.useContext(MeterScalarContext);
  if (!scalar) throw new Error("Meter.SegmentedTrack must be rendered inside Meter.Root");
  const safeCount = Number.isInteger(count) && count > 0 && count <= 64 ? count : 8;
  const range = scalar.max - scalar.min;
  const available = Number.isFinite(range) && range > 0;
  const ratio = available ? Math.min(1, Math.max(0, (scalar.value - scalar.min) / range)) : 0;
  return <div {...props} ref={ref} className={cn("ui-meter-segmented-track", className)} data-count={safeCount} aria-hidden="true">{Array.from({ length: safeCount }, (_, index) => {
    const fill = Math.min(1, Math.max(0, ratio * safeCount - index));
    return <span key={index} className="ui-meter-segmented-track__segment"><span className="ui-meter-segmented-track__fill" style={{ "--ui-meter-segment-fill": fill } as React.CSSProperties} /></span>;
  })}</div>;
});
MeterSegmentedTrack.displayName = "Meter.SegmentedTrack";

/**
 * Base UI meter semantics for measured values, plus a capacity background.
 * The callable form is equivalent to `Meter.Root`.
 */
export const Meter = Object.assign(MeterCallable, {
  ...BaseMeter,
  Root: MeterRoot,
  Label: MeterLabel,
  Value: MeterValue,
  Track: MeterTrack,
  Indicator: MeterIndicator,
  Background: MeterBackground,
  SegmentedTrack: MeterSegmentedTrack,
});
