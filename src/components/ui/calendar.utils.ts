import type {CalendarDay, CalendarEvent, CalendarParticipant, CalendarInterval, CalendarDataOptions, CalendarResource, CalendarSegment, CalendarValidation, CalendarView, CalendarActor, CalendarResponse, CalendarTimeScale, CalendarTimeAxis} from "./calendar.types";

const DAY = 86_400_000;
const MINUTE = 60_000;
const datePattern = /^(\d{4})-(\d{2})-(\d{2})$/;
const timePattern = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|[+-]\d{2}:\d{2})$/;
const views: readonly CalendarView[] = ["agenda", "day", "schedule", "three-day", "week", "month", "timeline"];
const formatters = new Map<string, Intl.DateTimeFormat>();
const calendarDays = new Map<string, CalendarDay>();

/** Normalize the legacy scheduling/status seam once before rendering or responding. */
export function normalizeCalendarEvent(event:CalendarEvent):CalendarEvent {
  if(!event||typeof event!=="object")return event;
  const response:CalendarResponse|undefined=event.status==="pending"?"needs-action":event.status==="confirmed"?"confirmed":event.status==="declined"?"declined":undefined;
  const legacySuggestion=event.scheduling?.source==="ai"&&event.scheduling.state==="suggested";
  const aiActor:CalendarActor={kind:"ai",label:event.scheduling?.label||"AI"};
  const hasProposal=!!event.proposal||legacySuggestion;
  const needsLegacyMetadata=(!event.creator&&event.scheduling?.state==="scheduled")||(!event.participation&&!!response)||(!event.attendance&&event.status==="attended")||(!event.proposal&&legacySuggestion);
  const needsProposalSuppression=hasProposal&&(!!event.participation||!!event.attendance||!!response||event.status==="attended");
  if(!needsLegacyMetadata&&!needsProposalSuppression)return event;
  return {
    ...event,
    ...(event.creator||event.scheduling?.state!=="scheduled"?{}:{creator:aiActor}),
    ...(hasProposal?{participation:undefined,attendance:undefined}:{...(event.participation||!response?{}:{participation:{response}}),...(event.attendance||event.status!=="attended"?{}:{attendance:"attended" as const})}),
    ...(event.proposal||!legacySuggestion?{}:{proposal:{proposedBy:aiActor,state:"proposed" as const,reason:event.scheduling?.reason}}),
  };
}

