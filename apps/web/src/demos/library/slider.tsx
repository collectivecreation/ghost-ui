import { useMemo, useState } from "react";
import { areaY, defineChart, lineY } from "@tanstack/charts";
import { d3Curve } from "@tanstack/charts/d3/shape";
import { decorative } from "@tanstack/charts/mark/decorative";
import { scaleLinear } from "d3-scale";
import { curveMonotoneX } from "d3-shape";
import { Chart } from "@/components/ui/chart";
import { Fieldset } from "@/components/ui/fieldset";
import { Slider, type SliderSize } from "@/components/ui/slider";
import { Tabs } from "@/components/ui/tabs";
import type { ReactNode } from "react";

const header = { display: "flex", justifyContent: "space-between", alignItems: "center", gap: "var(--space-3)", fontVariantNumeric: "tabular-nums" } as const;
const firstDay = 1;
const lastDay = 31;
const dayStep = 1;
const marks = Array.from({ length: (lastDay - firstDay) / dayStep + 1 }, (_, index) => firstDay + index * dayStep);
const date = (day: number) => `Oct ${String(day).padStart(2, "0")}`;

type VariantProps = { thumbVariant?: "fill" | "fixed" };

export function SliderVariants({ children }: { children: (variant: NonNullable<VariantProps["thumbVariant"]>) => ReactNode }) {
  const [variant, setVariant] = useState<NonNullable<VariantProps["thumbVariant"]>>("fill");
  return <Tabs.Root variant="line" value={variant} onValueChange={next => setVariant(next === "fixed" ? "fixed" : "fill")} size="sm" style={{ display: "grid", gap: "var(--space-4)", width: "min(100%, 480px)" }}>
    <Tabs.List aria-label="Thumb style" style={{ justifySelf: "start", width: "fit-content" }}>
      <Tabs.Tab value="fill">Expanding</Tabs.Tab>
      <Tabs.Tab value="fixed">Fixed</Tabs.Tab>
    </Tabs.List>
    <Tabs.Panel value={variant}>{children(variant)}</Tabs.Panel>
  </Tabs.Root>;
}

function Track() {
  return <Slider.Control><Slider.Track><Slider.Indicator /><Slider.Thumb index={0} /></Slider.Track></Slider.Control>;
}

export function SingleDemo({ size = "base", thumbnail = false, thumbVariant }: VariantProps & { size?: SliderSize; thumbnail?: boolean }) {
  const [value, setValue] = useState(.68);
  const control = <Slider.Root size={size} thumbVariant={thumbVariant} value={value} onValueChange={setValue} min={0} max={1} step={.01}>
      <div style={header}><Slider.Label>Expressiveness</Slider.Label><Slider.Value>{(_, values) => values[0]?.toFixed(2)}</Slider.Value></div>
      <Track />
      {!thumbnail && <Slider.Ruler><Slider.RulerValue>Steady</Slider.RulerValue><Slider.RulerValue>Expressive</Slider.RulerValue></Slider.Ruler>}
    </Slider.Root>;
  return thumbnail ? control : <Fieldset.Root style={{ width: "min(100%, 480px)" }}><Fieldset.Legend>Voice settings</Fieldset.Legend>{control}</Fieldset.Root>;
}
export function BehaviorDemo() {
  return <div style={{ display: "grid", gap: "var(--space-6)", width: "min(100%, 480px)" }}>
    {(["fill", "fixed"] as const).map(variant => <Slider.Root key={variant} thumbVariant={variant} defaultValue={68}>
      <div style={header}><Slider.Label>{variant === "fill" ? "Expanding" : "Fixed"}</Slider.Label><Slider.Value /></div>
      <Track />
    </Slider.Root>)}
  </div>;
}
export function SliderThumbnail() { return <SingleDemo thumbnail />; }
export default function Demo(props: VariantProps) { return <SingleDemo {...props} />; }

export function InsideValueDemo({ thumbVariant, placement = "inside" }: VariantProps & { placement?: "inside" | "thumb" }) {
  const [value, setValue] = useState(.42);
  return <Slider.Root thumbVariant={thumbVariant} valuePlacement={placement} value={value} onValueChange={setValue} min={0} max={1} step={.01}>
    <Slider.Label>Similarity threshold</Slider.Label>
    <Slider.Frame><Slider.Leading>0.00</Slider.Leading><Slider.Control>
      <Slider.Track><Slider.Indicator /><Slider.Thumb index={0}><Slider.Value>{(_, values) => values[0]?.toFixed(2)}</Slider.Value></Slider.Thumb></Slider.Track>
    </Slider.Control><Slider.Trailing>1.00</Slider.Trailing></Slider.Frame>
  </Slider.Root>;
}

