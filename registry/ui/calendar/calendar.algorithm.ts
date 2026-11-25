import { intervalsOverlap, parseDate } from './calendar.utils'
import type { CalendarEvent } from './calendar.types'

export type FlexBehavior = 'grow' | 'content'

export interface GroupedCard {
  event: CalendarEvent
  order: number
  flexBehavior: FlexBehavior
  cardVariant: 'default' | 'compact' | 'milestone' | 'break'
}

export interface OverlapGroup {
  id: string
  cards: GroupedCard[]
  isSolo: boolean
}

export interface PositioningResult {
  eventToGroup: Map<string, OverlapGroup>
  groups: OverlapGroup[]
}

function eventsOverlap(a: CalendarEvent, b: CalendarEvent, now: Date): boolean {
  const aStart = parseDate(a.startDate)
  const aEnd = a.endDate ? parseDate(a.endDate) : now
  const bStart = parseDate(b.startDate)
  const bEnd = b.endDate ? parseDate(b.endDate) : now
  return intervalsOverlap(aStart, aEnd, bStart, bEnd)
}

function getFlexBehavior(event: CalendarEvent): FlexBehavior {
  if (event.variant === 'compact' || event.variant === 'milestone') {
    return 'content'
  }
  return 'grow'
}

function getCardVariant(event: CalendarEvent): GroupedCard['cardVariant'] {
  return event.variant ?? 'default'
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
        if (!visited.has(other.id) && eventsOverlap(current, other, now)) {
          queue.push(other)
        }
      }
    }

    groups.push(group)
  }

  return groups
}

export function calculatePositioning(
  events: CalendarEvent[],
  now: Date,
): PositioningResult {
  const eventToGroup = new Map<string, OverlapGroup>()
  const groups: OverlapGroup[] = []

  const rawGroups = buildOverlapGroups(events, now)

  for (let groupIdx = 0; groupIdx < rawGroups.length; groupIdx++) {
    const groupEvents = rawGroups[groupIdx]
    const groupId = `group-${groupIdx}`

    const sorted = [...groupEvents].sort(
      (a, b) => parseDate(a.startDate).getTime() - parseDate(b.startDate).getTime(),
    )

    const cards: GroupedCard[] = sorted.map((event, order) => ({
      event,
      order,
      flexBehavior: getFlexBehavior(event),
      cardVariant: getCardVariant(event),
    }))

    const group: OverlapGroup = {
      id: groupId,
      cards,
      isSolo: cards.length === 1,
    }

    groups.push(group)

    for (const card of cards) {
      eventToGroup.set(card.event.id, group)
    }
  }

  return { eventToGroup, groups }
}
