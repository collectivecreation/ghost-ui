import * as React from "react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import type { CalendarEvent, CalendarSlot, CalendarView, CalendarTimeScale } from "@/components/ui/calendar.types";
import { CalendarEventEditor, type DemoCalendarEvent } from "./calendar-editor";
import { addCalendarDays, calendarDateInZone, changeCalendarEvent } from "@/components/ui/calendar.utils";
import {
  calendarAgendaEvents,
  calendarParticipationEvents,
  calendarSpanningMonthEvents,
  calendarDenseEvents,
  calendarDailyEvents,
  calendarDstEvents,
  calendarEdgeEvents,
  calendarKindEvents,
  calendarPreviewEvents,
  calendarResourceEvents,
  calendarResources,
  calendarThreeDayEvents,
  calendarTimeZone,
  calendarWeekEvents,
} from "./calendar-data";
import "../component-thumbnails.css";

const startDate = "2026-10-21";
const outerStyle: React.CSSProperties = { width: "100%", minWidth: 0 };

export function CalendarExample({
  initialDate = startDate,
  initialView = "day",
  initialEvents = calendarPreviewEvents,
  resources: suppliedResources,
  timeZone: initialTimeZone = calendarTimeZone,
  editable = false,
  create = false,
  aiPlan = false,
  height, timeScale, monthEventLimit="auto", maxVisibleOverlaps="auto", failMove=false,
}: {
  initialDate?: string;
  initialView?: CalendarView;
  initialEvents?: readonly CalendarEvent[];
  resources?: typeof calendarResources;
  timeZone?: string;
  editable?: boolean;
  create?: boolean;
  aiPlan?:boolean;
  height?:number|string;
  timeScale?:CalendarTimeScale;
  monthEventLimit?:"auto"|number;
  maxVisibleOverlaps?:"auto"|number;
  failMove?:boolean;
}) {
  const [timeZone,setTimeZone] = React.useState(initialTimeZone);
  const [date, setDate] = React.useState(initialDate);
  const [view, setView] = React.useState<CalendarView>(initialView);
  const resources = suppliedResources ?? (view === "schedule" ? calendarResources : undefined);
  const [events, setEvents] = React.useState<CalendarEvent[]>(() => [...initialEvents]);
  const [slot, setSlot] = React.useState<CalendarSlot | null>(null);
  const failedPlanItem = React.useRef(false);
  const requestVersions=React.useRef(new Map<string,number>());
  const mounted=React.useRef(true);
  React.useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;requestVersions.current.clear();};},[]);
  const failedMove=React.useRef(false);
  const [moveFailure,setMoveFailure]=React.useState<{next:CalendarEvent;previous:CalendarEvent}|null>(null);

  const schedule = async (event:CalendarEvent, response:"accept"|"dismiss") => {
        const version=(requestVersions.current.get(event.id)??0)+1;requestVersions.current.set(event.id,version);
        if(response === "dismiss") {setEvents(current=>current.filter(item=>item.id!==event.id));return;}
        setEvents(current=>current.map(item=>item.id===event.id?{...item,proposal:{proposedBy:{kind:"ai",label:"AI assistant"},state:"pending"}}:item));
        await new Promise(resolve=>setTimeout(resolve,900));
        if(!mounted.current||requestVersions.current.get(event.id)!==version)return;
        const shouldFail=aiPlan&&event.id==="plan-2"&&!failedPlanItem.current;
        if(shouldFail)failedPlanItem.current=true;
        setEvents(current=>current.map(item=>item.id===event.id&&item.proposal?.state==="pending"?(shouldFail?{...item,proposal:{proposedBy:{kind:"ai",label:"AI assistant"},state:"failed",error:"This block could not be added. Retry this block."}}:{...item,proposal:undefined,scheduling:undefined,creator:{kind:"ai",label:"AI assistant"},createdAt:new Date().toISOString()}):item));
  };
  const saveEvent=(draft:DemoCalendarEvent,isEdit=false)=>{
      const next:DemoCalendarEvent=isEdit?draft:{...draft,creator:{kind:"user",id:"alex",label:"You"},createdAt:new Date().toISOString()};
      const repeats:CalendarEvent[]=[];
      if(next.repeat&&next.repeat!=="none") {
        const zone=next.eventTimeZone??timeZone;
        const initial=next.allDay?next.start:calendarDateInZone(Date.parse(next.start),zone);
        for(let step=1;repeats.length<3;step++) {
          const deltaDays=next.repeat==="weekly"?step*7:step;
          const weekday=new Date(`${addCalendarDays(initial,deltaDays)}T12:00:00Z`).getUTCDay();
          if(next.repeat==="weekdays"&&(weekday===0||weekday===6))continue;
          repeats.push({...changeCalendarEvent(next,{action:"move",deltaDays,timeZone:zone}),id:`${next.id}-repeat-${repeats.length+1}`});
        }
      }
      setEvents(current=>[...current.filter(event=>event.id!==next.id&&!event.id.startsWith(`${next.id}-repeat-`)),next,...repeats]);setSlot(null);
  };
  const drafts=events.filter(event=>event.proposal);
  const pending=drafts.some(event=>event.proposal?.state==="pending");
  const failed=drafts.filter(event=>event.proposal?.state==="failed");
  return <div style={{...outerStyle,...(height==="100%"?{height:"100%"}:{})}}>
    {aiPlan&&<div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:12,paddingBottom:12}}><span role="status">{pending?"Adding to your calendar…":failed.length?`${events.length-drafts.length} added · ${failed.length} needs attention`:drafts.length?"Protect time for the project":"Focus plan added"}</span>{drafts.length>0&&<Button type="button" variant="subtle" disabled={pending} onClick={()=>{for(const event of failed.length?failed:drafts)void schedule(event,"accept");}}>{pending?"Adding…":failed.length?`Retry ${failed.length} block`:`Add ${drafts.length} blocks`}</Button>}</div>}
    {failMove&&moveFailure&&<div role="alert" style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:12,paddingBlock:8}}><span>Couldn’t move event. Original time kept.</span><Button type="button" variant="ghost" onClick={()=>{setEvents(current=>current.map(event=>event.id===moveFailure.previous.id&&event.start===moveFailure.previous.start&&event.end===moveFailure.previous.end?moveFailure.next:event));setMoveFailure(null);}}>Retry</Button></div>}
    <Calendar
      events={events}
      style={height?{height}:undefined}
      monthEventLimit={monthEventLimit}
      maxVisibleOverlaps={maxVisibleOverlaps}
      date={date}
      timeZone={timeZone}
      timeZoneOptions={["Asia/Jakarta","Asia/Singapore","America/New_York"]} onTimeZoneChange={setTimeZone}
      view={view}
      resources={resources}
      editable={editable}
      onDateChange={setDate}
      onViewChange={setView}
      onEventChange={(next,{previous})=>{if(failMove&&!failedMove.current){failedMove.current=true;setMoveFailure({next,previous});return;}setMoveFailure(null);setEvents(current=>current.map(event=>event.id===next.id?next:event));}}
      onSlotSelect={create ? setSlot : undefined}
      onEventResponse={(event, response) => setEvents(current => current.map(item => item.id === event.id ? { ...item, participation: {...item.participation,participantId:"alex",response,respondedBy:{kind:"user",id:"alex",label:"Alex Rivera"},respondedAt:new Date().toISOString()},action:item.action?.kind==="response"?undefined:item.action } : item))}
      renderEventEditor={editable ? (event,close,{presentation})=><CalendarEventEditor presentation={presentation} key={event.id} draft={{event,slot:{start:event.start,end:event.end ?? (event.allDay ? addCalendarDays(event.start,1) : new Date(Date.parse(event.start)+30*60_000).toISOString()),allDay:Boolean(event.allDay),resourceId:event.resourceId}}} timeZone={timeZone} resources={resources} onCancel={close} onSave={draft=>{saveEvent(draft,true);close();}}/> : undefined}
      onSchedulingResponse={schedule}
      onEventAction={(event,action,decision)=>{setEvents(current=>current.map(item=>{if(item.id!==event.id||item.action?.id!==action.id)return item;if(decision==="dismiss")return {...item,action:undefined};return action.kind==="reschedule"?{...item,start:action.start,end:action.end,action:undefined}:{...item,participation:{...item.participation,response:action.response,respondedBy:action.actor},action:undefined};}));}}
      timeScale={view==="timeline"?timeScale:timeScale?.unit==="minute"||timeScale?.unit==="hour"?{unit:timeScale.unit,step:timeScale.step}:undefined}
      aria-label="Product team calendar"
    />
    {create && slot && <CalendarEventEditor key={`new-${slot.start}`} draft={{slot}} timeZone={timeZone} resources={resources} onCancel={()=>setSlot(null)} onSave={draft=>saveEvent(draft)} />}
  </div>;
}

