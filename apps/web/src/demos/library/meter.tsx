import * as React from "react"
import { LayerCard } from "@/components/ui/layer-card"
import { Meter } from "@/components/ui/meter"
import { ChevronRight } from "lucide-react"
import { Dialog } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import "../four-component-examples.css"

type ReadingProps = {
  value?: number
  min?: number
  max?: number
  label?: string
  unit?: string
  segments?: boolean
  caption?: string
  reset?: string
  marker?: number
  visual?: "bar" | "circle" | "segmented-circle" | "clock" | "text"
  stacked?: boolean
  compactBar?: boolean
  denominator?: boolean
  relative?: string
  percent?: boolean
  error?: boolean
  action?: React.ReactNode
}

const formatted = (amount: number) => amount.toLocaleString("en-US", { maximumFractionDigits: 1 })

function Reading({ value = 6400, min = 0, max = 10000, label = "Monthly credits used", unit = "credits", segments = false,
  caption, reset, marker, visual = "bar", stacked, compactBar, denominator, relative, percent, error, action }: ReadingProps) {
  const hintClass = error ? "ui-error" : marker !== undefined && value > marker ? "ui-hint four-meter-warning" : "ui-hint"
  const bar = <Meter.Track><Meter.Indicator /></Meter.Track>
  const graphic = compactBar ? bar : visual === "circle" ? <Meter.Circle /> : visual === "segmented-circle" ? <Meter.Circle count={10} /> : visual === "clock" ? <Meter.Clock /> : null
  const readout = percent ? formatted(value) + "%" : formatted(value) + (unit === "credits" ? "" : " " + unit)
  const valueText = [formatted(value) + (percent ? "%" : " of " + formatted(max) + " " + unit), caption, reset].filter(Boolean).join(". ")
  return <div className="four-meter-reading" data-stacked={stacked || undefined}>
    <Meter.Root className="four-meter" value={value} min={min} max={max} marker={marker} aria-valuetext={valueText}>
      <Meter.Label>{label}</Meter.Label>
      <div className="four-meter__readout">
        {graphic}
        {relative && <span className="four-meter__badge ui-hint">{relative}</span>}
        <Meter.Value>{() => <>{readout}{denominator && <span className="ui-hint four-meter__denominator"> / {formatted(max)}{unit === "credits" ? "" : " " + unit}</span>}</>}</Meter.Value>
      </div>
      {visual === "bar" && !compactBar && (segments ? <Meter.SegmentedTrack count={10} /> : bar)}
      {(caption || reset) && <div className="four-meter__support">
        {caption && <span className={hintClass}>{caption}</span>}
        {reset && <span className="ui-hint">{reset}</span>}
      </div>}
    </Meter.Root>
    {action}
  </div>
}

export default function Demo() {
  return <div className="four-meter-group four-meter-comparison">
    <h3>Usage limits</h3>
    <Reading value={64} max={100} label="Weekly requests used" percent reset="Resets Monday at 9:00 AM" />
    <Reading value={800} max={1000} label="Extra credits remaining" denominator />
  </div>
}
export function Thumbnail() { return <div className="four-meter-thumbnail"><Reading value={800} max={1000} label="Extra credits remaining" denominator /></div> }
export function UsedRemainingExample() {
  return <div className="four-meter-group four-meter-comparison"><Reading /><Reading value={3600} label="Monthly credits remaining" /></div>
}
export function ContinuousExample() { return <Reading label="Workspace storage used" unit="GB" value={6.4} max={10} denominator /> }
export function SegmentedExample() {
  return <div className="four-meter-group four-meter-comparison">{[0, 6400, 10000].map(value => <Reading key={value} value={value} segments />)}</div>
}
export function SegmentedZeroExample() { return <Reading value={0} segments caption="10,000 credits available" /> }
export function SegmentedNearLimitExample() { return <Reading value={9200} segments caption="800 credits available" /> }
export function StackedExample() { return <Reading stacked denominator /> }
export function SupportExample() { return <Reading caption="3,600 credits remaining" reset="Resets on 1 December" /> }
export function RelativeExample() { return <Reading value={800} relative="8% used" /> }
export function TextExample() { return <Reading value={800} max={1000} label="Extra credits remaining" visual="text" denominator /> }
export function CircleExample() { return <Reading visual="circle" denominator /> }
export function SegmentedCircleExample() { return <Reading visual="segmented-circle" denominator /> }
export function NarrowExample() { return <div className="four-meter-narrow"><Reading label="Workspace model inference credits remaining" value={3600} denominator reset="Resets on 1 December" /></div> }

