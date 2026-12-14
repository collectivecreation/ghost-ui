"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { Button as BaseButton } from "@base-ui/react/button";
import { ChevronDown, ChevronLeft, ChevronRight, Check, Clock, GripVertical, CalendarDays, Pencil, MapPin, Link2, Users, Globe2, FileText, StickyNote, Plus, X } from "lucide-react";
import { Avatar } from "./avatar";
import { Button, IconButton } from "./button";
import { Dialog } from "./dialog";
import { Drawer } from "./drawer";
import { DatePicker } from "./date-picker";
import { Popover } from "./popover";
import { EmptyState } from "./empty-state";
import { Link } from "./link";
import { Separator } from "./separator";
import { Select } from "./select";
import { SharedBackground } from "./shared-background";
import type { CalendarDataOptions, CalendarDay, CalendarEvent, CalendarInterval, CalendarSegment, CalendarView, CalendarResponse, CalendarResource } from "./calendar.types";
import {
  addCalendarDays,
  assignCalendarLanes,
  getCalendarOverlapLayout,
  getCalendarLaneLimit,
  getCalendarMonthBudget,
  changeCalendarEvent,
  calendarDateInZone,
  calendarResourceFor,
  normalizeCalendarEvent,
  parseCalendarTimestamp,
  formatCalendarTime,
  getCalendarDates,
  getCalendarDay,
  navigateCalendarDate,
  splitCalendarInterval,
  todayCalendarDate,
  resolveCalendarLocalDateTime,
  toCalendarInterval,
  validateCalendarData,
  validateCalendarInteractionSettings,
} from "./calendar.utils";
import { getCalendarTimeAxis, calendarTimePosition, getCalendarTickStep, navigateCalendarTimeline } from "./calendar.utils";
import type { CalendarTimeScale, CalendarTimeAxis } from "./calendar.types";
import { Astroid } from "./internal/astroid";
import "./calendar.css";
import { TooltipHint } from "./tooltip";

const MINUTE = 60_000;
const defaultTimelineScale: CalendarTimeScale = {unit:"hour", count:24};
const CalendarTickContext=React.createContext(60);
function clockZone(day:CalendarDay,timeZone:string){return new Intl.DateTimeFormat("en-GB",{timeZone,timeZoneName:"shortOffset"}).formatToParts(new Date(day.startMs)).find(part=>part.type==="timeZoneName")?.value;}
function useClockTicks(day:CalendarDay,timeZone:string){const step=React.useContext(CalendarTickContext);if(step===60)return day.ticks;const ticks=Array.from({length:Math.ceil(day.minutes/step)},(_,index)=>({minute:index*step,label:formatCalendarTime(day.startMs+index*step*MINUTE,timeZone)}));return ticks.map(tick=>({...tick,label:ticks.filter(other=>other.label===tick.label).length>1?formatCalendarTime(day.startMs+tick.minute*MINUTE,timeZone,true):tick.label}));}
type SelectTarget = HTMLElement;
type ChangeAction = "move" | "resize-start" | "resize-end";
type ActiveGesture = {event: CalendarEvent; snapshot: string; action: ChangeAction; x: number; y: number; pointerId: number; signature: unknown[]};

function dateAtPointer(target: HTMLElement, x: number) {
  if (!target.matches("[data-calendar-month-span], [data-calendar-date-span]")) return target.dataset.date;
  const row = target.closest<HTMLElement>(".ui-calendar__month-row, .ui-calendar__dated-grid");
  const weekStart = target.dataset.weekStart;
  if (!row || !weekStart) return undefined;
  const rect = row.getBoundingClientRect();
  let fraction = (x - rect.left) / Math.max(1, rect.width);
  if (getComputedStyle(row).direction === "rtl") fraction = 1 - fraction;
  const columns=Number(row.dataset.dateColumns)||7;
  return addCalendarDays(weekStart, Math.max(0, Math.min(columns-1, Math.floor(fraction * columns))));
}

function trackInstant(target: HTMLElement, y: number, timeZone: string) {
  const day = getCalendarDay(target.dataset.date!, timeZone);
  const rect = target.getBoundingClientRect();
  const start = Number(target.dataset.windowStart) || 0;
  const end = Number(target.dataset.windowEnd) || day.minutes;
  const minute = Math.max(start, Math.min(end, start + (y - rect.top) / Math.max(1, rect.height) * (end - start)));
  return {day, rect, start, end, instant: day.startMs + minute * MINUTE};
}
export interface CalendarProps extends CalendarDataOptions {
  style?: React.CSSProperties;
  renderEvent?: (event: CalendarEvent, context: {compact: boolean; view: CalendarView; timeZone: string}) => React.ReactNode;
  renderEventDetails?: (event:CalendarEvent,context:{timeZone:string;resources?:readonly CalendarResource[]})=>React.ReactNode;
  /** Compose an editor using the parent Dialog/Drawer presentation; close returns to Details. */
  renderEventEditor?: (event:CalendarEvent,close:()=>void,context:{presentation:"dialog"|"drawer"})=>React.ReactNode;
}
type GestureContextValue = {
  enabled: boolean;
  snapDuration: number;
  start: (event: CalendarEvent, action: "move" | "resize-start" | "resize-end", pointer: PointerEvent, element: HTMLElement) => void;
  keyboard: (event: CalendarEvent, action: "move" | "resize-start" | "resize-end", days: number, minutes: number) => void;
  consumeClick: () => boolean;
};
const GestureContext = React.createContext<GestureContextValue>({enabled:false,snapDuration:15,start:()=>{},keyboard:()=>{},consumeClick:()=>false});

function joinClasses(...classes: Array<string | undefined>) {
  const value = classes.filter(Boolean).join(" ");
  return value || undefined;
}

function dateLabel(date: string, timeZone: string, options: Intl.DateTimeFormatOptions = { weekday: "long", month: "long", day: "numeric", year: "numeric" }) {
  return new Intl.DateTimeFormat("en-US", { timeZone, ...options }).format(new Date(getCalendarDay(date, timeZone).startMs));
}

function shortDateLabel(date: string, timeZone: string) {
  return new Intl.DateTimeFormat("en-GB",{timeZone,weekday:"short",month:"short",day:"numeric"}).format(new Date(getCalendarDay(date,timeZone).startMs)).replace(",","");
}

function eventTime(event: CalendarEvent, timeZone: string) {
  if (event.allDay) return "All day";
  const interval = toCalendarInterval(event, timeZone);
  const showOffset = getCalendarDay(calendarDateInZone(interval.startMs, timeZone), timeZone).minutes !== 1440;
  const start = formatCalendarTime(interval.startMs, timeZone, showOffset);
  if (!event.end) return `${start} · duration not specified`;
  return `${start}–${formatCalendarTime(interval.endMs, timeZone, showOffset)}`;
}

function eventDateText(event: CalendarEvent, timeZone: string, includeTime = true) {
  if (event.allDay) return event.end ? `${dateLabel(event.start, timeZone)} – ${dateLabel(addCalendarDays(event.end, -1), timeZone)}` : dateLabel(event.start, timeZone);
  const interval = toCalendarInterval(event, timeZone);
  const startDate = calendarDateInZone(interval.startMs, timeZone);
  const endDate = calendarDateInZone(interval.endMs, timeZone);
  return `${dateLabel(startDate, timeZone)}${!interval.point && endDate !== startDate ? ` – ${dateLabel(endDate, timeZone)}` : ""}${includeTime ? ` · ${eventTime(event, timeZone)}` : ""}`;
}

function responseLabel(response:CalendarResponse|undefined) {
  return response === "confirmed" ? "Going" : response === "tentative" ? "Maybe" : response === "declined" ? "Not going" : response === "needs-action" ? "Needs reply" : undefined;
}
function auditTime(value:string,timeZone:string) { const instant=new Date(value); return Number.isFinite(instant.getTime()) ? new Intl.DateTimeFormat("en-GB",{timeZone,hour:"2-digit",minute:"2-digit"}).format(instant) : value; }
function actorLabel(event:CalendarEvent) { if(event.creator?.kind==="external")return [event.creator.label||"External event",event.creator.provider].filter(Boolean).join(" · "); return event.creator?.label || (event.creator?.kind === "ai" ? "AI" : event.creator?.kind === "user" ? "You" : event.creator?.kind === "contact" ? "Contact" : event.creator?.kind === "unknown" ? "Unknown creator" : undefined); }

const calendarViews: readonly {value:CalendarView;label:string}[] = [{value:"agenda",label:"Agenda"},{value:"day",label:"Day"},{value:"three-day",label:"3 days"},{value:"week",label:"Week"},{value:"month",label:"Month"},{value:"schedule",label:"Resources"},{value:"timeline",label:"Timeline"}];
function zoneLabel(date:string,timeZone:string) {
  let day:CalendarDay;try{day=getCalendarDay(date,timeZone);}catch{return timeZone;}
  const offset=new Intl.DateTimeFormat("en-GB",{timeZone,timeZoneName:"shortOffset"}).formatToParts(new Date((day.startMs+day.endMs)/2)).find(part=>part.type==="timeZoneName")?.value;
  return [timeZone.split("/").at(-1)?.replaceAll("_"," "),offset].filter(Boolean).join(" · ");
}
type CalendarLayout = {activeId:string|null;maximum:"auto"|number;monthLimit:"auto"|number;coarse:boolean;active:boolean;bounded:boolean;selectedId:string|null;touchEditId:string|null};
const CalendarLayoutContext=React.createContext<CalendarLayout>({activeId:null,maximum:"auto",monthLimit:"auto",coarse:false,active:false,bounded:false,selectedId:null,touchEditId:null});

function useCalendarSize(ref:React.RefObject<HTMLElement|null>) {
  const [size,setSize]=React.useState({width:0,height:0});
  React.useLayoutEffect(()=>{
    const element=ref.current;if(!element)return;
    const measure=()=>{const rect=element.getBoundingClientRect();setSize(old=>old.width===rect.width&&old.height===rect.height?old:{width:rect.width,height:rect.height});};
    measure();if(typeof ResizeObserver==="undefined")return;
    const observer=new ResizeObserver(measure);observer.observe(element);return()=>observer.disconnect();
  },[ref]);return size;
}

function useCalendarViewport() {
  const [state,setState]=React.useState({coarse:false,drawer:false,height:0});
  React.useEffect(()=>{
    const media=window.matchMedia("(pointer: coarse)");
    const update=()=>{const width=window.visualViewport?.width??window.innerWidth,height=window.visualViewport?.height??window.innerHeight;setState({coarse:media.matches,drawer:width<=640||height<420||(media.matches&&width<768),height});};
    update();media.addEventListener?.("change",update);window.addEventListener("resize",update);window.visualViewport?.addEventListener("resize",update);
    return()=>{media.removeEventListener?.("change",update);window.removeEventListener("resize",update);window.visualViewport?.removeEventListener("resize",update);};
  },[]);return state;
}

function CalendarZoneSelect({options,value,onChange,className}:{options:readonly {value:string;label:string}[];value:string;onChange:(value:string)=>void;className:string}) {
  return <Select.Root items={options} value={value} onValueChange={next=>{if(typeof next==="string")onChange(next);}}><Select.Trigger compact variant="ghost" className={className} aria-label="Calendar timezone"><Select.Value/><Select.Icon><ChevronDown aria-hidden="true"/></Select.Icon></Select.Trigger><Select.Portal><Select.Positioner><Select.Popup>{options.map(option=><Select.Item key={option.value} value={option.value}><Select.ItemText>{option.label}</Select.ItemText><Select.ItemIndicator/></Select.Item>)}</Select.Popup></Select.Positioner></Select.Portal></Select.Root>;
}

function CalendarToolbar({date,selectedDate,timeZone,view,onDateChange,onViewChange,timeZoneOptions,onTimeZoneChange,onCreate,compactActions=false,timeScale}:{date:string;selectedDate:string;timeZone:string;view:CalendarView;onDateChange?:CalendarProps["onDateChange"];onViewChange?:CalendarProps["onViewChange"];timeZoneOptions?:CalendarProps["timeZoneOptions"];onTimeZoneChange?:CalendarProps["onTimeZoneChange"];onCreate?:()=>void;compactActions?:boolean;timeScale?:CalendarTimeScale}) {
  const [dateOpen,setDateOpen]=React.useState(false);
  const navigate=(direction:-1|1)=>view==="timeline"?navigateCalendarTimeline(date,timeZone,timeScale,direction):navigateCalendarDate(date,view,direction);
  const label=view==="timeline"?(()=>{const axis=getCalendarTimeAxis(date,timeZone,timeScale);return new Intl.DateTimeFormat("en-GB",{timeZone,...(timeScale?.unit===undefined||timeScale.unit==="year"?{year:"numeric" as const}:timeScale.unit==="month"?{month:"short" as const,year:"numeric" as const}:{day:"numeric" as const,month:"short" as const,year:"numeric" as const})}).formatRange(new Date(axis.startMs),new Date(axis.endMs-1));})():view==="month"?dateLabel(date,timeZone,{month:"short",year:"numeric"}):view==="three-day"?`${Number(date.slice(8))}–${Number(addCalendarDays(date,2).slice(8))} ${dateLabel(date,timeZone,{month:"short"})}`:view==="week"?`${Number(getCalendarDates(date,"week")[0].slice(8))}–${Number(getCalendarDates(date,"week")[6].slice(8))} ${dateLabel(date,timeZone,{month:"short"})}`:shortDateLabel(selectedDate,timeZone);
  const choices=(Array.isArray(timeZoneOptions)?timeZoneOptions:[timeZone]).flatMap(option=>{
    try {const value=typeof option==="string"?option:option?.value;if(typeof value!=="string"||!value.trim())return [];new Intl.DateTimeFormat("en",{timeZone:value});return [{value,label:typeof option==="string"?zoneLabel(selectedDate,value):option.label}].filter(item=>typeof item.label==="string");}catch{return [];}
  });
  if(!choices.some(option=>option.value===timeZone))choices.unshift({value:timeZone,label:zoneLabel(selectedDate,timeZone)});
  const zones=choices.filter((option,index)=>choices.findIndex(candidate=>candidate.value===option.value)===index);
  return <header className="ui-calendar__header">
    <div className="ui-calendar__header-primary">
      <Popover.Root open={dateOpen} onOpenChange={setDateOpen}>
        <Popover.Trigger render={<Button type="button" variant="ghost" className="ui-calendar__date-trigger" aria-label={`Choose calendar date, ${label}`} trailingIcon={<ChevronDown/>}/>}><span className="ui-calendar__date-full">{label}</span><span className="ui-calendar__date-short" aria-hidden="true">{view==="month"||(view==="timeline"&&(timeScale?.unit??"year")==="year")?label:dateLabel(selectedDate,timeZone,{day:"numeric",month:"short"})}</span></Popover.Trigger>
        <Popover.Portal><Popover.Positioner sideOffset={8}><Popover.Popup className="ui-calendar__date-popup" aria-label="Choose calendar date"><Popover.Arrow/><Popover.Core><DatePicker embedded value={selectedDate} onValueChange={value=>{if(typeof value==="string"){onDateChange?.(value);setDateOpen(false);}}}/></Popover.Core><Popover.Footer><div className="ui-calendar__date-footer"><Button type="button" variant="ghost" disabled={!onDateChange} onClick={()=>{onDateChange?.(todayCalendarDate(timeZone));setDateOpen(false);}}>Today</Button>{onTimeZoneChange&&zones.length>1?<CalendarZoneSelect options={zones} value={timeZone} onChange={onTimeZoneChange} className="ui-calendar__date-zone-select"/>:<span className="ui-calendar__date-zone">{timeZone}</span>}</div></Popover.Footer></Popover.Popup></Popover.Positioner></Popover.Portal>
      </Popover.Root>
      <div className="ui-calendar__date-nav" role="group" aria-label="Navigate calendar dates">{([-1,1] as const).map(direction=><IconButton key={direction} type="button" variant="ghost" size="icon" icon={direction<0?<ChevronLeft/>:<ChevronRight/>} aria-label={direction<0?"Previous date":"Next date"} disabled={!onDateChange||navigate(direction)===date} onClick={()=>onDateChange?.(navigate(direction))}/>)}</div>
      <Button type="button" variant="ghost" className="ui-calendar__today" disabled={!onDateChange} onClick={()=>onDateChange?.(todayCalendarDate(timeZone))}>Today</Button>
    </div>
    <nav className="ui-calendar__controls" aria-label="Calendar navigation">
      {onTimeZoneChange&&zones.length>1?<CalendarZoneSelect options={zones} value={timeZone} onChange={onTimeZoneChange} className="ui-calendar__zone-trigger"/>:<TooltipHint content={timeZone}><span className="ui-calendar__header-meta">{new Intl.DateTimeFormat("en-GB",{timeZone,timeZoneName:"shortOffset"}).formatToParts(new Date(getCalendarDay(selectedDate,timeZone).startMs)).find(part=>part.type==="timeZoneName")?.value}</span></TooltipHint>}
      <Select.Root items={calendarViews} value={view} disabled={!onViewChange} onValueChange={value=>{if(value)onViewChange?.(value as CalendarView);}}><Select.Trigger compact variant="ghost" className="ui-calendar__view-select" aria-label="Calendar view" aria-description={`Current view: ${calendarViews.find(item=>item.value===view)?.label}`}><span className="ui-calendar__view-label"><Select.Value/></span><Select.Icon className="ui-calendar__view-icon" aria-hidden="true"><CalendarDays/></Select.Icon><Select.Icon className="ui-calendar__view-chevron"/></Select.Trigger><Select.Portal><Select.Positioner><Select.Popup>{calendarViews.map(option=><Select.Item key={option.value} value={option.value}><Select.ItemText>{option.label}</Select.ItemText><Select.ItemIndicator/></Select.Item>)}</Select.Popup></Select.Positioner></Select.Portal></Select.Root>
      {onCreate&&(compactActions?<IconButton type="button" variant="ghost" icon={<Plus/>} aria-label="Add event" onClick={onCreate}/>:<Button type="button" variant="ghost" leadingIcon={<Plus/>} aria-label="Add event" onClick={onCreate}>New event</Button>)}
    </nav>
  </header>;
}