/** Main Day Preview with caller-owned edits, event responses, AI responses, and creation. */
export default function CalendarDemo() {
  return <CalendarExample editable create />;
}

export function CalendarThumbnailDemo({ compact = false }: { compact?: boolean }) {
  return <Calendar events={calendarPreviewEvents.slice(0, 2)} date={startDate} timeZone={calendarTimeZone} view={compact ? "agenda" : "day"} style={compact ? undefined : { height: 280 }} aria-label="Product team calendar"/>;
}
export function CalendarAgendaDemo() { return <CalendarExample initialView="agenda" initialEvents={calendarAgendaEvents} editable create />; }
export function CalendarDayDemo() { return <CalendarExample initialView="day" initialEvents={calendarDailyEvents} editable create />; }
export function CalendarThreeDayDemo() { return <CalendarExample initialView="three-day" initialEvents={calendarThreeDayEvents} editable create />; }
export function CalendarWeekDemo() { return <CalendarExample initialView="week" initialEvents={calendarWeekEvents} editable create />; }
export function CalendarMonthDemo() { return <CalendarExample initialView="month" initialEvents={calendarSpanningMonthEvents} height={630} editable create />; }
export function CalendarResourceScheduleDemo() { return <CalendarExample initialView="schedule" initialEvents={calendarResourceEvents} resources={calendarResources} editable create />; }
export function CalendarEmptyDemo() { return <CalendarExample initialEvents={[]} editable create />; }
export function CalendarInvalidDemo() { return <Calendar events={[{ id: "invalid", title: "Invalid event", start: "2026-02-31T09:00" } as never]} date={startDate} timeZone={calendarTimeZone} view="day" />; }
export function CalendarMinuteMidnightDemo() { return <CalendarExample initialDate="2026-10-22" initialView="agenda" initialEvents={calendarEdgeEvents} />; }
export function CalendarKindsDemo() { return <CalendarExample initialDate="2026-10-22" initialView="agenda" initialEvents={calendarKindEvents} />; }
export function CalendarDSTDemo() { return <CalendarExample initialDate="2024-11-03" initialView="day" initialEvents={calendarDstEvents} timeZone="America/New_York" />; }
export function CalendarOverlapDemo() { return <CalendarExample initialView="day" initialEvents={calendarDenseEvents} editable />; }
export function CalendarAgendaSpecimenDemo() { return <CalendarExample initialView="agenda" initialEvents={calendarAgendaEvents} />; }
export function CalendarThreeDaySpecimenDemo() { return <CalendarExample initialView="three-day" initialEvents={calendarThreeDayEvents} />; }
export function CalendarWeekSpecimenDemo() { return <CalendarExample initialView="week" initialEvents={calendarWeekEvents} />; }
export function CalendarMonthSpecimenDemo() { return <CalendarExample initialView="month" initialEvents={calendarSpanningMonthEvents} height={630} />; }
const crowdedMonthEvents: readonly CalendarEvent[] = [
  { id: "crowded-planning", title: "Quarterly planning", allDay: true, start: startDate },
  { id: "crowded-research", title: "Research synthesis", allDay: true, start: startDate },
  { id: "crowded-review", title: "Design review", allDay: true, start: startDate },
  { id: "crowded-launch", title: "Release readiness", allDay: true, start: startDate },
  { id: "crowded-demo", title: "Customer demo", allDay: true, start: startDate },
  { id: "crowded-retro", title: "Team retro", allDay: true, start: startDate },
];
export function CalendarCrowdedMonthDemo() { return <CalendarExample initialView="month" initialEvents={crowdedMonthEvents} />; }
export function CalendarResponseStatesDemo() { return <CalendarExample initialView="agenda" initialEvents={calendarParticipationEvents} />; }
export function CalendarSchedulingDemo() { return <CalendarExample initialView="agenda" initialEvents={calendarPreviewEvents.filter(event => event.proposal !== undefined || event.creator?.kind === "ai")} />; }

