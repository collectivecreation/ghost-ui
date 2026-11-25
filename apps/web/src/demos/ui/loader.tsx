import * as React from 'react'
import { Search } from 'lucide-react'
import { Loader, Ellipsis, TypingDots } from '@/components/ui/loader'
import { Message, MessageBody } from '@/components/ui/message'
import { Activity, ActivityLine, ActivityTitle } from '@/components/ui/activity'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { InputGroup } from '@/components/ui/input-group'
import { MascotMedia } from '../../brand/MascotMedia'

const row: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 12 }
const stack: React.CSSProperties = { display: 'grid', gap: 16, width: 'min(100%, 400px)' }
const muted: React.CSSProperties = { color: 'var(--muted-foreground)', fontSize: 12 }

const types = [
  { type: 'spinner', name: 'Spinner', description: 'A rotating arc.' },
  { type: 'petals', name: 'Petals', description: 'Eight oval petals.' },
  { type: 'dots', name: 'Dots', description: 'Eight round dots.' },
  { type: 'flower', name: 'Flower', description: 'Six teardrop petals.' },
  { type: 'orbit', name: 'Orbit', description: 'Eight sideways ovals.' },
  { type: 'bars', name: 'Bars', description: 'Twelve rounded bars.' },
] as const

export default function LoaderPreview() {
  return <div className="web-demo"><div role="status" style={row}><Loader type="petals" />Generating an answer</div></div>
}
export function Thumbnail() { return <div className="web-demo"><div style={{ ...row, gap: 24 }}><Loader /><Loader type="petals" /><Loader type="flower" /></div></div> }
export function TypesExample() {
  return <div style={{ ...stack, gap: 20 }}>{types.map(({ type, name, description }) => <div key={type} style={{ ...row, justifyContent: 'space-between' }}>
    <div><div>{name}</div><div style={muted}>{description}</div></div><Loader type={type} />
  </div>)}
    <div style={{ ...row, justifyContent: 'space-between' }}><div><div>TypingDots</div><div style={muted}>Three bouncing dots; a typing indicator.</div></div><TypingDots /></div>
    <div style={{ ...row, justifyContent: 'space-between' }}><div><div>Ellipsis</div><div style={muted}>Three revealing periods; a thinking state.</div></div><Ellipsis /></div>
  </div>
}
export function SizesExample() {
  return <div style={{ ...stack, gap: 20 }}>
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(64px, 1fr) repeat(3, minmax(0, 1fr))', gap: 12, ...muted }}>
      <span /><span style={{ textAlign: 'center' }}>Small</span><span style={{ textAlign: 'center' }}>Default</span><span style={{ textAlign: 'center' }}>Large</span>
    </div>
    {types.map(({ type, name }) => <div key={type} style={{ display: 'grid', gridTemplateColumns: 'minmax(64px, 1fr) repeat(3, minmax(0, 1fr))', alignItems: 'center', gap: 12 }}>
      <span style={muted}>{name}</span>
      {(['sm', 'default', 'lg'] as const).map(size => <div key={size} style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 24 }}><Loader type={type} size={size} /></div>)}
    </div>)}
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(64px, 1fr) repeat(3, minmax(0, 1fr))', alignItems: 'center', gap: 12 }}>
      <span style={muted}>TypingDots</span>
      {([12, 14, 20] as const).map(fontSize => <div key={fontSize} style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 24, fontSize }}><TypingDots /></div>)}
    </div>
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(64px, 1fr) repeat(3, minmax(0, 1fr))', alignItems: 'center', gap: 12 }}>
      <span style={muted}>Ellipsis</span>
      {([12, 14, 20] as const).map(fontSize => <div key={fontSize} style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 24, fontSize }}><Ellipsis /></div>)}
    </div>
  </div>
}
export function ButtonExample() { return <Button disabled aria-busy="true"><Loader type="petals" size="sm" />Generating answer</Button> }
export function BadgeExample() { return <Badge icon={<Loader type="petals" size="sm" />} role="status">Indexing sources</Badge> }