export function BelowValueDemo({ thumbVariant }: VariantProps) {
  const [value, setValue] = useState(.72);
  return <Slider.Root thumbVariant={thumbVariant} valuePlacement="below" value={value} onValueChange={setValue} min={0} max={1} step={.01}>
    <Slider.Label>Similarity threshold</Slider.Label>
    <Track />
    <Slider.Ruler><Slider.RulerValue>0.00</Slider.RulerValue><Slider.Value>{(_, values) => values[0]?.toFixed(2)}</Slider.Value><Slider.RulerValue>1.00</Slider.RulerValue></Slider.Ruler>
  </Slider.Root>;
}

export function RangeDemo({ thumbVariant }: VariantProps) {
  return <div style={{ display: "grid", gap: "var(--space-6)", width: "min(100%, 480px)", minWidth: 0 }}>
    <RangeExample thumbVariant={thumbVariant} placement="label" label="Default" />
    <RangeExample thumbVariant={thumbVariant} placement="inside" label="Inside track" />
    <RangeExample thumbVariant={thumbVariant} placement="thumb" label="Inside thumb" />
    <RangeExample thumbVariant={thumbVariant} placement="below" label="Value below the rail" />
  </div>;
}

function RangeExample({ placement, label, thumbVariant }: VariantProps & { placement: "label" | "inside" | "thumb" | "below"; label: string }) {
  const [range, setRange] = useState<number[]>([.25, .75]);
  const formatRange = (_: readonly string[], values: readonly number[]) => values.map(value => value.toFixed(2)).join(" – ");
  return <Slider.Root thumbVariant={thumbVariant} valuePlacement={placement} value={range} onValueChange={setRange} min={0} max={1} step={.01} minStepsBetweenValues={5} thumbCollisionBehavior="none">
    <div style={header}><Slider.Label>{label}</Slider.Label>{placement === "label" && <Slider.Value>{formatRange}</Slider.Value>}</div>
    <Slider.Frame>{placement === "inside" && <Slider.Leading>0.00</Slider.Leading>}<Slider.Control><Slider.Track><Slider.Indicator />
      <Slider.Thumb index={0} aria-label={`${label} minimum`}>{(placement === "inside" || placement === "thumb") && <Slider.Value>{(_, values) => values[0]?.toFixed(2)}</Slider.Value>}</Slider.Thumb>
      <Slider.Thumb index={1} aria-label={`${label} maximum`}>{(placement === "inside" || placement === "thumb") && <Slider.Value>{(_, values) => values[1]?.toFixed(2)}</Slider.Value>}</Slider.Thumb>
    </Slider.Track></Slider.Control>{placement === "inside" && <Slider.Trailing>1.00</Slider.Trailing>}</Slider.Frame>
    {placement !== "inside" && <Slider.Ruler><Slider.RulerValue>0.00</Slider.RulerValue>{placement === "below" && <Slider.Value>{formatRange}</Slider.Value>}<Slider.RulerValue>1.00</Slider.RulerValue></Slider.Ruler>}
  </Slider.Root>;
}

const usage = [2800,3000,2600,3200,4200,3900,4100,5000,5300,4900,5200,6400,6800,5900,6300,7200,7400,6900,6500,7100,7900,8200,7600,8300,8100,8700,9200,8800,8400,9500,9800]
  .map((tokens, index) => ({ day: index + 1, tokens }));
