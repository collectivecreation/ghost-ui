import { Calendar } from './calendar'
import type { CalendarEvent } from './calendar.types'

/**
 * Anonymized career timeline demonstrating the Calendar component's
 * full capabilities: overlapping events, multiple variants, milestones,
 * and a career break period.
 *
 * Durations match a real-world trajectory but names/places are obscured.
 */
const demoEvents: CalendarEvent[] = [
  // ── Education ──
  {
    id: 'graduation',
    title: "Bachelor's Degree",
    subtitle: 'Industrial Engineering',
    startDate: '2018-03',
    endDate: '2018-03',
    variant: 'milestone',
  },

  // ── Early career ──
  {
    id: 'impact-analyst',
    title: 'Impact Analyst',
    subtitle: 'Social Enterprise Incubator',
    startDate: '2018-04',
    endDate: '2018-11',
    variant: 'default',
  },
  {
    id: 'impact-fellow',
    title: 'Impact Fellow',
    subtitle: 'Regional Innovation Program',
    startDate: '2018-05',
    endDate: '2018-08',
    variant: 'compact',
  },

  // ── First entrepreneurship ──
  {
    id: 'job-board',
    title: 'Founder',
    subtitle: 'Job Board Startup',
    startDate: '2018-09',
    endDate: '2019-01',
    variant: 'default',
  },

  // ── Fintech chapter (Aspire) ──
  {
    id: 'fintech-launcher',
    title: 'Country Launcher',
    subtitle: 'Fintech Startup',
    startDate: '2019-02',
    endDate: '2019-04',
    variant: 'default',
  },
  {
    id: 'head-growth',
    title: 'Head of Growth',
    subtitle: 'Fintech Startup',
    startDate: '2019-05',
    endDate: '2020-01',
    variant: 'default',
  },
  {
    id: 'career-service-side',
    title: 'Resume Service',
    subtitle: 'Side Project',
    startDate: '2019-11',
    endDate: '2020-08',
    variant: 'compact',
  },
  {
    id: 'tedx',
    title: 'TEDx Speaker',
    subtitle: 'Local University Event',
    startDate: '2019-11',
    endDate: '2019-11',
    variant: 'milestone',
  },
  {
    id: 'product-manager',
    title: 'Product Manager',
    subtitle: 'Fintech Startup',
    startDate: '2020-02',
    endDate: '2021-01',
    variant: 'default',
  },

  // ── Career break / exploration ──
  {
    id: 'sabbatical',
    title: 'Sabbatical',
    subtitle: 'Quarter-life reset',
    startDate: '2021-02',
    endDate: '2022-02',
    variant: 'break',
  },
  {
    id: 'education-consultant',
    title: 'Growth Consultant',
    subtitle: 'EdTech Startup',
    startDate: '2021-04',
    endDate: '2021-06',
    variant: 'compact',
  },
  {
    id: 'edtech-lecturer',
    title: 'Lead Lecturer',
    subtitle: 'Online Bootcamp',
    startDate: '2021-04',
    endDate: '2022-02',
    variant: 'compact',
  },
  {
    id: 'd2c-brand',
    title: 'Brand Manager',
    subtitle: 'D2C Grooming',
    startDate: '2021-07',
    endDate: '2022-02',
    variant: 'compact',
  },

  // ── Second entrepreneurship ──
  {
    id: 'franchise-marketplace',
    title: 'Founder',
    subtitle: 'Franchise Marketplace',
    startDate: '2022-03',
    endDate: '2022-06',
    variant: 'default',
  },

  // ── Payments infrastructure chapter (Brick) ──
  {
    id: 'head-business-dev',
    title: 'Head of Business Dev',
    subtitle: 'Payments Infrastructure',
    startDate: '2022-07',
    endDate: '2022-09',
    variant: 'default',
  },
  {
    id: 'strategic-ops',
    title: 'Strategic Operations',
    subtitle: 'Payments Infrastructure',
    startDate: '2022-10',
    endDate: '2023-06',
    variant: 'default',
  },
  {
    id: 'head-growth-ops',
    title: 'Head of Growth & Ops',
    subtitle: 'Payments Infrastructure',
    startDate: '2023-07',
    endDate: '2025-06',
    variant: 'default',
  },

  // ── Side projects during full-time ──
  {
    id: 'digital-art-shop',
    title: 'Digital Art Shop',
    subtitle: 'Side Project',
    startDate: '2024-09',
    endDate: '2025-04',
    variant: 'compact',
  },

  // ── Current role ──
  {
    id: 'chief-of-staff',
    title: 'Chief of Staff',
    subtitle: 'Payments Infrastructure',
    startDate: '2025-07',
    variant: 'default',
  },
]

export function CalendarDemo() {
  return (
    <Calendar
      events={demoEvents}
      onEventClick={(event) => {
        console.log('Clicked:', event.title)
      }}
    />
  )
}