function CreditAction({ compact = false }: { compact?: boolean }) {
  return <Dialog.Root>
    <Dialog.Trigger render={<Button variant={compact ? "subtle" : "ghost"} size="sm" className={compact ? "four-meter-cta-label" : "four-meter-cta-below"} />}>
      Buy credits{!compact && <ChevronRight aria-hidden="true" strokeWidth={1} />}
    </Dialog.Trigger>
    <Dialog.Portal><Dialog.Backdrop /><Dialog.Popup>
      <Dialog.Header><Dialog.Title>Buy credits</Dialog.Title><Dialog.Description>Extra credits are available after the weekly limit.</Dialog.Description></Dialog.Header>
      <Dialog.Footer><Dialog.Close render={<Button variant="outline" />}>Close</Dialog.Close></Dialog.Footer>
    </Dialog.Popup></Dialog.Portal>
  </Dialog.Root>
}
export function ActionBelowExample() { return <Reading label="Extra credits remaining" value={240} max={1000} action={<CreditAction />} /> }
export function ActionByLabelExample() { return <Reading label="Extra credits remaining" value={240} max={1000} stacked action={<CreditAction compact />} /> }

export function ReminderBarExample() {
  return <div className="four-meter-group four-meter-comparison">
    <Reading marker={8000} caption="Reminder at 8,000 credits" reset="Resets on 1 December" />
    <Reading value={8800} marker={8000} caption="800 credits past reminder" reset="1,200 credits remaining" />
  </div>
}
export function ReminderRingExample() {
  return <div className="four-meter-group four-meter-comparison">
    <Reading marker={8000} visual="circle" caption="Reminder at 8,000 credits" />
    <Reading value={8800} marker={8000} visual="circle" caption="800 credits past reminder" />
  </div>
}
export function ReminderClockExample() {
  return <div className="four-meter-group four-meter-comparison">
    <Reading label="Monthly cycle elapsed" value={60} marker={100 * 23 / 30} max={100} visual="clock" percent caption="Reminder 7 days before renewal" reset="Resets in 12 days" />
    <Reading label="Monthly cycle elapsed" value={90} marker={100 * 23 / 30} max={100} visual="clock" percent caption="Renewal reminder passed" reset="Resets in 3 days" />
  </div>
}
export function BackgroundComparisonExample() {
  return <div className="four-meter-group">{[
    { value: 6400, hint: "Reminder at 8,000 credits" },
    { value: 8800, hint: "800 credits past reminder" },
    { value: 10000, hint: "Monthly limit reached" },
  ].map(({ value, hint }) => <Meter.Background key={value} className="four-meter-surface four-meter-marked-surface" value={value}
    max={10000} marker={8000} label="Monthly credits used" aria-valuetext={`${formatted(value)} of 10,000 credits. ${hint}`}>
    <div className="four-meter__surface-heading"><span>Monthly credits used</span><span>{formatted(value)} <span className="ui-hint">/ 10,000</span></span></div>
    <div className={value > 8000 ? "ui-hint four-meter-warning" : "ui-hint"}>{hint}</div>
  </Meter.Background>)}</div>
}
export function ZeroExample() { return <Reading value={0} caption="10,000 credits available" /> }
export function NearLimitExample() { return <Reading value={9200} caption="800 credits available" /> }
export function FullExample() { return <Reading value={10000} caption="Monthly limit reached" /> }
export function OverageExample() { return <Reading value={11200} caption="1,200 credits over the monthly limit" error /> }
export function DepletedExample() { return <Reading label="Extra credits remaining" value={0} max={1000} caption="Extra credits depleted" error /> }
export function UnavailableExample() {
  return <Meter.Background className="four-meter-surface" value={6400} max={0} label="Monthly usage" aria-valuetext="6,400 credits used; capacity unavailable"><div className="four-meter-surface__row"><div><span>Monthly usage</span><span>Capacity unavailable</span></div><span>6,400 credits used</span></div></Meter.Background>
}
export function DecimalExample() { return <Reading value={2.4} max={10} label="Workspace storage" unit="GB" caption="7.6 GB available" /> }
export function MinimumExample() {
  return <Meter.Root className="four-meter" value={22} min={16} max={30} aria-valuetext="22 degrees Celsius in a range of 16 to 30"><Meter.Label>Room temperature</Meter.Label><Meter.Value>{() => "22 °C"}</Meter.Value><Meter.Track><Meter.Indicator /></Meter.Track><span className="four-meter__caption">Range 16–30 °C</span></Meter.Root>
}
export function BackgroundExample() {
  return <LayerCard.Primary className="four-meter-surface" density="compact" style={{ padding: "var(--space-3)" }} render={<Meter.Background value={6400} max={10000} label="Monthly usage" aria-valuetext="6,400 of 10,000 credits used; 3,600 available" />}><div className="four-meter-surface__row"><div><span>Monthly usage</span><span>3,600 available · Renews 1 Nov</span></div><span>6,400 / 10,000 credits</span></div></LayerCard.Primary>
}
export function BackgroundLowExample() {
  return <LayerCard.Primary className="four-meter-surface" density="compact" style={{ padding: "var(--space-3)" }} render={<Meter.Background value={800} max={10000} label="Monthly usage" />}><div className="four-meter-surface__row"><div><span>Monthly usage</span><span>9,200 available · Renews 1 Nov</span></div><span>800 / 10,000 credits</span></div></LayerCard.Primary>
}
export function BackgroundFullExample() {
  return <LayerCard.Primary className="four-meter-surface" density="compact" style={{ padding: "var(--space-3)" }} render={<Meter.Background value={10000} max={10000} label="Monthly usage" />}><div className="four-meter-surface__row"><div><span>Monthly usage</span><span>Monthly limit reached</span></div><span>10,000 / 10,000 credits</span></div></LayerCard.Primary>
}
export function BackgroundOverageExample() {
  return <LayerCard.Primary className="four-meter-surface" density="compact" style={{ padding: "var(--space-3)" }} render={<Meter.Background value={11200} max={10000} label="Monthly usage" />}><div className="four-meter-surface__row"><div><span>Monthly usage</span><span>1,200 credits over the monthly limit</span></div><span>11,200 / 10,000 credits</span></div></LayerCard.Primary>
}
export function InlineExample() { return <Reading compactBar /> }
const budgets = [{ name: "Research agent", value: 3200, max: 10000 }, { name: "Image generation", value: 42, max: 100 }, { name: "Context window", value: 64000, max: 128000 }]
export function GroupExample() {
  return <div className="four-meter-group">{budgets.map(item => <Meter.Root key={item.name} value={item.value} max={item.max}><Meter.Label>{item.name}</Meter.Label><Meter.Value /><Meter.Track><Meter.Indicator /></Meter.Track></Meter.Root>)}</div>
}
export function ContextExample() {
  const [used, setUsed] = React.useState(768)
  return <div className="four-meter-group"><Reading value={used} max={1024} label="Context window" unit="tokens" caption={used >= 1024 ? "Context limit reached" : (1024 - used) + " tokens available"} /><div className="four-meter__actions"><Button variant="outline" size="sm" disabled={used >= 1024} onClick={() => setUsed(value => Math.min(1024, value + 128))}>Use 128 tokens</Button><Button variant="ghost" size="sm" disabled={used === 768} onClick={() => setUsed(768)}>Reset usage</Button></div></div>
}
export function ContextMeterDemo() { return <ContextExample /> }
export function BudgetExample() { return <BackgroundExample /> }
export function BudgetMeterDemo() { return <BackgroundExample /> }