export function CalendarPlanningDemo(){return <CalendarExample aiPlan initialView="day" initialEvents={[0,1].map(index=>({id:`plan-${index+1}`,title:["Research follow-up","Write the brief"][index],start:`2026-10-21T${13+index}:00:00+07:00`,end:`2026-10-21T${14+index}:00:00+07:00`,proposal:{proposedBy:{kind:"ai",label:"AI assistant"},state:"proposed",reason:"Keep uninterrupted time after the review."}}))}/>;}

export function CalendarBasicDemo(){return <Calendar events={[calendarParticipationEvents[0]]} date={startDate} timeZone={calendarTimeZone}/>;}
export function CalendarMoveResizeDemo(){return <CalendarExample initialView="three-day" initialEvents={calendarThreeDayEvents} editable create/>;}
export function CalendarMoveFailureDemo(){return <CalendarExample initialView="day" initialEvents={calendarDailyEvents} editable failMove/>;}
export function CalendarMonthDensityDemo(){return <div style={{width:"100%",height:630,minHeight:430,maxHeight:1000,resize:"vertical",overflow:"auto"}}><CalendarExample initialView="month" initialEvents={calendarSpanningMonthEvents} height="100%"/></div>;}
export function CalendarMonthLimitDemo(){return <CalendarExample initialView="month" initialEvents={calendarSpanningMonthEvents} height={840} monthEventLimit={2}/>;}

const careerEvents:readonly CalendarEvent[]=[
  {id:"researcher",title:"Model researcher",allDay:true,start:"2026-01-01",end:"2027-01-01"},
  {id:"staff",title:"Staff engineer",allDay:true,start:"2027-01-01",end:"2029-01-01"},
  {id:"lead",title:"AI technical lead",allDay:true,start:"2029-01-01",end:"2031-01-01"},
];
export function CalendarYearsDemo(){return <CalendarExample initialDate="2026-01-01" initialView="timeline" timeScale={{unit:"year",count:5}} initialEvents={careerEvents}/>;}
export function CalendarHalfHourDemo(){return <CalendarExample initialView="day" initialEvents={calendarDailyEvents} timeScale={{unit:"minute",step:30}}/>;}