const sources = ['Onboarding interviews.pdf', 'Setup checklist.md', 'Retention research.pdf']
export function InputGroupExample() {
  const [query, setQuery] = React.useState('')
  const [settledQuery, setSettledQuery] = React.useState<string | null>(null)
  const timer = React.useRef<number | undefined>(undefined)
  const resultId = React.useId()
  React.useEffect(() => () => window.clearTimeout(timer.current), [])
  const pending = settledQuery === null
  const matches = settledQuery === null ? [] : sources.filter(name => name.toLowerCase().includes(settledQuery.trim().toLowerCase()))
  return <div style={stack}>
    <InputGroup.Root aria-busy={pending || undefined}>
      <InputGroup.Addon><Search aria-hidden="true" /></InputGroup.Addon>
      <InputGroup.Control aria-label="Search sources" aria-describedby={resultId} placeholder="Search your sources" value={query} onChange={event => {
        const next = event.target.value
        setQuery(next); setSettledQuery(null); window.clearTimeout(timer.current)
        timer.current = window.setTimeout(() => setSettledQuery(next), 700)
      }} />
      {pending && <InputGroup.Addon><Loader type="petals" size="sm" /></InputGroup.Addon>}
    </InputGroup.Root>
    <div id={resultId} role="status" style={muted}>{pending ? 'Searching sources' : `${matches.length} ${matches.length === 1 ? 'source' : 'sources'}`}</div>
    {!pending && <ul style={{ margin: 0, paddingInlineStart: 20, display: 'grid', gap: 8 }}>{matches.map(name => <li key={name}>{name}</li>)}</ul>}
  </div>
}
export function EmptyStateExample() {
  const [checking, setChecking] = React.useState(true)
  const [animateMedia, setAnimateMedia] = React.useState(true)
  return <EmptyState role="status" aria-busy={checking || undefined}
    media={<MascotMedia purpose={checking ? 'pending' : 'empty'} animate={animateMedia} />} mediaBackground={false}
    title={checking ? 'Finding relevant sources' : 'Source search paused'}
    description={checking ? 'Searching the documents connected to this chat.' : 'Search your connected documents when you are ready.'}
    action={<Button variant={checking ? 'outline' : 'solid'} onClick={event => {setAnimateMedia(event.detail > 0); setChecking(value => !value)}}>{checking ? 'Cancel search' : 'Find sources'}</Button>} />
}
export function OverlayExample() {
  const [pending, setPending] = React.useState(true)
  return <div style={{ width: 'min(100%, 400px)', position: 'relative' }}>
    <Card.Root aria-busy={pending || undefined}>
      <Card.Header inert={pending || undefined}><Card.Title>Research summary</Card.Title></Card.Header>
      <Card.Content inert={pending || undefined}><p style={{ margin: 0 }}>New users need clearer setup steps and answers they can verify.</p></Card.Content>
      <Card.Footer inert={pending || undefined}><Button variant="outline" onClick={() => setPending(true)}>Refresh summary</Button></Card.Footer>
    </Card.Root>
    {pending && <div style={{ position: 'absolute', inset: 0, display: 'grid', placeContent: 'center', gap: 16, justifyItems: 'center', borderRadius: 'var(--radius-lg)', background: 'var(--background-primary)', opacity: .96 }}>
      <div role="status" style={row}><Loader type="petals" />Refreshing summary</div>
      <Button variant="outline" size="sm" onClick={() => setPending(false)}>Cancel refresh</Button>
    </div>}
  </div>
}
export function InlineExample() {
  const [checking, setChecking] = React.useState(true)
  return <div style={{ ...row, flexWrap: 'wrap' }}>
    <span role="status" style={row}>{checking && <Loader type="petals" size="sm" />}{checking ? 'Checking sources' : 'Source check cancelled'}</span>
    <Button variant="ghost" size="sm" onClick={() => setChecking(value => !value)}>{checking ? 'Cancel' : 'Check again'}</Button>
  </div>
}
export function EllipsisExample() {
  return <div style={{ ...stack }}>
    <span role="status" style={row}>Saving<TypingDots /></span>
    <span role="status" style={row}>Waiting<Ellipsis /></span>
  </div>
}
export function TypingBubbleExample() {
  return <div style={{ ...stack, maxWidth: 320 }}>
    <Message actor="user" self={false}><MessageBody><TypingDots /></MessageBody></Message>
  </div>
}
export function ThinkingExample() {
  return <div style={stack}>
    <Activity status="active"><ActivityLine state="active"><ActivityTitle>Thinking<Ellipsis /></ActivityTitle></ActivityLine></Activity>
  </div>
}
