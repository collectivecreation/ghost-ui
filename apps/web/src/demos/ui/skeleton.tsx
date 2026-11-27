import * as React from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'

function AnswerLine({ loading, children }: { loading: boolean; children: React.ReactNode }) {
  return <div style={{ position: 'relative', width: 'fit-content', maxWidth: '100%' }}>
    <span aria-hidden={loading || undefined} style={{ visibility: loading ? 'hidden' : undefined }}>{children}</span>
    {loading && <Skeleton style={{ position: 'absolute', insetInline: 0, top: '50%', transform: 'translateY(-50%)' }} />}
  </div>
}

function AnswerContent({ loading = false }: { loading?: boolean }) {
  return <div style={{ display: 'grid', gap: 8, lineHeight: '22px' }}>
    <AnswerLine loading={loading}>Research assistant</AnswerLine>
    <div style={{ color: 'var(--muted-foreground)' }}>
      <AnswerLine loading={loading}>Less setup and visible sources.</AnswerLine>
      <AnswerLine loading={loading}>A clear review step before launch.</AnswerLine>
    </div>
  </div>
}

function AnswerPreview() {
  const [loading, setLoading] = React.useState(true);
  return <section aria-busy={loading} aria-label="Research answer" style={{ width: 'min(100%, 360px)', display: 'grid', gap: 16 }}>
    <AnswerContent loading={loading} />
    <span role="status" className="ui-sr-only">{loading ? 'Preparing the answer' : 'Answer ready'}</span>
    <Button size="sm" variant="subtle" style={{ minWidth: 100 }} onClick={() => setLoading((value) => !value)}>{loading ? 'Show answer' : 'Load again'}</Button>
  </section>
}
export default function SkeletonPreview() { return <div className="web-demo" style={{ width: '100%', alignItems: 'center' }}><AnswerPreview /></div> }
export function Thumbnail() { return <SkeletonPreview /> }
export function TextExample() { return <div style={{ display: 'grid', gap: 12, width: 'min(100%, 320px)' }}><Skeleton style={{ width: '96%' }} /><Skeleton style={{ width: '100%' }} /><Skeleton style={{ width: '74%' }} /></div> }
export function CircleExample() { return <Skeleton variant="circle" /> }
export function RectangleExample() { return <Skeleton variant="rectangle" style={{ width: 'min(100%, 280px)' }} /> }
export function NoAnimationExample() { return <Skeleton animation="none" style={{ width: 'min(100%, 240px)' }} /> }
export function LoadedExample() { return <div style={{ width: 'min(100%, 360px)' }}><AnswerContent /></div> }
export function AvatarAndAnswerExample() { return <div style={{ display: 'grid', gap: 12, width: 'min(100%, 320px)' }}><div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Skeleton variant="circle" /><Skeleton style={{ width: 112 }} /></div><TextExample /></div> }

export function CardExample() { return <Card.Root style={{width:"min(100%, 360px)"}}><Skeleton variant="rectangle" /><Skeleton style={{width:"65%"}} /><TextExample /></Card.Root> }
export function ListExample() { return <div style={{display:"grid",gap:16,width:"min(100%, 360px)"}}>{[0,1,2].map(i=><div key={i} style={{display:"flex",gap:12,alignItems:"center"}}><Skeleton variant="circle" style={{width:36,height:36}} /><div style={{display:"grid",gap:10,flex:1}}><Skeleton style={{width:"80%"}} /><Skeleton style={{width:"55%",height:10}} /></div></div>)}</div> }

export function ShapeComparisonExample() {
  return <div style={{ display: 'grid', gap: 16, width: 'min(100%, 320px)' }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}><Skeleton variant="circle" /><Skeleton style={{ width: 160 }} /></div>
    <Skeleton style={{ width: '90%' }} />
    <Skeleton variant="rectangle" style={{ width: '100%', height: 120 }} />
  </div>
}

export function MotionExample() {
  return <div style={{ display: 'grid', gap: 12, width: 'min(100%, 280px)' }}>
    <Skeleton animation="pulse" style={{ width: '100%' }} />
    <Skeleton animation="none" style={{ width: '100%' }} />
  </div>
}

export function CardAndListRecipesExample() {
  return <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 24, width: '100%' }}>
    <CardExample />
    <ListExample />
  </div>
}

export function FoundationsExample() {
  return <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 24, width: '100%' }}>
    <div style={{ display: 'grid', gap: 8 }}>
      <span style={{ fontSize: 13, color: 'var(--muted-foreground)' }}>Table</span>
      <div style={{ height: 176, width: '100%' }}>
        <Skeleton.Grid rows={4} columns={3} cell="line" header frame />
      </div>
    </div>
    <div style={{ display: 'grid', gap: 8 }}>
      <span style={{ fontSize: 13, color: 'var(--muted-foreground)' }}>Date matrix</span>
      <div style={{ height: 176, width: '100%' }}>
        <Skeleton.Grid rows={6} columns={7} cell="pill" header />
      </div>
    </div>
    <div style={{ display: 'grid', gap: 8 }}>
      <span style={{ fontSize: 13, color: 'var(--muted-foreground)' }}>Verification code</span>
      <div style={{ display: 'flex', gap: 8 }}>
        {[0, 1, 2, 3, 4, 5].map((index) => <Skeleton key={index} variant="square" style={{ width: 32 }} />)}
      </div>
    </div>
  </div>
}

export function LinesAndTipsExample() {
  return <div style={{ display: 'grid', gap: 32, width: 'min(100%, 420px)' }}>
    <div style={{ display: 'grid', gap: 8 }}>
      <span style={{ fontSize: 13, color: 'var(--muted-foreground)' }}>Line with end arrow</span>
      <Skeleton arrow="end" style={{ width: '100%' }} />
    </div>
    <div style={{ display: 'grid', gap: 8 }}>
      <span style={{ fontSize: 13, color: 'var(--muted-foreground)' }}>Tips</span>
      <div style={{ display: 'flex', alignItems: 'center', gap: 40, padding: 16 }}>
        <Skeleton.Tip shape="tooltip" placement="top" />
        <Skeleton.Tip shape="popover" placement="right" />
        <Skeleton.Tip shape="badge" placement="bottom" />
      </div>
    </div>
  </div>
}

const WAVE_HEIGHTS = [30, 48, 62, 40, 74, 90, 56, 38, 66, 82, 46, 58, 94, 70, 44, 60, 78, 52, 36, 68, 86, 50, 42, 64] as const;
const ORB_HEIGHTS = [20, 16, 24, 14, 26, 18, 22, 12, 25, 15, 21, 17, 28, 13, 23, 18, 19] as const;

export function AudioShapesExample() {
  return <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 32, width: '100%' }}>
    <div style={{ display: 'grid', gap: 8 }}>
      <span style={{ fontSize: 13, color: 'var(--muted-foreground)' }}>Waveform</span>
      <div style={{ height: 96, width: '100%' }}>
        <Skeleton.Bars shape="row" count={24} heights={WAVE_HEIGHTS} />
      </div>
    </div>
    <div style={{ display: 'grid', gap: 8, justifyItems: 'center' }}>
      <span style={{ fontSize: 13, color: 'var(--muted-foreground)' }}>Voice orb</span>
      <div style={{ width: 120, height: 120 }}>
        <Skeleton.Bars shape="circle" count={17} heights={ORB_HEIGHTS} />
      </div>
    </div>
  </div>
}
