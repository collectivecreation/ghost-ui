import { forwardRef } from 'react'
import { COLUMN_GAP_PX } from './calendar.constants'
import type { CalendarEvent, ProcessedCard, ProcessedColumn, ProcessedGroup } from './calendar.types'
import { cn } from '@/lib/utils'

interface GroupRendererProps {
  group: ProcessedGroup
  onEventClick?: (event: CalendarEvent) => void
}

export function GroupRenderer({ group, onEventClick }: GroupRendererProps) {
  const { topPx, heightPx, columns, overflowCount } = group

  if (columns.length === 1 && overflowCount === 0) {
    return (
      <>
        {columns[0].cards.map((card) => (
          <SingleCard
            key={card.event.id}
            card={card}
            isFullWidth={columns[0].isDefault}
            onClick={onEventClick ? () => onEventClick(card.event) : undefined}
          />
        ))}
      </>
    )
  }

  const MAX_OVERLAP_COLUMNS = 3
  const visibleColumns = columns.slice(0, MAX_OVERLAP_COLUMNS)
  const isOverflow = overflowCount > 0

  const gridCols = [
    ...visibleColumns.map((col) => (col.isDefault ? '1fr' : 'auto')),
    ...(isOverflow ? ['auto'] : []),
  ].join(' ')

  return (
    <div
      className="absolute left-0 right-0 grid"
      style={{
        top: topPx,
        height: heightPx,
        gridTemplateColumns: gridCols,
        gap: COLUMN_GAP_PX,
      }}
    >
      {visibleColumns.map((column) => (
        <GridColumn
          key={column.index}
          column={column}
          groupTopPx={topPx}
          onEventClick={onEventClick}
        />
      ))}
      {isOverflow && (
        <div className="flex items-start justify-center min-w-0">
          <span className="rounded-sm border border-border bg-card px-1 py-0.5 text-[8px] leading-tight text-muted-foreground whitespace-nowrap">
            +{overflowCount} more
          </span>
        </div>
      )}
    </div>
  )
}

interface GridColumnProps {
  column: ProcessedColumn
  groupTopPx: number
  onEventClick?: (event: CalendarEvent) => void
}

function GridColumn({ column, groupTopPx, onEventClick }: GridColumnProps) {
  const { isDefault, cards } = column

  if (isDefault) {
    return (
      <div className="relative min-w-0">
        {cards.map((card) => (
          <CardWrapper
            key={card.event.id}
            card={card}
            relativeTop={card.topPx - groupTopPx}
            isFullWidth
            onClick={onEventClick ? () => onEventClick(card.event) : undefined}
          />
        ))}
      </div>
    )
  }

  const sizerCard = cards[0]

  return (
    <div className="relative">
      <div className="h-0 overflow-visible" aria-hidden="true">
        <div className="opacity-0 pointer-events-none">
          {sizerCard.cardVariant === 'milestone' ? (
            <MilestoneEntry event={sizerCard.event} />
          ) : (
            <EventEntryCard event={sizerCard.event} isCompact />
          )}
        </div>
      </div>
      {cards.map((card) => (
        <CardWrapper
          key={card.event.id}
          card={card}
          relativeTop={card.topPx - groupTopPx}
          isFullWidth={false}
          onClick={onEventClick ? () => onEventClick(card.event) : undefined}
        />
      ))}
    </div>
  )
}

interface CardWrapperProps {
  card: ProcessedCard
  relativeTop: number
  isFullWidth: boolean
  onClick?: () => void
}

function CardWrapper({ card, relativeTop, isFullWidth, onClick }: CardWrapperProps) {
  const { event, heightPx, cardVariant } = card
  const isCompact = getDurationMonths(event) <= 6

  if (cardVariant === 'milestone') {
    return (
      <div className="absolute left-0" style={{ top: relativeTop }} onClick={onClick}>
        <MilestoneEntry event={event} />
      </div>
    )
  }

  return (
    <div
      className={cn('absolute left-0', isFullWidth && 'right-0')}
      style={{ top: relativeTop, height: heightPx }}
      onClick={onClick}
    >
      <EventEntryCard
        event={event}
        isCompact={isCompact}
        className={cn('h-full', isFullWidth && 'w-full')}
      />
    </div>
  )
}

