import { MIN_EVENT_HEIGHT_PX, VERTICAL_GAP_PX } from './calendar.constants'
import {
  areConsecutive,
  calculateVerticalPosition,
  getCardVariant,
  intervalsOverlap,
  parseDate,
} from './calendar.utils'
import type { CalendarEvent, ProcessedCard, ProcessedColumn, ProcessedGroup } from './calendar.types'

function resolveVerticalOverlaps(cards: ProcessedCard[], now: Date): void {
  for (let i = 0; i < cards.length - 1; i++) {
    const current = cards[i]
    const next = cards[i + 1]

    const currentBottom = current.topPx + current.heightPx
    const gap = next.topPx - currentBottom

    const consecutive = areConsecutive(
      next.event.endDate ? parseDate(next.event.endDate) : null,
      parseDate(current.event.startDate),
      now,
    )

    if (consecutive || gap < VERTICAL_GAP_PX) {
      const desiredHeight = next.topPx - current.topPx - VERTICAL_GAP_PX

      if (desiredHeight >= MIN_EVENT_HEIGHT_PX) {
        current.heightPx = desiredHeight
      } else {
        current.heightPx = MIN_EVENT_HEIGHT_PX
        const shift =
          current.topPx +
          MIN_EVENT_HEIGHT_PX +
          VERTICAL_GAP_PX -
          next.topPx
        for (let j = i + 1; j < cards.length; j++) {
          cards[j].topPx += shift
        }
      }
    }
  }
}

function buildOverlapGroups(
  events: CalendarEvent[],
  now: Date,
): CalendarEvent[][] {
  const visited = new Set<string>()
  const groups: CalendarEvent[][] = []

  for (const event of events) {
    if (visited.has(event.id)) continue

    const group: CalendarEvent[] = []
    const queue: CalendarEvent[] = [event]

    while (queue.length > 0) {
      const current = queue.shift()!
      if (visited.has(current.id)) continue

      visited.add(current.id)
      group.push(current)

      for (const other of events) {
        if (!visited.has(other.id)) {
          const cStart = parseDate(current.startDate)
          const cEnd = current.endDate ? parseDate(current.endDate) : now
          const oStart = parseDate(other.startDate)
          const oEnd = other.endDate ? parseDate(other.endDate) : now
          if (intervalsOverlap(cStart, cEnd, oStart, oEnd)) {
            queue.push(other)
          }
        }
      }
    }

    groups.push(group)
  }

  return groups
}

const MAX_OVERLAP_COLUMNS = 3

function assignColumns(
  events: CalendarEvent[],
  now: Date,
): { columnContents: CalendarEvent[][]; overflowEvents: CalendarEvent[] } {
  const sorted = [...events].sort(
    (a, b) => parseDate(a.startDate).getTime() - parseDate(b.startDate).getTime(),
  )

  const columnContents: CalendarEvent[][] = []
  const overflowEvents: CalendarEvent[] = []

  for (const event of sorted) {
    const start = parseDate(event.startDate)
    const end = event.endDate ? parseDate(event.endDate) : now

    let assignedColumn = -1
    for (let colIdx = 0; colIdx < columnContents.length; colIdx++) {
      const hasOverlap = columnContents[colIdx].some((existing) => {
        const eStart = parseDate(existing.startDate)
        const eEnd = existing.endDate ? parseDate(existing.endDate) : now
        return intervalsOverlap(start, end, eStart, eEnd)
      })
      if (!hasOverlap) {
        assignedColumn = colIdx
        break
      }
    }

    if (assignedColumn === -1) {
      if (columnContents.length < MAX_OVERLAP_COLUMNS) {
        assignedColumn = columnContents.length
        columnContents.push([])
      } else {
        overflowEvents.push(event)
        continue
      }
    }

    columnContents[assignedColumn].push(event)
  }

  return { columnContents, overflowEvents }
}

export function processEvents(
  events: CalendarEvent[],
  totalHeightPx: number,
  timelineStart: Date,
  timelineEnd: Date,
  now: Date,
): ProcessedGroup[] {
  if (events.length === 0) return []

  const rawGroups = buildOverlapGroups(events, now)
  const processedGroups: ProcessedGroup[] = []

  for (let groupIdx = 0; groupIdx < rawGroups.length; groupIdx++) {
    const { columnContents, overflowEvents } = assignColumns(rawGroups[groupIdx], now)

    const columns: ProcessedColumn[] = []
    let groupTop = Infinity
    let groupBottom = 0

    for (let colIdx = 0; colIdx < columnContents.length; colIdx++) {
      const colEvents = columnContents[colIdx]
      const hasDefault = colEvents.some((e) => getCardVariant(e) === 'default')

      const cards: ProcessedCard[] = colEvents.map((event) => {
        const { topPx, heightPx } = calculateVerticalPosition(
          event,
          totalHeightPx,
          timelineStart,
          timelineEnd,
          now,
        )
        return {
          event,
          topPx,
          heightPx,
          column: colIdx,
          cardVariant: getCardVariant(event),
        }
      })

      cards.sort((a, b) => a.topPx - b.topPx)
      resolveVerticalOverlaps(cards, now)

      for (const card of cards) {
        if (card.topPx < groupTop) groupTop = card.topPx
        const bottom = card.topPx + card.heightPx
        if (bottom > groupBottom) groupBottom = bottom
      }

      columns.push({ index: colIdx, isDefault: hasDefault, cards })
    }

    processedGroups.push({
      id: `group-${groupIdx}`,
      topPx: groupTop,
      heightPx: groupBottom - groupTop,
      columns,
      overflowCount: overflowEvents.length,
      overflowEvents,
    })
  }

  return processedGroups
}