const CalendarEventRenderContext = React.createContext<CalendarProps["renderEvent"]>(undefined);
const CalendarViewContext = React.createContext<CalendarView>("agenda");

function EventButton({ event: inputEvent, timeZone, onSelect, className, style, compact = false, segment, monthContinuation, monthWeekStart, dateSpanStart, resizeEdges, timeLabel, selectable = true }: {
  event: CalendarEvent;
  selectable?:boolean;
  timeLabel?:string;
  timeZone: string;
  onSelect: (event: CalendarEvent, target: SelectTarget) => void;
  className?: string;
  style?: React.CSSProperties;
  compact?: boolean;
  segment?: CalendarSegment;
  monthContinuation?: string;
  monthWeekStart?: string;
  dateSpanStart?: string;
  resizeEdges?: {start:boolean;end:boolean};
}) {
  const event = normalizeCalendarEvent(inputEvent);
  const renderEvent = React.useContext(CalendarEventRenderContext);
  const calendarView = React.useContext(CalendarViewContext);
  const gestures = React.useContext(GestureContext);
  const layout = React.useContext(CalendarLayoutContext);
  const continuation = monthContinuation ?? ([segment?.continuesBefore ? "Continues from previous day" : undefined, segment?.continuesAfter ? "Continues into next day" : undefined].filter(Boolean).join("; ") || undefined);
  const compactMarker=!!segment&&(segment.point||segment.endMinute-segment.startMinute<18);
  const canEdit = gestures.enabled && event.editable !== false && calendarView !== "agenda" && calendarView !== "timeline";
  const begin = (action: "move" | "resize-start" | "resize-end") => (pointer: React.PointerEvent<HTMLElement>) => {
    if (!canEdit || pointer.button !== 0 || pointer.isPrimary === false) return;
    gestures.start(inputEvent, action, pointer.nativeEvent, pointer.currentTarget);
  };
  const handleKey = (key: React.KeyboardEvent<HTMLElement>, action: "move" | "resize-start" | "resize-end" = "move") => {
    if (!canEdit) return;
    if (key.key === "Escape") { key.preventDefault(); return; }
    if (action !== "move") {
      const dateStep=event.allDay||calendarView==="month";
      const delta = dateStep ? key.key === "ArrowLeft" ? -1 : key.key === "ArrowRight" ? 1 : 0 : key.key === "ArrowUp" ? -gestures.snapDuration : key.key === "ArrowDown" ? gestures.snapDuration : 0;
      if (delta) { key.preventDefault(); key.stopPropagation(); gestures.keyboard(inputEvent, action, dateStep?delta:0, dateStep?0:delta); }
      return;
    }
    if (!key.altKey) return;
    const days = key.key === "ArrowLeft" ? -1 : key.key === "ArrowRight" ? 1 : 0;
    const minutes = key.key === "ArrowUp" ? -gestures.snapDuration : key.key === "ArrowDown" ? gestures.snapDuration : 0;
    if (days || minutes) { key.preventDefault(); key.stopPropagation(); gestures.keyboard(inputEvent, "move", days, minutes); }
  };
  const positioned=!!className?.includes("--positioned");
  const dateEdge=event.allDay||calendarView==="month";
  const resizeStyle=(edge:"start"|"end"):React.CSSProperties=>style?.top!==undefined&&!dateEdge
    ? {top:edge==="start"?0:undefined,bottom:edge==="end"?0:undefined,left:0,right:"var(--calendar-resize-end-inset,0px)",height:"min(50%,var(--calendar-resize-target,8px))"}
    : {top:0,bottom:0,...(edge==="start"?{left:0}:{right:0}),width:"min(50%,var(--calendar-resize-target,8px))"};
  const handleClass=(edge:"start"|"end")=>joinClasses("ui-calendar__resize-handle",`ui-calendar__resize-handle--${edge}`,style?.top!==undefined&&!dateEdge?"ui-calendar__resize-handle--timed":undefined,dateEdge?"ui-calendar__resize-handle--date":undefined);
  const control=<>
    <TooltipHint content={<>{event.title}<br />{eventTime(event, timeZone)}</>}><BaseButton
      type="button" disabled={!selectable}
      className={joinClasses("ui-calendar__event", compact ? "ui-calendar__event--compact" : undefined, canEdit&&positioned?className?.split(" ").filter(name=>name!=="ui-calendar__event--positioned").join(" "):className)}
      data-event-id={event.id}
      data-inspected={layout.selectedId===event.id?"true":undefined}
      data-calendar-event={event.id}
      data-calendar-month-span={!canEdit && className?.includes("month-span") ? "true" : undefined}
      data-calendar-date-span={!canEdit&&dateSpanStart?"true":undefined}
      data-week-start={monthWeekStart??dateSpanStart}
      data-kind={event.kind ?? "event"}
      data-ai-scheduling={event.scheduling?.state}
      data-proposal={event.proposal ? "true" : undefined}
      data-creator={event.creator?.kind}
      data-participation={event.participation?.response}
      data-attendance={event.attendance}
      data-time-proposal={event.action?.kind==="reschedule"?"true":undefined}
      data-gesture-original={layout.activeId===event.id?"true":undefined}
      aria-haspopup={selectable?"dialog":undefined}
      aria-label={`${event.title}, ${eventDateText(event, timeZone)}${event.proposal ? `, proposal by ${actorLabel({...event,creator:event.proposal.proposedBy}) ?? "unknown"}` : event.creator ? `, created by ${actorLabel(event)}` : ""}${event.participation ? `, ${responseLabel(event.participation.response)}` : ""}${event.attendance ? `, ${event.attendance === "attended" ? "Attended" : "Did not attend"}` : ""}${continuation ? `, ${continuation}` : ""}`}
      style={canEdit?undefined:style}
      onClick={(click) => { if (gestures.consumeClick()) { click.preventDefault(); return; } onSelect(inputEvent, click.currentTarget); }}
      onPointerDown={begin("move")}
      onKeyDown={handleKey}
    >
      <span className="ui-calendar__event-content">
      {renderEvent ? renderEvent(inputEvent, {compact, view: calendarView, timeZone}) : <><span className="ui-calendar__event-title">{event.title}</span>{compact&&event.action?.kind==="reschedule"&&<Clock className="ui-calendar__compact-proposal" aria-hidden="true"/>}{compact&&calendarView==="month"&&!event.allDay&&<span className="ui-calendar__event-compact-time">{formatCalendarTime(toCalendarInterval(event,timeZone).startMs,timeZone)}</span>}{!compact && calendarView!=="agenda" && <span className="ui-calendar__event-meta"><span className="ui-calendar__event-time-full">{timeLabel??eventTime(event, timeZone)}{!segment&&event.location ? ` · ${event.location}` : ""}</span><span className="ui-calendar__event-time-short" aria-hidden="true">{event.allDay?"All day":formatCalendarTime(toCalendarInterval(event,timeZone).startMs,timeZone)}</span></span>}{!compact&&calendarView!=="agenda"&&!segment&&!event.proposal&&!!event.participants?.length&&<span className="ui-calendar__event-avatars" aria-hidden="true">{event.participants.slice(0,3).map(participant=><Avatar key={participant.id} name={participant.label} src={participant.avatar} seed={participant.id} kind="human" size="xs" aria-hidden="true" />)}{event.participants.length>3&&<span>+{event.participants.length-3}</span>}</span>}</>}
      {event.proposal && <span className="ui-calendar__event-state">{event.proposal.proposedBy.kind === "ai" ? "AI suggestion" : "Proposal"}</span>}
      {calendarView!=="agenda"&&!segment&&!event.proposal&&!event.subtitle && event.creator && <span className="ui-calendar__event-state">{compact ? (event.creator.kind === "ai" ? "AI" : actorLabel(event)) : `Created by ${actorLabel(event)}`}</span>}
      {!compact&&!event.participation&&event.subtitle&&<span className="ui-calendar__event-state">{event.subtitle}</span>}
      {!compact&&!event.participation&&!event.subtitle&&calendarView==="agenda"&&event.creator&&<span className="ui-calendar__event-state">Created by {actorLabel(event)}</span>}
      {!compact&&event.participation && <span className="ui-calendar__event-state">{responseLabel(event.participation.response)}{event.subtitle?` · ${event.subtitle}`:""}{event.action?.kind==="reschedule"?" · Proposed another time":""}</span>}
      {!segment&&!event.proposal&&event.participation?.respondedBy?.kind==="ai"&&<span className="ui-calendar__event-state">Replied by AI</span>}
      {!segment&&event.attendance && <span className="ui-calendar__event-state">{event.attendance === "attended" ? "Attended" : "Did not attend"}</span>}
      {continuation && <span className="ui-calendar__event-continuation">{continuation}</span>}
      </span>
      <span className="ui-calendar__event-indicators" aria-hidden="true">{(event.creator?.kind==="ai"||event.proposal?.proposedBy.kind==="ai"||event.participation?.respondedBy?.kind==="ai")&&<Astroid/>}{event.participation?.response==="needs-action"&&<Clock/>}</span>
    </BaseButton></TooltipHint>
    {canEdit&&positioned&&!compactMarker&&<button type="button" className="ui-calendar__move-handle ui-button-tone" aria-label={`Move ${event.title}`} onPointerDown={begin("move")} onKeyDown={handleKey} onClick={click=>click.stopPropagation()}><GripVertical aria-hidden="true"/></button>}
    {canEdit && !compactMarker && (!compact || event.allDay || calendarView === "month") && (resizeEdges?.start??!segment?.continuesBefore) && (event.end||event.allDay) && <button type="button" className={handleClass("start")} style={resizeStyle("start")} aria-label={`Resize ${event.title} start`} onPointerDown={begin("resize-start")} onKeyDown={key => handleKey(key,"resize-start")} />}
    {canEdit && !compactMarker && (!compact || event.allDay || calendarView === "month") && (resizeEdges?.end??!segment?.continuesAfter) && (event.end||event.allDay) && <button type="button" className={handleClass("end")} style={resizeStyle("end")} aria-label={`Resize ${event.title} end`} onPointerDown={begin("resize-end")} onKeyDown={key => handleKey(key,"resize-end")} />}
  </>;
  return canEdit ? <span className={joinClasses("ui-calendar__event-wrap",positioned?"ui-calendar__event-wrap--positioned":className)} data-touch-edit={layout.touchEditId===event.id||layout.activeId===event.id?"true":undefined} data-calendar-month-span={className?.includes("month-span") ? "true" : undefined} data-calendar-date-span={dateSpanStart?"true":undefined} data-week-start={monthWeekStart??dateSpanStart} style={style}>{control}</span> : control;
}

function CalendarError({ message, className }: { message: string; className?: string }) {
  return <section className={joinClasses("ui-calendar", className)} aria-label="Calendar error"><p className="ui-calendar__error" role="alert">Calendar data could not be shown. {message}</p></section>;
}

function AllDayRow({events,timeZone,onSelect,label="All day",rows=events.length,date,resourceId,onSlotSelect,onShowMore,visibleSpanId}:{events:readonly CalendarEvent[];timeZone:string;onSelect:(event:CalendarEvent,target:SelectTarget)=>void;label?:string;rows?:number;date?:string;resourceId?:string;onSlotSelect?:CalendarProps["onSlotSelect"];onShowMore?:(date:string,target:SelectTarget,ids?:readonly string[])=>void;visibleSpanId?:string|null}) {
  if(!rows)return null;
  const selectSlot=()=>{if(date)onSlotSelect?.({start:date,end:addCalendarDays(date,1),allDay:true,...(resourceId?{resourceId}:{})});};
  const shown=events[0],wideHidden=events.length-(visibleSpanId===undefined?(shown?1:0):visibleSpanId?1:0),narrowHidden=Math.max(0,events.length-1);
  return <div className="ui-calendar__all-day" data-calendar-all-day-cell={date?"true":undefined} data-date={date} data-resource-id={resourceId??"events"} data-calendar-unassigned={resourceId===undefined?"true":undefined}>
    <strong>{label}</strong><div className="ui-calendar__all-day-events" tabIndex={onSlotSelect?0:undefined} role={onSlotSelect?"grid":undefined} aria-label={onSlotSelect?`${dateLabel(date!,timeZone)} all-day events. Press Enter to create an all-day event.`:undefined} onKeyDown={event=>{if(event.key==="Enter"&&event.target===event.currentTarget){event.preventDefault();selectSlot();}}}>
      {onSlotSelect&&<button type="button" className="ui-calendar__all-day-create" aria-label={`Create all-day event on ${dateLabel(date!,timeZone)}`} onClick={selectSlot}/>}
      {shown&&<EventButton event={shown} timeZone={timeZone} onSelect={onSelect} compact resizeEdges={{start:date===shown.start,end:date===addCalendarDays(shown.end??addCalendarDays(shown.start,1),-1)}} monthContinuation={[date!==shown.start?"Continues from previous day":undefined,date!==addCalendarDays(shown.end??addCalendarDays(shown.start,1),-1)?"Continues into next day":undefined].filter(Boolean).join("; ")||undefined}/>}
    </div>
    {onShowMore&&date&&<>{wideHidden>0&&<Button type="button" variant="ghost" size="xs" className="ui-calendar__all-day-more ui-calendar__all-day-more--wide" aria-label={`Show all ${events.length} all-day events on ${dateLabel(date,timeZone)}`} onClick={click=>onShowMore(date,click.currentTarget,events.map(event=>event.id))}>+{wideHidden}</Button>}{narrowHidden>0&&<Button type="button" variant="ghost" size="xs" className="ui-calendar__all-day-more ui-calendar__all-day-more--narrow" aria-label={`Show all ${events.length} all-day events on ${dateLabel(date,timeZone)}`} onClick={click=>onShowMore(date,click.currentTarget,events.map(event=>event.id))}>+{narrowHidden}</Button>}</>}
  </div>;
}

