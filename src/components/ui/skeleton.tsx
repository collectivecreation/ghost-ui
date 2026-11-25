import "./foundation.css";
import * as React from 'react'
import './skeleton.css'

export type SkeletonProps = React.ComponentPropsWithoutRef<'div'> & { variant?: 'text' | 'circle' | 'rectangle'; animation?: 'pulse' | 'none' }
export const Skeleton = React.forwardRef<HTMLDivElement, SkeletonProps>(function Skeleton({ variant = 'text', animation = 'pulse', className, ...props }, ref) {
  return <div {...props} ref={ref} aria-hidden="true" data-variant={variant} data-animation={animation} className={`ui-skeleton${className ? ' ' + className : ''}`} />
})
export default Skeleton