const usageCurve = d3Curve(curveMonotoneX);
const usageColor = "var(--ts-chart-1)";
export function ChartRangeDemo({ thumbVariant }: VariantProps) {
  const [range, setRange] = useState<number[]>([6, 24]);
  const [start = firstDay, end = lastDay] = range;
  const visibleUsage = useMemo(() => usage.filter(row => row.day >= start && row.day <= end), [start, end]);
  const definition = useMemo(() => defineChart({
    gradients: [{ id: "slider-usage-fill", x1: 0, y1: 0, x2: 0, y2: 1, stops: [{ offset: 0, color: usageColor, opacity: .24 }, { offset: 1, color: usageColor, opacity: .02 }] }],
    marks: [
      decorative(areaY(visibleUsage, { x: "day", y1: 0, y2: "tokens", fill: "url(#slider-usage-fill)", fillOpacity: 1, curve: usageCurve })),
      lineY(visibleUsage, { x: "day", y: "tokens", stroke: usageColor, strokeWidth: 2, curve: usageCurve }),
    ],
    scales: { x: { scale: scaleLinear().domain([start, end]), axis: { ticks: { format: value => date(Number(value)), values: end - start > 2 ? [start, Math.round((start + end) / 2), end] : [start, end] } } }, y: { scale: scaleLinear().domain([0, 10000]), grid: true, axis: { ticks: { format: value => `${Number(value) / 1000}k`, values: [0, 5000, 10000] } } } },
    margin: { left: 36, right: 24, top: 12, bottom: 24 },
    theme: { foreground: "var(--foreground)", muted: "var(--muted-foreground)", grid: "var(--border)" },
  }), [start, end, visibleUsage]);
  return <div style={{ width: "min(100%, 480px)", display: "grid", gap: "var(--space-4)", minWidth: 0 }}>
    <div style={header}><span>Token usage</span><span style={{ fontSize: "var(--font-size-caption)", color: "var(--muted-foreground)" }}>{(visibleUsage.reduce((sum, row) => sum + row.tokens, 0) / 1000).toFixed(1)}k tokens</span></div>
    <Chart definition={definition} height={180} ariaLabel={`Token usage from ${date(start)} to ${date(end)}`} />
    <Slider.Root thumbVariant={thumbVariant} thumbAlignment="center" valuePlacement="below" value={range} onValueChange={setRange} min={firstDay} max={lastDay} step={dayStep} minStepsBetweenValues={1} thumbCollisionBehavior="none">
      <Slider.Label>Date window</Slider.Label>
      <Slider.Control style={{ paddingInline: "calc(var(--slider-thumb-size) / 2 + var(--slider-inset))" }}><Slider.Track><Slider.Indicator /><Slider.Media><Slider.Ruler>{marks.map(mark => <Slider.Mark key={mark} data-emphasis={(mark - firstDay) % 5 === 0 ? "true" : undefined} />)}</Slider.Ruler></Slider.Media>
        <Slider.Thumb index={0} aria-label="Start date" getAriaValueText={(_, value) => date(value)} />
        <Slider.Thumb index={1} aria-label="End date" getAriaValueText={(_, value) => date(value)} />
      </Slider.Track></Slider.Control>
      <Slider.Ruler><Slider.RulerValue>{date(firstDay)}</Slider.RulerValue><Slider.Value>{(_, values) => values.map(date).join(" – ")}</Slider.Value><Slider.RulerValue>{date(lastDay)}</Slider.RulerValue></Slider.Ruler>
    </Slider.Root>
  </div>;
}

const sizes: Record<SliderSize, string> = {
  hairline: "Hairline · 1px",
  line: "Line · 2px",
  thin: "Thin · 4px",
  track: "Track · 8px",
  compact: "Compact · 18px",
  sm: "Small · 28px",
  base: "Default · 32px",
  lg: "Large · 40px",
  xl: "Extra large · 44px",
};

export function SizesDemo({ thumbVariant }: VariantProps) {
  const supportedSizes = (Object.keys(sizes) as SliderSize[]).slice(thumbVariant === "fixed" ? 0 : 5);
  return <div style={{ display: "grid", gridTemplateColumns: thumbVariant === "fixed" ? "repeat(auto-fit, minmax(min(100%, 190px), 1fr))" : undefined, gap: thumbVariant === "fixed" ? "var(--space-4)" : "var(--space-6)", alignItems: "start", width: "min(100%, 480px)" }}>{supportedSizes.map(size => <Slider.Root key={size} size={size} thumbVariant={thumbVariant} defaultValue={68}><div style={header}><Slider.Label>{sizes[size]}</Slider.Label><Slider.Value /></div>{size === "compact" ? <Slider.Frame><Track /></Slider.Frame> : <Track />}</Slider.Root>)}</div>;
}
export function VerticalDemo({ thumbVariant }: VariantProps) {
  return <Slider.Root thumbVariant={thumbVariant} orientation="vertical" defaultValue={65} aria-label="Output level"><Track /></Slider.Root>;
}