function maximumTrackLanes(segments: readonly CalendarSegment[]) {
  return assignCalendarLanes(segments, 0, false).reduce((maximum, segment) => Math.max(maximum, segment.lanes), 1);
}

function timedTrackStyles(laneCounts: readonly number[], _localAxis: boolean, _baselineAxis = false): React.CSSProperties {
  const minimums = laneCounts.map(() => "minmax(0, 1fr)");
  return {
    "--calendar-track-columns": minimums.join(" "),
    "--calendar-track-min-width": "0px",
  } as React.CSSProperties;
}

type CalendarWindow = { start: number; end: number };
function calendarSlotStart(minute:number,start:number,end:number,duration:number,snap:number) {
  return Math.max(start,Math.min(end-duration,Math.floor(minute/snap)*snap));
}
function emitCalendarSlot(day:CalendarDay,minute:number,duration:number,onSlotSelect:CalendarProps["onSlotSelect"],resourceId?:string) {
  const start=day.startMs+minute*MINUTE;
  onSlotSelect?.({start:new Date(start).toISOString(),end:new Date(Math.min(day.endMs,start+duration*MINUTE)).toISOString(),allDay:false,...(resourceId?{resourceId}:{})});
}
function CalendarSlotAxis({day,window,timeZone,onSlotSelect,slotDuration=30,snapDuration=15,resourceId}:{day:CalendarDay;window:CalendarWindow;timeZone:string;onSlotSelect?:CalendarProps["onSlotSelect"];slotDuration?:number;snapDuration?:number;resourceId?:string}) {
  const [minute,setMinute]=React.useState<number|null>(null);
  React.useEffect(()=>setMinute(null),[day.date,resourceId,window.start,window.end,slotDuration,snapDuration]);
  const span=window.end-window.start;
  const snap=(value:number)=>calendarSlotStart(value,window.start,window.end,slotDuration,snapDuration);
  const pointer=(event:React.MouseEvent<HTMLDivElement>)=>{const rect=event.currentTarget.getBoundingClientRect();return snap(window.start+(event.clientY-rect.top)/Math.max(1,rect.height)*span);};
  return <div className="ui-calendar__axis" role={onSlotSelect?"button":undefined} tabIndex={onSlotSelect?0:undefined} aria-label={onSlotSelect?`Create event on ${dateLabel(day.date,timeZone)}. Use arrow keys to choose a time and Enter to create.`:undefined}
    onFocus={onSlotSelect?()=>setMinute(current=>snap(current??window.start)):undefined}
    onPointerMove={onSlotSelect?event=>{if(event.pointerType!=="touch")setMinute(pointer(event));}:undefined} onPointerLeave={event=>{if(document.activeElement!==event.currentTarget)setMinute(null);}} onBlur={()=>setMinute(null)}
    onClick={onSlotSelect?event=>emitCalendarSlot(day,pointer(event),slotDuration,onSlotSelect,resourceId):undefined}
    onKeyDown={onSlotSelect?event=>{if(event.key==="ArrowDown"||event.key==="ArrowUp"){event.preventDefault();setMinute(snap((minute??window.start)+(event.key==="ArrowDown"?snapDuration:-snapDuration)));}else if(event.key==="Enter"||event.key===" "){event.preventDefault();emitCalendarSlot(day,minute??window.start,slotDuration,onSlotSelect,resourceId);}else if(event.key==="Escape")setMinute(null);}:undefined}>
    {useClockTicks(day,timeZone).filter(tick=>tick.minute>=window.start&&tick.minute<=window.end).map(tick=><CalendarAxisTime key={tick.minute} minute={tick.minute} label={tick.label} top={`${(tick.minute-window.start)/span*100}%`}/>)}
    {onSlotSelect&&minute!==null&&<span aria-hidden="true" className="ui-calendar__axis-hover" style={{top:`${(minute-window.start)/span*100}%`,height:`${Math.min(slotDuration,window.end-minute)/span*100}%`}}/>}
  </div>;
}
function sharedWindow(segments: readonly CalendarSegment[]): CalendarWindow {
  const bounds=segments.reduce((bounds, segment) => ({ start: Math.max(0, Math.min(bounds.start, segment.startMinute)), end: Math.min(1440, Math.max(bounds.end, segment.endMinute)) }), { start: 540, end: 900 });
  return {start:Math.floor(bounds.start/60)*60,end:Math.ceil(bounds.end/60)*60};
}
function TimedColumn({ day, segments, timeZone, onSelect, onShowMore, onSlotSelect, slotDuration = 30, snapDuration = 15, resourceId, filterByResource = false, window, hideAxis = false }: { day: CalendarDay; segments: readonly CalendarSegment[]; timeZone: string; onSelect: (event: CalendarEvent, target: SelectTarget) => void; onShowMore?: (date: string, target: SelectTarget, ids?:readonly string[]) => void; onSlotSelect?: CalendarProps["onSlotSelect"]; slotDuration?: number; snapDuration?: number; resourceId?: string; filterByResource?: boolean; window?: CalendarWindow; hideAxis?: boolean }) {
  const visible = segments.filter(segment => segment.day === day.date && (!filterByResource || (segment.event.resourceId ?? undefined) === resourceId));
  const trackRef=React.useRef<HTMLDivElement>(null);
  const {width}=useCalendarSize(trackRef),layout=React.useContext(CalendarLayoutContext),view=React.useContext(CalendarViewContext);
  const maximum=getCalendarLaneLimit(width||574,view,layout.maximum,layout.coarse);
  const packed=getCalendarOverlapLayout(visible,maximum,filterByResource);
  const frozen=React.useRef(packed);if(!layout.active)frozen.current=packed;
  const {visible:lanes,groups}=layout.active?frozen.current:packed;
  // Resolve overlapping compact hit targets without inventing semantic lanes.
  const markerGroups:CalendarSegment[][]=[];
  for(const marker of lanes.filter(item=>item.point||item.endMinute-item.startMinute<18)){
    const group=markerGroups.find(items=>items[0].lane===marker.lane&&marker.startMinute<Math.max(...items.map(item=>Math.max(item.endMinute,item.startMinute+(layout.coarse?41.25:22.5)))));
    if(group)group.push(marker);else markerGroups.push([marker]);
  }
  const compactGroups=markerGroups.filter(items=>items.length>1),groupedIds=new Set(compactGroups.flatMap(items=>items.map(item=>item.event.id)));
  const [previewMinute, setPreviewMinute] = React.useState<number | null>(null);
  const [keyboardMinute, setKeyboardMinute] = React.useState<number | null>(null);
  const [overEvent,setOverEvent]=React.useState(false);
  React.useEffect(()=>{setPreviewMinute(null);setKeyboardMinute(null);},[day.date,segments,slotDuration,snapDuration,onSlotSelect]);
  const bounds = window ?? sharedWindow(visible);
  const windowStart = day.minutes !== 1440 ? 0 : bounds.start;
  const windowEnd = day.minutes !== 1440 ? day.minutes : bounds.end;
  const displayMinutes = Math.max(1, windowEnd - windowStart);
  const ticks = useClockTicks(day,timeZone).filter(tick => tick.minute >= windowStart && tick.minute <= windowEnd);
  const slotStart = (minute: number) => calendarSlotStart(minute,windowStart,windowEnd,slotDuration,snapDuration);
  const emitSlot = (minute: number) => { emitCalendarSlot(day,slotStart(minute),slotDuration,onSlotSelect,resourceId); };
  const pointerMinute = (event: {currentTarget: HTMLDivElement; clientY: number}) => { const rect=event.currentTarget.getBoundingClientRect();return windowStart+(event.clientY-rect.top)/Math.max(1,rect.height)*displayMinutes; };
  const updateHover = (event: React.PointerEvent<HTMLDivElement>) => { if(layout.active || !onSlotSelect || event.pointerType==="touch")return;setKeyboardMinute(null);setOverEvent(event.target instanceof Element && !!event.target.closest("[data-calendar-event],.ui-calendar__event-wrap,.ui-calendar__overlap-group,.ui-calendar__marker-more"));setPreviewMinute(slotStart(pointerMinute(event))); };
  return (
    <div className={joinClasses("ui-calendar__timed-column", hideAxis ? "ui-calendar__timed-column--without-axis" : undefined)} data-date={day.date} data-resource-id={resourceId ?? "events"} data-calendar-unassigned={resourceId === undefined ? "true" : undefined} data-window-start={windowStart} data-window-end={windowEnd} style={{ "--calendar-display-hours": displayMinutes / 60, "--calendar-axis-width": day.minutes===1440?undefined:"var(--space-16)" } as React.CSSProperties}>
      {!hideAxis && <CalendarSlotAxis day={day} window={{start:windowStart,end:windowEnd}} timeZone={timeZone} onSlotSelect={onSlotSelect} slotDuration={slotDuration} snapDuration={snapDuration} resourceId={resourceId}/>}
      <div ref={trackRef} className="ui-calendar__track" data-lane-limit={maximum} data-date={day.date} data-minutes={day.minutes} data-window-start={windowStart} data-window-end={windowEnd} data-resource-id={resourceId ?? "events"} data-calendar-unassigned={resourceId === undefined ? "true" : undefined} tabIndex={onSlotSelect ? 0 : undefined} role={onSlotSelect ? "grid" : undefined} aria-label={onSlotSelect ? `${dateLabel(day.date,timeZone)} timed events. Use arrow keys to choose a time and Enter to create a slot.` : undefined} onFocus={onSlotSelect ? event=>{if(event.target!==event.currentTarget)return;const minute=slotStart(keyboardMinute??previewMinute??windowStart);setOverEvent(false);setKeyboardMinute(minute);setPreviewMinute(minute);} : undefined} onBlur={event=>{if(event.target!==event.currentTarget)return;setPreviewMinute(null);setKeyboardMinute(null);setOverEvent(false);}} onPointerEnter={onSlotSelect ? updateHover : undefined} onPointerMove={onSlotSelect ? updateHover : undefined} onPointerLeave={event => {if(document.activeElement===event.currentTarget)return;setPreviewMinute(null);setKeyboardMinute(null);setOverEvent(false);}} onKeyDown={onSlotSelect ? event => { if(event.target instanceof Element&&event.target.closest("button"))return;if(event.key==="Escape"){setKeyboardMinute(null);setPreviewMinute(null);return;} if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); const next=slotStart((keyboardMinute ?? previewMinute ?? windowStart)+(event.key === "ArrowDown" ? snapDuration : -snapDuration)); setKeyboardMinute(next);setPreviewMinute(next); } else if(event.key==="Enter") { event.preventDefault(); emitSlot(keyboardMinute ?? previewMinute ?? windowStart); } } : undefined} onClick={onSlotSelect ? event => { if(event.target instanceof Element && event.target.closest("button")) return; emitSlot(pointerMinute(event)); } : undefined}>
        {ticks.filter(tick=>tick.minute>windowStart).map(tick => <span key={`line-${tick.minute}`} className="ui-calendar__grid-line" style={{ top: `${((tick.minute - windowStart) / displayMinutes) * 100}%` }} />)}
        {onSlotSelect && previewMinute !== null && <span aria-hidden="true" className="ui-calendar__slot-preview" data-over-event={overEvent?"true":undefined} data-preview={!overEvent||keyboardMinute!==null?"card":"separator"} style={{ top: `${((previewMinute - windowStart) / displayMinutes) * 100}%`, height: `${Math.min(slotDuration,windowEnd-previewMinute) / displayMinutes * 100}%` }} />}
        {lanes.filter(segment=>!groupedIds.has(segment.event.id)).map(segment => {
          const top = ((segment.startMinute - windowStart) / displayMinutes) * 100;
          const height = segment.point ? 0 : (segment.endMinute - segment.startMinute) / displayMinutes * 100;
          return <EventButton key={`${segment.event.id}-${segment.day}-${segment.lane}`} event={segment.event} timeZone={timeZone} onSelect={onSelect} segment={segment} className={joinClasses("ui-calendar__event--positioned",segment.point?"ui-calendar__event--point":segment.endMinute-segment.startMinute<18?"ui-calendar__event--tiny":undefined)} style={{ top: `${top}%`, height: `${height}%`, "--calendar-event-height":`${(segment.endMinute-segment.startMinute)*64/60}px`, "--calendar-lane": segment.lane, "--calendar-lanes": segment.lanes } as React.CSSProperties} />;
        })}
        {compactGroups.map(items=><Button key={items[0].event.id} type="button" variant="ghost" size="xs" className="ui-calendar__marker-more" style={{top:`${(items[0].startMinute-windowStart)/displayMinutes*100}%`,insetInlineStart:`calc((100% - var(--calendar-create-gutter,32px) - 2px) / ${items[0].lanes} * ${items[0].lane} + 4px)`}} aria-label={`Show ${items.length} short or point events at ${formatCalendarTime(items[0].startMs,timeZone)}`} onClick={click=>onShowMore?.(day.date,click.currentTarget,items.map(item=>item.event.id))}>{items.length} events<ChevronDown aria-hidden="true"/></Button>)}
        {groups.map(group=><div key={group.id} className="ui-calendar__overlap-group" style={{top:`${(group.startMinute-windowStart)/displayMinutes*100}%`,height:`${(group.endMinute-group.startMinute)/displayMinutes*100}%`,"--calendar-lane":group.lane,"--calendar-lanes":group.lanes} as React.CSSProperties}>
          <span className="ui-calendar__overflow-stack">
            {group.events.slice(1,3).reverse().map(event=><span key={event.id} className="ui-calendar__stack-hint" data-kind={event.kind} aria-hidden="true"/>)}
            <Button type="button" variant="subtle" className="ui-calendar__timed-more" data-kind={group.events[0].kind} data-short={(group.endMinute-group.startMinute)*64/60<28?"true":undefined} aria-label={`Show all ${group.events.length} overlapping events on ${dateLabel(day.date,timeZone)}`} onClick={click=>onShowMore?.(day.date,click.currentTarget,group.events.map(event=>event.id))}>
              <span className="ui-calendar__overflow-rails" aria-hidden="true">{group.events.slice(0,3).map(event=><i key={event.id} data-kind={event.kind}/>)}</span>
              <span className="ui-calendar__overflow-label">{group.events.length} events</span>
            </Button>
          </span>
        </div>)}
      </div>
    </div>
  );
}

