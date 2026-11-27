"use client";

import * as React from "react";
import { Meter as BaseMeter } from "@base-ui/react/meter";

import { cn } from "@/lib/utils";

import { progressSector } from "./internal/progress-sector";
import { styled } from "./base-styled";
import "./meter.css";

export type MeterRootProps = React.ComponentPropsWithoutRef<typeof BaseMeter.Root> & {
  /** A caller-defined reminder inside the measured range. */
  marker?: number;
};
type Scalar = { fraction: number; marker?: number; available: boolean };
const MeterScalarContext = React.createContext<Scalar | null>(null);

function finite(value: number | undefined, fallback: number) {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function scalarReading(value: number, min: number, max: number, marker?: number): Scalar {
  const range = max - min;
  const available = Number.isFinite(value) && Number.isFinite(range) && range > 0;
  if (!available) return { fraction: 0, available };
  return {
    available,
    fraction: Math.min(1, Math.max(0, (value - min) / range)),
    marker: marker !== undefined && marker > min && marker < max ? (marker - min) / range : undefined,
  };
}

function markerStyles({ fraction, marker }: Scalar): Record<string, string> {
  if (marker === undefined) return {};
  return {
    "--ui-meter-marker": `${marker * 100}%`,
    "--ui-meter-neutral-fill": `${fraction > marker ? 100 * marker / fraction : 100}%`,
  };
}

function formatNumber(value: number) {
  return Number.isInteger(value) ? String(value) : String(Number(value.toFixed(2)));
}

function normalizeBackground(value: number, max: number) {
  const rawValue = finite(value, 0);
  const safeMax = finite(max, 0);
  const hasTarget = safeMax > 0 && Number.isFinite(value);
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
  marker?: number;
  children?: React.ReactNode;
}

const MeterBackground = React.forwardRef<HTMLDivElement, MeterBackgroundProps>(function MeterBackground({
  value = 0,
  max = 100,
  marker,
  label = "Meter",
  children,
  className,
  style,
  "aria-valuetext": ariaValueText,
  ...props
}, forwardedRef) {
  const state = normalizeBackground(value, max);
  const reading = scalarReading(value, 0, max, marker);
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
      data-marker={reading.marker !== undefined || undefined}
      data-overflow={state.overflow ? "true" : undefined}
      data-at-capacity={state.atCapacity ? "true" : undefined}
      data-unavailable={!state.hasTarget ? "true" : undefined}
      style={{
        ...style,
        ...markerStyles(reading),
        "--ui-meter-background-scale": state.percent,
      } as React.CSSProperties}
      {...props}
    >
      <span className="ui-meter-background__fill" aria-hidden="true" />
      {reading.marker !== undefined && <span className="ui-meter-background__marker" aria-hidden="true" />}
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

const MeterRoot = React.forwardRef<HTMLDivElement, MeterRootProps>(function MeterRootComponent({ marker, style, ...props }, ref) {
  const scalar = scalarReading(props.value, props.min ?? 0, props.max ?? 100, marker);
  const rootProps = scalar.available ? props : {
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
  };
  return <MeterScalarContext.Provider value={scalar}>
    <StyledMeterRoot {...rootProps} ref={ref} data-marker={scalar.marker !== undefined || undefined}
      style={{ ...style, ...markerStyles(scalar) }} />
  </MeterScalarContext.Provider>;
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
  const ratio = scalar.fraction;
  if (!scalar.available) return null;
  return <div {...props} ref={ref} className={cn("ui-meter-segmented-track", className)} data-count={safeCount} aria-hidden="true">{Array.from({ length: safeCount }, (_, index) => {
    const fill = Math.min(1, Math.max(0, ratio * safeCount - index));
    return <span key={index} className="ui-meter-segmented-track__segment"><span className="ui-meter-segmented-track__fill" style={{ "--ui-meter-segment-fill": fill } as React.CSSProperties} /></span>;
  })}</div>;
});
MeterSegmentedTrack.displayName = "Meter.SegmentedTrack";

function meterArc(start: number, end: number, radius: number) {
  if (end <= start) return undefined;
  const point = (fraction: number) => {
    const angle = fraction * 2 * Math.PI - Math.PI / 2;
    return `${9 + radius * Math.cos(angle)} ${9 + radius * Math.sin(angle)}`;
  };
  return `M ${point(start)} A ${radius} ${radius} 0 ${end - start > .5 ? 1 : 0} 1 ${point(end)}`;
}

function segmentBounds(count: number, marker?: number) {
  if (marker !== undefined) return [0, marker, 1];
  return Array.from({ length: count + 1 }, (_, index) => index / count);
}

/** Decorative circular reading. Use inside Meter.Root. */
function MeterCircle({ count = 1, className, ...props }: React.SVGProps<SVGSVGElement> & { count?: number }) {
  const scalar = React.useContext(MeterScalarContext);
  if (!scalar?.available) return null;
  const safeCount = Number.isInteger(count) && count > 0 && count <= 16 ? count : 1;
  const bounds = segmentBounds(safeCount, scalar.marker);
  const split = bounds.length > 2;
  return <svg {...props} className={cn("ui-meter-circle", className)} viewBox="0 0 18 18" aria-hidden="true" focusable="false">
    {split ? bounds.slice(1).map((end, index) => {
      const start = bounds[index];
      const gap = Math.min(.02, (end - start) / 4);
      const from = start + gap;
      const to = end - gap;
      const progress = Math.min(1, Math.max(0, (scalar.fraction - start) / (end - start)));
      return <React.Fragment key={start}>
        <path className="ui-meter-ring-track" d={meterArc(from, to, 7)} />
        {progress > 0 && <path className={scalar.marker !== undefined && index === 1 ? "ui-meter-ring-warning" : "ui-meter-ring-fill"} d={meterArc(from, from + (to - from) * progress, 7)} />}
      </React.Fragment>;
    }) : <>
      <circle className="ui-meter-ring-track" cx="9" cy="9" r="7" />
      {scalar.fraction === 1 ? <circle className="ui-meter-ring-fill" cx="9" cy="9" r="7" /> :
        scalar.fraction > 0 && <path className="ui-meter-ring-fill" d={meterArc(0, scalar.fraction, 7)} />}
    </>}
  </svg>;
}

/** Decorative Progress-style cycle display using the enclosing Meter reading. */
function MeterClock({ className, ...props }: React.SVGProps<SVGSVGElement>) {
  const scalar = React.useContext(MeterScalarContext);
  if (!scalar?.available) return null;
  const { fraction, marker } = scalar;
  const first = Math.min(fraction, marker ?? 1);
  return <svg {...props} className={cn("ui-meter-clock", className)} viewBox="0 0 18 18" aria-hidden="true" focusable="false">
    {marker === undefined ? <circle className="ui-meter-clock-outline" cx="9" cy="9" r="8.5" /> :
      segmentBounds(2, marker).slice(1).map((end, index) => {
        const start = index === 0 ? 0 : marker;
        const gap = Math.min(.023, (end - start) / 4);
        return <path key={start} className="ui-meter-clock-outline" d={meterArc(start + gap, end - gap, 8.5)} />;
      })}
    <circle className="ui-meter-clock-inner" cx="9" cy="9" r="6" />
    {first === 1 ? <circle className="ui-meter-clock-fill" cx="9" cy="9" r="6" /> : first > 0 &&
      <path className="ui-meter-clock-fill" d={progressSector(first)} />}
    {marker !== undefined && fraction > marker && <path className="ui-meter-clock-warning" d={progressSector(fraction, 6, marker)} />}
  </svg>;
}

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
  Circle: MeterCircle,
  Clock: MeterClock,
});
