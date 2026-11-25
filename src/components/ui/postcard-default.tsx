import { Postcard, type PostcardProps } from './postcard'

export type DefaultPostcardProps = Omit<PostcardProps, 'variant' | 'autoplay'>

/** A surfaced postcard whose paper is visible before hover. */
export function DefaultPostcard(props: DefaultPostcardProps) {
  return <Postcard {...props} variant="subtle" autoplay={false} />
}