function DayHeader({ day, timeZone,selected,onSelect,eventCount }: { day: CalendarDay; timeZone: string;selected?:boolean;onSelect?:()=>void;eventCount?:number }) {
  return <header className="ui-calendar__day-header"><button type="button" aria-pressed={selected} aria-label={dateLabel(day.date,timeZone)} aria-description={eventCount===undefined?undefined:`${eventCount} events`} onClick={onSelect}><span className="ui-calendar__day-long">{shortDateLabel(day.date,timeZone)}</span><span className="ui-calendar__day-short" aria-hidden="true"><span>{dateLabel(day.date,timeZone,{weekday:"short"}).slice(0,2)}</span><strong>{Number(day.date.slice(8))}</strong>{eventCount!==undefined&&<span className="ui-calendar__day-dot" data-occupied={eventCount>0} />}</span></button></header>;
}

function EventActionReview({event,timeZone,onAction}:{event:CalendarEvent;timeZone:string;onAction?:CalendarProps["onEventAction"]}) {
  const action=event.action;if(!action)return null;
  const ownTimeProposal=action.kind==="reschedule"&&action.actor.kind==="user";
  const format=(value:CalendarEvent)=>`${shortDateLabel(value.allDay?value.start:calendarDateInZone(parseCalendarTimestamp(value.start),timeZone),timeZone)} · ${eventTime(value,timeZone)}`;
  return <div className="ui-calendar__time-proposal" role="status">
    {action.kind==="reschedule"?<><dl><dt>Current</dt><dd>{format(event)}</dd><dt>Proposed</dt><dd>{format({...event,start:action.start,end:action.end})}</dd></dl><p>Your reply remains {responseLabel(event.participation?.response)??"unknown"}.</p></>:<strong>Suggested reply: {responseLabel(action.response)}</strong>}
    <span>{action.state==="pending"?"Updating…":ownTimeProposal?`Waiting for ${event.organizer?.label??"the organizer"} to accept the new time.`:`Suggested by ${action.actor.label??(action.actor.kind==="ai"?"AI":"unknown actor")}`}</span>
    {action.reason&&<span>{action.reason}</span>}{action.error&&<span role="alert">{action.error}</span>}
    {onAction&&<div className="ui-calendar__action-buttons">{(!ownTimeProposal||action.state==="failed")&&<Button type="button" variant="subtle" disabled={action.state==="pending"} onClick={()=>onAction(event,action,action.state==="failed"?"retry":"accept")}>{action.state==="failed"?"Retry":"Accept"}</Button>}<Button type="button" variant="ghost" disabled={action.state==="pending"} onClick={()=>onAction(event,action,"dismiss")}>{ownTimeProposal?"Withdraw proposal":"Dismiss"}</Button></div>}
  </div>;
}

function EventDetail({ event:inputEvent, timeZone, resources, onResponse, onSchedulingResponse, onEventAction,onEventEdit,className,showHeading=true,compact=false }: { compact?:boolean;className?:string;event:CalendarEvent;timeZone:string;resources?:CalendarProps["resources"];onResponse?:(response:Exclude<CalendarResponse,"needs-action">)=>void;onSchedulingResponse?:CalendarProps["onSchedulingResponse"];onEventAction?:CalendarProps["onEventAction"];onEventEdit?:CalendarProps["onEventEdit"];showHeading?:boolean }) {
  const event=normalizeCalendarEvent(inputEvent),resource=calendarResourceFor(event,resources),interval=toCalendarInterval(event,timeZone);
  const startDate=event.allDay?event.start:calendarDateInZone(interval.startMs,timeZone);
  const startOffset=formatCalendarTime(interval.startMs,timeZone,true).split(" ")[1],endOffset=formatCalendarTime(Math.max(interval.startMs,interval.endMs-1),timeZone,true).split(" ")[1];
  const zone=startOffset===endOffset?zoneLabel(startDate,timeZone):`${timeZone.split("/").at(-1)?.replaceAll("_"," ")} · ${startOffset} → ${endOffset}`;
  const people=event.organizer?[{...event.participants?.find(person=>person.id===event.organizer!.id),...event.organizer},...(event.participants??[]).filter(person=>person.id!==event.organizer!.id)]:event.participants??[];
  const responder=event.participation?.respondedBy;
  const participantSummary = people.length > 0 && <div className="ui-calendar__participants">
    <p className="ui-calendar__info-row"><Users aria-hidden="true"/><span>Participants</span></p>
    <div className="ui-calendar__quick-people ui-calendar__people-summary"><div className="ui-calendar__avatar-stack" aria-hidden="true">{people.slice(0,3).map(person => <Avatar key={person.id} name={person.label} src={person.avatar} seed={person.id} kind="human" size="sm" aria-hidden="true" />)}</div><span className="ui-calendar__people-count">{people.length} {people.length === 1 ? "person" : "people"}</span></div>
  </div>;
  const temporalInfo = <p className="ui-calendar__detail-date ui-calendar__info-row"><Clock aria-hidden="true"/><span className="ui-calendar__datetime"><span className="ui-calendar__date-line">{compact ? shortDateLabel(startDate,timeZone) : eventDateText(event,timeZone,false)}</span><span className="ui-calendar__datetime-separator"> · </span><span className="ui-calendar__time-line">{eventTime(event,timeZone)}{compact ? ` · ${zone.split(" · ")[1]??startOffset}` : ""}</span></span></p>;
  if(compact)return <div className="ui-calendar__quick-content">
    {temporalInfo}
    {event.location&&<p className="ui-calendar__detail-location ui-calendar__info-row"><MapPin aria-hidden="true"/><span>{event.location}</span></p>}
    {event.href&&<div className="ui-calendar__info-row"><Link2 aria-hidden="true"/><Link href={event.href} target="_blank" rel="noopener noreferrer">Open meeting link</Link></div>}
    {participantSummary}
    {(event.summary||event.notes)&&<p className="ui-calendar__quick-summary ui-calendar__info-row">{event.summary?<FileText aria-hidden="true"/>:<StickyNote aria-hidden="true"/>}<span>{event.summary||event.notes}</span></p>}
    {event.participation&&!event.proposal&&<div className="ui-calendar__response" data-event-response={event.participation.response}><span>{responseLabel(event.participation.response)}</span>{onResponse&&<div>{([["confirmed","Going"],["tentative","Maybe"],["declined","Not going"]] as const).map(([response,label])=><Button key={response} type="button" variant={event.participation?.response===response?"subtle":"ghost"} aria-pressed={event.participation?.response===response} onClick={()=>onResponse(response)}>{label}</Button>)}</div>}</div>}
    {event.action&&<EventActionReview event={inputEvent} timeZone={timeZone} onAction={onEventAction}/>}
    {event.proposal&&<div className="ui-calendar__proposal"><span>{event.proposal.reason??(event.proposal.proposedBy.kind==="ai"?"AI suggestion":"Proposed event")}</span>{event.proposal.state==="pending"&&<span role="status">Adding…</span>}{event.proposal.error&&<span role="alert">{event.proposal.error}</span>}{onSchedulingResponse&&<div><Button type="button" variant="solid" disabled={event.proposal.state==="pending"} onClick={()=>onSchedulingResponse(inputEvent,"accept")}>{event.proposal.state==="failed"?"Retry":"Add to calendar"}</Button><Button type="button" variant="ghost" disabled={event.proposal.state==="pending"} onClick={()=>onSchedulingResponse(inputEvent,"dismiss")}>Dismiss</Button></div>}</div>}
    {event.conflict&&<p className="ui-calendar__conflict">Overlaps {event.conflict.title}</p>}
  </div>;
  return <div className={joinClasses("ui-calendar__detail",className)}>
    {showHeading&&<div className="ui-calendar__detail-title-row"><h3>{event.title}</h3>{onEventEdit&&event.editable!==false&&<Button type="button" variant="ghost" onClick={()=>onEventEdit(inputEvent)}>Edit event</Button>}</div>}
    {temporalInfo}
    <TooltipHint content={timeZone}><p className="ui-calendar__detail-zone ui-calendar__info-row"><Globe2 aria-hidden="true"/><span><span className="ui-sr-only">{timeZone} · </span>{zone}</span></p></TooltipHint>
    {event.subtitle&&<p className="ui-calendar__detail-subtitle ui-calendar__info-row"><FileText aria-hidden="true"/><span>{event.subtitle}</span></p>}
    {event.summary&&<p className="ui-calendar__detail-summary ui-calendar__info-row"><FileText aria-hidden="true"/><span>{event.summary}</span></p>}
    {(event.location||event.href)&&<div className="ui-calendar__detail-venue">{event.location&&<p className="ui-calendar__detail-location ui-calendar__info-row"><MapPin aria-hidden="true"/><span>{event.location}</span></p>}{event.href&&<div className="ui-calendar__detail-link ui-calendar__info-row"><Link2 aria-hidden="true"/><Link href={event.href} target="_blank" rel="noopener noreferrer">Open related link</Link></div>}</div>}
    {resource&&<p className="ui-calendar__detail-resource ui-calendar__info-row"><CalendarDays aria-hidden="true"/><span className="ui-sr-only">Resource: </span>{resource.label}</p>}
    {people.length>0&&<div className="ui-calendar__participants"><p className="ui-calendar__info-row"><Users aria-hidden="true"/><span>Participants</span><span className="ui-calendar__people-count">{people.length} {people.length===1?"person":"people"}</span></p><ul className="ui-calendar__people" aria-label="Participants">{people.map(person=>{
      const organizer=person.id===event.organizer?.id;
      const response=event.proposal?undefined:person.id===event.participation?.participantId?event.participation.response:person.response;
      return <li key={person.id} data-participant-id={person.id} data-participant-response={response}><Avatar name={person.label} src={person.avatar} seed={person.id} kind="human" size="sm" aria-hidden="true"/><span className="ui-calendar__person-name">{person.label}</span><span className="ui-calendar__person-status">{organizer?"Organizer":""}{organizer&&response?" · ":""}{responseLabel(response)}</span></li>;
    })}</ul></div>}
    {event.notes&&<p className="ui-calendar__detail-notes ui-calendar__info-row"><StickyNote aria-hidden="true"/><span>{event.notes}</span></p>}
    {event.conflict&&<div className="ui-calendar__conflict" role="status"><strong>Overlaps {event.conflict.title}</strong>{event.conflict.start&&<span>{event.conflict.start}{event.conflict.end?`–${event.conflict.end}`:""}</span>}</div>}
    {event.participation&&!event.proposal&&<div className="ui-calendar__response" data-event-response={event.participation.response} role="group" aria-label="Your response">{onResponse?<div>{([['confirmed','Going'],['tentative','Maybe'],['declined','Not going']]as const).map(([value,label])=><Button key={value} type="button" variant={event.participation?.response===value?"subtle":"ghost"} aria-pressed={event.participation?.response===value} onClick={()=>onResponse(value)}>{label}{event.participation?.response===value&&<Check aria-hidden="true"/>}</Button>)}</div>:<span>{responseLabel(event.participation.response)}</span>}</div>}
    {event.proposal && <div className="ui-calendar__proposal" role="note"><strong>{event.proposal.proposedBy.kind === "ai" ? "AI suggestion" : "Proposal"}</strong>{event.proposal.state==="pending"&&<span role="status">Adding…</span>}{event.proposal.reason && <span>{event.proposal.reason}</span>}{event.proposal.error && <span role="alert">{event.proposal.error}</span>}{onSchedulingResponse && <div>{event.proposal.state==="failed"?<Button type="button" variant="solid" onClick={() => onSchedulingResponse(inputEvent, "accept")}>Retry</Button>:<Button type="button" variant="solid" disabled={event.proposal.state==="pending"} onClick={() => onSchedulingResponse(inputEvent, "accept")}>Accept suggestion</Button>}<Button type="button" variant="outline" disabled={event.proposal.state==="pending"} onClick={() => onSchedulingResponse(inputEvent, "dismiss")}>Dismiss</Button></div>}</div>}
    {event.action&&<EventActionReview event={inputEvent} timeZone={timeZone} onAction={onEventAction}/> }
    {event.scheduling&&<div className="ui-calendar__detail-scheduling"><span>{event.scheduling.label??(event.scheduling.state==="scheduled"?"Scheduled":"Suggested by AI")}</span>{event.scheduling.reason&&<span>{event.scheduling.reason}</span>}</div>}
    {(event.creator||responder||event.attendance)&&<div className="ui-calendar__audit"><Separator/>{event.creator&&<p>Created by {actorLabel(event)}{event.createdAt?` · ${auditTime(event.createdAt,timeZone)}`:""}</p>}{responder&&<p>Replied by {responder.label??(responder.kind==="ai"?"AI":responder.kind)} · {responseLabel(event.participation?.response)}{event.participation?.respondedAt?` · ${auditTime(event.participation.respondedAt,timeZone)}`:""}</p>}{event.attendance&&<p data-event-attendance={event.attendance}>{event.attendance==="attended"?"Attended":"Did not attend"}</p>}</div>}
  </div>;
}

export interface CalendarEventCardProps {event:CalendarEvent;timeZone:string;compact?:boolean;view?:CalendarView;className?:string;onSelect?:(event:CalendarEvent)=>void;}
/** The compact, reusable event surface used throughout Calendar. */
export function CalendarEventCard({event,timeZone,compact=false,view="agenda",className,onSelect}:CalendarEventCardProps) {
  return <CalendarEventRenderContext.Provider value={undefined}><CalendarViewContext.Provider value={view}><GestureContext.Provider value={{enabled:false,snapDuration:15,start:()=>{},keyboard:()=>{},consumeClick:()=>false}}><EventButton event={event} timeZone={timeZone} compact={compact} className={className} selectable={Boolean(onSelect)} onSelect={(selected)=>onSelect?.(selected)} /></GestureContext.Provider></CalendarViewContext.Provider></CalendarEventRenderContext.Provider>;
}
export interface CalendarEventDetailsProps {event:CalendarEvent;timeZone:string;resources?:readonly CalendarResource[];onEventResponse?:(event:CalendarEvent,response:Exclude<CalendarResponse,"needs-action">)=>void;onSchedulingResponse?:CalendarDataOptions["onSchedulingResponse"];onEventAction?:CalendarDataOptions["onEventAction"];onEventEdit?:CalendarDataOptions["onEventEdit"];className?:string;}
/** The full audit and response surface used by Calendar's event dialog. */
export function CalendarEventDetails({event,timeZone,resources,onEventResponse,onSchedulingResponse,onEventAction,onEventEdit,className}:CalendarEventDetailsProps) {
  return <EventDetail event={event} timeZone={timeZone} resources={resources} onResponse={onEventResponse?response=>onEventResponse(event,response):undefined} onSchedulingResponse={onSchedulingResponse} onEventAction={onEventAction} onEventEdit={onEventEdit} className={className} />;
}

function AgendaView({ date, timeZone, intervals, onSelect }: { date: string; timeZone: string; intervals: readonly CalendarInterval[]; onSelect: (event: CalendarEvent, target: SelectTarget) => void; onSlotSelect?: CalendarProps["onSlotSelect"] }) {
  const day = getCalendarDay(date, timeZone);
  const current = intervals.filter(interval => interval.allDay ? interval.startMs < day.endMs && interval.endMs > day.startMs : interval.point ? interval.startMs >= day.startMs && interval.startMs < day.endMs : interval.startMs < day.endMs && interval.endMs > day.startMs);
  const allDay = current.filter(interval => interval.allDay).map(interval => interval.event);
  const timed = assignCalendarLanes(current.filter(interval => !interval.allDay).flatMap(interval => splitCalendarInterval(interval, [day])),0,false);
  return <div className="ui-calendar__agenda">{allDay.map(event=><div className="ui-calendar__agenda-row" key={event.id}><time>All day</time><EventButton event={event} timeZone={timeZone} onSelect={onSelect}/></div>)}{timed.length?<div className="ui-calendar__agenda-list">{timed.map(segment=><div className="ui-calendar__agenda-row" key={segment.event.id}><time>{formatCalendarTime(segment.startMs,timeZone)}{!segment.point&&<span>{formatCalendarTime(segment.endMs,timeZone)}</span>}</time><EventButton event={segment.event} timeZone={timeZone} onSelect={onSelect} segment={segment}/></div>)}</div>:!allDay.length?<EmptyState title="No events on this day" description="Choose another date to see scheduled moments."/>:null}</div>;
}

