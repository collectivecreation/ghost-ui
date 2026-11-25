import { AspectRatio, type AspectRatioFit } from '@/components/ui/aspect-ratio'
import { Tabs } from '@/components/ui/tabs'
import { stevePostcardFront } from './postcard-sample'

const fits = [
  ['cover', 'Cover'],
  ['contain', 'Contain'],
  ['fill', 'Fill'],
  ['none', 'None'],
  ['scale-down', 'Scale down'],
] as const satisfies readonly (readonly [AspectRatioFit, string])[]

function PhotoFrame({ ratio = 16 / 9, maxWidth = 400 }: {
  ratio?: number
  maxWidth?: number
}) {
  return (
    <div className="web-demo" style={{ width: '100%', maxWidth }}>
      <Tabs defaultValue="cover" size="sm" style={{ width: '100%' }}>
        <Tabs.List aria-label="Image fit">
          {fits.map(([fit, label]) => <Tabs.Tab key={fit} value={fit}>{label}</Tabs.Tab>)}
        </Tabs.List>
        {fits.map(([fit]) => (
          <Tabs.Panel key={fit} value={fit} render={<AspectRatio ratio={ratio} fit={fit} style={{ borderRadius: 12, background: 'var(--background-secondary)', padding: 2, marginBlockStart: 'var(--space-3)' }} />}>
            <img
              src={stevePostcardFront.imageSrc}
              alt="Fog drifting over forested hills"
            />
          </Tabs.Panel>
        ))}
      </Tabs>
    </div>
  )
}

export default function AspectRatioPreview() { return <PhotoFrame /> }
export function Thumbnail() { return <PhotoFrame maxWidth={280} /> }
export function RatioComparisonExample() {
  return <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 12, width: '100%' }}>
    {[['16:9', 16 / 9], ['4:3', 4 / 3], ['1:1', 1], ['9:16', 9 / 16]].map(([label, ratio]) => (
      <div key={label} style={{ display: 'grid', gap: 6, minWidth: 0 }}>
        <AspectRatio ratio={Number(ratio)} style={{ borderRadius: 8, background: 'var(--background-secondary)' }}><img src={stevePostcardFront.imageSrc} alt="Fog drifting over forested hills" /></AspectRatio>
        <span>{label}</span>
      </div>
    ))}
  </div>
}
export function MediaFitExample() { return <PhotoFrame /> }
export function ResponsiveContainerExample() {
  return <div style={{ width: '100%', maxWidth: 560, marginInline: 'auto' }}><AspectRatio ratio={16 / 9} style={{ borderRadius: 12 }}><img src={stevePostcardFront.imageSrc} alt="Fog drifting over forested hills" /></AspectRatio></div>
}
