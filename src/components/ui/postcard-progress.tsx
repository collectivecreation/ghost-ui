import { Postcard, type PostcardProps } from './postcard'

export type ProgressPostcardProps = Omit<PostcardProps, 'variant' | 'showSwitcher'>

/** A surfaced postcard whose background fills as the next face approaches. */
export function ProgressPostcard(props: ProgressPostcardProps) {
  return <Postcard {...props} variant="subtle" progress="background" autoplay={props.autoplay ?? true} showSwitcher={false} />
}