function CalendarAxisTime({minute,label,top,dateTime}:{minute:number;label:string;top:string;dateTime?:string}) {
  const split=label.indexOf(" "),offset=split<0?null:label.slice(split+1);
  return <time dateTime={dateTime} data-minute={minute} data-offset={offset?"true":undefined} aria-label={label} style={{top}}><span className="ui-calendar__clock-value">{offset?label.slice(0,split):label}</span>{offset&&<span className="ui-calendar__clock-offset">{offset}</span>}</time>;
}

function SharedClock({ day, window, allDayRows,timeZone,onSlotSelect,slotDuration,snapDuration,resourceId }: { day: CalendarDay; window: CalendarWindow; allDayRows: number;timeZone:string;onSlotSelect?:CalendarProps["onSlotSelect"];slotDuration?:number;snapDuration?:number;resourceId?:string }) {
  const minutes = window.end - window.start;
  return <div className="ui-calendar__shared-clock" style={{ "--calendar-display-hours": minutes / 60, "--calendar-all-day-rows": allDayRows } as React.CSSProperties}>
    <div className="ui-calendar__clock-header">{new Intl.DateTimeFormat("en-GB",{timeZone:timeZone,timeZoneName:"shortOffset"}).formatToParts(new Date(day.startMs)).find(part=>part.type==="timeZoneName")?.value}</div>
    {allDayRows > 0 && <div className="ui-calendar__clock-all-day">All day</div>}
    <div className="ui-calendar__clock-axis"><CalendarSlotAxis day={day} window={window} timeZone={timeZone} onSlotSelect={onSlotSelect} slotDuration={slotDuration} snapDuration={snapDuration} resourceId={resourceId}/></div>
  </div>;
}

function useInitialCalendarScroll(timelineRef:React.RefObject<HTMLDivElement|null>,identity:string,firstMinute:number) {
  const lastInitialScroll=React.useRef<string|null>(null);
  React.useLayoutEffect(()=>{
    const viewport=timelineRef.current;if(!viewport)return;
    const signature=`${identity}:${firstMinute}`;
    const alignInitial=()=>{
      if(lastInitialScroll.current===signature)return true;
      const track=viewport.querySelector<HTMLElement>(`[data-selected="true"] .ui-calendar__track`);
      if(!track||viewport.clientHeight===0)return false;
      if(viewport.clientHeight>=viewport.scrollHeight){lastInitialScroll.current=signature;return true;}
      const label=viewport.querySelector<HTMLElement>(".ui-calendar__axis time");
      const trackStart=Number(track.dataset.windowStart);
      const trackEnd=Number(track.dataset.windowEnd);
      const y=(firstMinute-trackStart)/(trackEnd-trackStart)*track.offsetHeight;
      const trackTop=track.getBoundingClientRect().top-viewport.getBoundingClientRect().top+viewport.scrollTop;
      const selectedColumn=track.closest<HTMLElement>(".ui-calendar__dated-column");
      const stickyHeight=(selectedColumn?.querySelector<HTMLElement>(".ui-calendar__day-header")?.offsetHeight??0)+(selectedColumn?.querySelector<HTMLElement>(".ui-calendar__all-day")?.offsetHeight??0);
      viewport.scrollTop=Math.max(0,trackTop+y-stickyHeight-Math.max(40,(label?.offsetHeight??16)+16));
      lastInitialScroll.current=signature;
      return true;
    };
    alignInitial();
    if(typeof ResizeObserver==="undefined")return;
    const observer=new ResizeObserver(alignInitial);observer.observe(viewport);return()=>observer.disconnect();
  },[identity,firstMinute,timelineRef]);
}

function placeDateSpans(intervals:readonly CalendarInterval[],dates:readonly string[],timeZone:string) {
  const spans=intervals.flatMap(interval=>{
    const covered=dates.flatMap((day,index)=>eventsOnDay([interval],day,timeZone).length?[index]:[]);
    if(!covered.length)return[];
    return[{interval,start:covered[0],end:covered[covered.length-1]+1,continuesBefore:interval.startMs<getCalendarDay(dates[0],timeZone).startMs,continuesAfter:interval.endMs>getCalendarDay(addCalendarDays(dates[dates.length-1],1),timeZone).startMs}];
  }).sort((a,b)=>a.start-b.start||b.end-a.end||a.interval.event.id.localeCompare(b.interval.event.id));
  const laneEnds:number[]=[];
  return spans.map(span=>{let lane=laneEnds.findIndex(end=>end<=span.start);if(lane<0)lane=laneEnds.length;laneEnds[lane]=span.end;return{...span,lane};});
}

function DatedGrid({ dates, selectedDate, onSelectedDateChange, timeZone, intervals, onSelect, onShowMore, onSlotSelect, slotDuration, snapDuration }: { dates: readonly string[]; selectedDate:string; onSelectedDateChange:(date:string)=>void; timeZone: string; intervals: readonly CalendarInterval[]; onSelect: (event: CalendarEvent, target: SelectTarget) => void; onShowMore?: (date: string, target: SelectTarget, ids?:readonly string[]) => void; onSlotSelect?: CalendarProps["onSlotSelect"]; slotDuration?: number; snapDuration?: number }) {
  const selectedDay=dates.includes(selectedDate)?selectedDate:dates[0];
  const setSelectedDay=onSelectedDateChange;
  const days = dates.map(date => getCalendarDay(date, timeZone));
  const segments = intervals.filter(interval => !interval.allDay).flatMap(interval => splitCalendarInterval(interval, days));
  const window = sharedWindow(segments.filter(segment => days.find(day => day.date === segment.day)?.minutes === 1440));
  const allDayEvents = days.map(day => intervals.filter(interval => interval.allDay && interval.startMs < day.endMs && interval.endMs > day.startMs).map(interval => interval.event));
  const allDaySpans=placeDateSpans(intervals.filter(interval=>interval.allDay),dates,timeZone);
  const rows=allDaySpans.length?1:0;
  const shared = days.every(day => day.minutes === 1440);
  const laneCounts = days.map(day => maximumTrackLanes(segments.filter(segment => segment.day === day.date)));
  const flexibleSingle = dates.length === 1 && laneCounts[0] === 1;
  const timelineRef=React.useRef<HTMLDivElement>(null);
  const firstTimed=segments.filter(segment=>segment.day===selectedDay);
  const firstMinute=firstTimed.length?Math.min(...firstTimed.map(segment=>segment.startMinute)):9*60;
  useInitialCalendarScroll(timelineRef,`${selectedDay}:${timeZone}:${window.start}:${window.end}`,firstMinute);

  return <div className={joinClasses("ui-calendar__dated-window", dates.length === 1 ? "ui-calendar__dated-window--single" : undefined, shared ? "ui-calendar__dated-window--shared" : undefined)} data-shared-clock={shared} data-date-strip={dates.length>1?"true":undefined} style={{ "--calendar-columns": dates.length, ...timedTrackStyles(laneCounts, !shared) } as React.CSSProperties}>
    {dates.length>1&&<SharedBackground orientation="horizontal" surface="secondary" inset={0} targetSelector=".ui-calendar__day-header button" className="ui-calendar__date-strip" role="navigation" aria-label="Choose calendar day"><span className="ui-calendar__strip-zone">{clockZone(days[0],timeZone)}</span>{days.map(day=><DayHeader key={day.date} day={day} timeZone={timeZone} selected={selectedDay===day.date} eventCount={eventsOnDay(intervals,day.date,timeZone).length} onSelect={()=>setSelectedDay(day.date)} />)}</SharedBackground>}
    <div ref={timelineRef} className="ui-calendar__timeline-scroll" role="region" aria-label="Calendar timeline">
      <div className={joinClasses("ui-calendar__timeline-grid",shared?"ui-calendar__timeline-grid--shared":undefined)}>
      {shared && <SharedClock day={days.find(day=>day.date===selectedDay)!} window={window} allDayRows={rows} timeZone={timeZone} onSlotSelect={onSlotSelect} slotDuration={slotDuration} snapDuration={snapDuration} />}
      <div className={joinClasses("ui-calendar__dated-grid", flexibleSingle ? "ui-calendar__dated-grid--single" : undefined, shared ? "ui-calendar__dated-grid--shared" : undefined)} data-date-columns={dates.length} data-dated-spans={dates.length>1&&allDaySpans.length>0?"true":undefined}>
        {dates.length>1&&allDaySpans.length>0&&<div className="ui-calendar__dated-spans" role="group" aria-label="All-day events across visible dates">{allDaySpans.filter(span=>span.lane===0).map(({interval,start,end,continuesBefore,continuesAfter})=><EventButton key={interval.event.id} event={interval.event} timeZone={timeZone} onSelect={onSelect} compact dateSpanStart={dates[0]} className="ui-calendar__all-day-span" resizeEdges={{start:!continuesBefore,end:!continuesAfter}} monthContinuation={[continuesBefore?"Continues from previous dates":undefined,continuesAfter?"Continues into following dates":undefined].filter(Boolean).join("; ")||undefined} style={{position:"absolute",insetInlineStart:`calc(${start/dates.length*100}% + 4px)`,width:`calc(${(end-start)/dates.length*100}% - 8px)`,top:"4px",height:"22px"}}/>)}</div>}
        {days.map((day, index) => <div className="ui-calendar__dated-column" data-selected={selectedDay===day.date} key={day.date}><DayHeader day={day} timeZone={timeZone} selected={selectedDay===day.date} onSelect={()=>setSelectedDay(day.date)} /><AllDayRow events={allDayEvents[index]} rows={rows} timeZone={timeZone} onSelect={onSelect} date={day.date} onSlotSelect={onSlotSelect} onShowMore={onShowMore} visibleSpanId={dates.length>1?allDaySpans.find(span=>span.lane===0&&index>=span.start&&index<span.end)?.interval.event.id??null:undefined}/><TimedColumn day={day} segments={segments} timeZone={timeZone} onSelect={onSelect} onShowMore={onShowMore} onSlotSelect={onSlotSelect} slotDuration={slotDuration} snapDuration={snapDuration} window={window} hideAxis={shared} /></div>)}
      </div>
      </div>
    </div>
  </div>;
}

function resourceChoiceValue(id: string | undefined) { return id === undefined ? "unassigned" : `resource:${id}`; }

function ScheduleView({ date, timeZone, intervals, resources, selectedResource, onSelectedResourceChange, onSelect, onShowMore, onSlotSelect, slotDuration, snapDuration }: { date: string; timeZone: string; intervals: readonly CalendarInterval[]; resources?: CalendarProps["resources"]; selectedResource:string;onSelectedResourceChange:(value:string)=>void; onSelect: (event: CalendarEvent, target: SelectTarget) => void; onShowMore?: (date:string,target:SelectTarget,ids?:readonly string[]) => void; onSlotSelect?: CalendarProps["onSlotSelect"]; slotDuration?: number; snapDuration?: number }) {
  const timelineRef=React.useRef<HTMLDivElement>(null);
  const day = getCalendarDay(date, timeZone);
  const segments = intervals.filter(interval => !interval.allDay).flatMap(interval => splitCalendarInterval(interval, [day]));
  const allDayEvents = intervals.filter(interval => interval.allDay && interval.startMs < day.endMs && interval.endMs > day.startMs).map(interval => interval.event);
  const hasUnassigned = segments.some(segment => !segment.event.resourceId) || allDayEvents.some(event => !event.resourceId);
  const columns = resources?.length ? [...(hasUnassigned ? [{ id: undefined, label: "Unassigned" }] : []), ...resources.map(resource => ({ id: resource.id, label: resource.label }))] : [{ id: undefined, label: "Events" }];
  const requested=columns.find(column=>resourceChoiceValue(column.id)===selectedResource);
  const selected=requested??columns[0];
  const selectedValue=resourceChoiceValue(selected.id);
  const choices=columns.map(column=>({value:resourceChoiceValue(column.id),label:column.label}));
  const window = sharedWindow(segments);
  const perColumnAllDay = columns.map(column => allDayEvents.filter(event => !resources || event.resourceId === column.id));
  const rows = perColumnAllDay.some(events=>events.length)?1:0;
  const laneCounts = columns.map(column => maximumTrackLanes(segments.filter(segment => !resources || (segment.event.resourceId ?? undefined) === column.id)));
  const selectedSegments=segments.filter(segment=>!resources||segment.event.resourceId===selected.id);
  const firstMinute=selectedSegments.length?Math.min(...selectedSegments.map(segment=>segment.startMinute)):9*60;
  useInitialCalendarScroll(timelineRef,`${date}:${timeZone}:${selectedValue}:${window.start}:${window.end}`,firstMinute);
  if (resources && resources.length === 0) return <EmptyState title="No resources available" description="Add a resource to show a resource schedule." />;
  return <section className="ui-calendar__schedule-view" aria-label="Resource schedule">
    <h3 className="ui-calendar__date-label">{dateLabel(date,timeZone)}</h3>
    {resources?.length? <Select.Root items={choices} value={selectedValue} onValueChange={value=>{if(typeof value==="string"&&choices.some(choice=>choice.value===value))onSelectedResourceChange(value);}}><Select.Trigger compact variant="ghost" className="ui-calendar__resource-select" aria-label="Calendar resource"><Select.Value/><Select.Icon><ChevronDown aria-hidden="true"/></Select.Icon></Select.Trigger><Select.Portal><Select.Positioner><Select.Popup>{choices.map(choice=><Select.Item key={choice.value} value={choice.value}><Select.ItemText>{choice.label}</Select.ItemText><Select.ItemIndicator/></Select.Item>)}</Select.Popup></Select.Positioner></Select.Portal></Select.Root>:null}
    <div ref={timelineRef} className="ui-calendar__schedule ui-calendar__timeline-scroll" role="region" aria-label="Resource timeline" data-selected-resource={selected.id??"__unassigned__"} style={{ "--calendar-columns": columns.length, ...timedTrackStyles(laneCounts, true, true) } as React.CSSProperties}>
      <div className="ui-calendar__schedule-shared-clock"><SharedClock day={day} window={window} allDayRows={rows} timeZone={timeZone} onSlotSelect={onSlotSelect} slotDuration={slotDuration} snapDuration={snapDuration} resourceId={selected.id}/></div>
      <div className="ui-calendar__schedule-columns">{columns.map((column, index) => <div key={resourceChoiceValue(column.id)} data-selected-resource={column.id??"__unassigned__"} data-selected={selectedValue===resourceChoiceValue(column.id)} className="ui-calendar__dated-column"><header className="ui-calendar__day-header">{column.label}</header><AllDayRow events={perColumnAllDay[index]} rows={rows} timeZone={timeZone} onSelect={onSelect} date={date} resourceId={column.id} onSlotSelect={onSlotSelect} onShowMore={onShowMore}/><TimedColumn day={day} segments={segments} timeZone={timeZone} onSelect={onSelect} onShowMore={onShowMore} resourceId={column.id} filterByResource={!!resources} onSlotSelect={onSlotSelect} slotDuration={slotDuration} snapDuration={snapDuration} window={window} hideAxis /></div>)}</div>
    </div>
  </section>;
}

