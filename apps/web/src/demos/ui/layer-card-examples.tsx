import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { AudioPlayer } from '@/components/ui/audio-player'
import { Button } from '@/components/ui/button'
import { Tabs } from '@/components/ui/tabs'
import { LayerCard } from '@/components/ui/layer-card'
import { Loader } from '@/components/ui/loader'
import './layer-card-examples.css'

const script = 'Meet your new research workspace. Bring interviews, notes, and support tickets together, and turn them into a clear plan for your next release.'
const audioSrc = '/audio/launch-announcement.mp3'
type Configuration = { variant?: 'basic' | 'compact'; secondaryPlacement?: 'top' | 'bottom'; primarySurface?: 'card' | 'secondary'; thumbnail?: boolean; pending?: boolean }

export function VoiceoverExample({ variant = 'basic', secondaryPlacement = 'bottom', primarySurface = 'card', thumbnail = false, pending = false }: Configuration) {
  const [generating, setGenerating] = useState(pending)
  const [revision, setRevision] = useState(0)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current) }, [])
  function regenerate() {
    if (timer.current) clearTimeout(timer.current)
    setGenerating(true)
    timer.current = setTimeout(() => { setRevision(value => value + 1); setGenerating(false); timer.current = null }, 900)
  }
  function cancel() {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
    setGenerating(false)
  }
  return <div className={`layer-example-width${thumbnail ? ' layer-example-thumbnail' : ''}`}>
    <LayerCard variant={variant} secondaryPlacement={secondaryPlacement} primarySurface={primarySurface} aria-label="Launch announcement voiceover">
      <LayerCard.Primary>
        <div className="layer-example-script">
          <h3>Launch announcement</h3>
          <p>{thumbnail ? 'Meet your new research workspace. Turn interviews and notes into a clear plan.' : script}</p>
          <div className="layer-example-actions"><span>English · Warm</span><Button variant="ghost" onClick={regenerate} disabled={generating}>Regenerate</Button></div>
        </div>
      </LayerCard.Primary>
      <LayerCard.Secondary>
        {generating ? <div className="layer-example-pending"><span role="status"><Loader size={14} />Generating audio…</span><Button variant="ghost" onClick={cancel}>Cancel</Button></div> : <div className="layer-example-audio">
          <span className="layer-example-caption">AI-generated audio</span>
          <AudioPlayer.Root key={revision} src={audioSrc} label="Launch announcement audio">
            <div className="layer-example-player-controls"><AudioPlayer.PlayPause /><AudioPlayer.Seek /><AudioPlayer.Time /><AudioPlayer.Download download="launch-announcement.mp3" /></div>
          </AudioPlayer.Root>
        </div>}
      </LayerCard.Secondary>
    </LayerCard>
  </div>
}

export function LayeringAppearanceExample() {
  return <Tabs.Root defaultValue="basic" className="layer-example-tabs">
    <Tabs.List aria-label="Layering appearance">
      <Tabs.Tab value="basic">Basic</Tabs.Tab>
      <Tabs.Tab value="compact">Compact</Tabs.Tab>
    </Tabs.List>
    <Tabs.Panel value="basic"><VoiceoverExample variant="basic" /></Tabs.Panel>
    <Tabs.Panel value="compact"><VoiceoverExample variant="compact" /></Tabs.Panel>
  </Tabs.Root>
}

export function PlacementExample() {
  return <Tabs.Root defaultValue="bottom" className="layer-example-tabs">
    <Tabs.List aria-label="Secondary layer placement">
      <Tabs.Tab value="bottom">Bottom</Tabs.Tab>
      <Tabs.Tab value="top">Top</Tabs.Tab>
      <Tabs.Tab value="left">Left</Tabs.Tab>
      <Tabs.Tab value="right">Right</Tabs.Tab>
    </Tabs.List>
    <Tabs.Panel value="bottom"><VoiceoverExample variant="compact" secondaryPlacement="bottom" /></Tabs.Panel>
    <Tabs.Panel value="top"><VoiceoverExample variant="compact" secondaryPlacement="top" pending /></Tabs.Panel>
    <Tabs.Panel value="left"><SidePlacementExample placement="left" /></Tabs.Panel>
    <Tabs.Panel value="right"><SidePlacementExample placement="right" /></Tabs.Panel>
  </Tabs.Root>
}

export function SecondarySurfaceExample() { return <div className="layer-example-surface"><VoiceoverExample primarySurface="secondary" /></div> }
export function PrimaryOnlyExample() { return <div className="layer-example-width"><LayerCard variant="basic" secondaryVisible={false} aria-label="Launch announcement"><LayerCard.Primary><div className="layer-example-script"><h3>Launch announcement</h3><p>{script}</p></div></LayerCard.Primary><LayerCard.Secondary>Hidden companion region</LayerCard.Secondary></LayerCard></div> }

function SidePlacementExample({ placement }: { placement: 'left' | 'right' }) {
  return <LayerCard variant="compact" secondaryPlacement={placement} aria-label="Launch announcement script">
    <LayerCard.Primary><div className="layer-example-script"><h3>Launch announcement</h3><p>{script}</p></div></LayerCard.Primary>
    <LayerCard.Secondary>
      <Badge variant="outline">AI voiceover</Badge>
      <Button variant="text" trailingIcon={<ArrowUpRight />} asChild><a href={audioSrc} target="_blank" rel="noreferrer">Open</a></Button>
    </LayerCard.Secondary>
  </LayerCard>
}
