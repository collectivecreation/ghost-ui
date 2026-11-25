export interface CalendarEvent {
  id: string
  title: string
  subtitle?: string
  startDate: string // Format: YYYY-MM
  endDate?: string // Format: YYYY-MM or undefined for ongoing
  description?: string
  color?: string
  variant?: 'default' | 'compact' | 'milestone' | 'break'
  icon?: string
}

export interface CalendarProps {
  events: CalendarEvent[]
  className?: string
  onEventClick?: (event: CalendarEvent) => void
}

export interface TimelineBounds {
  years: number[]
  ceilingYear: number
  timelineStart: Date
  timelineEnd: Date
}

export type CardVariant = 'default' | 'compact' | 'milestone' | 'break'

export interface ProcessedCard {
  event: CalendarEvent
  topPx: number
  heightPx: number
  column: number
  cardVariant: CardVariant
}

export interface ProcessedColumn {
  index: number
  isDefault: boolean
  cards: ProcessedCard[]
}

export interface ProcessedGroup {
  id: string
  topPx: number
  heightPx: number
  columns: ProcessedColumn[]
  overflowCount: number
  overflowEvents: CalendarEvent[]
}