function eventsOnDay(intervals: readonly CalendarInterval[], date: string, timeZone: string) {
  const day = getCalendarDay(date, timeZone);
  return intervals.filter(interval => interval.point ? interval.startMs >= day.startMs && interval.startMs < day.endMs : interval.startMs < day.endMs && interval.endMs > day.startMs).sort((a,b)=>Number(b.allDay)-Number(a.allDay)||a.startMs-b.startMs).map(interval => interval.event);
}
function MonthView({date,selectedDate,onSelectedDateChange,timeZone,intervals,onSelect,onShowMore,onSlotSelect}:{date:string;selectedDate:string;onSelectedDateChange:(date:string)=>void;timeZone:string;intervals:readonly CalendarInterval[];onSelect:(event:CalendarEvent,target:SelectTarget)=>void;onShowMore:(date:string,target:SelectTarget)=>void;onSlotSelect?:CalendarProps["onSlotSelect"]}) {
  const layout=React.useContext(CalendarLayoutContext),ref=React.useRef<HTMLDivElement>(null),size=useCalendarSize(ref);
  const allDates=getCalendarDates(date,"month"),last=allDates.reduce((last,day,index)=>day.slice(0,7)===date.slice(0,7)?index:last,0),weeks=Math.ceil((last+1)/7),dates=allDates.slice(0,weeks*7);
  const selectedDay=dates.includes(selectedDate)?selectedDate:date;
  const cellHeight=layout.bounded&&size.height?Math.max(58,Math.floor((size.height-28)/weeks)):130;
  const budgetHeight=layout.bounded?cellHeight:undefined;
  const [previewDate,setPreviewDate]=React.useState<string|null>(null);
  const emitDay=(day:string)=>onSlotSelect?.({start:day,end:addCalendarDays(day,1),allDay:true});
  const spanIntervals=intervals.filter(interval=>{
    const start=interval.allDay?interval.event.start:calendarDateInZone(interval.startMs,timeZone),end=interval.allDay?interval.event.end??addCalendarDays(start,1):calendarDateInZone(interval.endMs,timeZone);
    const exclusiveEnd=interval.allDay?end:interval.endMs===getCalendarDay(end,timeZone).startMs?end:addCalendarDays(end,1);
    return !interval.point&&Date.parse(`${exclusiveEnd}T00:00:00Z`)-Date.parse(`${start}T00:00:00Z`)>86_400_000;
  });
  return <div ref={ref} className="ui-calendar__month-layout" data-bounded={layout.bounded} style={{"--calendar-month-row-height":`${cellHeight}px`,"--calendar-month-weeks":weeks} as React.CSSProperties}>
    <div className="ui-calendar__month" role="grid" aria-label={`${dateLabel(date,timeZone,{month:"long",year:"numeric"})} calendar`}>
      <div className="ui-calendar__month-row ui-calendar__month-weekdays" role="row">{["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"].map(day=><div role="columnheader" aria-label={day} className="ui-calendar__month-weekday" key={day}>{day.slice(0,3)}</div>)}</div>
      {Array.from({length:weeks},(_,week)=>{
        const weekDates=dates.slice(week*7,week*7+7),positioned=placeDateSpans(spanIntervals,weekDates,timeZone),dayEvents=weekDates.map(day=>eventsOnDay(intervals,day,timeZone));
        const budgets=dayEvents.map(events=>getCalendarMonthBudget(budgetHeight,events.length,layout.monthLimit)),forced=new Set<number>();
        let admitted:typeof positioned=[],cells:{event:CalendarEvent;slot:number}[][]=[];
        // A hidden segment on one date can require a disclosure on another date.
        // The set only grows: at most seven passes for a week, without resize feedback.
        for(let pass=0;pass<8;pass++){
          const limits=budgets.map((budget,index)=>forced.has(index)?Math.min(budget.visible,budget.slots-1):budget.visible);
          admitted=positioned.filter(span=>weekDates.every((_,index)=>index<span.start||index>=span.end||span.lane<limits[index]));
          cells=dayEvents.map((events,index)=>{
            const covered=admitted.filter(span=>index>=span.start&&index<span.end),occupied=new Set(covered.map(span=>span.lane)),spanning=new Set(positioned.filter(span=>index>=span.start&&index<span.end).map(span=>span.interval.event.id));
            const slots=Array.from({length:limits[index]},(_,slot)=>slot).filter(slot=>!occupied.has(slot));
            return events.filter(event=>!spanning.has(event.id)).slice(0,slots.length).map((event,i)=>({event,slot:slots[i]}));
          });
          let changed=false;
          dayEvents.forEach((events,index)=>{const count=cells[index].length+admitted.filter(span=>index>=span.start&&index<span.end).length;if(count<events.length&&!forced.has(index)){forced.add(index);changed=true;}});
          if(!changed)break;
        }
        return <div className="ui-calendar__month-row" role="row" key={week}>
          {weekDates.map((day,index)=>{
            const events=dayEvents[index],spans=admitted.filter(span=>index>=span.start&&index<span.end),hidden=events.length-spans.length-cells[index].length;
            const occupied=new Set([...spans.map(span=>span.lane),...cells[index].map(item=>item.slot)]),countSlot=Array.from({length:budgets[index].slots},(_,slot)=>slot).find(slot=>!occupied.has(slot))??budgets[index].slots-1;
            return <div role="gridcell" className={joinClasses("ui-calendar__month-cell",selectedDay===day?"ui-calendar__month-cell--selected":undefined,day.slice(0,7)!==date.slice(0,7)?"ui-calendar__month-cell--off":undefined)} aria-label={dateLabel(day,timeZone)} data-date={day} data-calendar-month-cell="true" key={day} onPointerEnter={()=>setPreviewDate(day)} onPointerLeave={()=>setPreviewDate(null)}>
              <button type="button" className="ui-calendar__month-date" aria-label={`Select ${dateLabel(day,timeZone)}`} aria-description={`${events.length} events`} aria-pressed={selectedDay===day} onClick={()=>onSelectedDateChange(day)}><time dateTime={day}>{Number(day.slice(8))}</time></button>
              {events.length>0&&<span className="ui-calendar__month-count" aria-label={`${events.length} events`}>{events.length}</span>}
              {onSlotSelect&&previewDate===day&&<button type="button" className="ui-calendar__month-create" aria-label={`Create all-day event on ${dateLabel(day,timeZone)}`} onClick={()=>emitDay(day)}/>}
              <div className="ui-calendar__month-events">{cells[index].map(({event,slot})=><EventButton key={event.id} event={event} timeZone={timeZone} onSelect={onSelect} compact style={{position:"absolute",top:28+slot*24,insetInline:4,height:22}}/>)}
                {hidden>0&&<Button type="button" variant="text" size="xs" className="ui-calendar__more" style={{top:28+countSlot*24}} aria-label={`Show all ${events.length} events on ${dateLabel(day,timeZone)}`} onClick={click=>onShowMore(day,click.currentTarget)}>+{hidden} more</Button>}
              </div>
            </div>;
          })}
          <div className="ui-calendar__month-span-layer" aria-label="Multi-day events">{admitted.map(({interval,start,end,lane,continuesBefore,continuesAfter})=><EventButton key={`${interval.event.id}-${week}`} event={interval.event} timeZone={timeZone} onSelect={onSelect} compact className={joinClasses("ui-calendar__month-span",lane>0?"ui-calendar__month-span--extra":undefined)} monthContinuation={[continuesBefore?"Continues from previous week":undefined,continuesAfter?"Continues into next week":undefined].filter(Boolean).join("; ")||undefined} monthWeekStart={weekDates[0]} resizeEdges={{start:!continuesBefore,end:!continuesAfter}} style={{position:"absolute",insetInlineStart:`calc(${start/7*100}% + 4px)`,width:`calc(${(end-start)/7*100}% - 8px)`,top:28+lane*24,height:22}}/>)}</div>
        </div>;
      })}
    </div>
    <section className="ui-calendar__selected-day-list" aria-label={`Events for ${dateLabel(selectedDay,timeZone)}`}><h3>{shortDateLabel(selectedDay,timeZone)}<span>{eventsOnDay(intervals,selectedDay,timeZone).length} events</span></h3>{eventsOnDay(intervals,selectedDay,timeZone).length?eventsOnDay(intervals,selectedDay,timeZone).map(event=><CalendarEventCard key={event.id} event={event} timeZone={timeZone} onSelect={()=>onSelect(event,document.activeElement as HTMLElement)}/>):<p>No events on this day.</p>}{onSlotSelect&&<Button type="button" variant="ghost" onClick={()=>emitDay(selectedDay)}>New all-day event</Button>}</section>
  </div>;
}


function TimelineView({axis,intervals,timeZone,resources,onSelect,unit}:{unit:CalendarTimeScale["unit"];axis:CalendarTimeAxis;intervals:readonly CalendarInterval[];timeZone:string;resources?:CalendarProps["resources"];onSelect:(event:CalendarEvent,target:SelectTarget)=>void}) {
  const height=axis.ticks.length*80;
  const scrollRef=React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(()=>{
    const first=intervals.filter(item=>item.endMs>axis.startMs&&item.startMs<axis.endMs).reduce((start,item)=>Math.min(start,item.startMs),axis.endMs);
    if(scrollRef.current)scrollRef.current.scrollTop=first<axis.endMs?Math.max(0,calendarTimePosition(first,axis)*height-40):0;
  },[axis.startMs,axis.endMs,height,unit]);
  const compact=(item:CalendarInterval)=>item.point||(calendarTimePosition(item.endMs,axis)-calendarTimePosition(item.startMs,axis))*height<24;
  const visible=intervals.filter(item=>item.point?item.startMs>=axis.startMs&&item.startMs<axis.endMs:item.endMs>axis.startMs&&item.startMs<axis.endMs);
  const groups=resources?[...resources,...(visible.some(item=>!item.event.resourceId)?[{id:"",label:"Unassigned"}]:[])]:[{id:"",label:"Schedule"}];
  if(resources?.length===0&&!visible.length)return <EmptyState title="No resources available" description="Add a resource to show a timeline."/>;
  return <div ref={scrollRef} className="ui-calendar__long-range" role="region" aria-label="Calendar timeline">
    <div className="ui-calendar__long-range-grid" style={{"--calendar-time-columns":groups.length} as React.CSSProperties}>
      <div className="ui-calendar__long-range-header"><div className="ui-calendar__long-range-label">{clockZone(getCalendarDay(calendarDateInZone(axis.startMs,timeZone),timeZone),timeZone)}</div>{groups.map(group=><div key={group.id} className="ui-calendar__long-range-label">{group.label}</div>)}</div>
      <div className="ui-calendar__long-range-body" style={{height:height+16}}><div className="ui-calendar__long-range-axis">{axis.ticks.map((tick,index)=><CalendarAxisTime key={tick.startMs} minute={index} top={`${8+index*80}px`} dateTime={new Date(tick.startMs).toISOString()} label={tick.label}/>)}</div>
      {groups.map(group=>{
        const events=visible.filter(item=>!resources||(item.event.resourceId??"")===group.id);
        const segments=events.filter(item=>!compact(item)).map(item=>({...item,allDay:false,day:"timeline",startMinute:(item.startMs-axis.startMs)/MINUTE,endMinute:(item.endMs-axis.startMs)/MINUTE,continuesBefore:item.startMs<axis.startMs,continuesAfter:item.endMs>axis.endMs,lane:0,lanes:1}));
        const packed=assignCalendarLanes(segments,0,false),lanes=packed.reduce((n,item)=>Math.max(n,item.lane+1),0);
        // Short targets get separate columns without changing their saved intervals.
        const points=events.filter(compact).sort((a,b)=>a.startMs-b.startMs||a.event.id.localeCompare(b.event.id)).map((item,index)=>({...item,lane:lanes+index,continuesBefore:item.startMs<axis.startMs,continuesAfter:item.endMs>axis.endMs}));
        const columns=Math.max(1,lanes+points.length);
        return <div className="ui-calendar__long-range-track" key={group.id}>{axis.ticks.slice(1).map((tick,index)=><span className="ui-calendar__long-range-rule" key={tick.startMs} style={{top:8+(index+1)*80}}/>)}{[...packed,...points].map(item=>{
          const start=calendarTimePosition(item.startMs,axis),end=calendarTimePosition(item.endMs,axis);
          return <EventButton key={item.event.id} event={item.event} timeZone={timeZone} onSelect={onSelect} className={compact(item)?"ui-calendar__year-point":"ui-calendar__year-event"} timeLabel={unit==="hour"||unit==="minute"?eventTime(item.event,timeZone):(()=>{const fmt=new Intl.DateTimeFormat("en-GB",{timeZone,day:"numeric",month:"short",year:"numeric"});return `${fmt.format(item.startMs)}${item.point?"":` – ${fmt.format(item.endMs-(item.event.allDay?1:0))}`}`;})()} monthContinuation={[item.continuesBefore?"Continues from before this range":undefined,item.continuesAfter?"Continues after this range":undefined].filter(Boolean).join("; ")||undefined} style={{position:"absolute",insetInlineStart:`calc(${item.lane/columns*100}% + 4px)`,top:8+start*height,width:`calc(${100/columns}% - 8px)`,height:compact(item)?24:Math.max(24,(end-start)*height-8),minHeight:0}}/>;
        })}</div>;
      })}</div>
      {!visible.length&&<p className="ui-calendar__range-empty">No events in this range.</p>}
    </div>
  </div>;
}

