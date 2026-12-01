import type { CalendarEvent, CalendarResource } from "@/components/ui/calendar.types";

export const calendarTimeZone = "Asia/Jakarta";

/** One fixture for comparing creator, current-viewer response and proposed time. */
export const calendarParticipationEvents:readonly CalendarEvent[]=[
  {id:"own",title:"Write the product brief",start:"2026-10-21T09:00:00+07:00",end:"2026-10-21T10:00:00+07:00",creator:{kind:"user",id:"alex",label:"You"},organizer:{id:"alex",label:"You"},subtitle:"Organized by you"},
  {id:"needs",title:"Research sync",start:"2026-10-21T10:00:00+07:00",end:"2026-10-21T10:30:00+07:00",organizer:{id:"jo",label:"Jo"},subtitle:"Jo invited you",participation:{participantId:"alex",response:"needs-action"}},
  {id:"going",title:"Design review",start:"2026-10-21T11:00:00+07:00",end:"2026-10-21T12:00:00+07:00",organizer:{id:"jo",label:"Jo"},subtitle:"Jo invited you",participation:{participantId:"alex",response:"confirmed"}},
  {id:"declined",title:"Vendor demo",start:"2026-10-21T11:30:00+07:00",end:"2026-10-21T12:00:00+07:00",organizer:{id:"sam",label:"Sam"},subtitle:"Sam invited you",participation:{participantId:"alex",response:"declined"}},
  {id:"maybe",title:"Customer interview",start:"2026-10-21T13:00:00+07:00",end:"2026-10-21T13:30:00+07:00",organizer:{id:"mina",label:"Mina"},subtitle:"Mina invited you",participation:{participantId:"alex",response:"tentative"}},
  {id:"proposed",title:"Planning review",start:"2026-10-21T14:00:00+07:00",end:"2026-10-21T15:00:00+07:00",organizer:{id:"jo",label:"Jo"},participation:{participantId:"alex",response:"tentative"},action:{id:"propose-planning",kind:"reschedule",actor:{kind:"user",id:"alex",label:"You"},state:"proposed",start:"2026-10-22T13:00:00+07:00",end:"2026-10-22T14:00:00+07:00"}},
  {id:"ai-saved",title:"Protected focus time",start:"2026-10-21T15:00:00+07:00",end:"2026-10-21T16:00:00+07:00",creator:{kind:"ai",label:"assistant"},subtitle:"Created by assistant · Saved"},
];

export const calendarSpanningMonthEvents:readonly CalendarEvent[]=[
  ...calendarParticipationEvents.map((event,index)=>({...event,title:["Brief","Research","Review","Vendor demo","Interview","Planning","Focus"][index]})),
  {id:"launch-week",title:"Launch week",allDay:true,start:"2026-09-29",end:"2026-10-03",kind:"milestone"},
  {id:"research-sprint",title:"Research sprint",allDay:true,start:"2026-10-09",end:"2026-10-14",kind:"milestone"},
  {id:"design-sprint",title:"Design sprint",allDay:true,start:"2026-10-20",end:"2026-10-23",kind:"milestone"},
  {id:"conference",title:"Conference",allDay:true,start:"2026-10-29",end:"2026-11-04",kind:"milestone"},
];

export const calendarDenseEvents:readonly CalendarEvent[]=[
  {id:"Y",title:"Strategy session",start:"2026-10-21T13:00:00+07:00",end:"2026-10-21T15:00:00+07:00"},
  {id:"Z",title:"Design sync",start:"2026-10-21T14:00:00+07:00",end:"2026-10-21T14:30:00+07:00"},
  ...([["Research review","event"],["Workshop break","break"],["Launch sign-off","milestone"],["Design handoff","event"],["Launch sync","event"]] as const).map(([title,kind],number):CalendarEvent=>({id:`crowded-${number}`,title,kind,start:`2026-10-21T16:${String(number*5).padStart(2,"0")}:00+07:00`,end:"2026-10-21T17:00:00+07:00"})),
];
export const calendarResources: readonly CalendarResource[] = [
  { id: "mina", label: "Mina Patel" },
  { id: "alex", label: "Alex Rivera" },
  { id: "jo", label: "Jo Kim" },
];

