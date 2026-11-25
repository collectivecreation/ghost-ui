import { Postcard, type PostcardProps } from './postcard'

export type PostcardOnlyProps = Omit<PostcardProps, 'showSwitcher' | 'autoplay'>

/** A two-sided postcard without the segmented face control. */
export function PostcardOnly(props: PostcardOnlyProps) {
  return <Postcard {...props} showSwitcher={false} autoplay={false} />
}