function CalendarInspection({selected,list,moreDate,timeZone,resources,target,drawer,full,onFull,onClose,onBack,onSelect,onResponse,onSchedulingResponse,onEventAction,onEdit,renderDetails,renderEditor}:{selected:CalendarEvent|null;list:CalendarEvent[];moreDate:string|null;timeZone:string;resources?:CalendarProps["resources"];target:React.RefObject<HTMLElement|null>;drawer:boolean;full:boolean;onFull:()=>void;onClose:()=>void;onBack:()=>void;onSelect:(event:CalendarEvent,target:SelectTarget)=>void;onResponse?:CalendarProps["onEventResponse"];onSchedulingResponse?:CalendarProps["onSchedulingResponse"];onEventAction?:CalendarProps["onEventAction"];onEdit?:CalendarProps["onEventEdit"];renderDetails?:CalendarProps["renderEventDetails"];renderEditor?:CalendarProps["renderEventEditor"]}) {
  const [editingPresentation,setEditingPresentation]=React.useState<"dialog"|"drawer"|null>(null);
  const editing=editingPresentation!==null;
  const drawerSurface=editingPresentation ? editingPresentation==="drawer" : drawer;
  React.useEffect(()=>setEditingPresentation(null),[selected?.id]);
  const canEdit=Boolean(onEdit||renderEditor);
  const open=!!selected||!!moreDate;
  const title=selected?.title??`${moreDate?shortDateLabel(moreDate,timeZone):"Calendar"} · ${list.length} events`;
  const fullRef=React.useRef(full);fullRef.current=full;
  const close=()=>onClose();
  const edit=()=>{if(!selected)return;if(renderEditor){onFull();setEditingPresentation(drawer?"drawer":"dialog");return;}if(onEdit){const event=selected;onClose();requestAnimationFrame(()=>onEdit(event));}};
  const content=selected?(full&&renderDetails?renderDetails(selected,{timeZone,resources}):<EventDetail event={selected} timeZone={timeZone} resources={resources} onResponse={onResponse?response=>onResponse(selected,response):undefined} onSchedulingResponse={onSchedulingResponse} onEventAction={onEventAction} compact={!full} showHeading={false}/>):<div className="ui-calendar__inspection-list ui-calendar__more-viewport">{list.map(event=><EventButton key={event.id} event={event} timeZone={timeZone} onSelect={onSelect}/>)}</div>;
  const actionSize=drawerSurface?"touch":"base";
  const quickEdit=!full&&selected&&canEdit&&selected.editable!==false?<IconButton type="button" variant="ghost" size={drawerSurface?"icon":"icon-xs"} icon={<Pencil/>} aria-label="Edit event" onClick={edit}/>:null;
  const actions=<>
    {full&&selected&&canEdit&&selected.editable!==false&&<Button type="button" className="ui-calendar__action" size={actionSize} variant="ghost" leadingIcon={<Pencil/>} onClick={edit}>Edit</Button>}
    {selected&&moreDate&&<Button type="button" className="ui-calendar__action" size={actionSize} variant="ghost" onClick={onBack}>Back to all events</Button>}
    {selected&&!full&&<Button type="button" className="ui-calendar__action" size={actionSize} variant="ghost" trailingIcon={<ChevronRight/>} onClick={onFull}>View details</Button>}
  </>;
  if(full&&!drawerSurface)return <Dialog.Root open={open} onOpenChange={next=>{if(!next&&!editing)onClose();}}>
    <Dialog.Portal><Dialog.Backdrop/><Dialog.Viewport><Dialog.Popup finalFocus={target} className="ui-calendar__dialog" style={{width:"min(520px,100%)",maxHeight:"calc(100dvh - 2 * var(--space-6))"}}>
      <Dialog.Header><Dialog.Title className="ui-calendar__inspection-title">{title}</Dialog.Title><Dialog.Description className="ui-sr-only">{selected?eventDateText(selected,timeZone):"All events in this group."}</Dialog.Description><Dialog.Close render={<IconButton type="button" variant="ghost" icon={<X/>} aria-label="Close event details"/>}/></Dialog.Header>
      <Dialog.Core>{content}{selected&&editing&&renderEditor?.(selected,()=>setEditingPresentation(null),{presentation:"dialog"})}</Dialog.Core>{selected&&canEdit&&selected.editable!==false&&<Dialog.Footer>{actions}</Dialog.Footer>}
    </Dialog.Popup></Dialog.Viewport></Dialog.Portal>
  </Dialog.Root>;
  if(drawerSurface)return <Drawer.Root open={open} onOpenChange={next=>{if(!next&&!editing)close();}} swipeDirection="down">
    <Drawer.Portal><Drawer.Viewport><Drawer.Backdrop/><Drawer.Popup className="ui-calendar__sheet" finalFocus={target}>
      <Drawer.Content><Drawer.Header><Drawer.Title className="ui-calendar__inspection-title">{title}</Drawer.Title><Drawer.Description className="ui-sr-only">{selected?eventDateText(selected,timeZone):"All events in this group."}</Drawer.Description><div className="ui-calendar__preview-actions">{quickEdit}<Drawer.Close render={<IconButton type="button" variant="ghost" icon={<X/>} aria-label="Close event preview"/>}/></div></Drawer.Header>
      <Drawer.Core className="ui-calendar__inspection-body">{content}</Drawer.Core>{selected&&<Drawer.Footer><div className="ui-calendar__sheet-actions">{actions}</div></Drawer.Footer>}{selected&&editing&&renderEditor?.(selected,()=>setEditingPresentation(null),{presentation:"drawer"})}</Drawer.Content>
    </Drawer.Popup></Drawer.Viewport></Drawer.Portal>
  </Drawer.Root>;
  return <Popover.Root open={open} onOpenChange={next=>{if(!next)close();}}>
    <Popover.Portal><Popover.Positioner anchor={target.current} side="right" align="start" sideOffset={12} collisionPadding={16}><Popover.Popup className="ui-calendar__inspection ui-calendar__quick-preview" finalFocus={()=>fullRef.current?false:target.current}>
      <Popover.Arrow/><Popover.Header><Popover.Title className="ui-calendar__inspection-title">{title}</Popover.Title><Popover.Description className="ui-sr-only">{selected?eventDateText(selected,timeZone):"All events in this group."}</Popover.Description><div className="ui-calendar__preview-actions">{quickEdit}<Popover.Close aria-label="Close event preview"/></div></Popover.Header>
      <Popover.Core className="ui-calendar__inspection-body">{content}</Popover.Core>{selected&&<Popover.Footer className="ui-calendar__preview-footer">{actions}</Popover.Footer>}
    </Popover.Popup></Popover.Positioner></Popover.Portal>
  </Popover.Root>;
}

