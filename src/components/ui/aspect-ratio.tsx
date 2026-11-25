import "./foundation.css";
import * as React from 'react'
import './aspect-ratio.css'

export type AspectRatioFit = 'cover' | 'contain' | 'fill' | 'none' | 'scale-down'

export type AspectRatioProps = React.ComponentPropsWithoutRef<'div'> & {
  ratio?: number
  /** Native object-fit for direct image, video and canvas children. @default 'cover' */
  fit?: AspectRatioFit
}
export const AspectRatio = React.forwardRef<HTMLDivElement, AspectRatioProps>(function AspectRatio({ ratio = 16 / 9, fit = 'cover', className, style, ...props }, ref) {
  const safeRatio = Number.isFinite(ratio) && ratio > 0 ? ratio : 16 / 9
  return <div {...props} ref={ref} data-fit={fit} style={{aspectRatio:String(safeRatio),...style}} className={`ui-aspect-ratio${className ? ' ' + className : ''}`} />
})
export default AspectRatio
