import { VoiceoverExample } from './layer-card-examples'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { LayerCard } from '@/components/ui/layer-card'
import '../component-thumbnails.css'
export default function LayerCardDemo() { return <div className="web-demo"><VoiceoverExample /></div> }
export function Thumbnail() { return <div className="web-demo thumbnail-layer-card"><Dialog.Root><LayerCard variant="basic" secondaryPlacement="bottom" aria-label="Research brief"><LayerCard.Primary density="compact"><div><h3 style={{ margin: 0, fontWeight: 400 }}>Research brief</h3><p className="thumbnail-layer-card-summary">Three ideas for a simpler first run.</p></div></LayerCard.Primary><LayerCard.Secondary><span>8 sources</span><Dialog.Trigger render={<Button variant="ghost" />}>Open brief</Dialog.Trigger></LayerCard.Secondary></LayerCard><Dialog.Portal><Dialog.Backdrop /><Dialog.Viewport><Dialog.Popup><Dialog.Header><Dialog.Title>Research brief</Dialog.Title><Dialog.Description>8 sources · October launch</Dialog.Description></Dialog.Header><Dialog.Core><p>Let people explore with sample data, then connect sources when they are ready.</p></Dialog.Core><Dialog.Footer><Dialog.Close render={<Button variant="outline" />}>Close</Dialog.Close></Dialog.Footer></Dialog.Popup></Dialog.Viewport></Dialog.Portal></Dialog.Root></div> }