export function Calendar({ events, date, timeZone, view = "agenda", resources, onEventSelect, onEventResponse, onEventChange, onEventEdit, onSlotSelect, slotDuration = 30, snapDuration = 15, editable = false, renderEvent, renderEventDetails, renderEventEditor, onEventAction, onSchedulingResponse, onDateChange, onViewChange, timeZoneOptions, onTimeZoneChange, className, style, maxVisibleOverlaps="auto", monthEventLimit="auto", timeScale: suppliedTimeScale, "aria-label": ariaLabel = "Calendar" }: CalendarProps) {
  const timeScale = suppliedTimeScale ?? (view === "timeline" ? defaultTimelineScale : undefined);
  const rootRef=React.useRef<HTMLElement>(null),viewport=useCalendarViewport();
  const {width:containerWidth}=useCalendarSize(rootRef);
  const [gestureActive,setGestureActive]=React.useState(false),[fullDetails,setFullDetails]=React.useState(false);
  const [moreIds,setMoreIds]=React.useState<readonly string[]|null>(null);
  const bounded=style?.height!==undefined&&style.height!=="auto";
  const densityValidation=React.useMemo(()=>{try{getCalendarLaneLimit(574,view,maxVisibleOverlaps);getCalendarMonthBudget(undefined,0,monthEventLimit);return null;}catch(error){return error instanceof Error?error.message:"Invalid Calendar density.";}},[maxVisibleOverlaps,monthEventLimit,view]);
  const axisValidation=React.useMemo(()=>{try{return {tickMinutes:getCalendarTickStep(view,timeScale),axis:view==="timeline"?getCalendarTimeAxis(date,timeZone,timeScale):undefined,error:null};}catch(error){return {tickMinutes:60,axis:undefined,error:error instanceof Error?error.message:"Invalid Calendar time scale."};}},[date,timeZone,timeScale,view]);
  const [selectedDay,setSelectedDay]=React.useState(date);
  const [selectedResource,setSelectedResource]=React.useState<string>(()=>resourceChoiceValue(resources?.[0]?.id));
  React.useEffect(()=>{setSelectedDay(date);},[date,view]);
  const validation = React.useMemo(() => validateCalendarData({ events, date, timeZone, view, resources }), [date, events, resources, timeZone, view]);
  const settingsValidation = React.useMemo(() => validateCalendarInteractionSettings(slotDuration, snapDuration), [slotDuration, snapDuration]);
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [moreDate, setMoreDate] = React.useState<string | null>(null);
  const gesturePreviewRef=React.useRef<HTMLDivElement>(null);
  const [previewContainer,setPreviewContainer]=React.useState<HTMLElement|null>(null);
  React.useEffect(()=>{setPreviewContainer(rootRef.current?.ownerDocument.body??null);},[]);
  const selected = validation.valid ? events.find(event => event.id === selectedId) ?? null : null;
  const selectedTarget = React.useRef<SelectTarget | null>(null);
  const closeInspection=React.useCallback(()=>{setSelectedId(null);setMoreDate(null);setMoreIds(null);setFullDetails(false);},[]);
  const [,refreshAnchor]=React.useReducer((version:number)=>version+1,0);
  React.useLayoutEffect(()=>{
    if((!selectedId&&!moreDate)||fullDetails)return;
    const anchor=selectedTarget.current;
    if(anchor?.isConnected&&(!containerWidth||anchor.getClientRects().length))return;
    const replacement=selectedId&&Array.from(rootRef.current?.querySelectorAll<HTMLElement>("[data-calendar-event]")??[]).find(node=>node.dataset.calendarEvent===selectedId&&(!containerWidth||node.getClientRects().length));
    if(replacement){selectedTarget.current=replacement;refreshAnchor();}
    else if(!viewport.drawer)closeInspection();
  });
  React.useEffect(closeInspection,[date,view,timeZone,closeInspection]);
  const latestInputs = React.useRef({events,date,view,timeZone,resources,editable,snapDuration,slotDuration,onEventChange});
  latestInputs.current={events,date,view,timeZone,resources,editable,snapDuration,slotDuration,onEventChange};
  const activeGesture = React.useRef<ActiveGesture | null>(null);
  const suppressClick=React.useRef(false);
  const teardownGesture=React.useRef<(()=>void)|null>(null);
  React.useEffect(()=>{const gesture=activeGesture.current;if(!gesture)return;const now=latestInputs.current;const signature=[now.events,now.date,now.view,now.timeZone,now.resources,now.editable,now.snapDuration,now.slotDuration,now.onEventChange,JSON.stringify(now.events),JSON.stringify(now.resources)];if(signature.some((value,index)=>value!==gesture.signature[index]))teardownGesture.current?.();},[events,date,view,timeZone,resources,editable,snapDuration,slotDuration,onEventChange]);
  const gestureEnabled=editable&&!!onEventChange;
  const [touchEditId,setTouchEditId]=React.useState<string|null>(null);
  const touchHold=React.useRef<AbortController|null>(null);
  React.useEffect(() => {
    setTouchEditId(null);
    return () => touchHold.current?.abort();
  }, [date, view, timeZone, gestureEnabled]);
  React.useEffect(() => {
    if (!touchEditId) return;
    const dismiss = (input: PointerEvent) => {
      const card = input.target instanceof Element && input.target.closest('.ui-calendar__event-wrap[data-touch-edit="true"]');
      if (!card || card.closest(".ui-calendar") !== rootRef.current) setTouchEditId(null);
    };
    const escape = (input: KeyboardEvent) => { if (input.key === "Escape") setTouchEditId(null); };
    document.addEventListener("pointerdown", dismiss, true);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss, true);
      document.removeEventListener("keydown", escape);
    };
  }, [touchEditId]);
  const beginGesture = React.useCallback((event: CalendarEvent, action: ChangeAction, pointer: PointerEvent, element: HTMLElement) => {
    const current = latestInputs.current;
    if (!current.editable || !current.onEventChange || event.editable === false || pointer.isPrimary === false || pointer.button !== 0) return;
    teardownGesture.current?.();
    const root = element.closest<HTMLElement>(".ui-calendar");
    if (!root) return;
    touchHold.current?.abort();
    if (pointer.pointerType === "touch" && element.matches(".ui-calendar__event")) {
      const card = element.closest(".ui-calendar__event-wrap");
      if (!card?.querySelector(".ui-calendar__move-handle, .ui-calendar__resize-handle")) return;
      const hold = new window.AbortController();
      touchHold.current = hold;
      const {signal} = hold;
      const timer = window.setTimeout(() => {
        suppressClick.current = true;
        setTouchEditId(event.id);
      }, 500);
      signal.addEventListener("abort", () => window.clearTimeout(timer), {once:true});
      const finish = (input: PointerEvent) => {
        if (input.pointerId === pointer.pointerId) hold.abort();
      };
      document.addEventListener("pointermove", input => {
        if (Math.hypot(input.clientX - pointer.clientX, input.clientY - pointer.clientY) > 8) finish(input);
      }, {signal, capture:true, passive:true});
      document.addEventListener("pointerup", finish, {signal, capture:true});
      document.addEventListener("pointercancel", finish, {signal, capture:true});
      document.addEventListener("keydown", input => { if (input.key === "Escape") hold.abort(); }, {signal});
      window.addEventListener("blur", () => hold.abort(), {signal});
      element.addEventListener("contextmenu", input => input.preventDefault(), {signal});
      return;
    }
    pointer.preventDefault();
    element.focus({preventScroll:true});
    setGestureActive(true);
    const previewElement=gesturePreviewRef.current;
    const hidePreview=()=>{if(previewElement){previewElement.hidden=true;previewElement.className="";}};
    const drawPreview=(preview:CalendarEvent|null,input:PointerEvent)=>{
      if(!previewElement)return;
      if(!preview){hidePreview();return;}
      const deltaX=input.clientX-pointer.clientX,deltaY=input.clientY-pointer.clientY;
      const dateResize=event.allDay||current.view==="month";
      const x=action==="move"?sourceRect.left+deltaX:dateResize&&action==="resize-start"?Math.min(sourceRect.right-8,sourceRect.left+deltaX):sourceRect.left;
      const y=action==="move"?sourceRect.top+deltaY:!dateResize&&action==="resize-start"?Math.min(sourceRect.bottom-8,sourceRect.top+deltaY):sourceRect.top;
      const width=dateResize&&action!=="move"?Math.max(8,sourceRect.width+(action==="resize-start"?-deltaX:deltaX)):sourceRect.width;
      const height=action==="move"||dateResize?sourceRect.height:Math.max(8,sourceRect.height+(action==="resize-start"?-deltaY:deltaY));
      previewElement.className="ui-calendar__gesture-preview";
      previewElement.dataset.kind=event.kind??"event";
      previewElement.hidden=false;
      previewElement.style.transform=`translate3d(${x}px,${y}px,0)`;
      previewElement.style.width=`${width}px`;
      previewElement.style.height=`${height}px`;
      const title=previewElement.children[0],time=previewElement.children[1] as HTMLElement;
      if(title.textContent!==event.title)title.textContent=event.title;
      const label=eventTime(preview,current.timeZone);
      if(time.textContent!==label)time.textContent=label;
      time.hidden=height<34;
    };
    const signature = [current.events, current.date, current.view, current.timeZone, current.resources, current.editable, current.snapDuration, current.slotDuration, current.onEventChange, JSON.stringify(current.events), JSON.stringify(current.resources)];
    activeGesture.current = {event, snapshot: JSON.stringify(event), action, x: pointer.clientX, y: pointer.clientY, pointerId: pointer.pointerId, signature};
    suppressClick.current = false;
    const interval = toCalendarInterval(event, current.timeZone);
    const originalDate = event.allDay ? event.start : calendarDateInZone(interval.startMs, current.timeZone);
    const sourceTrack = element.closest<HTMLElement>(".ui-calendar__track");
    const grabbedInstantOffset = sourceTrack ? trackInstant(sourceTrack, pointer.clientY, current.timeZone).instant - interval.startMs : 0;
    const sourceDateTarget = element.closest<HTMLElement>("[data-calendar-month-cell], [data-calendar-month-span], [data-calendar-date-span], [data-calendar-all-day-cell]");
    const grabbedDate = sourceDateTarget ? dateAtPointer(sourceDateTarget, pointer.clientX) ?? originalDate : originalDate;
    const daysBetween = (from: string, to: string) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
    const grabbedDayOffset = daysBetween(originalDate, grabbedDate);
    const sourceRect = (element.closest<HTMLElement>(".ui-calendar__event-wrap") ?? element).getBoundingClientRect();
    try { element.setPointerCapture(pointer.pointerId); } catch { /* Document listeners retain cancellation when capture is unavailable. */ }

    const propose = (input: PointerEvent): CalendarEvent | null => {
      const now = latestInputs.current;
      const hit = document.elementFromPoint(input.clientX, input.clientY) as HTMLElement | null;
      const target = hit?.closest<HTMLElement>("[data-calendar-month-cell], [data-calendar-month-span], [data-calendar-date-span], [data-calendar-all-day-cell], .ui-calendar__track");
      if (!target || target.closest(".ui-calendar") !== root) return null;
      const targetDate = dateAtPointer(target, input.clientX);
      if (!targetDate) return null;
      let next: CalendarEvent;
      if (target.matches(".ui-calendar__track")) {
        if (event.allDay) return null;
        const track = trackInstant(target, input.clientY, now.timeZone);
        const step = now.snapDuration * MINUTE;
        if (action === "move") {
          const desiredStart = track.instant - grabbedInstantOffset;
          const snappedStart = track.day.startMs + Math.round((desiredStart - track.day.startMs) / step) * step;
          next = changeCalendarEvent(event, {action, deltaMinutes: (snappedStart - interval.startMs) / MINUTE, snapDuration: now.snapDuration, timeZone: now.timeZone});
        } else {
          const endpoint = action === "resize-start" ? interval.startMs : interval.endMs;
          const endpointDate = calendarDateInZone(endpoint, now.timeZone);
          const endpointDay = getCalendarDay(endpointDate, now.timeZone);
          const expectedDate = action === "resize-end" && endpoint === endpointDay.startMs ? addCalendarDays(endpointDate, -1) : endpointDate;
          if (targetDate !== expectedDate) return null;
          const snapped = track.day.startMs + Math.round((track.instant - track.day.startMs) / step) * step;
          next = changeCalendarEvent(event, {action, deltaMinutes: (snapped - endpoint) / MINUTE, snapDuration: now.snapDuration, timeZone: now.timeZone});
        }
      } else {
        const month = target.matches("[data-calendar-month-cell], [data-calendar-month-span]");
        if (!event.allDay && !month) return null;
        let deltaDays: number;
        if (action === "move") deltaDays = daysBetween(originalDate, addCalendarDays(targetDate, -grabbedDayOffset));
        else if (action === "resize-start") deltaDays = daysBetween(originalDate, targetDate);
        else {
          const endDate = event.allDay ? event.end ?? addCalendarDays(event.start, 1) : calendarDateInZone(interval.endMs, now.timeZone);
          const exclusive = event.allDay || interval.endMs === getCalendarDay(endDate, now.timeZone).startMs;
          deltaDays = daysBetween(endDate, exclusive ? addCalendarDays(targetDate, 1) : targetDate);
        }
        next = changeCalendarEvent(event, {action, deltaDays, dateResize: month, snapDuration: now.snapDuration, timeZone: now.timeZone});
      }
      if (now.view === "schedule" && now.resources?.length && target.hasAttribute("data-resource-id")) {
        const id = target.dataset.resourceId;
        if (target.dataset.calendarUnassigned === "true") delete next.resourceId;
        else if (id && now.resources.some(resource => resource.id === id)) next.resourceId = id;
      }
      return next;
    };
    const cleanup = () => {
      document.removeEventListener("pointermove", move, true);
      document.removeEventListener("pointerup", up, true);
      document.removeEventListener("pointercancel", cancel, true);
      document.removeEventListener("keydown", key, true);
      element.removeEventListener("lostpointercapture",cancel as EventListener);
      window.removeEventListener("blur",cleanup);
      try { if (element.hasPointerCapture(pointer.pointerId)) element.releasePointerCapture(pointer.pointerId); } catch { /* Capture may already have been released by the platform. */ }
      activeGesture.current = null;
      teardownGesture.current = null;
      hidePreview();
      setGestureActive(false);
    };
    const cancel = (input: PointerEvent) => { if (input.pointerId === pointer.pointerId) cleanup(); };
    const key = (input: KeyboardEvent) => { if (input.key === "Escape") { input.preventDefault(); cleanup(); } };
    const move = (input: PointerEvent) => {
      if (input.pointerId !== pointer.pointerId || Math.hypot(input.clientX - pointer.clientX, input.clientY - pointer.clientY) < 5) return;
      if(!suppressClick.current)root.ownerDocument.getSelection()?.removeAllRanges();
      suppressClick.current = true;
      try { drawPreview(propose(input),input); } catch { hidePreview(); }
    };
    const up = (input: PointerEvent) => {
      if (input.pointerId !== pointer.pointerId) return;
      const gesture = activeGesture.current;
      if (!gesture || Math.hypot(input.clientX - pointer.clientX, input.clientY - pointer.clientY) < 5) { cleanup(); return; }
      suppressClick.current = true;
      const now = latestInputs.current;
      const latestSignature = [now.events, now.date, now.view, now.timeZone, now.resources, now.editable, now.snapDuration, now.slotDuration, now.onEventChange, JSON.stringify(now.events), JSON.stringify(now.resources)];
      const previous = now.events.find(item => item.id === event.id);
      if (latestSignature.some((value, index) => value !== gesture.signature[index]) || !previous || JSON.stringify(previous) !== gesture.snapshot) { cleanup(); return; }
      let proposal: ReturnType<typeof propose>;
      try { proposal = propose(input); } catch { cleanup(); return; }
      cleanup();
      if (proposal && (proposal.start !== previous.start || proposal.end !== previous.end || proposal.resourceId !== previous.resourceId)) now.onEventChange?.(proposal, {previous, action});
    };
    teardownGesture.current = cleanup;
    document.addEventListener("pointermove", move, true);
    document.addEventListener("pointerup", up, true);
    document.addEventListener("pointercancel", cancel, true);
    document.addEventListener("keydown", key, true);
    element.addEventListener("lostpointercapture",cancel as EventListener);
    window.addEventListener("blur",cleanup);
  }, []);
  const applyKeyboardChange=React.useCallback((event:CalendarEvent,action:"move"|"resize-start"|"resize-end",days:number,minutes:number)=>{
    const current=latestInputs.current;if(!current.editable||!current.onEventChange||event.editable===false)return;
    const previous=current.events.find(item=>item.id===event.id);if(!previous||JSON.stringify(previous)!==JSON.stringify(event))return;
    let next: CalendarEvent;
    try { next = changeCalendarEvent(previous, {action, deltaDays: days, deltaMinutes: minutes, dateResize: action !== "move" && (previous.allDay || current.view === "month"), snapDuration: current.snapDuration, timeZone: current.timeZone}); } catch { return; }
    current.onEventChange(next, {previous, action});
  },[]);
  React.useEffect(()=>()=>teardownGesture.current?.(),[]);
  const gestureContext=React.useMemo<GestureContextValue>(()=>({enabled:gestureEnabled,snapDuration,start:beginGesture,keyboard:applyKeyboardChange,consumeClick:()=>{const value=suppressClick.current;suppressClick.current=false;return value;}}),[applyKeyboardChange,beginGesture,gestureEnabled,snapDuration]);
  React.useEffect(() => { if (selectedId && (!Array.isArray(events) || !events.some(event => event?.id === selectedId))) setSelectedId(null); }, [events, selectedId]);
  const intervals = React.useMemo(() => validation.valid ? events.map(event => toCalendarInterval(event, timeZone)) : [], [events, timeZone, validation.valid]);
  const dayBounds=validation.valid?getCalendarDay(date,timeZone):null;
  const hasUnassignedOnDate=!!dayBounds&&intervals.some(interval=>!interval.event.resourceId&&(interval.point?interval.startMs>=dayBounds.startMs&&interval.startMs<dayBounds.endMs:interval.startMs<dayBounds.endMs&&interval.endMs>dayBounds.startMs));
  React.useEffect(()=>{const valid=selectedResource===resourceChoiceValue(undefined)?hasUnassignedOnDate:Array.isArray(resources)&&resources.some(resource=>resourceChoiceValue(resource.id)===selectedResource);if(!valid)setSelectedResource(resourceChoiceValue(resources?.[0]?.id));},[hasUnassignedOnDate,resources,selectedResource]);
  const moreEvents=validation.valid&&moreDate?(moreIds?moreIds.flatMap(id=>events.find(event=>event.id===id)??[]):eventsOnDay(intervals,moreDate,timeZone)):[];
  const overflowDate=moreDate&&moreEvents.length?moreDate:null;
  const showMore=React.useCallback((day:string,target:SelectTarget,ids?:readonly string[])=>{selectedTarget.current=target;setSelectedId(null);setFullDetails(false);setMoreIds(ids??null);setMoreDate(day);},[]);
  React.useEffect(() => { if (moreDate && !overflowDate) { setMoreDate(null); setSelectedId(null); } }, [moreDate, overflowDate]);
  const select = React.useCallback((event: CalendarEvent, target: SelectTarget) => {
    if (!moreDate) selectedTarget.current = target;
    const targetDate=moreDate??target.closest<HTMLElement>("[data-date]")?.dataset.date;
    const eventDate=event.allDay?event.start:calendarDateInZone(toCalendarInterval(event,timeZone).startMs,timeZone);
    const dates=getCalendarDates(date,view);
    setSelectedDay(targetDate??(dates.includes(eventDate)?eventDate:date));
    if(view==="schedule")setSelectedResource(resourceChoiceValue(event.resourceId));
    setSelectedId(event.id);setFullDetails(false);onEventSelect?.(event);
  }, [moreDate, onEventSelect,date,view,timeZone]);
  if(axisValidation.error)return <CalendarError message={axisValidation.error} className={className}/>;
  if (!validation.valid) return <CalendarError className={className} message={validation.errors[0] ?? "Invalid Calendar configuration."} />;
  if (densityValidation) return <CalendarError className={className} message={densityValidation}/>;
  if (!settingsValidation.valid) return <CalendarError className={className} message={settingsValidation.errors[0]} />;
  const dates = getCalendarDates(date, view);
  return <CalendarTickContext.Provider value={axisValidation.tickMinutes}><CalendarLayoutContext.Provider value={{maximum:maxVisibleOverlaps,monthLimit:monthEventLimit,coarse:viewport.coarse,active:gestureActive,activeId:gestureActive?activeGesture.current?.event.id??null:null,bounded,selectedId,touchEditId}}><CalendarEventRenderContext.Provider value={renderEvent}><CalendarViewContext.Provider value={view}><GestureContext.Provider value={gestureContext}><section ref={rootRef} style={style} className={joinClasses("ui-calendar", className)} data-bounded={bounded} data-collapsed={containerWidth>0&&(view==="week"?containerWidth<832:view==="three-day"?containerWidth<552:view==="schedule"?containerWidth<Math.max(1,(resources?.length??1)+(hasUnassignedOnDate?1:0))*168+48:false)} aria-label={ariaLabel} data-view={view} data-time-zone={timeZone} onPointerDownCapture={() => { if (!activeGesture.current) suppressClick.current = false; }} onKeyDownCapture={event => { if (event.key !== "Escape" && !activeGesture.current) suppressClick.current = false; }} onClickCapture={event => { if (suppressClick.current) { suppressClick.current = false; event.preventDefault(); event.stopPropagation(); } }}>
    {previewContainer&&createPortal(<div ref={gesturePreviewRef} hidden aria-hidden="true"><span className="ui-calendar__event-title"/><span className="ui-calendar__event-meta"/></div>,previewContainer)}
    <CalendarToolbar compactActions={containerWidth>0&&containerWidth<520} timeScale={timeScale} date={date} selectedDate={selectedDay} timeZone={timeZone} view={view} onDateChange={onDateChange} onViewChange={onViewChange?nextView=>{if(nextView!==view&&selectedDay!==date)onDateChange?.(selectedDay);onViewChange(nextView);}:undefined} timeZoneOptions={timeZoneOptions} onTimeZoneChange={onTimeZoneChange} onCreate={onSlotSelect?()=>{
      const resourceId=view==="schedule"&&Array.isArray(resources)?resources.find(resource=>resourceChoiceValue(resource.id)===selectedResource)?.id:undefined;
      if(view==="month"){onSlotSelect({start:selectedDay,end:addCalendarDays(selectedDay,1),allDay:true,...(resourceId?{resourceId}:{})});return;}
      const day=getCalendarDay(selectedDay,timeZone),duration=Math.min(slotDuration,day.minutes)*MINUTE;
      const start=Math.max(day.startMs,Math.min(resolveCalendarLocalDateTime(selectedDay,9,0,0,0,timeZone),day.endMs-duration));
      onSlotSelect({start:new Date(start).toISOString(),end:new Date(start+duration).toISOString(),allDay:false,...(resourceId?{resourceId}:{})});
    }:undefined}/>
    <div className="ui-calendar__body">
      {intervals.length===0&&view!=="month"&&view!=="agenda"&&<p className="ui-calendar__empty" role="status">No events in this schedule.</p>}
      {view === "agenda" && <AgendaView date={date} timeZone={timeZone} intervals={intervals} onSelect={select} onSlotSelect={onSlotSelect} />}
      {view === "day" && <DatedGrid dates={dates} selectedDate={selectedDay} onSelectedDateChange={next=>{closeInspection();setSelectedDay(next);}} timeZone={timeZone} intervals={intervals} onSelect={select} onShowMore={showMore} onSlotSelect={onSlotSelect} slotDuration={slotDuration} snapDuration={snapDuration} />}
      {view === "schedule" && <ScheduleView date={date} timeZone={timeZone} intervals={intervals} resources={resources} selectedResource={selectedResource} onSelectedResourceChange={next=>{closeInspection();setSelectedResource(next);}} onSelect={select} onShowMore={showMore} onSlotSelect={onSlotSelect} slotDuration={slotDuration} snapDuration={snapDuration} />}
      {(view === "three-day" || view === "week") && <DatedGrid dates={dates} selectedDate={selectedDay} onSelectedDateChange={next=>{closeInspection();setSelectedDay(next);}} timeZone={timeZone} intervals={intervals} onSelect={select} onShowMore={showMore} onSlotSelect={onSlotSelect} slotDuration={slotDuration} snapDuration={snapDuration} />}
      {view === "timeline" && axisValidation.axis && <TimelineView unit={timeScale?.unit??"year"} axis={axisValidation.axis} intervals={intervals} timeZone={timeZone} resources={resources} onSelect={select}/> }
      {view === "month" && <MonthView date={date} selectedDate={selectedDay} onSelectedDateChange={next=>{closeInspection();setSelectedDay(next);}} timeZone={timeZone} intervals={intervals} onSelect={select} onSlotSelect={onSlotSelect} onShowMore={showMore} />}
    </div>
    <CalendarInspection selected={selected} list={moreEvents} moreDate={overflowDate} timeZone={timeZone} resources={resources} target={selectedTarget} drawer={viewport.drawer} full={fullDetails} onFull={()=>setFullDetails(true)} onClose={closeInspection} onBack={()=>setSelectedId(null)} onSelect={select} onResponse={onEventResponse} onSchedulingResponse={onSchedulingResponse} onEventAction={onEventAction} onEdit={onEventEdit} renderDetails={renderEventDetails} renderEditor={renderEventEditor}/>
  </section></GestureContext.Provider></CalendarViewContext.Provider></CalendarEventRenderContext.Provider></CalendarLayoutContext.Provider></CalendarTickContext.Provider>;
}

export type { CalendarActor, CalendarResponse, CalendarParticipation, CalendarAttendance, CalendarProposal, CalendarEventAction, CalendarEvent, CalendarView, CalendarResource, CalendarEventStatus, CalendarConflict, CalendarSlot, CalendarChangeAction, CalendarDataOptions, CalendarTimeZoneChoice, CalendarTimeScale, CalendarTimeAxis } from "./calendar.types";
