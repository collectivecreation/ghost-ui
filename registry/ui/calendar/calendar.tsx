import { useMemo } from 'react'
import { GroupRenderer } from './calendar-group'
import { CalendarSkeleton } from './calendar-skeleton'
import { YEAR_HEIGHT_PX } from './calendar.constants'
import { processEvents } from './calendar.processing'
import { calculateTimelineBounds } from './calendar.utils'
import type { CalendarProps } from './calendar.types'
import { cn } from '@/lib/utils'

export function Calendar({ events, className, onEventClick }: CalendarProps) {
  const now = useMemo(() => new Date(), [])

  const { years, ceilingYear, timelineStart, timelineEnd } = useMemo(
    () => calculateTimelineBounds(events, now),
    [events, now],
  )

  const totalHeightPx = years.length * YEAR_HEIGHT_PX

  const processedGroups = useMemo(
    () => processEvents(events, totalHeightPx, timelineStart, timelineEnd, now),
    [events, totalHeightPx, timelineStart, timelineEnd, now],
  )

  if (events.length === 0) {
    return (
      <CalendarSkeleton yearCount={years.length} className={className} />
    )
  }

  return (
    <div
      className={cn(
        'border rounded-sm py-8 px-4 max-sm:py-4 max-sm:px-2 bg-muted',
        className,
      )}
    >
      <div className="flex">
        <YearLabels years={years} ceilingYear={ceilingYear} totalHeightPx={totalHeightPx} />
        <Timeline years={years} totalHeightPx={totalHeightPx} processedGroups={processedGroups} onEventClick={onEventClick} />
      </div>
    </div>
  )
}

interface YearLabelsProps {
  years: number[]
  ceilingYear: number
  totalHeightPx: number
}

function YearLabels({ years, ceilingYear, totalHeightPx }: YearLabelsProps) {
  return (
    <div className="shrink-0 w-10 relative" style={{ height: totalHeightPx }}>
      <YearLabel year={ceilingYear} topPx={0} />
      {years.map((year, index) => (
        <YearLabel key={year} year={year} topPx={(index + 1) * YEAR_HEIGHT_PX} />
      ))}
    </div>
  )
}

function YearLabel({ year, topPx }: { year: number; topPx: number }) {
  return (
    <div className="absolute left-0 right-0 flex items-center" style={{ top: topPx, transform: 'translateY(-50%)' }}>
      <span className="text-[10px] font-medium text-muted-foreground leading-none">{year}</span>
    </div>
  )
}

interface TimelineProps {
  years: number[]
  totalHeightPx: number
  processedGroups: ReturnType<typeof processEvents>
  onEventClick?: CalendarProps['onEventClick']
}

function Timeline({ years, totalHeightPx, processedGroups, onEventClick }: TimelineProps) {
  return (
    <div className="flex-1 relative pl-4 max-sm:pl-2" style={{ height: totalHeightPx }}>
      <YearLines years={years} />
      <div className="absolute top-0 bottom-0 left-4 max-sm:left-2 right-0">
        {processedGroups.map((group) => (
          <GroupRenderer key={group.id} group={group} onEventClick={onEventClick} />
        ))}
      </div>
    </div>
  )
}

function YearLines({ years }: { years: number[] }) {
  return (
    <>
      <div className="absolute h-px bg-border" style={{ top: 0, left: 0, right: 0 }} />
      {years.map((year, index) => (
        <div key={`line-${year}`} className="absolute h-px bg-border" style={{ top: (index + 1) * YEAR_HEIGHT_PX, left: 0, right: 0 }} />
      ))}
    </>
  )
}
