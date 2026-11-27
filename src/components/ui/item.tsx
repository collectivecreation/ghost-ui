import "./foundation.css";
import * as React from 'react'
import { useRender } from '@base-ui/react/use-render'
import './item.css'

export type ItemVariant = 'ghost' | 'outline' | 'subtle'
export type ItemSize = 'sm' | 'default'
export type ItemOrientation = 'horizontal' | 'vertical'
export type ItemAlign = 'center' | 'start'
export type ItemMediaVariant = 'icon' | 'avatar' | 'image'
export type ItemRootProps = useRender.ComponentProps<'div'> & {
  variant?: ItemVariant
  size?: ItemSize
  orientation?: ItemOrientation
  align?: ItemAlign
}
export type ItemHeaderProps = React.ComponentPropsWithoutRef<'div'> & { cover?: 'top' | 'leading' }
export type ItemMediaProps = React.ComponentPropsWithoutRef<'div'> & { variant?: ItemMediaVariant }

const cx = (base: string, extra?: string) => `${base}${extra ? ` ${extra}` : ''}`
function Root({ render, ref, className, variant = 'ghost', size = 'default', orientation = 'horizontal', align = 'center', ...props }: ItemRootProps) {
  return useRender({ defaultTagName: 'div', render, ref, props: { ...props, 'data-variant': variant, 'data-size': size, 'data-orientation': orientation, 'data-align': align, className: cx('ui-item', className) } })
}
function part<Tag extends keyof HTMLElementTagNameMap>(name: string, tag: Tag) {
  return React.forwardRef<React.ComponentRef<Tag>, React.ComponentPropsWithoutRef<Tag>>(function ItemPart({ className, ...props }, ref) {
    return React.createElement(tag as React.ElementType, { ...props, ref, className: cx(`ui-item__${name}`, className) })
  })
}
const Header = React.forwardRef<HTMLDivElement, ItemHeaderProps>(function Header({ className, cover, ...props }, ref) {
  return <div {...props} ref={ref} data-cover={cover} className={cx('ui-item__header', className)} />
})
const Media = React.forwardRef<HTMLDivElement, ItemMediaProps>(function Media({ className, variant = 'icon', ...props }, ref) {
  return <div {...props} ref={ref} data-variant={variant} className={cx('ui-item__media', className)} />
})
const Description = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<'div'>>(function Description({ className, ...props }, ref) {
  return <div {...props} ref={ref} className={cx('ui-item__description ui-hint', className)} />
})

export const Item = {
  Root,
  Header,
  Media,
  Content: part('content', 'div'),
  Title: part('title', 'div'),
  Description,
  Actions: part('actions', 'div'),
  Footer: part('footer', 'div'),
  Group: part('group', 'div'),
  Separator: part('separator', 'div'),
}
export namespace Item {
  export type Variant = ItemVariant
  export type Size = ItemSize
  export type Orientation = ItemOrientation
  export type Align = ItemAlign
  export type MediaVariant = ItemMediaVariant
  export type RootProps = ItemRootProps
  export type HeaderProps = ItemHeaderProps
  export type MediaProps = ItemMediaProps
}
export default Item
