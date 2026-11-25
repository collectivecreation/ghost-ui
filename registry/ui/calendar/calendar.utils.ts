import { MIN_EVENT_HEIGHT_PX } from './calendar.constants'
import type { CalendarEvent, TimelineBounds, CardVariant } from './calendar.types'

export function parseDate(dateStr: string): Date {
  const [year, month] = dateStr.split('-').map(Number)
  return new Date(year, month - 1, 1)
}

export function intervalsOverlap(
  startA: Date,
  endA: Date,
  startB: Date,
  endB: Date,
): boolean {
  return startA < endB && startB < endA
}

export function areConsecutive(endA: Date | null, startB: Date, now: Date): boolean {
  const endDate = endA ?? now
  const msPerDay = 24 * 60 * 60 * 1000
  const gapDays = (startB.getTime() - endDate.getTime()) / msPerDay
  return gapDays <= 7
}

export function dateToPercent(
  date: Date,
  timelineStart: Date,
  timelineEnd: Date,
): number {
  const totalMs = timelineEnd.getTime() - timelineStart.getTime()
  if (totalMs === 0) return 0
  return ((timelineEnd.getTime() - date.getTime()) / totalMs) * 100
}

export function calculateTimelineBounds(
  events: CalendarEvent[],
  now: Date,
): TimelineBounds {
  if (events.length === 0) {
    const currentYear = now.getFullYear()
    return {
      years: [currentYear],
      ceilingYear: currentYear + 1,
      timelineStart: new Date(currentYear, 0, 1),
      timelineEnd: new Date(currentYear + 1, 0, 1),
    }
  }

  let minDate = parseDate(events[0].startDate)
  let maxDate = events[0].endDate ? parseDate(events[0].endDate) : now

  for (const event of events) {
    const start = parseDate(event.startDate)
    const end = event.endDate ? parseDate(event.endDate) : now
    if (start < minDate) minDate = new Date(start)
    if (end > maxDate) maxDate = new Date(end)
  }

  const startYear = minDate.getFullYear()
  const endYear = maxDate.getFullYear()
  const ceiling = endYear + 1

  const yearsList: number[] = []
  for (let y = endYear; y >= startYear; y--) {
    yearsList.push(y)
  }

  return {
    years: yearsList,
    ceilingYear: ceiling,
    timelineStart: new Date(startYear, 0, 1),
    timelineEnd: new Date(ceiling, 0, 1),
  }
}

export function calculateVerticalPosition(
  event: CalendarEvent,
  totalHeightPx: number,
  timelineStart: Date,
  timelineEnd: Date,
  now: Date,
): { topPx: number; heightPx: number } {
  const start = parseDate(event.startDate)
  const end = event.endDate ? parseDate(event.endDate) : now

  const topPercent = dateToPercent(end, timelineStart, timelineEnd)
  const topPx = (topPercent / 100) * totalHeightPx

  const startPercent = dateToPercent(start, timelineStart, timelineEnd)
  let heightPx = ((startPercent - topPercent) / 100) * totalHeightPx

  if (heightPx < MIN_EVENT_HEIGHT_PX) {
    heightPx = MIN_EVENT_HEIGHT_PX
  }

  return { topPx: Math.round(topPx), heightPx: Math.round(heightPx) }
}

export function getCardVariant(event: CalendarEvent): CardVariant {
  return event.variant ?? 'default'
}

export function getDurationMonths(event: CalendarEvent, now: Date): number {
  const start = parseDate(event.startDate)
  const end = event.endDate ? parseDate(event.endDate) : now
  return (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth())
}
