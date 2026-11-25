export type CalendarView = "agenda" | "day" | "schedule" | "three-day" | "week" | "month" | "timeline";
export interface CalendarTimeScale {unit:"minute"|"hour"|"day"|"month"|"year";step?:number;count?:number;}
export interface CalendarTimeAxis {startMs:number;endMs:number;ticks:readonly {startMs:number;endMs:number;label:string}[];}
export interface CalendarResource {id: string; label: string; avatar?: string;}
export interface CalendarParticipant {id: string; label: string; avatar?: string; response?:CalendarResponse; optional?:boolean;}
export type CalendarEventStatus = "confirmed" | "pending" | "declined" | "attended";
export type CalendarActor = {kind:"user"|"external"|"contact"|"ai"|"unknown";id?:string;label?:string;avatar?:string;provider?:string};
export type CalendarResponse = "confirmed"|"tentative"|"declined"|"needs-action";
export type CalendarParticipation = {response:CalendarResponse;participantId?:string;respondedBy?:CalendarActor;respondedAt?:string};
export type CalendarAttendance = "attended"|"not-attended";
export type CalendarProposal = {proposedBy:CalendarActor;state:"proposed"|"pending"|"failed";reason?:string;error?:string};
export type CalendarEventAction = {id:string;actor:CalendarActor;state:"proposed"|"pending"|"failed";reason?:string;error?:string}&(
  |{kind:"response";response:Exclude<CalendarResponse,"needs-action">}
  |{kind:"reschedule";start:string;end?:string}
);
export interface CalendarConflict {id?: string; title: string; start?: string; end?: string;}
interface CalendarEventContent {
  id: string; title: string; resourceId?: string; subtitle?: string; summary?: string;
  location?: string; href?: string; kind?: "event" | "milestone" | "break";
  participants?: readonly CalendarParticipant[]; organizer?: CalendarParticipant;
  status?: CalendarEventStatus; conflict?: CalendarConflict; notes?: string;
  creator?:CalendarActor;createdAt?:string;participation?:CalendarParticipation;attendance?:CalendarAttendance;
  proposal?:CalendarProposal;action?:CalendarEventAction;
  editable?: boolean;
  scheduling?: {source: "ai"; state: "suggested" | "scheduled"; label?: string; reason?: string};
}
export type CalendarEvent = CalendarEventContent & (
  | {allDay: true; start: string; end?: string}
  | {allDay?: false; start: string; end?: string}
);
export type CalendarTimeZoneChoice = string | {value:string;label:string};
export interface CalendarDataOptions {
  events: readonly CalendarEvent[]; date: string; timeZone: string;
  timeZoneOptions?:readonly CalendarTimeZoneChoice[]; onTimeZoneChange?:(timeZone:string)=>void;
  view?: CalendarView; resources?: readonly CalendarResource[];
  onEventSelect?: (event: CalendarEvent) => void;
  onEventResponse?: (event: CalendarEvent, response: Exclude<CalendarResponse,"needs-action">) => void;
  editable?: boolean;
  onEventChange?: (next: CalendarEvent, change: {previous: CalendarEvent; action: "move" | "resize-start" | "resize-end"}) => void;
  onSlotSelect?: (slot: CalendarSlot) => void;
  slotDuration?: number;
  snapDuration?: number;
  /** Displayed units; separate from slot creation and editing increments. */
  timeScale?: CalendarTimeScale;
  /** Maximum timed lanes, including a disclosure lane when events overflow. */
  maxVisibleOverlaps?: "auto" | number;
  /** Maximum visible event rows per Month date; auto follows a bounded container. */
  monthEventLimit?: "auto" | number;
  onSchedulingResponse?: (event: CalendarEvent, response: "accept" | "dismiss") => void;
  onEventAction?: (event:CalendarEvent,action:CalendarEventAction,decision:"accept"|"dismiss"|"retry")=>void;
  onEventEdit?: (event:CalendarEvent)=>void;
  onDateChange?: (date: string) => void; onViewChange?: (view: CalendarView) => void;
  className?: string; "aria-label"?: string;
}
/** Framework-free baseline; the React view extends this with renderEvent. */
export type CalendarProps = CalendarDataOptions;
export interface CalendarSlot {start: string; end: string; allDay: boolean; resourceId?: string;}
export type CalendarChangeAction = "move" | "resize-start" | "resize-end";
export interface CalendarTick {minute: number; label: string;}
export interface CalendarDay {date: string; startMs: number; endMs: number; minutes: number; ticks: CalendarTick[];}
export interface CalendarInterval {event: CalendarEvent; startMs: number; endMs: number; point: boolean; allDay: boolean;}
export interface CalendarSegment extends CalendarInterval {
  day: string; startMinute: number; endMinute: number;
  continuesBefore: boolean; continuesAfter: boolean; lane: number; lanes: number;
}
export interface CalendarValidation {valid: boolean; errors: string[];}
