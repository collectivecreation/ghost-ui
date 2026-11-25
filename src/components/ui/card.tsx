import "./foundation.css";
import * as React from 'react'
import { useRender } from '@base-ui/react/use-render'
import './card.css'

export type CardVariant = 'outline' | 'subtle' | 'ghost'
export type CardDensity = 'default' | 'compact'
export type CardRootProps = useRender.ComponentProps<'div'> & { variant?: CardVariant; density?: CardDensity }
const cx = (base: string, extra?: string) => `${base}${extra ? ` ${extra}` : ''}`

function Root({ render, ref, className, variant, density = 'default', ...props }: CardRootProps) {
  return useRender({ defaultTagName: 'div', render, ref, props: { ...props, 'data-variant': variant ?? 'outline', 'data-contextual-surface': variant === undefined ? '' : undefined, 'data-density': density, className: cx('ui-card ui-radius-container', className) } })
}
function part<Tag extends keyof HTMLElementTagNameMap>(name: string, tag: Tag) {
  return React.forwardRef<React.ComponentRef<Tag>, React.ComponentPropsWithoutRef<Tag>>(function CardPart({ className, ...props }, ref) {
    return React.createElement(tag as React.ElementType, { ...props, ref, className: cx(`ui-card__${name}`, className) })
  })
}
function Title({ render, ref, className, ...props }: useRender.ComponentProps<'h2'>) {
  return useRender({ defaultTagName: 'h2', render, ref, props: { ...props, className: cx('ui-card__title', className) } })
}
export const Card = { Root, Header: part('header', 'div'), Title, Description: part('description', 'p'), Content: part('content', 'div'), Footer: part('footer', 'div'), Action: part('action', 'div') }
export namespace Card { export type Variant = CardVariant; export type Density = CardDensity; export type RootProps = CardRootProps }
export default Card
