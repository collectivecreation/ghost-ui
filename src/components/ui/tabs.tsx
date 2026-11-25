import "./foundation.css";
import * as React from 'react'
import { Tabs as TabsPrimitive } from '@base-ui/react/tabs'
import { cn } from '@/lib/utils'
import { SharedBackground } from './shared-background'
import './tabs.css'

export type TabsVariant = 'segmented' | 'line' | 'ghost'
export type TabsSize = 'base' | 'sm'
export type TabsWidth = 'content' | 'full'
export type TabsItemWidth = 'content' | 'equal'
const TabsAppearanceContext = React.createContext<{ orientation: 'horizontal' | 'vertical'; variant: TabsVariant }>({ orientation: 'horizontal', variant: 'segmented' })

export interface TabsRootProps extends Omit<React.ComponentProps<typeof TabsPrimitive.Root>, 'className' | 'children'> {
  variant?: TabsVariant
  size?: TabsSize
  /** Width of the group, independent of item widths. */
  width?: TabsWidth
  className?: string
  children?: React.ReactNode
}

function TabsRoot({ variant = 'segmented', size = 'base', width = 'content', orientation = 'horizontal', className, ...props }: TabsRootProps) {
  return <TabsAppearanceContext.Provider value={{ orientation, variant }}><TabsPrimitive.Root data-slot="tabs" data-variant={variant} data-size={size} data-width={width} orientation={orientation} className={cn('ui-tabs', className)} {...props} /></TabsAppearanceContext.Provider>
}

export interface TabsListProps extends React.ComponentProps<typeof TabsPrimitive.List> {
  /** Horizontal items hug content by default; vertical items always share a width. */
  itemWidth?: TabsItemWidth
}

const TabsList = React.forwardRef<HTMLDivElement, TabsListProps>(function TabsList({ className, render, itemWidth = 'content', activateOnFocus = false, ...props }, ref) {
  const { orientation, variant } = React.useContext(TabsAppearanceContext)
  return <TabsPrimitive.List ref={ref} data-slot="tabs-list" data-item-width={itemWidth} className={cn('ui-tabs-list', className)} activateOnFocus={activateOnFocus} render={render ?? <SharedBackground targetSelector='[data-slot="tabs-tab"]' orientation={orientation} presentation={variant === 'line' ? 'line-combined' : 'surface'} surface={variant === 'segmented' ? 'card' : 'secondary-hover'} inset={0} />} {...props} />
})

export interface TabsTabProps extends React.ComponentProps<typeof TabsPrimitive.Tab> {
  /** Elapsed percentage painted on the active tab's own background. The caller owns timing. */
  progress?: number
}

const TabsTab = React.forwardRef<HTMLElement, TabsTabProps>(function TabsTab({ className, progress, style, ...props }, ref) {
  const percent = typeof progress === 'number' && Number.isFinite(progress) ? Math.min(100, Math.max(0, progress)) : undefined
  const progressStyle = { '--tabs-progress': percent } as React.CSSProperties
  const tabStyle = percent === undefined ? style : typeof style === 'function' ? (state: TabsPrimitive.Tab.State) => ({ ...style(state), ...progressStyle }) : { ...style, ...progressStyle }
  return <TabsPrimitive.Tab ref={ref} data-slot="tabs-tab" data-progress={percent === undefined ? undefined : ''} className={cn('ui-tabs-tab', className)} style={tabStyle} {...props} />
})

const TabsPanel = React.forwardRef<HTMLDivElement, React.ComponentProps<typeof TabsPrimitive.Panel>>(function TabsPanel({ className, tabIndex = -1, ...props }, ref) {
  return <TabsPrimitive.Panel ref={ref} tabIndex={tabIndex} data-slot="tabs-panel" className={cn('ui-tabs-panel', className)} {...props} />
})

const TabsIndicator = React.forwardRef<HTMLSpanElement, React.ComponentProps<typeof TabsPrimitive.Indicator>>(function TabsIndicator({ className, ...props }, ref) {
  return <TabsPrimitive.Indicator ref={ref} data-slot="tabs-indicator" className={cn('ui-tabs-indicator', className)} {...props} />
})

export const Tabs = Object.assign(TabsRoot, {
  Root: TabsRoot,
  List: TabsList,
  Tab: TabsTab,
  Panel: TabsPanel,
  Indicator: TabsIndicator,
})

export { TabsList, TabsTab, TabsPanel, TabsIndicator }
