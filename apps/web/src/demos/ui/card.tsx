import * as React from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { AspectRatio } from '@/components/ui/aspect-ratio'
import { Avatar } from '@/components/ui/avatar'
import { Item } from '@/components/ui/item'
import { BookOpen } from 'lucide-react'
import './card-examples.css'
import '../component-thumbnails.css'

const sources = ['Interview · Amelia', 'Interview · Ben', 'Interview · Chloe', 'Interview · Daniel', 'Interview · Emma', 'Interview · Farah', 'Interview · Grace', 'Interview · Hugo', 'Support themes · Onboarding', 'Support themes · Billing', 'Support themes · Source connections', 'Activation funnel · October', 'Launch planning notes', 'Research synthesis']

function LocalObject({ children, variant = 'outline', density = 'default' }: { children: React.ReactNode; variant?: Card.Variant; density?: Card.Density }) {
  const [open, setOpen] = React.useState(false)
  return <Dialog.Root open={open} onOpenChange={setOpen}>
    <Card.Root render={<Dialog.Trigger />} variant={variant} density={density} className="card-demo-openable">
      {children}
    </Card.Root>
    <Dialog.Portal><Dialog.Backdrop /><Dialog.Viewport><Dialog.Popup>
      <Dialog.Header><Dialog.Title>Customer research</Dialog.Title><Dialog.Description>Sources for the October launch.</Dialog.Description></Dialog.Header>
      <Dialog.Core><ul>{sources.map((source) => <li key={source}>{source}</li>)}</ul></Dialog.Core>
      <Dialog.Footer><Dialog.Close render={<Button variant="outline" />}>Close</Dialog.Close></Dialog.Footer>
    </Dialog.Popup></Dialog.Viewport></Dialog.Portal>
  </Dialog.Root>
}

function NotebookCard({ variant = 'outline', density = 'default', thumbnail = false }: { variant?: Card.Variant; density?: Card.Density; thumbnail?: boolean }) {
  return <LocalObject variant={variant} density={density}><Card.Header className="card-demo-object-heading"><BookOpen className="card-demo-icon" aria-hidden="true" /><div className="card-demo-copy"><Card.Title>Customer research</Card.Title><Card.Description className={thumbnail ? "thumbnail-card-description" : undefined}>{thumbnail ? 'Interviews and launch notes.' : 'Interviews, support tickets, and notes for the October launch.'}</Card.Description></div></Card.Header><Card.Footer className="card-demo-object-meta"><span>{sources.length} sources</span>{thumbnail ? null : <span>Edited today</span>}</Card.Footer></LocalObject>
}

export default function CardPreview() { return <div className="web-demo"><div className="card-demo-width"><NotebookCard /></div></div> }
export function Thumbnail() { return <div className="web-demo thumbnail-card"><div className="card-demo-width card-demo-thumbnail"><NotebookCard thumbnail /></div></div> }

function EditorialCard() { const [open, setOpen] = React.useState(false); return <Dialog.Root open={open} onOpenChange={setOpen}><Card.Root render={<Dialog.Trigger />} className="card-demo-editorial card-demo-openable"><AspectRatio className="ui-radius-inset" ratio={16 / 9}><img src="/attachments/workspace.jpg" alt="" /></AspectRatio><Card.Header><span className="card-demo-eyebrow">Product</span><Card.Title>Designing calmer AI workspaces</Card.Title><Card.Description>A practical guide to turning scattered sources into a focused workflow.</Card.Description></Card.Header><Card.Footer><span className="card-demo-author"><Avatar name="Alex Morgan" kind="human" aria-hidden="true" /> <span>Alex Morgan<br />20 Oct 2026</span></span><span>5 min read</span></Card.Footer></Card.Root><Dialog.Portal><Dialog.Backdrop /><Dialog.Viewport><Dialog.Popup><Dialog.Header><Dialog.Title>Designing calmer AI workspaces</Dialog.Title><Dialog.Description>Alex Morgan · 20 Oct 2026 · 5 min read</Dialog.Description></Dialog.Header><Dialog.Core><p>Calmer AI workspaces keep the source material close to the work it informs. A notebook can bring interviews, support tickets, and launch notes into one place.</p><p>Start with the question the team needs to answer. Show which sources support each finding, then make the next review step clear. This keeps a useful result visible without asking people to rebuild context.</p><p>When the source list changes, revisit the conclusions that depend on it. A focused workspace makes that relationship easier to follow.</p></Dialog.Core><Dialog.Footer><Dialog.Close render={<Button variant="outline" />}>Close</Dialog.Close></Dialog.Footer></Dialog.Popup></Dialog.Viewport></Dialog.Portal></Dialog.Root> }
export function EditorialExample() { return <EditorialCard /> }

export function OutlineExample() { return <NotebookCard /> }
export function SubtleExample() { return <NotebookCard variant="subtle" /> }
export function GhostExample() { return <NotebookCard variant="ghost" /> }
export function CompactExample() { return <NotebookCard density="compact" /> }
export function MediaExample() { return <EditorialCard /> }
export function HorizontalExample() { return <Card.Root className="card-demo-horizontal"><AspectRatio className="ui-radius-inset" ratio={1}><img src="/attachments/workspace.jpg" alt="" /></AspectRatio><Card.Header><Card.Title>Customer research</Card.Title><Card.Description>Interviews, support tickets, and notes for the October launch.</Card.Description></Card.Header><Card.Footer>14 sources</Card.Footer></Card.Root> }
export function LinkExample() { return <Card.Root render={<a href="/components/card#examples" />} className="card-demo-link"><Card.Header><span className="card-demo-eyebrow">Components</span><Card.Title>Explore Card compositions</Card.Title><Card.Description>Saved work, reports, metrics, and editorial layouts.</Card.Description></Card.Header><Card.Footer>View examples</Card.Footer></Card.Root> }
export function OverflowExample() { return <Card.Root><Card.Header><Card.Title>Customer interview synthesis for the shared research workspace — October review</Card.Title></Card.Header><Card.Content>Customer needs, open questions, and evidence for the next planning decision.</Card.Content></Card.Root> }

export function ItemExample() { return <Item.Group aria-label="Research sources">{sources.map((source) => <Item.Root key={source}><Item.Content><Item.Title>{source}</Item.Title></Item.Content></Item.Root>)}</Item.Group> }
