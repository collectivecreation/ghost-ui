import "./foundation.css";
import * as React from 'react'
import { useRender } from '@base-ui/react/use-render'
import './layer-card.css'

export type LayerCardVariant = 'basic' | 'compact'

export interface LayerCardProps extends Omit<React.ComponentPropsWithRef<'section'>, 'title' | 'children'> {
  title?: string
  description?: string
  footer?: React.ReactNode
  variant?: LayerCardVariant
  secondaryPlacement?: 'top' | 'bottom' | 'left' | 'right'
  primarySurface?: 'card' | 'secondary'
  /** Omit the secondary region while retaining the primary surface. */
  secondaryVisible?: boolean
  children: React.ReactNode
}

type LayerCardPart = 'primary' | 'secondary'
const partMarker = Symbol.for('ghost-ui.layer-card.part')

function collectCompoundParts(children: React.ReactNode, prefix = ''): React.ReactNode[] {
  return React.Children.toArray(children).flatMap((child) => {
    if (React.isValidElement(child) && child.type === React.Fragment) {
      return collectCompoundParts((child as React.ReactElement<{ children?: React.ReactNode }>).props.children, `${prefix}${child.key}/`)
    }
    return [React.isValidElement(child) ? React.cloneElement(child, { key: `${prefix}${child.key}` }) : child]
  })
}

function partOf(child: React.ReactNode): LayerCardPart | undefined {
  if (!React.isValidElement(child)) return undefined
  if (child.type === LayerCard.Primary) return 'primary'
  if (child.type === LayerCard.Secondary) return 'secondary'
  // Preserve slot identity across module copies and React refresh wrappers.
  const tagged = (child.type as unknown as Record<symbol, unknown>)[partMarker]
  return tagged === 'primary' || tagged === 'secondary' ? tagged : undefined
}

/** A card whose content sits on a quiet, inset surface. */
export function LayerCard({
  title,
  description,
  children,
  footer,
  variant = 'basic',
  secondaryPlacement = 'top',
  primarySurface = 'card',
  secondaryVisible = true,
  className,
  ...props
}: LayerCardProps) {
  const allChildren = collectCompoundParts(children)
  const hasCompoundParts = allChildren.some((child) => partOf(child) !== undefined)
  const regions = hasCompoundParts ? allChildren : collectCompoundParts([
    title || description ? <LayerCard.Secondary key="heading"><header>
      {title ? <div className="ui-layer-heading"><span>{title}</span></div> : null}
      {description ? <p className="ui-layer-description">{description}</p> : null}
    </header></LayerCard.Secondary> : null,
    <LayerCard.Primary key="primary">{children}</LayerCard.Primary>,
    footer != null ? <LayerCard.Secondary key="footer"><footer>{footer}</footer></LayerCard.Secondary> : null,
  ])
  const visibleRegions = regions.filter(child => secondaryVisible || partOf(child) !== 'secondary')
  const secondary = visibleRegions.filter(child => partOf(child) === 'secondary')
  const primary = visibleRegions.filter(child => partOf(child) !== 'secondary')
  const secondaryFirst = secondaryPlacement === 'top' || secondaryPlacement === 'left'
  const orderedChildren = secondaryFirst ? [...secondary, ...primary] : [...primary, ...secondary]
  const hasSecondary = secondary.length > 0

  return (
    <section
      data-ui-layer-card
      data-variant={variant}
      data-secondary-placement={secondaryPlacement}
      data-primary-surface={primarySurface}
      data-has-secondary={String(hasSecondary)}
      aria-label={title}
      className={`ui-layer-card ui-layer-card--layered ui-radius-container${variant === 'compact' ? ' ui-layer-card--compact' : ''}${className ? ` ${className}` : ''}`}
      {...props}
    >
      {orderedChildren}
    </section>
  )
}

export namespace LayerCard {
  export function Secondary({ children, className, ...props }: React.ComponentProps<'div'>) {
    return <div className={`ui-layer-card__secondary${className ? ` ${className}` : ''}`} {...props}>{children}</div>
  }

  export function Primary({ render, ref, className, density = 'default', ...props }: useRender.ComponentProps<'div'> & { density?: 'default' | 'compact' }) {
    return useRender({ defaultTagName: 'div', render, ref, props: { ...props, 'data-density': density, className: `ui-layer-card__primary${className ? ` ${className}` : ''}` } })
  }
}

Object.assign(LayerCard.Primary, {[partMarker]: 'primary'})
Object.assign(LayerCard.Secondary, {[partMarker]: 'secondary'})