const participants = {
  mina: { id: "mina", label: "Mina Patel" },
  alex: { id: "alex", label: "Alex Rivera" },
  jo: { id: "jo", label: "Jo Kim" },
  sam: { id: "sam", label: "Sam Okafor" },
  lee: { id: "lee", label: "Lee Chen" },
};

/** The Preview calendar: a product team's next three working days. */
export const calendarPreviewEvents: readonly CalendarEvent[] = [
  {
    id: "onboarding-review", title: "Onboarding flow review", subtitle: "Product design", kind: "milestone",
    start: "2026-10-21T09:00+07:00", end: "2026-10-21T10:30+07:00", location: "Studio 2",
    href: "https://meet.example.test/onboarding-review", organizer: participants.mina,
    participants: [participants.alex, participants.jo, participants.sam],
    notes: "Review the first-run prototype and agree on the handoff to research.",
  },
  {
    id: "research-synthesis", title: "Research synthesis", subtitle: "New user interviews",
    start: "2026-10-21T11:00+07:00", end: "2026-10-21T12:00+07:00", location: "Research room",
    organizer: participants.jo, participants: [participants.alex, participants.mina, participants.lee],
    notes: "Bring the interview highlights and open questions.",
  },
  {
    id: "customer-interview", title: "Customer interview", start: "2026-10-21T11:30+07:00", end: "2026-10-21T12:15+07:00",
    location: "Google Meet", organizer: participants.jo, participants: [participants.mina],
  },
  { id: "lunch", title: "Lunch break", kind: "break", start: "2026-10-21T12:15+07:00", end: "2026-10-21T13:00+07:00" },
  {
    id: "focus-suggestion", title: "Protected focus time",
    start: "2026-10-21T13:00+07:00", end: "2026-10-21T14:30+07:00", allDay: false,
    organizer: participants.mina, participants: [participants.mina],
    proposal: { proposedBy: {kind:"ai",label:"AI assistant"}, state: "proposed", reason: "Keeps the afternoon clear after research synthesis." },
  },
  {
    id: "release-planning", title: "Release planning", subtitle: "October milestone",
    start: "2026-10-22T10:00+07:00", end: "2026-10-22T11:30+07:00", location: "Project room",
    href: "https://meet.example.test/release-planning", organizer: participants.alex,
    participants: [participants.mina, participants.jo, participants.lee],
    notes: "Confirm owners, launch criteria, and the customer update.", kind: "milestone", status: "confirmed",
  },
  {
    id: "handoff", title: "Prototype handoff", subtitle: "Onboarding",
    start: "2026-10-23T14:00+07:00", end: "2026-10-23T14:45+07:00", location: "Design room",
    organizer: participants.alex, participants: [participants.mina, participants.sam],
  },
];

/** Several intervals exercise partial, nested, adjacent, and overflow lanes. */
export const calendarOverlapEvents: readonly CalendarEvent[] = [
  { id: "overlap-onboarding", title: "Onboarding review", start: "2026-10-21T09:00+07:00", end: "2026-10-21T10:30+07:00", organizer: participants.mina, participants: [participants.alex, participants.jo] },
  { id: "overlap-research", title: "Research synthesis", start: "2026-10-21T09:00+07:00", end: "2026-10-21T10:00+07:00", organizer: participants.jo, participants: [participants.mina] },
  { id: "overlap-content", title: "Content review", start: "2026-10-21T09:00+07:00", end: "2026-10-21T09:45+07:00", organizer: participants.lee },
  { id: "overlap-design", title: "Design critique", start: "2026-10-21T09:15+07:00", end: "2026-10-21T10:15+07:00", organizer: participants.alex },
  { id: "overlap-metrics", title: "Metrics check-in", start: "2026-10-21T09:30+07:00", end: "2026-10-21T10:30+07:00", organizer: participants.sam },
  { id: "overlap-adjacent", title: "Customer update", start: "2026-10-21T10:30+07:00", end: "2026-10-21T11:00+07:00", organizer: participants.mina },
  { id: "overlap-followup", title: "Follow-up notes", start: "2026-10-21T10:00+07:00", end: "2026-10-21T10:15+07:00", organizer: participants.jo },
];

export const calendarDailyEvents: readonly CalendarEvent[] = [
  ...calendarPreviewEvents,
  { id: "daily-focus", title: "Write research brief", start: "2026-10-21T14:30+07:00", end: "2026-10-21T16:00+07:00", organizer: participants.mina },
];