interface SingleCardProps {
  card: ProcessedCard
  isFullWidth: boolean
  onClick?: () => void
}

function SingleCard({ card, isFullWidth, onClick }: SingleCardProps) {
  const { event, topPx, heightPx, cardVariant } = card
  const isCompact = getDurationMonths(event) <= 6

  if (cardVariant === 'milestone') {
    return (
      <div className="absolute" style={{ top: topPx, left: 0 }} onClick={onClick}>
        <MilestoneEntry event={event} />
      </div>
    )
  }

  return (
    <div
      className="absolute"
      style={{
        top: topPx,
        height: heightPx,
        left: 0,
        right: isFullWidth ? 0 : undefined,
      }}
      onClick={onClick}
    >
      <EventEntryCard
        event={event}
        isCompact={isCompact}
        className={cn('h-full', isFullWidth && 'w-full')}
      />
    </div>
  )
}

function getDurationMonths(event: CalendarEvent): number {
  const [startYear, startMonth] = event.startDate.split('-').map(Number)
  const end = event.endDate ? event.endDate.split('-').map(Number) : [new Date().getFullYear(), new Date().getMonth() + 1]
  return (end[0] - startYear) * 12 + (end[1] - startMonth)
}

function formatDate(dateStr: string): string {
  const [year, month] = dateStr.split('-').map(Number)
  return new Date(year, month - 1)
    .toLocaleDateString('en-US', { month: 'short', year: '2-digit' })
    .toUpperCase()
}

interface EventEntryCardProps {
  event: CalendarEvent
  isCompact?: boolean
  onClick?: () => void
  className?: string
}