function utcMs(year: number, monthIndex: number, day: number) {
  const date = new Date(0); date.setUTCHours(0, 0, 0, 0); date.setUTCFullYear(year, monthIndex, day); return date.getTime();
}
function dateString(ms: number) {
  const date = new Date(ms);
  return `${String(date.getUTCFullYear()).padStart(4, "0")}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}
export function parseCalendarDate(value: string): number {
  const match = typeof value === "string" ? datePattern.exec(value) : null;
  if (!match) throw Error("Date must use YYYY-MM-DD.");
  const year = Number(match[1]), month = Number(match[2]), day = Number(match[3]);
  const ms = utcMs(year, month - 1, day), result = new Date(ms);
  if (year < 1 || year > 9999 || result.getUTCFullYear() !== year || result.getUTCMonth() !== month - 1 || result.getUTCDate() !== day) throw Error(`Invalid calendar date: ${value}.`);
  return ms;
}
export function addCalendarDays(value: string, days: number): string {
  if (!Number.isInteger(days)) throw Error("Day increment must be an integer.");
  return dateString(parseCalendarDate(value) + days * DAY);
}
export function parseCalendarTimestamp(value: string): number {
  const match = typeof value === "string" ? timePattern.exec(value) : null;
  if (!match) throw Error("Timed events require an ISO date-time with an explicit offset.");
  const day = parseCalendarDate(match[1]);
  const hour = Number(match[2]), minute = Number(match[3]), second = Number(match[4] ?? 0), millisecond = Number((match[5] ?? "").padEnd(3, "0"));
  if (hour > 23 || minute > 59 || second > 59) throw Error(`Invalid calendar time: ${value}.`);
  const zone = match[6]; let offset = 0;
  if (zone !== "Z") {
    const hours = Number(zone.slice(1, 3)), minutes = Number(zone.slice(4));
    if (hours > 23 || minutes > 59) throw Error(`Invalid timestamp offset: ${value}.`);
    offset = (hours * 60 + minutes) * (zone[0] === "+" ? 1 : -1);
  }
  return day + hour * 3_600_000 + minute * MINUTE + second * 1000 + millisecond - offset * MINUTE;
}
function formatter(timeZone: string): Intl.DateTimeFormat {
  if (typeof timeZone !== "string" || !timeZone.trim() || /^[+-]/.test(timeZone)) throw Error("Calendar requires a valid IANA timeZone.");
  let result = formatters.get(timeZone);
  if (!result) {
    result = new Intl.DateTimeFormat("en-US", {timeZone, era: "short", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23"});
    // Keep this module cache bounded when callers supply many valid zone aliases.
    if (formatters.size >= 64) formatters.clear();
    formatters.set(timeZone, result);
  }
  return result;
}
function zoneParts(ms: number, timeZone: string) {
  const parts = Object.fromEntries(formatter(timeZone).formatToParts(ms).map(part => [part.type, part.value]));
  const displayedYear = Number(parts.year);
  return {year: parts.era === "BC" ? 1 - displayedYear : displayedYear, month: Number(parts.month), day: Number(parts.day), hour: Number(parts.hour), minute: Number(parts.minute), second: Number(parts.second)};
}
function localDayMs(ms: number, timeZone: string) {
  const parts = zoneParts(ms, timeZone); return utcMs(parts.year, parts.month - 1, parts.day);
}
export function calendarDateInZone(ms: number, timeZone: string): string {return dateString(localDayMs(ms, timeZone));}
function midnightBoundary(dayMs: number, timeZone: string) {
  let low = dayMs - 2 * DAY, high = dayMs + 2 * DAY;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (localDayMs(mid, timeZone) < dayMs) low = mid + 1; else high = mid;
  }
  return low;
}
export function formatCalendarTime(ms: number, timeZone: string, withOffset = false): string {
  const parts = zoneParts(ms, timeZone);
  const clock = `${String(parts.hour).padStart(2, "0")}:${String(parts.minute).padStart(2, "0")}`;
  if (!withOffset) return clock;
  const local = utcMs(parts.year, parts.month - 1, parts.day) + parts.hour * 3_600_000 + parts.minute * MINUTE + parts.second * 1000;
  const offset = Math.round((local - Math.floor(ms / 1000) * 1000) / MINUTE);
  return `${clock} UTC${offset < 0 ? "−" : "+"}${String(Math.floor(Math.abs(offset) / 60)).padStart(2, "0")}:${String(Math.abs(offset) % 60).padStart(2, "0")}`;
}
export function getCalendarDay(value: string, timeZone: string): CalendarDay {
  const key = JSON.stringify([value, timeZone]);
  const cached = calendarDays.get(key);
  if (cached) return {...cached, ticks: cached.ticks.map(tick => ({...tick}))};
  const match = /^(\d{4,5})-(\d{2})-(\d{2})$/.exec(value);
  const dayMs = match && Number(match[1]) === 10000 ? utcMs(10000, Number(match[2])-1, Number(match[3])) : parseCalendarDate(value);
  if (dateString(dayMs) !== value) throw Error(`Invalid calendar date: ${value}.`);
  formatter(timeZone);
  const startMs = midnightBoundary(dayMs, timeZone), endMs = midnightBoundary(dayMs + DAY, timeZone);
  if (endMs <= startMs || calendarDateInZone(startMs, timeZone) !== value) throw Error(`${value} does not exist in ${timeZone}.`);
  const minutes = (endMs - startMs) / MINUTE;
  const times = Array.from({length: Math.floor(minutes / 60)}, (_, index) => ({minute: index * 60, ms: startMs + index * 60 * MINUTE}));
  const labels = times.map(tick => formatCalendarTime(tick.ms, timeZone));
  const ticks = times.map((tick, index) => ({minute: tick.minute, label: labels.filter(label => label === labels[index]).length > 1 ? formatCalendarTime(tick.ms, timeZone, true) : labels[index]}));
  const day = {date: value, startMs, endMs, minutes, ticks};
  // Repeated labels and events share zoned boundaries; callers still receive independent data.
  if (calendarDays.size >= 256) calendarDays.clear();
  calendarDays.set(key, day);
  return {...day, ticks: ticks.map(tick => ({...tick}))};
}
export function getCalendarDates(date: string, view: CalendarView): string[] {
  const ms = parseCalendarDate(date);
  if (!views.includes(view)) throw Error("Unknown Calendar view.");
  if (["agenda", "day", "schedule", "timeline"].includes(view)) return [date];
  if (view === "three-day") return Array.from({length: 3}, (_, index) => dateString(ms + index * DAY));
  const day = new Date(ms), mondayOffset = (day.getUTCDay() + 6) % 7;
  if (view === "week") return Array.from({length: 7}, (_, index) => dateString(ms + (index - mondayOffset) * DAY));
  const first = utcMs(day.getUTCFullYear(), day.getUTCMonth(), 1), firstOffset = (new Date(first).getUTCDay() + 6) % 7;
  return Array.from({length: 42}, (_, index) => dateString(first + (index - firstOffset) * DAY));
}
export function todayCalendarDate(timeZone: string, now = Date.now()): string { return calendarDateInZone(now, timeZone); }
export function navigateCalendarDate(date: string, view: CalendarView, direction: -1 | 1): string {
  if (!Number.isInteger(direction) || (direction !== -1 && direction !== 1)) throw Error("Calendar direction must be -1 or 1.");
  const value = parseCalendarDate(date), current = new Date(value);
  const bounded = (ms: number) => dateString(Math.max(utcMs(1,0,1),Math.min(utcMs(9999,11,31),ms)));
  if (view !== "month") {
    const amount = view === "three-day" ? 3 : view === "week" ? 7 : 1;
    return bounded(value + direction * amount * DAY);
  }
  const target = new Date(utcMs(current.getUTCFullYear(), current.getUTCMonth() + direction, 1));
  const lastDay = new Date(utcMs(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(current.getUTCDate(), lastDay));
  return bounded(target.getTime());
}
export function toCalendarInterval(event: CalendarEvent, timeZone: string): CalendarInterval {
  if (event.allDay) {
    const startDayMs = parseCalendarDate(event.start);
    const start = getCalendarDay(event.start, timeZone);
    const endMs = event.end === undefined ? midnightBoundary(startDayMs + DAY, timeZone) : getCalendarDay(event.end, timeZone).startMs;
    return {event, startMs: start.startMs, endMs, allDay: true, point: false};
  }
  const startMs = parseCalendarTimestamp(event.start);
  return {event, startMs, endMs: event.end === undefined ? startMs : parseCalendarTimestamp(event.end), allDay: false, point: event.end === undefined};
}
export function validateCalendarData({events, date, timeZone, view = "agenda", resources}: Pick<CalendarDataOptions,"events"|"date"|"timeZone"|"view"|"resources">): CalendarValidation {
  const errors: string[] = [];
  try {parseCalendarDate(date); getCalendarDay(date, timeZone); if (!views.includes(view)) throw Error("Unknown Calendar view.");} catch (error) {errors.push(error instanceof Error ? error.message : "Invalid Calendar configuration.");}
  if (!Array.isArray(events)) return {valid: false, errors: [...errors, "events must be an array."]};
  const resourceIds = new Set<string>();
  if (resources !== undefined && !Array.isArray(resources)) errors.push("resources must be an array.");
  else for (const resource of resources ?? []) {
    if (!resource || typeof resource.id !== "string" || !resource.id.trim() || typeof resource.label !== "string" || !resource.label.trim()) errors.push("Resources require an ID and label.");
    else if (resource.avatar !== undefined && typeof resource.avatar !== "string") errors.push(`Invalid resource avatar: ${resource.id}.`);
    else if (resourceIds.has(resource.id)) errors.push(`Duplicate resource ID: ${resource.id}.`);
    else resourceIds.add(resource.id);
  }
  const eventIds = new Set<string>();
  for (const event of events) {
    if (!event || typeof event !== "object") {errors.push("Invalid Calendar event.");continue;}
    if (typeof event.id !== "string" || !event.id.trim() || typeof event.title !== "string" || !event.title.trim()) errors.push("Events require an ID and title.");
    else if (eventIds.has(event.id)) errors.push(`Duplicate event ID: ${event.id}.`); else eventIds.add(event.id);
    if (event.resourceId !== undefined && (resources === undefined || !resourceIds.has(event.resourceId))) errors.push(`Unknown event resource: ${event.resourceId}.`);
    for (const field of ["subtitle", "summary", "location", "href"] as const) if (event[field] !== undefined && typeof event[field] !== "string") errors.push(`Invalid event ${field}: ${event.id}.`);
    if (event.kind !== undefined && !["event","milestone","break"].includes(event.kind)) errors.push(`Invalid event kind: ${event.id}.`);
    if (event.status !== undefined && !["confirmed", "pending", "declined", "attended"].includes(event.status)) errors.push(`Invalid event status: ${event.id}.`);
    if (event.organizer !== undefined && (!event.organizer || typeof event.organizer.id !== "string" || !event.organizer.id.trim() || typeof event.organizer.label !== "string" || !event.organizer.label.trim() || event.organizer.avatar !== undefined && typeof event.organizer.avatar !== "string" || event.organizer.response !== undefined && !["confirmed","tentative","declined","needs-action"].includes(event.organizer.response))) errors.push(`Invalid organizer: ${event.id}.`);
    if (event.conflict !== undefined && (!event.conflict || typeof event.conflict.title !== "string" || !event.conflict.title.trim() || event.conflict.id !== undefined && typeof event.conflict.id !== "string" || event.conflict.start !== undefined && typeof event.conflict.start !== "string" || event.conflict.end !== undefined && typeof event.conflict.end !== "string")) errors.push(`Invalid conflict: ${event.id}.`);
    if (event.notes !== undefined && typeof event.notes !== "string") errors.push(`Invalid event notes: ${event.id}.`);
    const actorValid=(actor:CalendarActor|undefined)=>!!actor&&["user","external","contact","ai","unknown"].includes(actor.kind)&&[actor.id,actor.label,actor.avatar,actor.provider].every(value=>value===undefined||typeof value==="string");
    if(event.creator!==undefined&&!actorValid(event.creator))errors.push(`Invalid event creator: ${event.id}.`);
    if(event.createdAt!==undefined&&typeof event.createdAt!=="string")errors.push(`Invalid event creation time: ${event.id}.`);
    if(event.participation!==undefined&&(!event.participation||!["confirmed","tentative","declined","needs-action"].includes(event.participation.response)||event.participation.respondedBy!==undefined&&!actorValid(event.participation.respondedBy)||event.participation.respondedAt!==undefined&&typeof event.participation.respondedAt!=="string"||event.participation.participantId!==undefined&&(typeof event.participation.participantId!=="string"||!event.participation.participantId.trim())))errors.push(`Invalid event participation: ${event.id}.`);
    if(event.attendance!==undefined&&event.attendance!=="attended"&&event.attendance!=="not-attended")errors.push(`Invalid event attendance: ${event.id}.`);
    if(event.proposal!==undefined&&(!event.proposal||!actorValid(event.proposal.proposedBy)||!["proposed","pending","failed"].includes(event.proposal.state)||[event.proposal.reason,event.proposal.error].some(value=>value!==undefined&&typeof value!=="string")))errors.push(`Invalid event proposal: ${event.id}.`);
    if(event.action!==undefined){const action=event.action;const common=!action||typeof action.id!=="string"||!action.id.trim()||!actorValid(action.actor)||!["proposed","pending","failed"].includes(action.state)||[action.reason,action.error].some(value=>value!==undefined&&typeof value!=="string");let valid=!common;if(valid&&action.kind==="response")valid=["confirmed","tentative","declined"].includes(action.response);else if(valid&&action.kind==="reschedule"){try{const parse=event.allDay?parseCalendarDate:parseCalendarTimestamp;const start=parse(action.start),end=action.end===undefined?undefined:parse(action.end);valid=end===undefined||end>start;}catch{valid=false;}}else if(valid)valid=false;if(!valid)errors.push(`Invalid event action: ${event.id}.`);}
    if (event.allDay !== undefined && typeof event.allDay !== "boolean") errors.push(`Invalid allDay value: ${event.id}.`);
    if (event.participants !== undefined && (!Array.isArray(event.participants) || event.participants.some((participant: CalendarParticipant) => !participant || typeof participant.id !== "string" || !participant.id.trim() || typeof participant.label !== "string" || !participant.label.trim() || participant.avatar !== undefined && typeof participant.avatar !== "string" || participant.response !== undefined && !["confirmed","tentative","declined","needs-action"].includes(participant.response)))) errors.push(`Invalid participants: ${event.id}.`);
    if (Array.isArray(event.participants) && new Set(event.participants.map((participant: CalendarParticipant) => participant?.id)).size !== event.participants.length) errors.push(`Duplicate participant ID: ${event.id}.`);
    try {
      const interval = toCalendarInterval(event, timeZone);
      if (!interval.point && interval.endMs <= interval.startMs) errors.push(`Event end must follow its start: ${event.id}.`);
    } catch (error) {errors.push(error instanceof Error ? error.message : `Invalid event dates: ${event.id}.`);}
  }
  return {valid: !errors.length, errors};
}
export function splitCalendarInterval(interval: CalendarInterval, days: readonly CalendarDay[]): CalendarSegment[] {
  return days.flatMap(day => {
    if (interval.point ? interval.startMs < day.startMs || interval.startMs >= day.endMs : interval.endMs <= day.startMs || interval.startMs >= day.endMs) return [];
    const startMs = Math.max(interval.startMs, day.startMs), endMs = Math.min(interval.endMs, day.endMs);
    return [{...interval, day: day.date, startMinute: (startMs - day.startMs) / MINUTE, endMinute: (endMs - day.startMs) / MINUTE, continuesBefore: interval.startMs < day.startMs, continuesAfter: interval.endMs > day.endMs, lane: 0, lanes: 1}];
  });
}
export function assignCalendarLanes(segments: readonly CalendarSegment[], minimumTargetMinutes = 30, byResource = true): CalendarSegment[] {
  if (!Number.isFinite(minimumTargetMinutes) || minimumTargetMinutes < 0) throw Error("minimumTargetMinutes must be a non-negative finite number.");
  const result: CalendarSegment[] = [];
  const groups = new Map<string, CalendarSegment[]>();
  for (const segment of segments) {const key = JSON.stringify([segment.day, byResource ? segment.event.resourceId ?? "" : "", segment.allDay]);const group = groups.get(key) ?? []; group.push(segment);groups.set(key, group);}
  for (const group of groups.values()) {
    const sorted = [...group].sort((a,b) => a.startMinute-b.startMinute || b.endMinute-a.endMinute || a.event.id.localeCompare(b.event.id));
    let cluster: CalendarSegment[] = [], laneEnds: number[] = [], clusterEnd = -Infinity;
    const flush = () => {for (const segment of cluster) result.push({...segment, lanes: Math.max(1,laneEnds.length)});cluster=[];laneEnds=[];clusterEnd=-Infinity;};
    for (const segment of sorted) {
      if (cluster.length && segment.startMinute >= clusterEnd) flush();
      if (segment.point && minimumTargetMinutes === 0) {
        cluster.push({...segment,lane:0});
        clusterEnd=Math.max(clusterEnd,segment.startMinute);
        continue;
      }
      let lane = laneEnds.findIndex(end => end <= segment.startMinute); if (lane < 0) lane = laneEnds.length;
      // Lane occupancy follows the visible hit target for points and short events;
      // stored interval boundaries and rendered event duration remain unchanged.
      const end = Math.max(segment.endMinute, segment.startMinute + minimumTargetMinutes);
      laneEnds[lane] = end; clusterEnd = Math.max(clusterEnd,end); cluster.push({...segment,lane});
    }
    flush();
  }
  return result;
}
export function calendarResourceFor(event: CalendarEvent, resources?: readonly CalendarResource[]) {return resources?.find(resource => resource.id === event.resourceId);}

/** Readability, rather than expanded hit targets, bounds the timed layout. */
export function getCalendarLaneLimit(width:number,view:CalendarView,maximum:"auto"|number="auto",coarse=false):number {
  if(maximum!=="auto"&&(!Number.isInteger(maximum)||maximum<1))throw Error("maxVisibleOverlaps must be auto or a positive integer.");
  if(!Number.isFinite(width)||width<0||!views.includes(view))throw Error("A valid view and non-negative finite column width are required.");
  const soft=coarse?2:view==="day"?3:2;
  return Math.max(1,Math.min(maximum==="auto"?soft:maximum,Math.floor((Math.max(0,width)+6)/118)));
}

export interface CalendarOverlapGroup {
  id:string;day:string;startMinute:number;endMinute:number;lane:number;lanes:number;
  events:CalendarEvent[];hidden:CalendarSegment[];
}
/** Pack true half-open intervals; each crowded connected cluster owns one disclosure. */
export function getCalendarOverlapLayout(segments:readonly CalendarSegment[],maximum:number,byResource=true):{visible:CalendarSegment[];groups:CalendarOverlapGroup[]} {
  if(!Number.isInteger(maximum)||maximum<1)throw Error("maximum must be a positive integer.");
  const assigned=assignCalendarLanes(segments,0,byResource),visible:CalendarSegment[]=[],groups:CalendarOverlapGroup[]=[];
  let cluster:CalendarSegment[]=[],end=-Infinity,key="";
  const flush=()=>{
    if(!cluster.length)return;
    const lanes=Math.max(...cluster.map(segment=>segment.lanes)),crowded=lanes>maximum;
    const keep=crowded?maximum-1:maximum,hidden=cluster.filter(segment=>!segment.point&&segment.lane>=keep);
    visible.push(...cluster.filter(segment=>segment.point||segment.lane<keep).map(segment=>({...segment,lanes:Math.min(maximum,lanes)})));
    if(hidden.length){
      const unique=new Map(cluster.map(segment=>[segment.event.id,segment.event]));
      groups.push({id:`${cluster[0].day}:${cluster[0].event.id}`,day:cluster[0].day,startMinute:Math.min(...cluster.map(s=>s.startMinute)),endMinute:Math.max(...cluster.map(s=>s.endMinute)),lane:keep,lanes:maximum,events:[...unique.values()],hidden});
    }
    cluster=[];end=-Infinity;
  };
  for(const segment of assigned){
    const nextKey=JSON.stringify([segment.day,byResource?segment.event.resourceId??"":""]);
    if(cluster.length&&(nextKey!==key||segment.startMinute>=end))flush();
    key=nextKey;cluster.push(segment);end=Math.max(end,segment.endMinute);
  }
  flush();return{visible,groups};
}

/** Includes all-day spans; an overflow control consumes one available row. */
export function getCalendarMonthBudget(cellHeight:number|undefined,count:number,maximum:"auto"|number="auto") {
  if(maximum!=="auto"&&(!Number.isInteger(maximum)||maximum<0))throw Error("monthEventLimit must be auto or a non-negative integer.");
  if(!Number.isSafeInteger(count)||count<0||cellHeight!==undefined&&(!Number.isFinite(cellHeight)||cellHeight<0))throw Error("Event count and available cell height must be non-negative and finite.");
  const bounded=cellHeight!==undefined;
  const slots=bounded?Math.max(1,Math.floor((Math.max(58,cellHeight!)-34)/24)):4;
  const limit=maximum==="auto"?(bounded?Infinity:3):maximum;
  const visible=count<=slots&&count<=limit?count:Math.max(0,Math.min(limit,slots-1));
  return{slots,visible,hidden:Math.max(0,count-visible)};
}


/** Validate bounded interaction settings without applying defaults to invalid values. */
export function validateCalendarInteractionSettings(slotDuration = 30, snapDuration = 15): CalendarValidation {
  const errors: string[] = [];
  if (!Number.isFinite(slotDuration) || slotDuration <= 0 || slotDuration > 1440) errors.push("slotDuration must be a positive number no greater than 1440 minutes.");
  if (!Number.isFinite(snapDuration) || snapDuration <= 0 || snapDuration > 1440) errors.push("snapDuration must be a positive number no greater than 1440 minutes.");
  return {valid: errors.length === 0, errors};
}

/** Split sorted colored lanes into the three visible lanes and reachable overflow per day. */
export function limitCalendarLanes(segments: readonly CalendarSegment[], maximum = 3): {visible: CalendarSegment[]; overflow: Map<string, CalendarEvent[]>} {
  if (!Number.isInteger(maximum) || maximum < 1) throw Error("maximum must be a positive integer.");
  const visible: CalendarSegment[] = [];
  const overflow = new Map<string, CalendarEvent[]>();
  for (const segment of segments) {
    if (segment.lane < maximum) visible.push({...segment, lanes: Math.min(segment.lanes, maximum)});
    else {
      const key = segment.day;
      const events = overflow.get(key) ?? [];
      if (!events.some(event => event.id === segment.event.id)) events.push(segment.event);
      overflow.set(key, events);
    }
  }
  return {visible, overflow};
}

/** Create an immutable event edit proposal. Callers decide whether to persist it. */
export function changeCalendarEvent(event: CalendarEvent, options: {action: "move" | "resize-start" | "resize-end"; deltaMinutes?: number; deltaDays?: number; dateResize?: boolean; snapDuration?: number; timeZone: string}): CalendarEvent {
  const {action, deltaMinutes = 0, deltaDays = 0, dateResize = false, snapDuration = 15, timeZone} = options;
  if (!Number.isFinite(deltaMinutes) || !Number.isFinite(deltaDays) || !Number.isFinite(snapDuration) || snapDuration <= 0) throw Error("Calendar changes require finite deltas and a positive snapDuration.");
  if (event.editable === false) throw Error("This Calendar event is not editable.");
  if (event.allDay) {
    if (action === "move") return {...event, start: addCalendarDays(event.start, deltaDays), ...(event.end ? {end: addCalendarDays(event.end, deltaDays)} : {})};
    const effectiveEnd = event.end ?? addCalendarDays(event.start, 1);
    const start = action === "resize-start" ? addCalendarDays(event.start, deltaDays) : event.start;
    const end = action === "resize-end" ? addCalendarDays(effectiveEnd, deltaDays) : effectiveEnd;
    if (parseCalendarDate(end) <= parseCalendarDate(start)) throw Error("Calendar event end must follow its start.");
    return {...event, start, end};
  }
  const interval = toCalendarInterval(event, timeZone);
  const delta = deltaMinutes * MINUTE;
  if (action === "move") {
    const startMs = deltaDays ? moveCalendarInstantByLocalDays(interval.startMs, deltaDays, timeZone, deltaMinutes) : interval.startMs + delta;
    const endMs = event.end ? startMs + (interval.endMs-interval.startMs) : undefined;
    return {...event, start: new Date(startMs).toISOString(), ...(endMs === undefined ? {} : {end: new Date(endMs).toISOString()})};
  }
  if (interval.point) throw Error("An event with no duration cannot be resized.");
  const minimum = snapDuration * MINUTE;
  const startMs = action === "resize-start" ? (dateResize && deltaDays ? moveCalendarInstantByLocalDays(interval.startMs,deltaDays,timeZone,deltaMinutes) : interval.startMs + delta) : interval.startMs;
  const endMs = action === "resize-end" ? (dateResize && deltaDays ? moveCalendarInstantByLocalDays(interval.endMs,deltaDays,timeZone,deltaMinutes) : interval.endMs + delta) : interval.endMs;
  if (endMs - startMs < minimum) throw Error("Calendar event duration cannot be shorter than snapDuration.");
  const endpointMs=action==="resize-start"?interval.startMs:interval.endMs;
  const endpointDate=calendarDateInZone(endpointMs,timeZone);
  const endpointDay=getCalendarDay(endpointDate,timeZone);
  const isMidnightEnd=action==="resize-end"&&endpointMs===endpointDay.startMs;
  const bounds=isMidnightEnd?getCalendarDay(addCalendarDays(endpointDate,-1),timeZone):endpointDay;
  if (!dateResize && (action==="resize-start"?(startMs<bounds.startMs||startMs>=bounds.endMs):(endMs<=bounds.startMs||endMs>bounds.endMs))) throw Error("Timed event resize must stay within its original day.");
  return {...event, start: action === "resize-start" ? new Date(startMs).toISOString() : event.start, end: action === "resize-end" ? new Date(endMs).toISOString() : event.end};
}

/** Resolve a local wall-clock time only when it maps to exactly one instant. */
export function resolveCalendarLocalDateTime(date: string, hour: number, minute: number, second: number, millisecond: number, timeZone: string): number {
  const local = parseCalendarDate(date) + hour * 3_600_000 + minute * MINUTE + second * 1000 + millisecond;
  const matches: number[] = [];
  for (let offset = -36; offset <= 36; offset += 3) {
    const probe = local + offset * 3_600_000;
    const parts = zoneParts(probe, timeZone);
    const represented = utcMs(parts.year, parts.month - 1, parts.day) + parts.hour * 3_600_000 + parts.minute * MINUTE + parts.second * 1000 + ((probe % 1000) + 1000) % 1000;
    const candidate = probe + (local - represented);
    const exact = zoneParts(candidate, timeZone);
    if (exact.year === Number(date.slice(0, 4)) && exact.month === Number(date.slice(5, 7)) && exact.day === Number(date.slice(8, 10)) && exact.hour === hour && exact.minute === minute && exact.second === second && !matches.includes(candidate)) matches.push(candidate);
  }
  if (matches.length !== 1) throw Error(matches.length ? `Local time ${date} ${String(hour).padStart(2,"0")}:${String(minute).padStart(2,"0")} is ambiguous in ${timeZone}.` : `Local time does not exist in ${timeZone}.`);
  return matches[0];
}
function moveCalendarInstantByLocalDays(ms: number, days: number, timeZone: string, deltaMinutes = 0): number {
  if (!Number.isInteger(days)) throw Error("Day increment must be an integer.");
  const parts = zoneParts(ms, timeZone);
  let targetDate = addCalendarDays(calendarDateInZone(ms, timeZone), days);
  const localMinute = parts.hour * 60 + parts.minute + deltaMinutes;
  targetDate = addCalendarDays(targetDate, Math.floor(localMinute / 1440));
  const minuteOfDay = ((localMinute % 1440) + 1440) % 1440;
  return resolveCalendarLocalDateTime(targetDate, Math.floor(minuteOfDay / 60), minuteOfDay % 60, parts.second, ms % 1000, timeZone);
}

/** Calendar units follow zoned boundaries; clock units follow elapsed time through DST. */
export function getCalendarTimeAxis(date:string,timeZone:string,scale:CalendarTimeScale={unit:"year"}):CalendarTimeAxis {
  const base=parseCalendarDate(date),anchor=new Date(base),unit=scale?.unit,step=scale?.step??1;
  const defaults={year:5,month:12,day:7,hour:8,minute:12};
  if(!Object.hasOwn(defaults,unit))throw Error("Unknown Calendar timeScale unit.");
  const count=scale.count??defaults[unit];
  if(!Number.isInteger(step)||step<1||step>120)throw Error("Calendar timeScale.step must be an integer from 1 to 120.");
  if(!Number.isInteger(count)||count<1||count>120)throw Error("Calendar timeScale.count must be an integer from 1 to 120.");
  const year=anchor.getUTCFullYear(),month=anchor.getUTCMonth();
  const clockStart=unit==="hour"||unit==="minute"?getCalendarDay(date,timeZone).startMs:0;
  const boundary=(index:number)=>{
    if(unit==="hour"||unit==="minute")return clockStart+index*step*(unit==="hour"?60:1)*MINUTE;
    const day=unit==="year"?utcMs(year+index*step,0,1):unit==="month"?utcMs(year,month+index*step,1):base+index*step*DAY;
    const y=new Date(day).getUTCFullYear();
    if(y<1||y>10000||y===10000&&day!==utcMs(10000,0,1))throw Error("Calendar timeScale exceeds the supported year range.");
    return midnightBoundary(day,timeZone);
  };
  const bounds=Array.from({length:count+1},(_,index)=>boundary(index));
  if(bounds.some((value,index)=>index>0&&value<=bounds[index-1]))throw Error("Calendar timeScale includes a skipped calendar unit in this timezone.");
  const maximum=midnightBoundary(utcMs(10000,0,1),timeZone);
  if(bounds[bounds.length-1]>maximum)throw Error("Calendar timeScale exceeds the supported year range.");
  const label=(ms:number)=>unit==="minute"||unit==="hour"?formatCalendarTime(ms,timeZone,true):new Intl.DateTimeFormat("en-GB",{timeZone,...(unit==="year"?{year:"numeric"}:unit==="month"?{month:"short",year:"numeric"}:{day:"numeric",month:"short"})}).format(ms);
  return {startMs:bounds[0],endMs:bounds[count],ticks:bounds.slice(0,-1).map((startMs,index)=>({startMs,endMs:bounds[index+1],label:label(startMs)}))};
}

/** Position in equal calendar-unit columns, using actual elapsed time within each column. */
export function calendarTimePosition(instant:number,axis:CalendarTimeAxis):number {
  if(!Number.isFinite(instant))throw Error("Calendar position requires a finite timestamp.");
  if(instant<=axis.startMs)return 0;if(instant>=axis.endMs)return 1;
  const index=axis.ticks.findIndex(tick=>instant<tick.endMs),tick=axis.ticks[index];
  return (index+(instant-tick.startMs)/(tick.endMs-tick.startMs))/axis.ticks.length;
}

export function getCalendarTickStep(view:CalendarView,scale?:CalendarTimeScale):number {
  if(!scale)return 60;
  if(view==="timeline")return 60;
  if(!["hour","minute"].includes(scale.unit)||scale.count!==undefined)throw Error("Use Timeline for calendar units or a timeScale.count.");
  const minutes=(scale.unit==="hour"?60:1)*(scale.step??1);
  if(!Number.isInteger(scale.step??1)||!Number.isInteger(minutes)||minutes<15||minutes>120)throw Error("Hour-grid tick spacing must be between 15 and 120 minutes with an integer unit step.");
  return minutes;
}

export function navigateCalendarTimeline(date:string,timeZone:string,scale:CalendarTimeScale|undefined,direction:-1|1):string {
  if(direction!==1&&direction!==-1)throw Error("Calendar direction must be -1 or 1.");
  const axis=getCalendarTimeAxis(date,timeZone,scale),unit=scale?.unit??"year",step=scale?.step??1,count=axis.ticks.length;
  const d=new Date(parseCalendarDate(date));
  const next=unit==="year"?utcMs(d.getUTCFullYear()+direction*step*count,0,1):unit==="month"?utcMs(d.getUTCFullYear(),d.getUTCMonth()+direction*step*count,1):unit==="day"?parseCalendarDate(date)+direction*step*count*DAY:parseCalendarDate(date)+direction*DAY;
  const y=new Date(next).getUTCFullYear();if(y<1||y>9999)return date;
  const value=dateString(next);
  try{getCalendarTimeAxis(value,timeZone,scale);return value;}catch{return date;}
}