export const calendarThreeDayEvents: readonly CalendarEvent[] = calendarPreviewEvents;
export const calendarWeekEvents: readonly CalendarEvent[] = [
  ...calendarPreviewEvents,
  { id: "week-launch-prep", title: "Release preparation", allDay: true, start: "2026-10-21", end: "2026-10-24", kind: "milestone" },
  { id: "week-kickoff", title: "Design team kickoff", start: "2026-10-19T09:00+07:00", end: "2026-10-19T09:45+07:00", organizer: participants.alex },
  { id: "week-demo", title: "Prototype demo", start: "2026-10-20T15:00+07:00", end: "2026-10-20T16:00+07:00", organizer: participants.jo },
  { id: "week-retro", title: "Sprint retro", start: "2026-10-26T13:00+07:00", end: "2026-10-26T14:00+07:00", organizer: participants.sam },
];
export const calendarMonthEvents: readonly CalendarEvent[] = [
  { id: "month-planning", title: "October planning", allDay: true, start: "2026-10-01", end: "2026-10-02", kind: "milestone" },
  { id: "month-launch-prep", title: "Release preparation", allDay: true, start: "2026-10-27", end: "2026-11-02", kind: "milestone" },
  { id: "month-research", title: "Interview synthesis", start: "2026-10-21T11:00+07:00", end: "2026-10-21T12:00+07:00", organizer: participants.jo },
  { id: "month-release", title: "Release planning", start: "2026-10-22T10:00+07:00", end: "2026-10-22T11:30+07:00", kind: "milestone" },
  { id: "month-demo", title: "Release candidate demo", start: "2026-10-15T14:00+07:00", end: "2026-10-15T15:00+07:00" },
  { id: "month-launch", title: "October release", allDay: true, start: "2026-10-22", end: "2026-10-23", kind: "milestone" },
  { id: "month-retro", title: "Monthly retro", start: "2026-10-30T15:00+07:00", end: "2026-10-30T16:00+07:00" },
];
export const calendarResourceEvents: readonly CalendarEvent[] = [
  ...calendarPreviewEvents.filter((event) => !event.allDay).map(event => ({...event,resourceId:event.organizer?.id ?? "mina"})),
  { id: "alex-pairing", title: "Pairing: release notes", resourceId: "alex", start: "2026-10-21T13:00+07:00", end: "2026-10-21T14:00+07:00", organizer: participants.alex },
  { id: "jo-review", title: "Interview review", resourceId: "jo", start: "2026-10-21T13:30+07:00", end: "2026-10-21T14:30+07:00", organizer: participants.jo },
];
export const calendarAgendaSpecimenEvents: readonly CalendarEvent[] = calendarPreviewEvents;
export const calendarThreeDaySpecimenEvents: readonly CalendarEvent[] = calendarPreviewEvents;
export const calendarWeekSpecimenEvents: readonly CalendarEvent[] = calendarWeekEvents;
export const calendarMonthSpecimenEvents: readonly CalendarEvent[] = calendarMonthEvents;
export const calendarDstEvents: readonly CalendarEvent[] = [
  { id: "dst-first", title: "Planning before clock change", start: "2024-11-03T01:15-04:00", end: "2024-11-03T01:45-04:00" },
  { id: "dst-second", title: "Planning after clock change", start: "2024-11-03T01:15-05:00", end: "2024-11-03T02:00-05:00" },
];
export const calendarEdgeEvents: readonly CalendarEvent[] = [
  { id: "edge-midnight", title: "Late handoff", subtitle: "Continues from Wed 21 Oct", start: "2026-10-21T23:30+07:00", end: "2026-10-22T00:30+07:00" },
  { id: "edge-short", title: "Quick check", start: "2026-10-22T08:05+07:00", end: "2026-10-22T08:12+07:00" },
  { id: "edge-point", title: "Send the handoff", start: "2026-10-22T08:15+07:00" },
];
export const calendarKindEvents: readonly CalendarEvent[] = [
  { id: "kind-milestone", title: "Release candidate", kind: "milestone", start: "2026-10-22T10:00+07:00", end: "2026-10-22T10:30+07:00" },
  { id: "kind-break", title: "Lunch break", kind: "break", start: "2026-10-22T12:00+07:00", end: "2026-10-22T13:00+07:00" },
];
export const calendarAgendaEvents: readonly CalendarEvent[] = calendarPreviewEvents;
