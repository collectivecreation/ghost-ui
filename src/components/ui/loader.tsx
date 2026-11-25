import "./foundation.css";
import * as React from 'react'
import './loader.css'

export type LoaderType = 'spinner' | 'petals' | 'dots' | 'flower' | 'orbit' | 'bars'
export type LoaderProps = Omit<React.ComponentPropsWithRef<'svg'>, 'role' | 'aria-label' | 'type'> & {
  type?: LoaderType
  size?: 'sm' | 'default' | 'lg' | number
  label?: string
}

const sizeValue = (size: LoaderProps['size']) => typeof size === 'number' && Number.isFinite(size) && size > 0 ? size : size === 'sm' ? 16 : size === 'lg' ? 24 : 20
const segmentCount = { petals: 8, dots: 8, flower: 6, orbit: 8, bars: 12 }

function geometry(type: Exclude<LoaderType, 'spinner'>) {
  switch (type) {
    case 'petals': return <ellipse cx="12" cy="4" rx="2" ry="3" />
    case 'dots': return <circle cx="12" cy="3.8" r="1.8" />
    case 'flower': return <path d="M12 1C8 1 9 7 12 9C15 7 16 1 12 1Z" />
    case 'orbit': return <ellipse cx="12" cy="4" rx="3" ry="1.8" />
    case 'bars': return <rect x="11" y="1" width="2" height="6" rx="1" />
  }
}

export const Loader = React.forwardRef<SVGSVGElement, LoaderProps>(function Loader({ type = 'spinner', size = 'default', label, className, children, ...props }, ref) {
  const px = sizeValue(size)
  const accessibleLabel = label?.trim()
  const count = type === 'spinner' ? 0 : segmentCount[type]
  return <svg ref={ref} className={`ui-loader${className ? ` ${className}` : ''}`} width={px} height={px} viewBox="0 0 24 24" fill="none" {...props} data-type={type} role={accessibleLabel ? 'status' : undefined} aria-label={accessibleLabel || undefined} aria-hidden={accessibleLabel ? undefined : true} focusable="false">
    {type === 'spinner' ? <g className="ui-loader__spinner">{children ?? <><circle className="ui-loader__track" cx="12" cy="12" r="9" /><path className="ui-loader__arc" d="M12 3a9 9 0 0 1 9 9" /></>}</g> : children ?? Array.from({ length: count }, (_, index) => <g key={index} className="ui-loader__segment" transform={`rotate(${index * 360 / count} 12 12)`} style={{ animationDelay: `${index / count - 1}s` }}>{geometry(type)}</g>)}
  </svg>
})
export default Loader

export interface TypingDotsProps extends React.HTMLAttributes<HTMLSpanElement> {}

/** Three bouncing dots; a typing indicator for message bubbles. */
export const TypingDots = React.forwardRef<HTMLSpanElement, TypingDotsProps>(function TypingDots({ className, children, ...props }, ref) {
  return <span {...props} ref={ref} aria-hidden="true" className={`ui-typing-dots${className ? ` ${className}` : ''}`}>{children ?? [<span key={0} />, <span key={1} />, <span key={2} />]}</span>;
})

export interface EllipsisProps extends React.HTMLAttributes<HTMLSpanElement> {}

/** Three revealing periods; a thinking state for pending text. */
export const Ellipsis = React.forwardRef<HTMLSpanElement, EllipsisProps>(function Ellipsis({ className, children, ...props }, ref) {
  return <span {...props} ref={ref} aria-hidden="true" className={`ui-ellipsis${className ? ` ${className}` : ''}`}>{children ?? [<span key={0}>.</span>, <span key={1}>.</span>, <span key={2}>.</span>]}</span>;
})
