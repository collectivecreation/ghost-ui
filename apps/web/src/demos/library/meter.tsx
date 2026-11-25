import * as React from "react"
import { LayerCard } from "@/components/ui/layer-card"
import { Meter } from "@/components/ui/meter"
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
}
function Reading({ value = 6400, min = 0, max = 10000, label = "Monthly usage", unit = "credits", segments = false, caption }: ReadingProps) {
  const formatted = (amount: number) => amount.toLocaleString("en-US", { maximumFractionDigits: 1 })
  return <Meter.Root className="four-meter" value={value} min={min} max={max} aria-valuetext={formatted(value) + " of " + formatted(max) + " " + unit}>
    <Meter.Label>{label}</Meter.Label>
    <Meter.Value>{() => formatted(value) + " / " + formatted(max) + " " + unit}</Meter.Value>
    {segments ? <Meter.SegmentedTrack /> : <Meter.Track><Meter.Indicator /></Meter.Track>}
    {caption && <span className="four-meter__caption">{caption}</span>}
  </Meter.Root>
}
export default function Demo() {
  return <Reading value={2.4} max={10} label="Workspace storage" unit="GB" caption="7.6 GB available" />
}
export function Thumbnail() {
  return <Meter.Root value={2.4} max={10} aria-valuetext="2.4 of 10 GB used; 7.6 GB available" style={{ width: "min(100%, 260px)", gap: "var(--space-2)" }}>
    <Meter.Label>Workspace storage</Meter.Label>
    <Meter.Value>{() => "2.4 / 10 GB"}</Meter.Value>
    <Meter.Track><Meter.Indicator /></Meter.Track>
    <span className="ui-hint">7.6 GB available</span>
  </Meter.Root>
}
export function ContinuousExample() { return <Reading caption="3,600 credits available" /> }
export function SegmentedExample() { return <Reading segments caption="3,600 credits available" /> }
export function SegmentedZeroExample() { return <Reading value={0} segments caption="10,000 credits available" /> }
export function SegmentedNearLimitExample() { return <Reading value={9200} segments caption="800 credits available" /> }
export function ZeroExample() { return <Reading value={0} caption="10,000 credits available" /> }
export function NearLimitExample() { return <Reading value={9200} caption="800 credits available" /> }
export function FullExample() { return <Reading value={10000} caption="Monthly limit reached" /> }
export function OverageExample() { return <Reading value={11200} caption="1,200 credits over the monthly limit" /> }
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
export function InlineExample() {
  return <Meter.Root className="four-meter-inline" value={64} max={100} aria-valuetext="64 percent context capacity used"><Meter.Label>Context usage</Meter.Label><Meter.Track className="four-meter-inline__track"><Meter.Indicator /></Meter.Track><Meter.Value /></Meter.Root>
}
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