const EventEntryCard = forwardRef<HTMLDivElement, EventEntryCardProps>(
  function EventEntryCard({ event, isCompact = false, onClick, className }, ref) {
    const dateDisplay = formatDate(event.startDate)
    const colorClasses = event.color ? event.color.split(' ') : []
    const bgClass = colorClasses.find((c) => c.startsWith('bg-')) ?? 'bg-card'
    const borderClass = colorClasses.find((c) => c.startsWith('border-')) ?? 'border-border'
    const hoverClass = 'hover:bg-muted'

    if (event.variant === 'break') {
      return (
        <div
          ref={ref}
          className={cn(
            'flex items-center gap-1.5 h-full px-2 py-1.5 rounded-sm border overflow-hidden',
            'bg-card',
            'border-border',
            'hover:bg-muted',
            'transition-colors',
            onClick ? 'cursor-pointer' : 'cursor-default',
            className,
            'calendar-break-stripe',
          )}
          onClick={onClick}
        >
          <div className="rounded-full shrink-0 bg-[var(--ui-color-warning-strong)]" style={{ width: '4px', height: '4px' }} />
          <span className="inline-flex items-center gap-x-1 truncate min-w-0" style={{ writingMode: 'horizontal-tb' }}>
            <span className="text-[10px] leading-tight font-normal text-muted-foreground truncate">
              {event.title}
              {event.subtitle && ` @ ${event.subtitle}`}
            </span>
          </span>
          <span className="text-[8px] leading-tight text-muted-foreground shrink-0 ml-auto" style={{ writingMode: 'horizontal-tb' }}>{dateDisplay}</span>
        </div>
      )
    }

    if (event.variant === 'compact') {
      return (
        <div
          ref={ref}
          className={cn(
            'flex items-center gap-1.5 h-full px-2 py-1.5 rounded-sm border overflow-hidden',
            bgClass,
            borderClass,
            hoverClass,
            'transition-colors',
            onClick ? 'cursor-pointer' : 'cursor-default',
            className,
          )}
          onClick={onClick}
        >
          {event.icon ? (
            <img src={event.icon} alt="" className="size-3 object-contain rounded-[1.5px] shrink-0" />
          ) : (
            <div className="rounded-full shrink-0 bg-muted-foreground" style={{ width: '4px', height: '4px' }} />
          )}
          <span className="inline-flex items-center gap-x-1 truncate min-w-0" style={{ writingMode: 'horizontal-tb' }}>
            <span className="text-[10px] leading-tight font-normal text-muted-foreground truncate">
              {event.title}
              {event.subtitle && ` @ ${event.subtitle}`}
            </span>
          </span>
          <span className="text-[8px] leading-tight text-muted-foreground shrink-0 ml-auto" style={{ writingMode: 'horizontal-tb' }}>{dateDisplay}</span>
        </div>
      )
    }

    if (isCompact) {
      return (
        <div
          ref={ref}
          className={cn(
            'flex items-center gap-1.5 px-2 py-1.5 rounded-sm border overflow-hidden',
            bgClass,
            borderClass,
            hoverClass,
            'transition-colors',
            onClick ? 'cursor-pointer' : 'cursor-default',
            className,
          )}
          onClick={onClick}
        >
          {event.icon ? (
            <img src={event.icon} alt="" className="size-3 object-contain rounded-[1.5px] shrink-0" />
          ) : (
            <div className="rounded-full shrink-0 bg-muted-foreground" style={{ width: '4px', height: '4px' }} />
          )}
          <span className="inline-flex items-center gap-x-1 truncate min-w-0">
            <span className="text-[10px] font-normal text-secondary-foreground">{event.title}</span>
            {event.subtitle && (
              <>
                <span className="text-[8px] text-muted-foreground">@</span>
                <span className="text-[10px] font-normal text-secondary-foreground">{event.subtitle}</span>
              </>
            )}
          </span>
          <span className="text-[8px] text-muted-foreground shrink-0 ml-auto">{dateDisplay}</span>
        </div>
      )
    }

    return (
      <div
        ref={ref}
        className={cn(
          'flex flex-col justify-between h-full px-2 py-1.5 rounded-sm border',
          bgClass,
          borderClass,
          hoverClass,
          'transition-colors',
          onClick ? 'cursor-pointer' : 'cursor-default',
          className,
        )}
        onClick={onClick}
      >
        <div className="flex items-center justify-between">
          {event.icon ? (
            <img src={event.icon} alt="" className="size-3 object-contain rounded-[1.5px] shrink-0" />
          ) : (
            <div className="rounded-full shrink-0 bg-muted-foreground" style={{ width: '4px', height: '4px' }} />
          )}
          <span className="max-sm:block hidden text-[8px] text-muted-foreground">{dateDisplay}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="inline-flex flex-wrap items-center gap-x-1 gap-y-0.5">
            <span className="text-xs font-normal leading-tight text-secondary-foreground">{event.title}</span>
            {event.subtitle && (
              <>
                <span className="text-[8px] text-muted-foreground">@</span>
                <span className="text-xs font-normal text-secondary-foreground">{event.subtitle}</span>
              </>
            )}
          </span>
          <span className="max-sm:hidden text-[8px] text-muted-foreground shrink-0">{dateDisplay}</span>
        </div>
      </div>
    )
  }
)

interface MilestoneEntryProps {
  event: CalendarEvent
  onClick?: () => void
  className?: string
}

function MilestoneEntry({ event, onClick, className }: MilestoneEntryProps) {
  return (
    <div
      className={cn('inline-flex items-center gap-1 group', onClick ? 'cursor-pointer' : 'cursor-default', className)}
      onClick={onClick}
    >
      <div className="rounded-full shrink-0 bg-emerald-500" style={{ width: '4px', height: '4px' }} />
      <span className="text-[8px] font-medium text-foreground leading-tight whitespace-nowrap group-hover:underline">
        {event.title}
      </span>
    </div>
  )
}

export { EventEntryCard, MilestoneEntry }
