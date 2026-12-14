import test, { after, afterEach } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { act } from "react";
import type { CalendarEvent } from "../src/components/ui/calendar.types";
import {
  assignCalendarLanes,
  getCalendarDates,
  getCalendarDay,
  navigateCalendarDate,
  normalizeCalendarEvent,
  parseCalendarDate,
  parseCalendarTimestamp,
  splitCalendarInterval,
  toCalendarInterval,
  validateCalendarData,
} from "../src/components/ui/calendar.utils";

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/", pretendToBeVisual: true });
for (const key of ["window", "document", "HTMLElement", "HTMLButtonElement", "HTMLAnchorElement", "DocumentFragment", "Element", "Node", "NodeFilter", "Event", "MouseEvent", "KeyboardEvent", "FocusEvent", "MutationObserver", "getComputedStyle", "navigator"]) {
  Object.defineProperty(globalThis, key, { value: (dom.window as unknown as Record<string, unknown>)[key], configurable: true, writable: true });
}
(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
(globalThis as Record<string, unknown>).requestAnimationFrame = dom.window.requestAnimationFrame.bind(dom.window);
(globalThis as Record<string, unknown>).cancelAnimationFrame = dom.window.cancelAnimationFrame.bind(dom.window);
dom.window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList;
const { createRoot } = require("react-dom/client") as typeof import("react-dom/client");
const { Calendar } = require("../src/components/ui/calendar") as typeof import("../src/components/ui/calendar");
const { CalendarEventDetails } = require("../src/components/ui/calendar") as typeof import("../src/components/ui/calendar");
const { TooltipProvider } = require("../src/components/ui/tooltip") as typeof import("../src/components/ui/tooltip");
after(() => dom.window.close());

const mountedClosers=new Set<()=>Promise<void>>();
afterEach(async()=>{for(const close of [...mountedClosers])await close();});
async function mount(node: React.ReactNode) {
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  await act(async () => root.render(node));
  let closed=false;const close=async()=>{if(closed)return;closed=true;await act(async()=>root.unmount());host.remove();mountedClosers.delete(close);};mountedClosers.add(close);
  return {host,async render(node:React.ReactNode){await act(async()=>root.render(node));},close};
}
async function openFullDetails(){const button=[...document.querySelectorAll<HTMLButtonElement>('[role="dialog"] button')].find(button=>button.textContent==="View details");assert.ok(button,"Quick preview exposes Details");await act(async()=>button.click());}
function pointer(target: EventTarget,type:string,x:number,y:number,pointerId=1,pointerType="mouse"){const event=new dom.window.Event(type,{bubbles:true,cancelable:true});for(const [key,value] of Object.entries({pointerId,pointerType,button:0,isPrimary:true,clientX:x,clientY:y}))Object.defineProperty(event,key,{value});target.dispatchEvent(event);}

const event: CalendarEvent = { id: "focus", title: "Focus block", subtitle: "Studio 2", summary: "A useful retained detail.", location: "Room 4", href: "/focus", participants: [{ id: "ada", label: "Ada Lovelace" }], start: "2026-09-16T08:30+07:00", end: "2026-09-16T10:00+07:00" };

test("event tooltips put the title and time on separate lines", async () => {
  const view = await mount(<TooltipProvider delay={0}><Calendar events={[event]} date="2026-09-16" timeZone="Asia/Jakarta" view="day" /></TooltipProvider>);
  const card = view.host.querySelector('[data-calendar-event="focus"]')!;
  await act(async () => {
    card.dispatchEvent(new MouseEvent("mouseenter"));
    card.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
  });
  await act(async () => new Promise(resolve => setTimeout(resolve, 20)));
  const lineBreak = document.querySelector('[role="tooltip"] br');
  assert.equal(lineBreak?.previousSibling?.textContent, "Focus block");
  assert.match(lineBreak?.nextSibling?.textContent ?? "", /^08:30.*10:00$/);
});

test("date helpers preserve strict dates, explicit offsets, leap days, and DST elapsed minutes", () => {
  assert.equal(new Date(parseCalendarDate("2024-02-29")).toISOString().slice(0, 10), "2024-02-29");
  assert.throws(() => parseCalendarDate("2023-02-29"));
  assert.throws(() => parseCalendarTimestamp("2026-09-16T08:00"));
  assert.ok(parseCalendarTimestamp("2024-11-03T01:30-05:00") > parseCalendarTimestamp("2024-11-03T01:30-04:00"));
  assert.equal(getCalendarDay("2024-04-15", "America/New_York").minutes, 1440);
  assert.equal(getCalendarDay("2024-03-10", "America/New_York").minutes, 1380);
  assert.equal(getCalendarDay("2024-11-03", "America/New_York").minutes, 1500);
});

test("legacy calendar metadata normalizes once without combining RSVP, creator, and attendance",()=>{
 const oldPending:CalendarEvent={id:"old-pending",title:"Invite",status:"pending",start:"2026-09-16T09:00+07:00"};
 const pending=normalizeCalendarEvent(oldPending);assert.equal(pending.participation?.response,"needs-action");assert.equal(pending.attendance,undefined);assert.equal(pending.creator,undefined);
 const attended:CalendarEvent={id:"attended",title:"Past",status:"attended",start:"2026-09-16T09:00+07:00"};const past=normalizeCalendarEvent(attended);assert.equal(past.attendance,"attended");assert.equal(past.participation,undefined);
 const suggestion:CalendarEvent={id:"suggestion",title:"Draft",scheduling:{source:"ai",state:"suggested"},status:"pending",start:"2026-09-16T09:00+07:00"};const draft=normalizeCalendarEvent(suggestion);assert.equal(draft.proposal?.proposedBy.kind,"ai");assert.equal(draft.participation,undefined);assert.equal(draft.status,"pending");
 const explicit:CalendarEvent={id:"explicit",title:"Saved",creator:{kind:"ai",id:"assistant"},participation:{response:"tentative"},attendance:"not-attended",start:"2026-09-16T09:00+07:00"};assert.equal(normalizeCalendarEvent(explicit),explicit);
 assert.equal(validateCalendarData({date:"2026-09-16",timeZone:"Asia/Jakarta",events:[explicit]}).valid,true);
 const malformed={...explicit,creator:{kind:"daemon"}} as unknown as CalendarEvent;assert.match(validateCalendarData({date:"2026-09-16",timeZone:"Asia/Jakarta",events:[malformed]}).errors.join(" "),/Invalid event creator/);
});

test("date sets are caller-owned, Monday-first, and month bounded to 42 fully dated cells", () => {
  assert.deepEqual(getCalendarDates("2026-09-16", "three-day"), ["2026-09-16", "2026-09-17", "2026-09-18"]);
  assert.equal(getCalendarDates("2026-09-16", "week")[0], "2026-09-14");
  assert.equal(getCalendarDates("2026-09-16", "month").length, 42);
  assert.equal(getCalendarDates("2026-09-16", "month")[0], "2026-08-31");
});

test("intervals retain untimed points, all-day boundaries, midnight continuation, and minute geometry", () => {
  const point = toCalendarInterval({ id: "point", title: "Point", start: "2026-09-16T09:30+07:00" }, "Asia/Jakarta");
  assert.equal(point.point, true);
  const allDay = toCalendarInterval({ id: "day", title: "Day", allDay: true, start: "2026-09-16", end: "2026-09-18" }, "Asia/Jakarta");
  assert.equal(allDay.endMs - allDay.startMs, 2 * 86_400_000);
  const midnight = toCalendarInterval({ id: "midnight", title: "Midnight", start: "2026-09-16T23:30+07:00", end: "2026-09-17T00:30+07:00" }, "Asia/Jakarta");
  const days = [getCalendarDay("2026-09-16", "Asia/Jakarta"), getCalendarDay("2026-09-17", "Asia/Jakarta")];
  const segments = splitCalendarInterval(midnight, days);
  assert.equal(segments.length, 2);
  assert.equal(segments[0].continuesAfter, true);
  assert.equal(segments[1].continuesBefore, true);
  assert.equal(segments[0].startMinute, 1410);
});

test("validation reports malformed zones, unknown resources, duplicates, and reversed events", () => {
  const result = validateCalendarData({ date: "2026-09-16", timeZone: "Asia/Jakarta", resources: [{ id: "room", label: "Room" }], events: [
    { id: "same", title: "First", resourceId: "missing", start: "2026-09-16T09:00+07:00", end: "2026-09-16T08:00+07:00" },
    { id: "same", title: "Duplicate", start: "2026-09-16T09:00+07:00" },
  ] });
  assert.equal(result.valid, false);
  assert.match(result.errors.join(" "), /Unknown event resource|Duplicate event ID|Event end must follow/);
  assert.equal(validateCalendarData({ date: "2026-09-16", timeZone: "Not/AZone", events: [] }).valid, false);
});

test("lane assignment keeps overlapping and near point targets reachable", () => {
  const day = getCalendarDay("2026-09-16", "Asia/Jakarta");
  const intervals = [
    toCalendarInterval({ id: "a", title: "A", start: "2026-09-16T09:00+07:00", end: "2026-09-16T10:00+07:00" }, "Asia/Jakarta"),
    toCalendarInterval({ id: "b", title: "B", start: "2026-09-16T09:15+07:00", end: "2026-09-16T09:30+07:00" }, "Asia/Jakarta"),
  ];
  const segments = splitCalendarInterval(intervals[0], [day]).concat(splitCalendarInterval(intervals[1], [day]));
  const lanes = assignCalendarLanes(segments);
  assert.equal(lanes.length, 2);
  assert.notEqual(lanes[0].lane, lanes[1].lane);
});

test("server output covers all six views, all-day separation, and the visible five-week month", () => {
  for (const view of ["agenda", "day", "schedule", "three-day", "week", "month"] as const) {
    const html = renderToStaticMarkup(<Calendar events={[event]} date="2026-09-16" timeZone="Asia/Jakarta" view={view} />);
    assert.match(html, new RegExp(`data-view="${view}"`));
    assert.match(html, /data-event-id="focus"/);
  }
  const allDay = renderToStaticMarkup(<Calendar events={[{ id: "holiday", title: "Holiday", allDay: true, start: "2026-09-16" }]} date="2026-09-16" timeZone="Asia/Jakarta" view="agenda" />);
  assert.match(allDay, /All day/);
  const month = renderToStaticMarkup(<Calendar events={[]} date="2026-09-16" timeZone="Asia/Jakarta" view="month" />);
  assert.equal((month.match(/role="gridcell"/g) ?? []).length, 35);
  assert.match(month, /aria-label="Monday, August 31, 2026"/);
  const normalAxis = renderToStaticMarkup(<Calendar events={[event]} date="2026-09-16" timeZone="Asia/Jakarta" view="day" />);
  assert.match(normalAxis, /data-window-start="480"/);
  assert.match(normalAxis, /data-window-end="900"/);
  const expandedAxis = renderToStaticMarkup(<Calendar events={[{ id: "late", title: "Late", start: "2026-09-16T19:00+07:00", end: "2026-09-16T21:00+07:00" }]} date="2026-09-16" timeZone="Asia/Jakarta" view="day" />);
  assert.match(expandedAxis, /data-window-end="1260"/);
  const transitionAxis = renderToStaticMarkup(<Calendar events={[{ id: "dst", title: "DST", start: "2024-11-03T01:30-04:00", end: "2024-11-03T01:50-04:00" }]} date="2024-11-03" timeZone="America/New_York" view="day" />);
  assert.match(transitionAxis, /data-window-start="0"/);
  assert.match(transitionAxis, /data-window-end="1500"/);
});

test("controlled pointer move commits one immutable proposal only after a valid drag",async()=>{
 const original:CalendarEvent={...event,participants:[{id:"ada",label:"Ada"}]};const input=[original];const changes:unknown[]=[];
 const mounted=await mount(<Calendar events={input} date="2026-09-16" timeZone="Asia/Jakarta" view="day" editable onEventChange={(next,change)=>changes.push({next,change})}/>);
 assert.ok(mounted.host.querySelector(".ui-calendar__move-handle.ui-button-tone .lucide-grip-vertical"),"drag handles reuse Banner/Button tone and Lucide glyph");
 const button=mounted.host.querySelector('[data-calendar-event="focus"]') as HTMLButtonElement;const track=mounted.host.querySelector(".ui-calendar__track") as HTMLDivElement;
 track.getBoundingClientRect=()=>({x:0,y:0,left:0,top:0,right:100,bottom:600,width:100,height:Number(track.dataset.windowEnd)-Number(track.dataset.windowStart),toJSON(){}} as DOMRect);
 document.elementFromPoint=()=>track;
 await act(async()=>{pointer(button,"pointerdown",10,100);pointer(document,"pointermove",10,180);pointer(document,"pointerup",10,180);});
 assert.equal(changes.length,1);const result=changes[0] as {next:CalendarEvent;change:{previous:CalendarEvent;action:string}};
 assert.equal(result.next.start,"2026-09-16T02:45:00.000Z");assert.equal(result.next.id,original.id);assert.equal(result.next.participants?.[0].id,"ada");assert.equal(result.change.previous,original);assert.equal(result.change.action,"move");assert.equal(original.start,event.start);assert.equal(input[0],original);
 await mounted.close();
});

test("pointer cancel and readonly events do not emit edits",async()=>{
 const changes:unknown[]=[];const mounted=await mount(<Calendar events={[event]} date="2026-09-16" timeZone="Asia/Jakarta" view="day" editable onEventChange={next=>changes.push(next)}/>);
 const button=mounted.host.querySelector('[data-calendar-event="focus"]') as HTMLButtonElement;const track=mounted.host.querySelector(".ui-calendar__track") as HTMLDivElement;
 track.getBoundingClientRect=()=>({x:0,y:0,left:0,top:0,right:100,bottom:600,width:100,height:Number(track.dataset.windowEnd)-Number(track.dataset.windowStart),toJSON(){}} as DOMRect);document.elementFromPoint=()=>track;
 await act(async()=>{pointer(button,"pointerdown",10,100,1);pointer(document,"pointermove",10,180,1);pointer(document,"pointercancel",10,180,1);});assert.equal(changes.length,0);
 await act(async()=>{pointer(button,"pointerdown",10,100,2);pointer(document,"pointermove",10,180,2);pointer(document,"pointerup",10,180,2);});assert.equal(changes.length,1);
 await mounted.close();
 const readonly=await mount(<Calendar events={[{...event,editable:false}]} date="2026-09-16" timeZone="Asia/Jakarta" view="day" editable onEventChange={next=>changes.push(next)}/>);assert.equal(readonly.host.querySelectorAll(".ui-calendar__resize-handle").length,0);await readonly.close();
});

test("latest caller event invalidates a live drag; keyboard move and resize use configured snap",async()=>{
 const changes:Array<{next:CalendarEvent;action:string}>=[];const onChange=(next:CalendarEvent,change:{action:string})=>changes.push({next,action:change.action});
 const mounted=await mount(<Calendar events={[event]} date="2026-09-16" timeZone="Asia/Jakarta" view="day" editable onEventChange={onChange}/>);
 const button=mounted.host.querySelector('[data-calendar-event="focus"]') as HTMLButtonElement;const track=mounted.host.querySelector(".ui-calendar__track") as HTMLDivElement;track.getBoundingClientRect=()=>({x:0,y:0,left:0,top:0,right:100,bottom:600,width:100,height:Number(track.dataset.windowEnd)-Number(track.dataset.windowStart),toJSON(){}} as DOMRect);document.elementFromPoint=()=>track;
 await act(async()=>{pointer(button,"pointerdown",10,100,8);pointer(document,"pointermove",10,180,8);});
 await mounted.render(<Calendar events={[{...event,title:"Updated focus"}]} date="2026-09-16" timeZone="Asia/Jakarta" view="day" editable onEventChange={onChange}/>);
 await act(async()=>pointer(document,"pointerup",10,180,8));assert.equal(changes.length,0);await mounted.close();
 const keyboard=await mount(<Calendar events={[event]} date="2026-09-16" timeZone="Asia/Jakarta" view="day" editable snapDuration={10} onEventChange={onChange}/>);const eventButton=keyboard.host.querySelector('[data-calendar-event="focus"]') as HTMLButtonElement;
 await act(async()=>eventButton.dispatchEvent(new dom.window.KeyboardEvent("keydown",{bubbles:true,cancelable:true,key:"ArrowDown",altKey:true})));assert.equal(changes.at(-1)?.next.start,"2026-09-16T01:40:00.000Z");assert.equal(changes.at(-1)?.action,"move");
 const startHandle=keyboard.host.querySelector('[aria-label="Resize Focus block start"]') as HTMLButtonElement;await act(async()=>startHandle.dispatchEvent(new dom.window.KeyboardEvent("keydown",{bubbles:true,cancelable:true,key:"ArrowUp"})));assert.equal(changes.at(-1)?.next.start,"2026-09-16T01:20:00.000Z");assert.equal(changes.at(-1)?.action,"resize-start");await keyboard.close();
});

test("month span gesture hit testing resolves the date in a later week row",async()=>{
 const ranged:CalendarEvent={id:"range",title:"Release window",allDay:true,start:"2026-09-25",end:"2026-10-06"};const changes:CalendarEvent[]=[];const mounted=await mount(<Calendar events={[ranged]} date="2026-09-16" timeZone="Asia/Jakarta" view="month" editable onEventChange={next=>changes.push(next)}/>);
 assert.ok(mounted.host.querySelectorAll("[data-calendar-month-span]").length>=2);const span=mounted.host.querySelector('[data-calendar-month-span] [data-calendar-event]') as HTMLButtonElement;
 const row=span.closest('.ui-calendar__month-row') as HTMLElement;row.getBoundingClientRect=()=>({x:0,y:0,left:0,top:0,right:700,bottom:100,width:700,height:100,toJSON(){}} as DOMRect);const target=mounted.host.querySelector('[data-calendar-month-cell][data-date="2026-10-02"]') as HTMLElement;
 const rect=target.getBoundingClientRect.bind(target);target.getBoundingClientRect=()=>({x:0,y:500,left:0,top:500,right:700,bottom:600,width:700,height:100,toJSON(){}} as DOMRect);document.elementFromPoint=()=>target;
 await act(async()=>{pointer(span,"pointerdown",450,50,12);pointer(document,"pointermove",450,70,12);pointer(document,"pointerup",650,550,12);});assert.equal(changes.length,1);assert.equal(changes[0].start,"2026-10-02");assert.equal(changes[0].end,"2026-10-13");target.getBoundingClientRect=rect;await mounted.close();
});

test("a month range starting Monday and ending Sunday retains its true endpoint handles",async()=>{
 const ranged:CalendarEvent={id:"week-range",title:"Research week",allDay:true,start:"2026-09-14",end:"2026-09-21"};
 const mounted=await mount(<Calendar events={[ranged]} date="2026-09-16" timeZone="Asia/Jakarta" view="month" editable onEventChange={()=>{}}/>);
 assert.equal(mounted.host.querySelectorAll('[aria-label="Resize Research week start"]').length,1);
 assert.equal(mounted.host.querySelectorAll('[aria-label="Resize Research week end"]').length,1);
 assert.doesNotMatch(mounted.host.querySelector('[data-calendar-event="week-range"]')?.getAttribute('aria-label')??'',/Continues/);
 await mounted.close();
});

test("dated spans preserve clipped endpoints and reuse a stable lane across visible dates",async()=>{
 const events:CalendarEvent[]=[{id:"before",title:"Research trip",allDay:true,start:"2026-09-15",end:"2026-09-19"},{id:"after",title:"Release preparation",allDay:true,start:"2026-09-17",end:"2026-09-20"}];
 const mounted=await mount(<Calendar events={events} date="2026-09-16" timeZone="Asia/Jakarta" view="three-day" editable onEventChange={()=>{}}/>);
 const layer=mounted.host.querySelector('.ui-calendar__dated-spans')!;
 assert.equal(layer.querySelectorAll('[data-calendar-date-span]').length,1);
 assert.equal(layer.querySelectorAll('[aria-label="Resize Research trip start"]').length,0);
 assert.equal(layer.querySelectorAll('[aria-label="Resize Research trip end"]').length,1);
 assert.equal(layer.querySelectorAll('[aria-label="Resize Release preparation start"]').length,0);
 assert.equal(layer.querySelectorAll('[aria-label="Resize Release preparation end"]').length,0);
 assert.match(layer.querySelector('[data-calendar-event="before"]')?.getAttribute('aria-label')??'',/Continues from previous dates/);
 assert.equal((layer.querySelector('[data-calendar-event="before"]')!.closest('[data-calendar-date-span]') as HTMLElement).style.top,'4px');
 const more=mounted.host.querySelector('[data-date="2026-09-17"] .ui-calendar__all-day-more--wide') as HTMLButtonElement;assert.ok(more);await act(async()=>more.click());assert.equal(document.querySelectorAll('[role="dialog"] [data-calendar-event]').length,2);
 await mounted.close();
});

test("editing preserves caller participant names responses and unknown people",async()=>{
 const {CalendarEventEditor}=await import('../apps/web/src/demos/ui/calendar-editor');
 const participants=[{id:'visitor',label:'Guest from customer team',response:'declined' as const},{id:'sam',label:'Sam (research)',response:'tentative' as const,avatar:'https://example.test/sam.png'}];
 let saved:CalendarEvent|undefined;
 const original={...event,participants};
 const mounted=await mount(<CalendarEventEditor draft={{event:original,slot:{start:event.start,end:event.end!,allDay:false}}} timeZone="Asia/Jakarta" onSave={next=>{saved=next;}} onCancel={()=>{}}/>);
 assert.match(document.querySelector('[role="dialog"]')?.textContent??'',/Sam \(research\)/);
 assert.match(document.querySelector('[role="dialog"]')?.textContent??'',/Guest from customer team/);
 await act(async()=>{document.querySelector('form')!.dispatchEvent(new dom.window.Event('submit',{bubbles:true,cancelable:true}));});
 assert.deepEqual(saved?.participants,participants);
 assert.deepEqual(original.participants,participants);
 await mounted.close();
});

test("event editor retains a typed custom location after blur and save",async()=>{
 const {CalendarEventEditor}=await import('../apps/web/src/demos/ui/calendar-editor');
 let saved:CalendarEvent|undefined;
 const mounted=await mount(<CalendarEventEditor draft={{event:{...event,location:"Google Meet"},slot:{start:event.start,end:event.end!,allDay:false}}} timeZone="Asia/Jakarta" onSave={next=>{saved=next;}} onCancel={()=>{}}/>);
 const input=document.querySelector<HTMLInputElement>('input[aria-label="Location"]')!;
 assert.ok(input);
 await act(async()=>{
  input.focus();input.click();
  Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype,'value')!.set!.call(input,'Studio 24');
  input.dispatchEvent(new dom.window.Event('input',{bubbles:true}));
 });
 await act(async()=>input.blur());
 assert.equal(input.value,'Studio 24');
 await act(async()=>document.querySelector('form')!.dispatchEvent(new dom.window.Event('submit',{bubbles:true,cancelable:true})));
 assert.equal(saved?.location,'Studio 24');
 await mounted.close();
});

test("dated span gestures map the grabbed day across a three-column range",async()=>{
 const changes:CalendarEvent[]=[];
 const mounted=await mount(<Calendar events={[{id:"trip",title:"Research trip",allDay:true,start:"2026-09-16",end:"2026-09-18"}]} date="2026-09-16" timeZone="Asia/Jakarta" view="three-day" editable onEventChange={next=>changes.push(next)}/>);
 const grid=mounted.host.querySelector('.ui-calendar__dated-grid') as HTMLElement;
 grid.getBoundingClientRect=()=>({x:0,y:0,left:0,top:0,right:900,bottom:600,width:900,height:600,toJSON(){}} as DOMRect);
 const span=grid.querySelector('[data-calendar-date-span]') as HTMLElement;
 span.getBoundingClientRect=()=>({x:4,y:60,left:4,top:60,right:596,bottom:92,width:592,height:32,toJSON(){}} as DOMRect);
 const card=span.querySelector('[data-calendar-event="trip"]') as HTMLButtonElement;
 const target=grid.querySelector('[data-calendar-all-day-cell][data-date="2026-09-18"]') as HTMLElement;
 target.getBoundingClientRect=()=>({x:600,y:48,left:600,top:48,right:900,bottom:104,width:300,height:56,toJSON(){}} as DOMRect);
 document.elementFromPoint=()=>target;
 await act(async()=>{pointer(card,'pointerdown',450,76,71);pointer(document,'pointermove',750,76,71);pointer(document,'pointerup',750,76,71);});
 assert.equal(changes.at(-1)?.start,'2026-09-17');assert.equal(changes.at(-1)?.end,'2026-09-19');
 const handle=span.querySelector('[aria-label="Resize Research trip end"]') as HTMLButtonElement;
 await act(async()=>{pointer(handle,'pointerdown',590,76,72);pointer(document,'pointermove',750,76,72);pointer(document,'pointerup',750,76,72);});
 assert.equal(changes.at(-1)?.start,'2026-09-16');assert.equal(changes.at(-1)?.end,'2026-09-19');
 await mounted.close();
});

test("all-day editing works without a creation callback and point events expose no resize handles",async()=>{
 const changes:CalendarEvent[]=[];
 const events:CalendarEvent[]=[{id:"all-day",title:"Research trip",allDay:true,start:"2026-09-16",end:"2026-09-17"},{id:"point",title:"Reminder",start:"2026-09-16T09:00+07:00"}];
 const mounted=await mount(<Calendar events={events} date="2026-09-16" timeZone="Asia/Jakarta" view="three-day" editable onEventChange={next=>changes.push(next)}/>);
 assert.equal(mounted.host.querySelectorAll('[aria-label^="Resize Reminder"]').length,0);
 const handle=mounted.host.querySelector('[aria-label="Resize Research trip end"]') as HTMLButtonElement;
 const target=mounted.host.querySelector('[data-calendar-all-day-cell][data-date="2026-09-17"]') as HTMLElement;
 assert.ok(target);target.getBoundingClientRect=()=>({x:200,y:0,left:200,top:0,right:400,bottom:40,width:200,height:40,toJSON(){}} as DOMRect);document.elementFromPoint=()=>target;
 await act(async()=>{pointer(handle,'pointerdown',50,20,30);pointer(document,'pointermove',250,20,30);pointer(document,'pointerup',250,20,30);});
 assert.equal(changes.length,1);assert.equal(changes[0].start,'2026-09-16');assert.equal(changes[0].end,'2026-09-18');
 await mounted.close();
});

test("agenda stays a reading view while editable grids retain temporal controls",async()=>{
 const changes:CalendarEvent[]=[];
 const mounted=await mount(<Calendar events={[event]} date="2026-09-16" timeZone="Asia/Jakarta" view="agenda" editable onEventChange={next=>changes.push(next)}/>);
 const button=mounted.host.querySelector('[data-calendar-event="focus"]') as HTMLButtonElement;
 assert.equal(mounted.host.querySelectorAll('[aria-label^="Resize "]').length,0);
 await act(async()=>button.dispatchEvent(new dom.window.KeyboardEvent('keydown',{bubbles:true,cancelable:true,key:'ArrowDown',altKey:true})));
 assert.equal(changes.length,0);
 await act(async()=>button.click());assert.match(document.querySelector('[role="dialog"]')?.textContent??'',/Focus block/);
 await mounted.close();
});

test("month, all-day, and schedule creation emit exact caller-owned slots",async()=>{
 const slots:unknown[]=[];
 const month=await mount(<Calendar events={[]} date="2026-09-16" timeZone="Asia/Jakarta" view="month" onSlotSelect={slot=>slots.push(slot)}/>);
 const cell=month.host.querySelector('[data-calendar-month-cell][data-date="2026-09-17"]') as HTMLElement;await act(async()=>(cell.querySelector(".ui-calendar__month-date") as HTMLButtonElement).click());await act(async()=>(month.host.querySelector('[aria-label="Add event"]') as HTMLButtonElement).click());assert.deepEqual(slots.pop(),{start:"2026-09-17",end:"2026-09-18",allDay:true});await month.close();
 const allDay=await mount(<Calendar events={[{id:"all",title:"All day",allDay:true,start:"2026-09-16"}]} date="2026-09-16" timeZone="Asia/Jakarta" view="day" onSlotSelect={slot=>slots.push(slot)}/>);const allDayButton=allDay.host.querySelector(".ui-calendar__all-day-create") as HTMLButtonElement;await act(async()=>allDayButton.click());assert.deepEqual(slots.pop(),{start:"2026-09-16",end:"2026-09-17",allDay:true});await allDay.close();
 const schedule=await mount(<Calendar events={[]} date="2026-09-16" timeZone="Asia/Jakarta" view="schedule" onSlotSelect={slot=>slots.push(slot)} slotDuration={30}/>);const track=schedule.host.querySelector(".ui-calendar__track") as HTMLDivElement;track.getBoundingClientRect=()=>({x:0,y:0,left:0,top:0,right:100,bottom:600,width:100,height:Number(track.dataset.windowEnd)-Number(track.dataset.windowStart),toJSON(){}} as DOMRect);await act(async()=>track.dispatchEvent(new dom.window.MouseEvent("click",{bubbles:true,clientY:120})));const timed=slots.pop() as {start:string;end:string;allDay:boolean};assert.equal(timed.allDay,false);assert.equal(Date.parse(timed.end)-Date.parse(timed.start),30*60_000);await schedule.close();
});

test("dragging a card by its middle preserves the grab offset across dated columns", async () => {
 const changes:CalendarEvent[]=[];
 const mounted=await mount(<Calendar events={[event]} date="2026-09-16" timeZone="Asia/Jakarta" view="three-day" editable onEventChange={next=>changes.push(next)} />);
 const tracks=mounted.host.querySelectorAll<HTMLElement>('.ui-calendar__track');
 tracks.forEach((track,index)=>{track.getBoundingClientRect=()=>({x:index*200,y:0,left:index*200,top:0,right:index*200+100,bottom:600,width:100,height:Number(track.dataset.windowEnd)-Number(track.dataset.windowStart),toJSON(){}} as DOMRect);});
 document.elementFromPoint=()=>tracks[1];
 const button=mounted.host.querySelector('[data-calendar-event="focus"]') as HTMLButtonElement;
 await act(async()=>{pointer(button,'pointerdown',50,75,21);pointer(document,'pointermove',250,195,21);pointer(document,'pointerup',250,195,21);});
 assert.equal(changes.length,1);assert.equal(changes[0].start,'2026-09-17T03:30:00.000Z');assert.equal(changes[0].end,'2026-09-17T05:00:00.000Z');assert.equal(changes[0].participants,event.participants);
 await mounted.close();
});

test("both timed endpoints use the actual edge and can reach the exact view boundary", async () => {
 const changes:CalendarEvent[]=[];
 const mounted=await mount(<Calendar events={[event]} date="2026-09-16" timeZone="Asia/Jakarta" view="day" editable onEventChange={next=>changes.push(next)} />);
 const track=mounted.host.querySelector('.ui-calendar__track') as HTMLElement;
 track.getBoundingClientRect=()=>({x:0,y:0,left:0,top:0,right:200,bottom:600,width:200,height:Number(track.dataset.windowEnd)-Number(track.dataset.windowStart),toJSON(){}} as DOMRect);document.elementFromPoint=()=>track;
 const start=mounted.host.querySelector('[aria-label="Resize Focus block start"]') as HTMLButtonElement;
 const end=mounted.host.querySelector('[aria-label="Resize Focus block end"]') as HTMLButtonElement;
 await act(async()=>{pointer(start,'pointerdown',50,30,22);pointer(document,'pointermove',50,15,22);pointer(document,'pointerup',50,15,22);});
 assert.equal(changes[0].start,'2026-09-16T01:15:00.000Z');assert.equal(changes[0].end,event.end);
 await act(async()=>{pointer(end,'pointerdown',50,120,23);pointer(document,'pointermove',50,600,23);pointer(document,'pointerup',50,600,23);});
 assert.equal(changes[1].end,new Date(getCalendarDay("2026-09-16","Asia/Jakarta").startMs+Number(track.dataset.windowEnd)*60_000).toISOString());
 await mounted.close();
});

test("month resize treats timed end dates and exclusive all-day end dates separately", async () => {
 const changes:CalendarEvent[]=[];
 const mounted=await mount(<Calendar events={[event]} date="2026-09-16" timeZone="Asia/Jakarta" view="month" editable onEventChange={next=>changes.push(next)} />);
 const target=mounted.host.querySelector('[data-calendar-month-cell][data-date="2026-09-17"]') as HTMLElement;document.elementFromPoint=()=>target;
 const handle=mounted.host.querySelector('[aria-label="Resize Focus block end"]') as HTMLButtonElement;
 await act(async()=>{pointer(handle,'pointerdown',10,10,24);pointer(document,'pointermove',110,10,24);pointer(document,'pointerup',110,10,24);});
 assert.equal(changes.length,1);assert.equal(changes[0].end,'2026-09-17T03:00:00.000Z');
 await mounted.close();
});

test("month range overflow counts only events that are hidden", async () => {
 const events=Array.from({length:5},(_,index)=>({id:`span-${index}`,title:`Range ${index}`,allDay:true as const,start:'2026-09-16',end:'2026-09-19'}));
 const mounted=await mount(<Calendar events={events} date="2026-09-16" timeZone="Asia/Jakarta" view="month" />);
 const cell=mounted.host.querySelector('[data-calendar-month-cell][data-date="2026-09-16"]') as HTMLElement;
 const more=cell.querySelector('.ui-calendar__month-events .ui-calendar__more') as HTMLButtonElement;assert.equal(more.textContent,'+2 more');
 await act(async()=>more.click());assert.equal(document.querySelectorAll('.ui-calendar__more-viewport [data-event-id]').length,5);
 await mounted.close();
});

test("schedule forwards timed overlap overflow to its day dialog",async()=>{
 const crowded=Array.from({length:4},(_,index)=>({id:`room-${index}`,title:`Room event ${index+1}`,start:"2026-09-16T09:00+07:00",end:"2026-09-16T10:00+07:00"}));
 const mounted=await mount(<Calendar events={crowded} date="2026-09-16" timeZone="Asia/Jakarta" view="schedule"/>);
 try{const more=mounted.host.querySelector(".ui-calendar__timed-more") as HTMLButtonElement;assert.ok(more);await act(async()=>more.click());const dialog=document.querySelector('[role="dialog"]');assert.ok(dialog);assert.match(dialog.textContent??"",/Room event 4/);}finally{await mounted.close();}
});


test("resource schedule keeps unassigned events, and explicit empty resources are honest", () => {
  const omitted = renderToStaticMarkup(<Calendar events={[event]} date="2026-09-16" timeZone="Asia/Jakarta" view="schedule" />);
  assert.match(omitted, />Events</);
  const declared = renderToStaticMarkup(<Calendar events={[event]} date="2026-09-16" timeZone="Asia/Jakarta" view="schedule" resources={[{ id: "room", label: "Room" }]} />);
  assert.match(declared, />Unassigned</);
  assert.match(declared, />Room</);
  const empty = renderToStaticMarkup(<Calendar events={[]} date="2026-09-16" timeZone="Asia/Jakarta" view="schedule" resources={[]} />);
  assert.match(empty, /No resources available/);
});

test("invalid and empty data render accessible states without coercion", () => {
  const invalid = renderToStaticMarkup(<Calendar events={[{ id: "bad", title: "Bad", start: "2026-09-16T09:00" } as CalendarEvent]} date="2026-09-16" timeZone="Asia/Jakarta" />);
  assert.match(invalid, /role="alert"/);
  assert.match(invalid, /could not be shown/);
  const empty = renderToStaticMarkup(<Calendar events={[]} date="2026-09-16" timeZone="Asia/Jakarta" />);
  assert.match(empty, /No events on this day/);
});

test("event activation preserves object identity and exposes details, link, and participants", async () => {
  let selected: CalendarEvent | undefined;
  const view = await mount(<Calendar events={[event]} date="2026-09-16" timeZone="Asia/Jakarta" onEventSelect={value => { selected = value; }} />);
  try {
    const button = view.host.querySelector('[data-event-id="focus"]') as HTMLButtonElement;
    assert.ok(button);
    await act(async () => button.click());
    assert.equal(selected, event);
    await openFullDetails();
    const dialog = document.querySelector('[role="dialog"]');
    assert.ok(dialog);
    assert.match(dialog.textContent ?? "", /A useful retained detail/);
    assert.equal(dialog.querySelector("a")?.getAttribute("href"), "/focus");
    assert.equal(dialog.querySelector('[data-participant-id="ada"] .ui-calendar__person-name')?.textContent, "Ada Lovelace");
    const close = dialog.querySelector("button") as HTMLButtonElement;
    await act(async () => close.click());
    assert.equal(document.activeElement, button);
  } finally { await view.close(); }
});

test("legacy events retain caller identity and details follow a changed legacy response", async () => {
  const legacy: CalendarEvent = {...event, status: "pending"};
  const rendered: CalendarEvent[] = [], selected: CalendarEvent[] = [];
  const options = {date:"2026-09-16",timeZone:"Asia/Jakarta",onEventSelect:(value:CalendarEvent)=>selected.push(value),renderEvent:(value:CalendarEvent)=>{rendered.push(value);return value.title;}};
  const view = await mount(<Calendar {...options} events={[legacy]}/>);
  try {
    assert.equal(rendered[0],legacy);
    await act(async()=>(view.host.querySelector('[data-event-id="focus"]') as HTMLButtonElement).click());
    assert.equal(selected[0],legacy);
    assert.equal(document.querySelector('[data-event-response]')?.getAttribute("data-event-response"),"needs-action");
    await view.render(<Calendar {...options} events={[{...legacy,status:"confirmed"}]}/>);
    assert.equal(document.querySelector('[data-event-response]')?.getAttribute("data-event-response"),"confirmed");
    assert.equal(legacy.participation,undefined);
  } finally {await view.close();}
});

test("details link the RSVP subject separately from the AI reply actor and preserve unknown replies", () => {
  const current:CalendarEvent={...event,creator:{kind:"external",label:"Google Calendar"},organizer:{id:"mina",label:"Mina Patel"},participants:[{id:"mina",label:"Mina Patel"},{id:"alex",label:"Alex Rivera"},{id:"jane",label:"Jane Lee",response:"needs-action"},{id:"unknown",label:"New guest"}],participation:{participantId:"alex",response:"tentative",respondedBy:{kind:"ai",label:"Assistant"}},attendance:"not-attended"};
  const markup=renderToStaticMarkup(<CalendarEventDetails event={current} timeZone="Asia/Jakarta"/>), node=new dom.window.DOMParser().parseFromString(markup,"text/html");
  assert.equal(node.querySelectorAll('[data-participant-id="mina"]').length,1);
  assert.equal(node.querySelector('[data-participant-id="alex"]')?.getAttribute("data-participant-response"),"tentative");
  assert.equal(node.querySelector('[data-participant-id="jane"]')?.getAttribute("data-participant-response"),"needs-action");
  assert.equal(node.querySelector('[data-participant-id="unknown"]')?.getAttribute("data-participant-response"),null);
  assert.match(node.body.textContent??"",/Created by Google Calendar/);
  assert.match(node.body.textContent??"",/Replied by Assistant · Maybe/);
  assert.equal(node.querySelector('[data-event-attendance]')?.textContent,"Did not attend");
  const draft=renderToStaticMarkup(<CalendarEventDetails event={{...current,proposal:{proposedBy:{kind:"ai"},state:"proposed"}}} timeZone="Asia/Jakarta"/>);
  assert.doesNotMatch(draft,/data-participant-response=|data-event-response=/);
  assert.equal(validateCalendarData({events:[{...current,participation:{...current.participation!,participantId:""}}],date:"2026-09-16",timeZone:"Asia/Jakarta"}).valid,false);
});

test("Add event uses the selected day and default duration, and rebases on caller date changes", async () => {
  const slots: Array<{start:string;end:string;allDay:boolean}> = [];
  const options={events:[],date:"2026-09-16",timeZone:"Asia/Jakarta",slotDuration:45,onSlotSelect:(slot:{start:string;end:string;allDay:boolean})=>slots.push(slot)};
  const view=await mount(<Calendar {...options} view="week"/>);
  try {
    await act(async()=>(view.host.querySelector('.ui-calendar__day-header [aria-label="Friday, September 18, 2026"]') as HTMLButtonElement).click());
    await act(async()=>(view.host.querySelector('[aria-label="Add event"]') as HTMLButtonElement).click());
    assert.deepEqual(slots,[{start:"2026-09-18T02:00:00.000Z",end:"2026-09-18T02:45:00.000Z",allDay:false}]);
    await view.render(<Calendar {...options} date="2026-10-12" view="month"/>);
    await act(async()=>(view.host.querySelector('[aria-label="Add event"]') as HTMLButtonElement).click());
    assert.deepEqual(slots[1],{start:"2026-10-12",end:"2026-10-13",allDay:true});
    assert.equal(view.host.querySelectorAll('[data-event-id]').length,0);
  } finally {await view.close();}
});

test("toolbar date, timezone and quick view request caller state without changing it locally",async()=>{
  const zones:string[]=[],dates:string[]=[],views:string[]=[];
  const view=await mount(<Calendar events={[]} date="2026-09-16" timeZone="Asia/Jakarta" onDateChange={value=>dates.push(value)} timeZoneOptions={["Asia/Jakarta","Asia/Singapore"]} onTimeZoneChange={value=>zones.push(value)} onViewChange={value=>views.push(value)}/>);
  try {
    await act(async()=>(view.host.querySelector('[aria-label="Calendar view"]') as HTMLButtonElement).click());
    const dayOption=[...document.querySelectorAll('[role="option"]')].find(item=>item.textContent === "Day") as HTMLElement;assert.ok(dayOption);await act(async()=>dayOption.click());
    assert.deepEqual(views,["day"]);
    await act(async()=>(view.host.querySelector('[aria-label="Calendar timezone"]') as HTMLButtonElement).click());
    const singapore=[...document.querySelectorAll('[role="option"]')].find(node=>node.textContent?.includes("Singapore")) as HTMLButtonElement;
    assert.ok(singapore);await act(async()=>singapore.click());assert.deepEqual(zones,["Asia/Singapore"]);
    assert.equal(view.host.querySelector('.ui-calendar')?.getAttribute("data-time-zone"),"Asia/Jakarta");
    await act(async()=>(view.host.querySelector('[aria-label^="Choose calendar date"]') as HTMLButtonElement).click());
    const target=document.querySelector('.ui-calendar__date-popup button[data-date="2026-09-18"]') as HTMLButtonElement;
    assert.ok(target);await act(async()=>target.click());assert.deepEqual(dates,["2026-09-18"]);
  } finally {await view.close();}
});

test("month overflow disclosure lists the complete selected day event set", async () => {
  const crowded: CalendarEvent[] = Array.from({ length: 5 }, (_, index) => ({ id: `crowded-${index}`, title: `Crowded ${index}`, allDay: true, start: "2026-09-16" }));
  const view = await mount(<Calendar events={crowded} date="2026-09-16" timeZone="Asia/Jakarta" view="month" />);
  try {
    const more = view.host.querySelector(".ui-calendar__more") as HTMLButtonElement;
    assert.ok(more);
    await act(async () => more.click());
    const dialog = document.querySelector('[role="dialog"]');
    assert.ok(dialog);
    assert.equal(dialog.querySelectorAll('[data-event-id^="crowded-"]').length, 5);
    assert.match(dialog.textContent ?? "", /Crowded 4/);
  } finally { await view.close(); }
});


test("date views retain every resource and align shared time windows", () => {
  const resources = [{ id: "room-a", label: "Room A" }, { id: "room-b", label: "Room B" }];
  const events: CalendarEvent[] = [
    { id: "early-a", title: "Early A", resourceId: "room-a", start: "2026-09-16T06:00+07:00", end: "2026-09-16T07:00+07:00" },
    { id: "early-b", title: "Early B", resourceId: "room-b", start: "2026-09-16T06:15+07:00", end: "2026-09-16T07:00+07:00" },
    { id: "late", title: "Late", resourceId: "room-b", start: "2026-09-17T20:00+07:00", end: "2026-09-17T21:00+07:00" },
  ];
  const html = renderToStaticMarkup(<Calendar events={events} resources={resources} date="2026-09-16" timeZone="Asia/Jakarta" view="three-day" />);
  const document = new JSDOM(html).window.document;
  assert.equal(document.querySelectorAll(".ui-calendar__event--positioned[data-event-id]").length, 3);
  const columns = [...document.querySelectorAll(".ui-calendar__timed-column")];
  assert.equal(document.querySelectorAll(".ui-calendar__axis").length, 1);
  assert.equal(document.querySelector(".ui-calendar__dated-window")?.getAttribute("data-shared-clock"), "true");
  assert.deepEqual(columns.map(column => column.getAttribute("data-window-start")), ["360", "360", "360"]);
  assert.deepEqual(columns.map(column => column.getAttribute("data-window-end")), ["1260", "1260", "1260"]);
  assert.match(document.querySelector('[data-event-id="early-a"]')?.getAttribute("style") ?? "", /--calendar-lanes:2/);
  assert.match(document.querySelector('[data-event-id="early-b"]')?.getAttribute("style") ?? "", /--calendar-lane:1/);
  const schedule = renderToStaticMarkup(<Calendar events={events} resources={resources} date="2026-09-16" timeZone="Asia/Jakarta" view="schedule" />);
  assert.doesNotMatch(schedule, />Events</);
  assert.match(schedule, />Room A</);
  assert.match(schedule, />Room B</);
});

test("responsive multi-day and month views expose a readable selected-day list",()=>{
 const events:CalendarEvent[]=[{id:"selected-day",title:"Research review",start:"2026-09-16T09:00+07:00",end:"2026-09-16T10:00+07:00"}];
 const week=renderToStaticMarkup(<Calendar events={events} date="2026-09-16" timeZone="Asia/Jakarta" view="three-day"/>);
 assert.match(week,/data-shared-clock="true"/);assert.match(week,/ui-calendar__date-strip/);assert.doesNotMatch(week,/ui-calendar__selected-day-list/);assert.match(week,/aria-pressed="true"/);
 const month=renderToStaticMarkup(<Calendar events={events} date="2026-09-16" timeZone="Asia/Jakarta" view="month"/>);
 assert.equal((month.match(/role="gridcell"/g)??[]).length,35);assert.match(month,/ui-calendar__month-layout/);assert.match(month,/ui-calendar__selected-day-list/);
});

test("date strip selection drives the selected timeline and event creation date",async()=>{
 const slots:Array<{start:string;end:string;allDay:boolean;resourceId?:string}>=[];
 const view=await mount(<Calendar events={[]} date="2026-09-16" timeZone="Asia/Jakarta" view="three-day" onSlotSelect={slot=>slots.push(slot)}/>);
 try{
  const target=view.host.querySelector('.ui-calendar__date-strip button[aria-label="Friday, September 18, 2026"]') as HTMLButtonElement;assert.ok(target);
  await act(async()=>target.click());
  assert.equal(view.host.querySelector('.ui-calendar__dated-column[data-selected="true"] .ui-calendar__timed-column')?.getAttribute('data-date'),"2026-09-18");
  await act(async()=>(view.host.querySelector('[aria-label="Add event"]') as HTMLButtonElement).click());
  assert.equal(new Date(slots[0].start).toISOString(),"2026-09-18T02:00:00.000Z");
  await act(async()=>(view.host.querySelector('.ui-calendar__shared-clock .ui-calendar__axis') as HTMLElement).dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",bubbles:true})));
  assert.equal(slots[1].start,"2026-09-18T02:00:00.000Z");
 }finally{await view.close();}
});

test("resource chooser filters the track and preserves resource on create",async()=>{
 const resources=[{id:"room-a",label:"Room A"},{id:"room-b",label:"Room B"}];
 const slots:Array<{resourceId?:string}>=[];
 const unassigned:CalendarEvent={id:"unassigned",title:"Unassigned event",start:"2026-09-16T08:00+07:00",end:"2026-09-16T09:00+07:00"};
 const view=await mount(<Calendar events={[unassigned]} resources={resources} date="2026-09-16" timeZone="Asia/Jakarta" view="schedule" onSlotSelect={slot=>slots.push(slot)}/>);
 try{
  const chooser=view.host.querySelector('[aria-label="Calendar resource"]') as HTMLButtonElement;assert.ok(chooser);await act(async()=>chooser.click());
  const option=[...document.querySelectorAll('[role="option"]')].find(item=>item.textContent==="Room B") as HTMLButtonElement;assert.ok(option);await act(async()=>option.click());
  assert.equal(view.host.querySelector('.ui-calendar__schedule-columns [data-selected="true"]')?.getAttribute('data-selected-resource'),"room-b");
  await act(async()=>(view.host.querySelector('[aria-label="Add event"]') as HTMLButtonElement).click());assert.equal(slots[0].resourceId,"room-b");
  await act(async()=>(view.host.querySelector('.ui-calendar__shared-clock .ui-calendar__axis') as HTMLElement).dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",bubbles:true})));
  assert.equal(slots.pop()?.resourceId,"room-b");
  await act(async()=>chooser.click());const unassignedOption=[...document.querySelectorAll('[role="option"]')].find(item=>item.textContent==="Unassigned") as HTMLButtonElement;assert.ok(unassignedOption);await act(async()=>unassignedOption.click());
  await act(async()=>(view.host.querySelector('[aria-label="Add event"]') as HTMLButtonElement).click());assert.equal(slots[1].resourceId,undefined);
 }finally{await view.close();}
});

test("month date selection is separate from explicit event creation",async()=>{
 const slots:Array<{start:string;end:string;allDay:boolean}>=[];
 const view=await mount(<Calendar events={[]} date="2026-09-16" timeZone="Asia/Jakarta" view="month" onSlotSelect={slot=>slots.push(slot)}/>);
 try{
  const date=view.host.querySelector('.ui-calendar__month-date[aria-label="Select Friday, September 18, 2026"]') as HTMLButtonElement;assert.ok(date);await act(async()=>date.click());assert.equal(slots.length,0);
  await act(async()=>(view.host.querySelector('[aria-label="Add event"]') as HTMLButtonElement).click());assert.deepEqual(slots[0],{start:"2026-09-18",end:"2026-09-19",allDay:true});
 }finally{await view.close();}
});

test("event dialog uses the event title as its accessible heading",async()=>{
 const view=await mount(<Calendar events={[event]} date="2026-09-16" timeZone="Asia/Jakarta"/>);
 try{await act(async()=>(view.host.querySelector('[data-event-id="focus"]') as HTMLButtonElement).click());assert.equal(document.querySelector('[role="dialog"] .ui-popover-title')?.textContent,"Focus block");assert.doesNotMatch(document.querySelector('[role="dialog"]')?.textContent??"",/Event details/);}finally{await view.close();}
});

test("creator, draft, reply, and attendance remain separate rendered event axes",()=>{
 const saved:CalendarEvent={id:"saved-ai",title:"AI created meeting",creator:{kind:"ai",label:"Assistant"},participation:{response:"tentative"},attendance:"attended",start:"2026-09-16T09:00+07:00"};
 const draft:CalendarEvent={id:"draft",title:"AI proposal",proposal:{proposedBy:{kind:"ai"},state:"proposed"},start:"2026-09-16T10:00+07:00"};
 const html=renderToStaticMarkup(<Calendar events={[saved,draft]} date="2026-09-16" timeZone="Asia/Jakarta"/>);
 const document=new JSDOM(html).window.document;const savedCard=document.querySelector('[data-event-id="saved-ai"]')!;const draftCard=document.querySelector('[data-event-id="draft"]')!;
 assert.equal(savedCard.getAttribute("data-creator"),"ai");assert.equal(savedCard.getAttribute("data-participation"),"tentative");assert.equal(savedCard.getAttribute("data-attendance"),"attended");assert.equal(savedCard.hasAttribute("data-proposal"),false);
 assert.equal(draftCard.getAttribute("data-proposal"),"true");assert.equal(draftCard.hasAttribute("data-participation"),false);assert.match(savedCard.getAttribute("aria-label")??"",/Maybe, Attended/);
});

test("month grid has complete row semantics and one dialog through details and back", async () => {
  const events: CalendarEvent[] = Array.from({ length: 5 }, (_, index) => ({ id: `month-${index}`, title: `Month ${index}`, summary: "Event summary", allDay: true, start: "2026-09-16" }));
  let selected: CalendarEvent | undefined;
  const view = await mount(<Calendar events={events} date="2026-09-16" timeZone="Asia/Jakarta" view="month" onEventSelect={event => { selected = event; }} />);
  try {
    const grid = view.host.querySelector('[role="grid"]')!;
    assert.equal(grid.querySelectorAll('[role="row"]').length, 6);
    assert.equal(grid.querySelectorAll('[role="row"] > [role="gridcell"]').length, 35);
    const more = grid.querySelector(".ui-calendar__more") as HTMLButtonElement;
    assert.match(more.getAttribute("aria-label") ?? "", /Show all 5 events on Wednesday/);
    await act(async () => more.click());
    const eventButton = document.querySelector('[role="dialog"] [data-event-id="month-4"]') as HTMLButtonElement;
    await act(async () => eventButton.click());
    assert.equal(selected, events[4]);
    assert.equal(document.querySelectorAll('[role="dialog"]').length, 1);
    assert.match(document.querySelector('[role="dialog"]')?.textContent ?? "", /Event summary/);
    const back = [...document.querySelectorAll('[role="dialog"] button')].find(button => button.textContent === "Back to all events") as HTMLButtonElement;
    assert.ok(back,document.querySelector('[role="dialog"]')?.outerHTML);
    await act(async () => back.click());
    assert.equal(document.querySelectorAll('[role="dialog"] [data-event-id]').length, 5);
    const close = [...document.querySelectorAll('[role="dialog"] button')].find(button => button.getAttribute("aria-label") === "Close event preview") as HTMLButtonElement;
    await act(async () => close.click());
    assert.equal(document.activeElement, more);
  } finally { await view.close(); }
});

test("event details follow caller updates and preserve resource and participant identity", async () => {
  const current = { ...event, resourceId: "room", participants: [{ id: "ada", label: "Ada Lovelace", avatar: "/ada.png" }] };
  const resources = [{ id: "room", label: "Room Four" }];
  const props = { date: "2026-09-16", timeZone: "Asia/Jakarta", resources };
  const view = await mount(<Calendar {...props} events={[current]} />);
  try {
    await act(async () => (view.host.querySelector('[data-event-id="focus"]') as HTMLButtonElement).click());
    await openFullDetails();
    let dialog = document.querySelector('[role="dialog"]')!;
    assert.match(dialog.textContent ?? "", /Room Four/);
    assert.match(dialog.textContent ?? "", /Ada Lovelace/);
    assert.doesNotMatch(dialog.textContent ?? "", /\/ada.png/);
    assert.equal((dialog.textContent?.match(/Studio 2/g) ?? []).length, 1);
    await view.render(<Calendar {...props} events={[{ ...current, title: "Updated focus", summary: "Current summary" }]} />);
    dialog = document.querySelector('[role="dialog"]')!;
    assert.match(dialog.textContent ?? "", /Updated focus/);
    assert.match(dialog.textContent ?? "", /Current summary/);
    assert.doesNotMatch(dialog.textContent ?? "", /A useful retained detail/);
    await view.render(<Calendar {...props} events={[]} />);
    assert.equal(document.querySelector('[role="dialog"]'), null);
  } finally { await view.close(); }
});


test("transition labels disambiguate repeated times and midnight details retain both dates", () => {
  const html = renderToStaticMarkup(<Calendar events={[{ id: "first", title: "First occurrence", start: "2024-11-03T01:30-04:00" }, { id: "second", title: "Second occurrence", start: "2024-11-03T01:30-05:00" }]} date="2024-11-03" timeZone="America/New_York" />);
  assert.match(html, /01:30 UTC−04:00/);
  assert.match(html, /01:30 UTC−05:00/);
  const cross = renderToStaticMarkup(<Calendar events={[{ id: "cross", title: "Midnight", start: "2026-09-16T23:30+07:00", end: "2026-09-17T00:30+07:00" }]} date="2026-09-16" timeZone="Asia/Jakarta" />);
  assert.match(cross, /September 16, 2026 – Thursday, September 17, 2026/);
});


test("malformed runtime collections and participant content report errors without crashing", () => {
  for (const events of [null, [null], [{ ...event, subtitle: {} }], [{ ...event, participants: [{ id: "same", label: "First" }, { id: "same", label: "Second" }] }], [{ ...event, participants: [{ id: "ada", label: "Ada", avatar: {} }] }]]) {
    const html = renderToStaticMarkup(<Calendar events={events as unknown as CalendarEvent[]} date="2026-09-16" timeZone="Asia/Jakarta" />);
    assert.match(html, /role="alert"/);
    assert.doesNotMatch(html, /data-event-id=/);
  }
});

test("month overflow closes when its caller removes the crowded event set", async () => {
 const events: CalendarEvent[]=Array.from({length:5},(_,i)=>({id:`removed-${i}`,title:`Removed ${i}`,allDay:true,start:"2026-09-16"}));
 const props={date:"2026-09-16",timeZone:"Asia/Jakarta",view:"month" as const};
 const view=await mount(<Calendar {...props} events={events} />);
 try{
  await act(async()=>(view.host.querySelector('.ui-calendar__more') as HTMLButtonElement).click());
  assert.ok(document.querySelector('[role="dialog"]'));
  await view.render(<Calendar {...props} events={[]} />);
  assert.equal(document.querySelector('[role="dialog"]'),null);
  await view.render(<Calendar {...props} events={events} />);
  assert.equal(document.querySelector('[role="dialog"]'),null);
 }finally{await view.close();}
});

test("controlled navigation uses the active view step and forwards view changes", async () => {
  assert.equal(navigateCalendarDate("2026-01-31", "month", 1), "2026-02-28");
  assert.equal(navigateCalendarDate("0001-01-31", "month", 1), "0001-02-28");
  assert.equal(navigateCalendarDate("0001-01-01", "week", -1), "0001-01-01");
  assert.equal(navigateCalendarDate("9999-12-31", "month", 1), "9999-12-31");
  assert.equal(navigateCalendarDate("2026-09-16", "three-day", 1), "2026-09-19");
  assert.equal(navigateCalendarDate("2026-09-16", "week", -1), "2026-09-09");
  const dates: string[] = [];
  const views: string[] = [];
  const view = await mount(<Calendar events={[]} date="2026-09-16" timeZone="Asia/Jakarta" view="three-day" onDateChange={next => dates.push(next)} onViewChange={next => views.push(next)} />);
  try {
    await act(async () => (view.host.querySelector('[aria-label="Previous date"]') as HTMLButtonElement).click());
    await act(async () => (view.host.querySelector('[aria-label="Next date"]') as HTMLButtonElement).click());
    assert.deepEqual(dates, ["2026-09-13", "2026-09-19"]);
    const select = view.host.querySelector('[aria-label="Calendar view"]') as HTMLButtonElement;
    await act(async () => select.click());
    const option = [...document.querySelectorAll('[role="option"]')].find(item=>item.textContent === "Month") as HTMLElement;
    assert.ok(option);
    await act(async () => option.click());
    assert.deepEqual(views, ["month"]);
  } finally { await view.close(); }
});

test("pending response dialog exposes caller-backed actions and conflict context", async () => {
  const pending: CalendarEvent = { id: "pending", title: "Research review", start: "2026-09-16T11:00+07:00", end: "2026-09-16T12:00+07:00", status: "pending", organizer: { id: "mina", label: "Mina Patel" }, conflict: { title: "Hiring review", start: "11:30", end: "12:30" }, notes: "Bring the latest findings." };
  const responses: string[] = [];
  const view = await mount(<Calendar events={[pending]} date="2026-09-16" timeZone="Asia/Jakarta" onEventResponse={(_, response) => responses.push(response)} />);
  try {
    await act(async () => (view.host.querySelector('[data-event-id="pending"]') as HTMLButtonElement).click());
    await openFullDetails();
    let dialog = document.querySelector('[role="dialog"]')!;
    assert.match(dialog.textContent ?? "", /Mina Patel/);
    assert.match(dialog.textContent ?? "", /Overlaps Hiring review/);
    assert.match(dialog.textContent ?? "", /Bring the latest findings/);
    await act(async () => [...dialog.querySelectorAll("button")].find(button => button.textContent === "Going")?.click());
    assert.deepEqual(responses, ["confirmed"]);
    dialog = document.querySelector('[role="dialog"]')!;
    assert.equal(dialog.querySelector('[data-event-response]')?.getAttribute("data-event-response"), "needs-action");
    assert.doesNotMatch(dialog.textContent ?? "", /Your response: Confirmed/);
    await view.render(<Calendar events={[{...pending,status:"confirmed"}]} date="2026-09-16" timeZone="Asia/Jakarta" onEventResponse={(_, response) => responses.push(response)} />);
    assert.match(document.querySelector('[role="dialog"]')?.textContent ?? "", /Going/);
  } finally { await view.close(); }
});

test("AI action proposals stay caller controlled and user reply changes do not replace creator",async()=>{
 const current:CalendarEvent={id:"ai-reply",title:"Review",creator:{kind:"external",label:"Google Calendar"},participation:{response:"confirmed",respondedBy:{kind:"ai",label:"Assistant"}},action:{id:"reply-1",actor:{kind:"ai",label:"Assistant"},kind:"response",response:"tentative",state:"failed",error:"The calendar could not update."},start:"2026-09-16T11:00+07:00",end:"2026-09-16T12:00+07:00"};
 const decisions:unknown[]=[];const responses:string[]=[];
 const view=await mount(<Calendar events={[current]} date="2026-09-16" timeZone="Asia/Jakarta" onEventAction={(event,action,decision)=>decisions.push({event,action,decision})} onEventResponse={(_,response)=>responses.push(response)}/>);
 try{await act(async()=>(view.host.querySelector('[data-event-id="ai-reply"]') as HTMLButtonElement).click());await openFullDetails();let dialog=document.querySelector('[role="dialog"]')!;assert.match(dialog.textContent??"",/Created by Google Calendar/);assert.match(dialog.textContent??"",/Replied by Assistant · Going/);assert.match(dialog.textContent??"",/The calendar could not update/);await act(async()=>[...dialog.querySelectorAll("button")].find(button=>button.textContent==="Retry")?.click());assert.deepEqual((decisions[0] as {decision:string}).decision,"retry");await act(async()=>[...dialog.querySelectorAll("button")].find(button=>button.textContent==="Maybe")?.click());assert.deepEqual(responses,["tentative"]);assert.match(dialog.textContent??"",/Replied by Assistant · Going/);assert.match(dialog.textContent??"",/Google Calendar/);assert.equal((decisions[0] as {event:CalendarEvent}).event.creator?.kind,"external");
 }finally{await view.close();}
});

test("new proposal review and caller event editor are available from Calendar details",async()=>{
 const proposal:CalendarEvent={id:"proposal",title:"Focus block",proposal:{proposedBy:{kind:"ai",label:"Assistant"},state:"proposed"},start:"2026-09-16T13:00+07:00",end:"2026-09-16T14:00+07:00"};
 const decisions:string[]=[];const edits:CalendarEvent[]=[];
 const view=await mount(<Calendar events={[proposal]} date="2026-09-16" timeZone="Asia/Jakarta" onSchedulingResponse={(event,response)=>decisions.push(`${event.id}:${response}`)} onEventEdit={event=>edits.push(event)}/>);
 try{await act(async()=>(view.host.querySelector('[data-event-id="proposal"]') as HTMLButtonElement).click());await openFullDetails();let dialog=document.querySelector('[role="dialog"]')!;assert.match(dialog.textContent??"",/AI suggestion/);await act(async()=>[...dialog.querySelectorAll("button")].find(button=>button.textContent==="Accept suggestion")?.click());assert.deepEqual(decisions,["proposal:accept"]);assert.match(dialog.textContent??"",/AI suggestion/);await act(async()=>[...dialog.querySelectorAll("button")].find(button=>(button.textContent==="Edit"||button.getAttribute("aria-label")==="Edit event"))?.click());await act(async()=>new Promise<void>(resolve=>requestAnimationFrame(()=>resolve())));assert.equal(edits[0],proposal);
 }finally{await view.close();}
});

test("failed proposals expose retry while pending proposals report progress",async()=>{
 const failed:CalendarEvent={id:"failed-proposal",title:"Quarterly review",proposal:{proposedBy:{kind:"ai"},state:"failed",error:"Could not add this event."},start:"2026-09-16T13:00+07:00",end:"2026-09-16T14:00+07:00"};
 const decisions:string[]=[];const view=await mount(<Calendar events={[failed]} date="2026-09-16" timeZone="Asia/Jakarta" onSchedulingResponse={(_,response)=>decisions.push(response)}/>);
 try{await act(async()=>(view.host.querySelector('[data-event-id="failed-proposal"]') as HTMLButtonElement).click());let dialog=document.querySelector('[role="dialog"]')!;assert.match(dialog.textContent??"",/Could not add this event/);const retry=[...dialog.querySelectorAll('button')].find(button=>button.textContent==="Retry") as HTMLButtonElement;assert.ok(retry);await act(async()=>retry.click());assert.deepEqual(decisions,["accept"]);await view.render(<Calendar events={[{...failed,proposal:{...failed.proposal!,state:"pending"}}]} date="2026-09-16" timeZone="Asia/Jakarta" onSchedulingResponse={(_,response)=>decisions.push(response)}/>);await act(async()=>(view.host.querySelector('[data-event-id="failed-proposal"]') as HTMLButtonElement).click());assert.match(document.querySelector('[role="dialog"]')?.textContent??"",/Adding…/);}finally{await view.close();}
});

test("timed overlap caps visible cards and exposes the exact additional count", async () => {
  const events: CalendarEvent[] = Array.from({ length: 5 }, (_, index) => ({
    id: `overlap-${index}`, title: `Overlap ${index}`,
    start: `2026-09-16T09:00+07:00`, end: `2026-09-16T10:00+07:00`,
  }));
  const view = await mount(<Calendar events={events} date="2026-09-16" timeZone="Asia/Jakarta" view="day" />);
  try {
    assert.equal(view.host.querySelectorAll(".ui-calendar__event--positioned").length, 2);
    for(const card of view.host.querySelectorAll<HTMLElement>(".ui-calendar__event--positioned"))assert.equal(card.style.getPropertyValue("--calendar-lanes"),"3");
    const more = view.host.querySelector(".ui-calendar__timed-more") as HTMLButtonElement;
    assert.ok(more);
    assert.match(more.textContent ?? "", /5 events/);
    await act(async () => more.click());
    const dialog = document.querySelector('[role="dialog"]');
    assert.ok(dialog);
    assert.equal(dialog.querySelectorAll("[data-event-id^=overlap-]").length, 5);
  } finally { await view.close(); }
});

test("timed slot keyboard selection emits the configured snapped draft only", async () => {
  const slots: Array<{start:string;end:string;allDay:boolean}> = [];
  const view = await mount(<Calendar events={[]} date="2026-09-16" timeZone="Asia/Jakarta" view="day" onSlotSelect={slot => slots.push(slot)} slotDuration={30} snapDuration={15} />);
  try {
    const track = view.host.querySelector(".ui-calendar__track") as HTMLDivElement;
    assert.ok(track);
    await act(async () => track.dispatchEvent(new KeyboardEvent("keydown", {key:"Enter", bubbles:true})));
    assert.equal(slots.length, 1);
    assert.deepEqual(slots[0], {start:"2026-09-16T02:00:00.000Z",end:"2026-09-16T02:30:00.000Z",allDay:false});
  } finally { await view.close(); }
});

test("invalid interaction increments fail visibly", () => {
  const html = renderToStaticMarkup(<Calendar events={[]} date="2026-09-16" timeZone="Asia/Jakarta" slotDuration={0} />);
  assert.match(html, /slotDuration must be a positive number/);
  assert.match(html, /role="alert"/);
});

test("resource identity cannot collide with an unassigned midnight event", async () => {
  const slots:Array<{resourceId?:string}>=[];
  const view=await mount(<Calendar events={[{id:"midnight-point",title:"Handoff",start:"2026-09-16T00:00+07:00"}]} resources={[{id:"__unassigned__",label:"Room A"}]} date="2026-09-16" timeZone="Asia/Jakarta" view="schedule" onSlotSelect={slot=>slots.push(slot)}/>);
  try {
    const chooser=view.host.querySelector('[aria-label="Calendar resource"]') as HTMLButtonElement;
    assert.match(chooser.textContent??"",/Room A/);
    await act(async()=>chooser.click());
    const unassigned=[...document.querySelectorAll('[role="option"]')].find(item=>item.textContent==="Unassigned") as HTMLButtonElement;
    assert.ok(unassigned);await act(async()=>unassigned.click());
    assert.match(chooser.textContent??"",/Unassigned/);
    assert.equal(view.host.querySelectorAll('.ui-calendar__schedule-columns [data-selected="true"]').length,1);
    await act(async()=>(view.host.querySelector('[aria-label="Add event"]') as HTMLButtonElement).click());
    assert.equal(slots[0].resourceId,undefined);
    await act(async()=>chooser.click());
    const room=[...document.querySelectorAll('[role="option"]')].find(item=>item.textContent==="Room A") as HTMLButtonElement;
    assert.ok(room);await act(async()=>room.click());
    await act(async()=>(view.host.querySelector('[aria-label="Add event"]') as HTMLButtonElement).click());
    assert.equal(slots[1].resourceId,"__unassigned__");
  } finally { await view.close(); }
});

test("changing view carries the selected day through controlled callbacks", async () => {
  const dates:string[]=[],views:string[]=[];
  const view=await mount(<Calendar events={[event]} date="2026-09-16" timeZone="Asia/Jakarta" view="week" onDateChange={date=>dates.push(date)} onViewChange={next=>views.push(next)}/>);
  try {
    const day=view.host.querySelector('.ui-calendar__date-strip button[aria-label="Thursday, September 17, 2026"]') as HTMLButtonElement;
    assert.ok(day);await act(async()=>day.click());
    const choose=view.host.querySelector('[aria-label="Calendar view"]') as HTMLButtonElement;
    await act(async()=>choose.click());
    const option=[...document.querySelectorAll('[role="option"]')].find(item=>item.textContent==="Day") as HTMLButtonElement;
    assert.ok(option);await act(async()=>option.click());
    assert.deepEqual(dates,["2026-09-17"]);assert.deepEqual(views,["day"]);
  } finally { await view.close(); }
});

test("selected-date events are chronological without mutating caller order", async () => {
  const input:readonly CalendarEvent[]=Object.freeze([
    {id:"late",title:"Review",start:"2026-09-16T14:00+07:00"},
    {id:"early",title:"Standup",start:"2026-09-16T09:00+07:00"},
    {id:"all",title:"Release",start:"2026-09-16",allDay:true},
  ]);
  const view=await mount(<Calendar events={input} date="2026-09-16" timeZone="Asia/Jakarta" view="month"/>);
  try {
    assert.deepEqual([...view.host.querySelectorAll('.ui-calendar__selected-day-list [data-calendar-event]')].map(node=>node.getAttribute('data-calendar-event')),["all","early","late"]);
    assert.deepEqual(input.map(item=>item.id),["late","early","all"]);
  } finally { await view.close(); }
});

test("quick preview survives replacement of its event node and closes on navigation",async()=>{
 const view=await mount(<Calendar events={[event]} date="2026-09-16" timeZone="Asia/Jakarta" view="day"/>);
 await act(async()=>(view.host.querySelector('[data-calendar-event="focus"]') as HTMLButtonElement).click());
 assert.ok(document.querySelector('.ui-calendar__quick-preview'));
 const old=view.host.querySelector('[data-calendar-event="focus"]');
 await view.render(<Calendar events={[event]} date="2026-09-16" timeZone="Asia/Jakarta" view="day" editable onEventChange={()=>{}}/>);
 assert.equal(old?.isConnected,false);assert.ok(document.querySelector('.ui-calendar__quick-preview'));
 await openFullDetails();assert.ok(document.querySelector('.ui-calendar__dialog'));
 await view.render(<Calendar events={[event]} date="2026-09-17" timeZone="Asia/Jakarta" view="day"/>);
 assert.equal(document.querySelector('[role="dialog"]'),null);
});

test("touch scrolling on an event body never begins or commits a move",async()=>{
 const changes:CalendarEvent[]=[];const view=await mount(<Calendar events={[event]} date="2026-09-16" timeZone="Asia/Jakarta" view="day" editable onEventChange={next=>changes.push(next)}/>);
 const button=view.host.querySelector('[data-calendar-event="focus"]') as HTMLElement;
 await act(async()=>{
   pointer(button,"pointerdown",80,100,7,"touch");
   pointer(document,"pointermove",80,240,7,"touch");
   await new Promise(resolve=>setTimeout(resolve,520));
   pointer(document,"pointerup",80,240,7,"touch");
 });
 assert.equal(view.host.querySelector('[data-touch-edit="true"]'),null);
 assert.equal(changes.length,0);assert.equal(document.querySelector('.ui-calendar__gesture-preview'),null);assert.equal(view.host.querySelector('[data-gesture-original="true"]'),null);
});

test("holding a touch reveals one event’s handles without opening it",async()=>{
 const selections:CalendarEvent[]=[];
 const view=await mount(<Calendar events={[event]} date="2026-09-16" timeZone="Asia/Jakarta" view="day" editable onEventChange={()=>{}} onEventSelect={event=>selections.push(event)}/>);
 const button=view.host.querySelector<HTMLButtonElement>('[data-calendar-event="focus"]')!;
 await act(async()=>{
   pointer(button,"pointerdown",80,100,7,"touch");
   await new Promise(resolve=>setTimeout(resolve,520));
   pointer(button,"pointerup",80,100,7,"touch");
   button.click();
 });
 assert.ok(button.closest('[data-touch-edit="true"]'));
 assert.equal(selections.length,0);
 await act(async()=>pointer(document.body,"pointerdown",0,0,8,"touch"));
 assert.equal(view.host.querySelector('[data-touch-edit="true"]'),null);
 await act(async()=>{
   pointer(button,"pointerdown",80,100,9,"touch");
   pointer(button,"pointerup",80,100,9,"touch");
   button.click();
 });
 assert.equal(selections.length,1);
});

test("nearby short and point markers disclose their identities without resize targets",async()=>{
 const events:CalendarEvent[]=[{id:'short',title:'One minute',start:'2026-09-16T09:00+07:00',end:'2026-09-16T09:01+07:00'},{id:'point',title:'Reminder',start:'2026-09-16T09:02+07:00'}];
 const view=await mount(<Calendar events={events} date="2026-09-16" timeZone="Asia/Jakarta" view="day" editable onEventChange={()=>{}}/>);
 const more=view.host.querySelector('.ui-calendar__marker-more') as HTMLButtonElement;assert.ok(more);assert.match(more.textContent??'',/2/);
 assert.equal(view.host.querySelector('.ui-calendar__resize-handle'),null);
 await act(async()=>more.click());
 assert.deepEqual([...document.querySelectorAll('.ui-calendar__inspection-list [data-calendar-event]')].map(node=>node.getAttribute('data-calendar-event')),['short','point']);
});

test("Month zero limit preserves counts and a six-week month retains every date",()=>{
 const events:CalendarEvent[]=[{...event,start:'2026-08-16T08:30+07:00',end:'2026-08-16T10:00+07:00'},{id:'span',title:'Across months',allDay:true,start:'2026-07-30',end:'2026-08-04'}];
 const html=renderToStaticMarkup(<Calendar events={events} date="2026-08-16" timeZone="Asia/Jakarta" view="month" monthEventLimit={0}/>);
 const document=new JSDOM(html).window.document;
 assert.equal(document.querySelectorAll('[role="gridcell"]').length,42);
 assert.equal(document.querySelectorAll('.ui-calendar__month-grid [data-calendar-event]').length,0);
 assert.match(document.querySelector('[data-date="2026-08-16"]')?.textContent??'',/1 more/);
 assert.match(document.querySelector('[data-date="2026-08-01"]')?.textContent??'',/1 more/);
 document.defaultView?.close();
});

test("mobile inspection uses a contained backdrop and editor keyboard provider inside its root",async()=>{
 const previousWidth=dom.window.innerWidth;Object.defineProperty(dom.window,"innerWidth",{value:320,configurable:true});const previous=dom.window.matchMedia;dom.window.matchMedia=()=>({matches:true,addEventListener(){},removeEventListener(){}}) as unknown as MediaQueryList;
 try{
  const view=await mount(<Calendar events={[event]} date="2026-09-16" timeZone="Asia/Jakarta" view="day" onEventEdit={()=>{}}/>);
  await act(async()=>(view.host.querySelector('[data-calendar-event="focus"]') as HTMLButtonElement).click());
  const sheet=document.querySelector('.ui-calendar__sheet[data-open]');assert.ok(sheet);assert.equal(sheet.parentElement?.querySelector(':scope > .ui-backdrop')?.parentElement,sheet.parentElement);
  await view.close();
  const {CalendarEventEditor}=require('../apps/web/src/demos/ui/calendar-editor') as typeof import('../apps/web/src/demos/ui/calendar-editor');
  const saved:CalendarEvent[]=[];
  const editor=await mount(<CalendarEventEditor draft={{event:{...event,resourceId:"room-a"},slot:{start:event.start,end:event.end!,allDay:false,resourceId:"room-a"}}} resources={[{id:"room-a",label:"Room A"}]} timeZone="Asia/Jakarta" onSave={next=>saved.push(next)} onCancel={()=>{}}/>);
  const form=document.querySelector('.ui-calendar__sheet form') as HTMLFormElement;assert.ok(form,'The keyboard-aware editor renders inside the Drawer');
  await act(async()=>form.dispatchEvent(new dom.window.Event('submit',{bubbles:true,cancelable:true})));
  assert.equal(saved.length,1);assert.equal(saved[0].id,event.id);assert.equal(saved[0].participants?.[0].id,'ada');assert.equal(saved[0].resourceId,'room-a');
  await editor.close();
 }finally{dom.window.matchMedia=previous;Object.defineProperty(dom.window,"innerWidth",{value:previousWidth,configurable:true});}
});

test("a timed slot at the end of the local day never creates time on the following date",async()=>{
 const slots:Array<{start:string;end:string}>=[];const late={...event,start:'2026-09-16T23:00+07:00',end:'2026-09-17T00:00+07:00'};
 const view=await mount(<Calendar events={[late]} date="2026-09-16" timeZone="Asia/Jakarta" view="day" slotDuration={1440} onSlotSelect={slot=>slots.push(slot)}/>);
 const track=view.host.querySelector('.ui-calendar__track') as HTMLDivElement;
 await act(async()=>track.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'Enter',bubbles:true})));
 assert.equal(slots.length,1);assert.equal(slots[0].end,'2026-09-16T17:00:00.000Z');
});

test("the date menu retains timezone changes when header controls are hidden",async()=>{
 const zones:string[]=[];const view=await mount(<Calendar events={[event]} date="2026-09-16" timeZone="Asia/Jakarta" view="day" timeZoneOptions={['Not/AZone','Asia/Jakarta','Asia/Singapore']} onTimeZoneChange={zone=>zones.push(zone)}/>);
 await act(async()=>(view.host.querySelector('.ui-calendar__date-trigger') as HTMLButtonElement).click());
 const trigger=document.querySelector('.ui-calendar__date-zone-select') as HTMLButtonElement;assert.ok(trigger);
 await act(async()=>trigger.click());
 const options=[...document.querySelectorAll<HTMLElement>('[role=option]')];assert.ok(!options.some(option=>option.textContent?.includes('Not/AZone')));
 const singapore=options.find(option=>option.textContent?.includes('Singapore'));assert.ok(singapore);await act(async()=>singapore.click());assert.deepEqual(zones,['Asia/Singapore']);
});

test('Timeline reuses event inspection and render context while leaving long-range data unchanged',async()=>{
 const values:CalendarEvent[]=[{id:'years',title:'Model programme',allDay:true,start:'2025-01-01',end:'2029-01-01'},{id:'point-year',title:'Release milestone',start:'2028-06-01T09:00:00Z'}];
 const before=JSON.stringify(values),selected:CalendarEvent[]=[];
 const view=await mount(<Calendar date="2026-01-01" timeZone="UTC" view="timeline" timeScale={{unit:'year',count:5}} events={values} editable onEventChange={()=>{throw Error('Timeline must use caller editor');}} onEventSelect={e=>selected.push(e)}/>);
 try{
  assert.equal(view.host.querySelectorAll('.ui-calendar__long-range-axis time').length,5);
  const button=view.host.querySelector<HTMLButtonElement>('[data-calendar-event="years"]')!;
  assert.match(button.getAttribute('aria-label')!,/Continues from before this range/);
  assert.match(button.textContent!,/31 Dec 2028/);
  assert.equal(view.host.querySelectorAll('.ui-calendar__resize-handle,.ui-calendar__move-handle').length,0);
  assert.ok(view.host.querySelector('[data-calendar-event="point-year"]'));
  assert.equal((view.host.querySelector('.ui-calendar__long-range-body') as HTMLElement).style.height,'416px');
  assert.equal(button.style.top,'8px');
  assert.ok(Number.parseFloat(button.style.height)>200,'A multi-year interval grows down the unit rows');
  await act(async()=>button.click());assert.equal(selected[0],values[0]);
  assert.ok(document.querySelector('.ui-calendar__quick-preview'));
  assert.equal(JSON.stringify(values),before);
 }finally{await view.close();}
});

test('hour-grid tick spacing changes display only and invalid scales keep the configuration error',async()=>{
 const view=await mount(<Calendar date="2026-09-16" timeZone="Asia/Jakarta" view="day" timeScale={{unit:'minute',step:30}} events={[event]}/>);
 try{
  assert.ok([...view.host.querySelectorAll('.ui-calendar__axis time')].some(t=>t.getAttribute('aria-label')==='09:30'));
  await view.render(<Calendar date="2026-09-16" timeZone="Asia/Jakarta" view="day" timeScale={{unit:'year'}} events={[event]}/>);
  assert.match(view.host.querySelector('[role="alert"]')!.textContent!,/Timeline/);
 }finally{await view.close();}
});

test('dense disclosure preserves the connected duration and caps decoration',async()=>{
 const events:CalendarEvent[]=Array.from({length:8},(_,i)=>({id:`dense-${i}`,title:`Review ${i}`,start:'2026-09-16T13:00:00+07:00',end:i===7?'2026-09-16T15:00:00+07:00':'2026-09-16T14:00:00+07:00'}));
 const view=await mount(<Calendar events={events} date="2026-09-16" timeZone="Asia/Jakarta" view="day" maxVisibleOverlaps={2}/>);
 try{const group=view.host.querySelector<HTMLElement>('.ui-calendar__overlap-group')!;assert.ok(group);assert.ok(Number.parseFloat(group.style.height)>25);assert.equal(group.querySelectorAll('.ui-calendar__stack-hint').length,2);assert.equal(group.querySelectorAll('.ui-calendar__overflow-rails i').length,3);assert.equal(group.querySelector('.ui-calendar__timed-more')!.textContent,'8 events');await act(async()=>(group.querySelector('button') as HTMLButtonElement).click());assert.equal(document.querySelectorAll('.ui-calendar__inspection-list [data-calendar-event]').length,8);}finally{await view.close();}
});

test('quick preview edit sits beside Close and footerless details omit the region',async()=>{
 const view=await mount(<Calendar events={[event]} date="2026-09-16" timeZone="Asia/Jakarta"/>);
 try{await act(async()=>(view.host.querySelector('[data-calendar-event]') as HTMLButtonElement).click());const action=document.querySelector('.ui-calendar__preview-footer button');assert.equal(action?.textContent,'View details');await openFullDetails();assert.equal(document.querySelector('.ui-dialog-footer'),null);}finally{await view.close();}
 const {Dialog}=require('../src/components/ui/dialog');const html=renderToStaticMarkup(<Dialog.Footer><>{false}{null}{""}</></Dialog.Footer>);assert.equal(html,'');
});


test("cycle axis hover and click create the same snapped interval", async()=>{
  const slots:Array<{start:string;end:string;allDay:boolean}>=[];
  const view=await mount(<Calendar events={[]} date="2026-09-16" timeZone="Asia/Jakarta" view="day" onSlotSelect={slot=>slots.push(slot)}/>);
  try {
    const axis=view.host.querySelector('.ui-calendar__shared-clock .ui-calendar__axis') as HTMLDivElement;
    axis.getBoundingClientRect=()=>({top:0,height:384} as DOMRect);
    await act(async()=>axis.dispatchEvent(new MouseEvent('pointermove',{clientY:40,bubbles:true})));
    const indicator=axis.querySelector('.ui-calendar__axis-hover') as HTMLElement;
    assert.ok(indicator);assert.equal(indicator.style.top,'8.333333333333332%');
    await act(async()=>axis.dispatchEvent(new MouseEvent('click',{clientY:40,bubbles:true})));
    assert.deepEqual(slots,[{start:'2026-09-16T02:30:00.000Z',end:'2026-09-16T03:00:00.000Z',allDay:false}]);
  } finally {await view.close();}
});

test("hovering an event limits the preview to the separator and preserves its click target",async()=>{
  const slots:unknown[]=[];
  const view=await mount(<Calendar events={[event]} date="2026-09-16" timeZone="Asia/Jakarta" view="day" onSlotSelect={slot=>slots.push(slot)}/>);
  try {
    const card=view.host.querySelector('[data-calendar-event]') as HTMLButtonElement;
    await act(async()=>card.dispatchEvent(new MouseEvent('pointermove',{clientY:30,bubbles:true})));
    assert.equal(view.host.querySelector('.ui-calendar__slot-preview')?.getAttribute('data-preview'),'separator');
    await act(async()=>card.click());assert.equal(slots.length,0);
  } finally {await view.close();}
});


test("repeat editor round trips every active pattern and clears Never",async()=>{
 const {CalendarEventEditor}=await import('../apps/web/src/demos/ui/calendar-editor');
 const rules:import('../apps/web/src/demos/ui/calendar-editor').CalendarRecurrence[]=[
  {frequency:'daily',interval:2,until:'2027-01-31'},
  {frequency:'weekly',interval:3,weekdays:[0,4]},
  {frequency:'monthly',interval:1,monthlyMode:'each',monthDays:[1,15,31]},
  {frequency:'monthly',interval:2,monthlyMode:'on-the-days',ordinal:'next-to-last',weekday:2},
  {frequency:'yearly',interval:1,month:11,monthDay:16},
  {frequency:'yearly',interval:2,month:6,weekdaysOnly:true,ordinal:'last',weekday:4},
 ];
 for(const rule of rules){
  const saved:import('../apps/web/src/demos/ui/calendar-editor').DemoCalendarEvent[]=[];
  const original={...event,repeat:'custom',recurrence:rule};
  const view=await mount(<CalendarEventEditor draft={{event:original,slot:{start:event.start,end:event.end!,allDay:false}}} timeZone="Asia/Jakarta" onSave={next=>saved.push(next)} onCancel={()=>{}}/>);
  try{
   const form=document.querySelector('.ui-calendar-editor') as HTMLFormElement;
   if ((rule.frequency === 'monthly' && rule.monthlyMode === 'on-the-days') || (rule.frequency === 'yearly' && rule.weekdaysOnly)) {
    const pair=document.querySelector('[aria-label="Ordinal and weekday"]')!;
    assert.ok(pair.closest('.ui-calendar-editor__repeat-fields'));
    assert.equal(pair.querySelectorAll('.ui-field').length,0,'the two selects share one row rather than nested label columns');
    assert.equal(pair.querySelectorAll('.ui-select-trigger').length,2);
    assert.ok(pair.querySelector('[aria-label="Ordinal"]'));
    assert.ok(pair.querySelector('[aria-label="Weekday"]'));
   }
   await act(async()=>form.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})));
   assert.equal(saved.length,1,JSON.stringify(rule));assert.deepEqual(saved[0].recurrence,rule);
   assert.deepEqual(saved[0].participants,event.participants);assert.equal(saved[0].href,'/focus');
  }finally{await view.close();}
 }
 const saved:import('../apps/web/src/demos/ui/calendar-editor').DemoCalendarEvent[]=[];
 const view=await mount(<CalendarEventEditor draft={{event:{...event,repeat:'none',recurrence:rules[0]},slot:{start:event.start,end:event.end!,allDay:false}}} timeZone="Asia/Jakarta" onSave={next=>saved.push(next)} onCancel={()=>{}}/>);
 try{await act(async()=>document.querySelector('form')!.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})));assert.equal(saved[0].recurrence,undefined);}finally{await view.close();}
});

test("repeat editor rejects invalid active rules and unsafe links without saving",async()=>{
 const {CalendarEventEditor}=await import('../apps/web/src/demos/ui/calendar-editor');
 const badRules=[{frequency:'daily',interval:0},{frequency:'weekly',interval:1,weekdays:[]},{frequency:'monthly',interval:1,monthlyMode:'each',monthDays:[32]},{frequency:'yearly',interval:1,month:13},{frequency:'daily',interval:1,until:'2020-01-01'}];
 for(const recurrence of badRules){
  let saves=0;
  const view=await mount(<CalendarEventEditor draft={{event:{...event,repeat:'custom',recurrence:recurrence as import('../apps/web/src/demos/ui/calendar-editor').CalendarRecurrence},slot:{start:event.start,end:event.end!,allDay:false}}} timeZone="Asia/Jakarta" onSave={()=>saves++} onCancel={()=>{}}/>);
  try{await act(async()=>document.querySelector('form')!.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})));assert.equal(saves,0,JSON.stringify(recurrence));assert.ok(document.querySelector('[role="alert"]'));}finally{await view.close();}
 }
 let saves=0;
 const view=await mount(<CalendarEventEditor draft={{event:{...event,href:'javascript:alert(1)'},slot:{start:event.start,end:event.end!,allDay:false}}} timeZone="Asia/Jakarta" onSave={()=>saves++} onCancel={()=>{}}/>);
 try{await act(async()=>document.querySelector('form')!.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})));assert.equal(saves,0);}finally{await view.close();}
});

test("numbered month days select 31 without a fictitious month and support keyboard navigation",async()=>{
 const {DayOfMonthPicker}=await import('../src/components/ui/date-picker');const changes:number[][]=[];
 const view=await mount(<DayOfMonthPicker defaultValue={[1]} onValueChange={value=>changes.push(value)}/>);
 try{const buttons=view.host.querySelectorAll('button');assert.equal(buttons.length,31);await act(async()=>(buttons[30] as HTMLButtonElement).click());assert.deepEqual(changes[0],[1,31]);await act(async()=>buttons[0].dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true})));assert.equal(document.activeElement?.getAttribute('aria-label'),'Day 8');}finally{await view.close();}
});

test("subtle input owners render their surfaces and Select preserves functional className",async()=>{
 const {DateInput}=await import('../src/components/ui/date-input');
 const {TimeInput}=await import('../src/components/ui/time-input');
 const {Select}=await import('../src/components/ui/select');
 const html=renderToStaticMarkup(<><DateInput variant="subtle" label="Date"/><TimeInput variant="subtle" label="Time"/><Select.Root items={[{value:'a',label:'A'}]} defaultValue="a"><Select.Trigger variant="subtle" className={()=>'caller-class'}><Select.Value/></Select.Trigger></Select.Root></>);
 const doc=new JSDOM(html).window.document;
 assert.equal(doc.querySelectorAll('.ui-text-input-group[data-variant="subtle"]').length,2);
 assert.ok(doc.querySelector('.ui-select-trigger.ui-input-surface.caller-class[data-variant="subtle"]'));
 doc.defaultView?.close();
});

test("all-day editor uses Switch and saves an exclusive end without hidden required times",async()=>{
 const {CalendarEventEditor}=await import('../apps/web/src/demos/ui/calendar-editor');
 const saved:CalendarEvent[]=[];
 const view=await mount(<CalendarEventEditor draft={{event:{...event,allDay:true,start:'2026-09-16',end:'2026-09-18'},slot:{start:'2026-09-16',end:'2026-09-18',allDay:true}}} timeZone="Asia/Jakarta" onSave={next=>saved.push(next)} onCancel={()=>{}}/>);
 try{
  assert.ok(document.querySelector('[role="switch"][aria-label="All day"]'));
  assert.equal(document.querySelectorAll('.ui-calendar-editor__time--hidden input:required:not(:disabled)').length,0);
  await act(async()=>document.querySelector('form')!.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})));
  assert.equal(saved[0].start,'2026-09-16');assert.equal(saved[0].end,'2026-09-18');
 }finally{await view.close();}
});


test("participant rows toggle optional and remove without changing retained participant metadata",async()=>{
 const {CalendarEventEditor}=await import('../apps/web/src/demos/ui/calendar-editor');
 const original={...event,participants:[{id:'guest',label:'Guest Researcher',response:'tentative' as const,avatar:'https://example.test/photo.png'},{id:'alex',label:'Alex Rivera'}]};
 const saved:CalendarEvent[]=[];
 const view=await mount(<CalendarEventEditor draft={{event:original,slot:{start:event.start,end:event.end!,allDay:false}}} timeZone="Asia/Jakarta" onSave={next=>saved.push(next)} onCancel={()=>{}}/>);
 try{
  assert.equal(document.querySelectorAll('.ui-tag-input .ui-avatar').length,2);
  const optional=document.querySelector('[aria-label="Optional attendee: Guest Researcher"]') as HTMLButtonElement;assert.ok(optional);
  await act(async()=>optional.click());assert.equal(optional.getAttribute('aria-pressed'),'true');
  await act(async()=>(document.querySelector('[aria-label="Remove Alex Rivera"]') as HTMLButtonElement).click());
  await act(async()=>document.querySelector('form')!.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})));
  assert.deepEqual(saved[0].participants,[{...original.participants[0],optional:true}]);
  assert.equal("optional" in original.participants[0],false);
 }finally{await view.close();}
});

test("vertical TagInput searches display names while retaining stable values and hides locked actions",async()=>{
 const {TagInput}=await import('../src/components/ui/tag-input');const values:string[][]=[];
 const labels:Record<string,string>={p1:'Mina Patel',p2:'Jo Kim'};
 const view=await mount(<TagInput layout="vertical" suggestions={['p1','p2']} getValueLabel={id=>labels[id]??id} onValueChange={value=>values.push(value)} renderActions={id=><button aria-label={'Optional '+id}>Optional</button>}/>);
 try{const input=view.host.querySelector('input[role=combobox]') as HTMLInputElement;await act(async()=>{input.focus();Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype,'value')!.set!.call(input,'Patel');input.dispatchEvent(new Event('input',{bubbles:true}));});await act(async()=>input.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true})));const option=[...document.querySelectorAll('[role="option"]')].find(node=>node.textContent?.includes('Mina Patel')) as HTMLElement;assert.ok(option);await act(async()=>option.click());assert.deepEqual(values.at(-1),['p1']);}finally{await view.close();}
 const locked=await mount(<TagInput layout="vertical" value={['p1']} readOnly getValueLabel={id=>labels[id]} renderActions={()=><button>Optional</button>}/>);
 try{assert.equal(locked.host.querySelector('button'),null);}finally{await locked.close();}
});


test("slot preview follows the current pointer target after keyboard navigation and event hover",async()=>{
 const view=await mount(<Calendar events={[event]} date="2026-09-16" timeZone="Asia/Jakarta" view="day" onSlotSelect={()=>{}}/>);
 try{
  const track=view.host.querySelector('.ui-calendar__track') as HTMLDivElement;
  const card=track.querySelector('[data-calendar-event]') as HTMLButtonElement;
  const preview=()=>track.querySelector('.ui-calendar__slot-preview');
  await act(async()=>track.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true})));
  assert.equal(preview()?.getAttribute('data-preview'),'card');
  await act(async()=>track.dispatchEvent(new MouseEvent('pointermove',{clientY:30,bubbles:true})));
  assert.ok(preview());assert.equal(preview()?.getAttribute('data-preview'),'card','Empty time uses the dashed card after keyboard selection');
  await act(async()=>card.dispatchEvent(new MouseEvent('pointermove',{clientY:30,bubbles:true})));
  assert.equal(preview()?.getAttribute('data-preview'),'separator','Event hover shows only the separator');
  await act(async()=>track.dispatchEvent(new MouseEvent('pointermove',{clientY:35,bubbles:true})));
  assert.equal(preview()?.getAttribute('data-preview'),'card','Leaving the event returns to the dashed card');
 }finally{await view.close();}
});

test("new editor is immediately saveable and link editing preserves protocols and clipboard feedback",async()=>{
 const {CalendarEventEditor}=await import('../apps/web/src/demos/ui/calendar-editor');
 const saved:CalendarEvent[]=[];const copied:string[]=[];
 const clipboard=Object.getOwnPropertyDescriptor(navigator,'clipboard');
 Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async(value:string)=>{copied.push(value);}}});
 const view=await mount(<CalendarEventEditor draft={{slot:{start:event.start,end:event.end!,allDay:false}}} timeZone="Asia/Jakarta" onSave={next=>saved.push(next)} onCancel={()=>{}}/>);
 const type=async(input:HTMLInputElement,value:string)=>act(async()=>{Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value')!.set!.call(input,value);input.dispatchEvent(new Event('input',{bubbles:true}));});
 try {
  assert.equal((document.querySelector('[aria-label="Title"]') as HTMLInputElement).value,'Event title');
  assert.equal((document.querySelector('[aria-label="Participants"]') as HTMLInputElement).placeholder,'Search people');
  const link=document.querySelector('[aria-label="Link"]') as HTMLInputElement;
  assert.equal((document.querySelector('[aria-label="Copy link"]') as HTMLButtonElement).disabled,true);
  await type(link,'http://example.com/meet?room=1');
  assert.equal(link.value,'example.com/meet?room=1');
  assert.match(link.closest('.ui-text-input-group')!.textContent??'',/http:\/\//);
  await act(async()=>(document.querySelector('[aria-label="Copy link"]') as HTMLButtonElement).click());
  assert.deepEqual(copied,['http://example.com/meet?room=1']);
  assert.ok(document.querySelector('[aria-label="Link copied"]'));
  await type(link,'example.com/another');
  assert.ok(document.querySelector('[aria-label="Copy link"]'));
  await act(async()=>document.querySelector('form')!.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})));
  assert.equal(saved[0].title,'Event title');assert.equal(saved[0].href,'http://example.com/another');
  await type(link,'https://example.com/new');
  await act(async()=>document.querySelector('form')!.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})));
  assert.equal(saved[1].href,'https://example.com/new');
  Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw Error('unavailable');}}});
  await act(async()=>(document.querySelector('[aria-label="Copy link"]') as HTMLButtonElement).click());
  assert.match(document.querySelector('[aria-label="Link copy status"]')?.textContent??'',/Could not copy/);
 } finally {await view.close();if(clipboard)Object.defineProperty(navigator,'clipboard',clipboard);else delete (navigator as any).clipboard;}
});

test("custom frequency formats the interval while preserving a whole-number recurrence",async()=>{
 const {CalendarEventEditor}=await import('../apps/web/src/demos/ui/calendar-editor');
 const saved:import('../apps/web/src/demos/ui/calendar-editor').DemoCalendarEvent[]=[];
 const view=await mount(<CalendarEventEditor draft={{event:{...event,repeat:'custom',recurrence:{frequency:'monthly',interval:2,monthlyMode:'each',monthDays:[1,31]}},slot:{start:event.start,end:event.end!,allDay:false}}} timeZone="Asia/Jakarta" onSave={next=>saved.push(next)} onCancel={()=>{}}/>);
 try {
  const interval=document.querySelector('[aria-label="Repeat interval"]') as HTMLInputElement;
  assert.equal(interval.value,'2x');assert.match(interval.closest('.ui-text-input-group')!.textContent??'',/Monthly.*per month/);
  await act(async()=>interval.focus());assert.equal(interval.value,'2');
  await act(async()=>{Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value')!.set!.call(interval,'10');interval.dispatchEvent(new Event('input',{bubbles:true}));interval.blur();});
  assert.equal(interval.value,'10x');
  const picker=document.querySelector('.ui-day-of-month-picker')!;assert.equal(picker.getAttribute('data-variant'),'subtle');
  assert.equal(picker.querySelector('[aria-label="Day 31"]')?.getAttribute('aria-pressed'),'true');
  await act(async()=>document.querySelector('form')!.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})));
  assert.equal(saved[0].recurrence?.interval,10);
 } finally {await view.close();}
});

test("nested editor retains Details, cancels back to it, and saves in place",async()=>{
 const {CalendarEventEditor}=await import('../apps/web/src/demos/ui/calendar-editor');
 function Example(){
  const [current,setCurrent]=React.useState(event);
  return <Calendar events={[current]} date="2026-09-16" timeZone="Asia/Jakarta" renderEventEditor={(selected,close)=><CalendarEventEditor presentation="dialog" draft={{event:selected,slot:{start:selected.start,end:selected.end!,allDay:false}}} timeZone="Asia/Jakarta" onCancel={close} onSave={next=>{setCurrent(next);close();}}/>}/>;
 }
 const view=await mount(<Example/>);
 try {
  await act(async()=>(view.host.querySelector('[data-calendar-event]') as HTMLButtonElement).click());
  const edit=()=>[...document.querySelectorAll<HTMLButtonElement>('button')].find(button=>button.textContent==='Edit')!;
  await act(async()=>(document.querySelector('[aria-label="Edit event"]') as HTMLButtonElement).click());
  assert.equal(document.querySelectorAll('.ui-calendar__dialog[role="dialog"]').length,2);
  assert.ok(document.querySelector('.ui-dialog[data-nested-dialog-open]'),'Base UI receives the nested Dialog context');
  await act(async()=>([...document.querySelectorAll<HTMLButtonElement>('button')].find(button=>button.textContent==='Cancel')!).click());
  assert.equal(document.querySelectorAll('.ui-calendar__dialog[role="dialog"]').length,1);
  assert.equal(document.querySelector('.ui-calendar-editor'),null);
  await act(async()=>edit().click());
  const title=document.querySelector('[aria-label="Title"]') as HTMLInputElement;
  await act(async()=>{Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value')!.set!.call(title,'Updated in nested editor');title.dispatchEvent(new Event('input',{bubbles:true}));});
  const form=document.querySelector('.ui-calendar-editor')!;
  assert.equal(form.querySelectorAll('[role="separator"]').length,3);
  assert.ok(form.querySelector('[aria-label="All day"]')!.compareDocumentPosition(form.querySelector('[aria-label="Starts"]')!)&Node.DOCUMENT_POSITION_FOLLOWING);
  await act(async()=>form.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})));
  assert.equal(document.querySelectorAll('.ui-calendar__dialog[role="dialog"]').length,1);
  assert.match(document.querySelector('.ui-calendar__dialog[role="dialog"]')?.textContent??'',/Updated in nested editor/);
 } finally {await view.close();}
});

test("mobile details and editor use the documented nested Drawer content with grips",async()=>{
 const {CalendarEventEditor}=await import('../apps/web/src/demos/ui/calendar-editor');
 const width=window.innerWidth;
 Object.defineProperty(window,'innerWidth',{configurable:true,value:375});
 function Example(){
  const [current,setCurrent]=React.useState(event);
  return <Calendar events={[current]} date="2026-09-16" timeZone="Asia/Jakarta" renderEventEditor={(selected,close,{presentation})=><CalendarEventEditor presentation={presentation} draft={{event:selected,slot:{start:selected.start,end:selected.end!,allDay:false}}} timeZone="Asia/Jakarta" onCancel={close} onSave={next=>{setCurrent(next);close();}}/>}/>;
 }
 const view=await mount(<Example/>);
 try {
  await act(async()=>(view.host.querySelector('[data-calendar-event]') as HTMLButtonElement).click());
  const previewDate=document.querySelector('.ui-calendar__datetime')!;
  assert.ok(previewDate.querySelector('.ui-calendar__date-line'));
  assert.match(previewDate.querySelector('.ui-calendar__time-line')?.textContent??'',/–/);
  await act(async()=>(document.querySelector('[aria-label="Edit event"]') as HTMLButtonElement).click());
  assert.equal(document.querySelectorAll('.ui-calendar__sheet.ui-drawer').length,2);
  assert.equal(document.querySelectorAll('.ui-calendar__dialog').length,0);
  assert.equal(document.querySelectorAll('[data-drawer-auto-grip]').length,2);
  assert.ok(document.querySelector('.ui-calendar__sheet[data-nested-drawer-open]'));
  await act(async()=>([...document.querySelectorAll<HTMLButtonElement>('button')].find(button=>button.textContent==='Cancel')!).click());
  assert.equal(document.querySelectorAll('.ui-calendar__sheet.ui-drawer').length,1);
  const edit=[...document.querySelectorAll<HTMLButtonElement>('button')].find(button=>button.textContent==='Edit')!;
  await act(async()=>edit.click());
  const title=document.querySelector('[aria-label="Title"]') as HTMLInputElement;
  await act(async()=>{Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value')!.set!.call(title,'Retained across viewport changes');title.dispatchEvent(new Event('input',{bubbles:true}));});
  await act(async()=>{Object.defineProperty(window,'innerWidth',{configurable:true,value:1024});window.dispatchEvent(new Event('resize'));});
  assert.equal(document.querySelectorAll('.ui-calendar__sheet.ui-drawer').length,2,'the active overlay family stays stable while editing');
  assert.equal((document.querySelector('[aria-label="Title"]') as HTMLInputElement).value,'Retained across viewport changes');
  await act(async()=>document.querySelector('.ui-calendar-editor')!.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})));
  assert.equal(document.querySelectorAll('.ui-calendar__dialog').length,1);
  assert.match(document.querySelector('.ui-calendar__dialog')?.textContent??'',/Retained across viewport changes/);
 }finally{await view.close();Object.defineProperty(window,'innerWidth',{configurable:true,value:width});}
});

test("nested Dialog viewport keeps grid centering while direct popups retain fixed centering",async()=>{
 const {readFileSync}=await import('node:fs');
 const css=readFileSync('src/components/ui/dialog.css','utf8');
 const page=new JSDOM(`<style>${css}</style><div class="ui-dialog-viewport"><div class="ui-dialog" data-nested-dialog-open></div></div><div id="direct" class="ui-dialog" data-nested-dialog-open></div>`);
 try {
  const transform=page.window.getComputedStyle(page.window.document.querySelector('.ui-dialog-viewport > .ui-dialog')!).transform;
  assert.match(transform,/translateY/);assert.doesNotMatch(transform,/-50%/);
  assert.match(page.window.getComputedStyle(page.window.document.getElementById('direct')!).transform,/-50%/);
 }finally{page.window.close();}
});

test("monthly pattern tabs use horizontal semantics in drawers and vertical semantics in desktop dialogs",async()=>{
 const {CalendarEventEditor}=await import('../apps/web/src/demos/ui/calendar-editor');
 for(const presentation of ['drawer','dialog'] as const){
  const view=await mount(<CalendarEventEditor presentation={presentation} draft={{event:{...event,repeat:'custom',recurrence:{frequency:'monthly',interval:1,monthlyMode:'on-the-days',ordinal:'first',weekday:0}},slot:{start:event.start,end:event.end!,allDay:false}}} timeZone="Asia/Jakarta" onSave={()=>{}} onCancel={()=>{}}/>);
  try {
   assert.equal(document.querySelector('.ui-calendar-editor__monthly')?.getAttribute('data-orientation'),presentation==='drawer'?'horizontal':'vertical');
   assert.equal(document.querySelector('[role="tab"][aria-selected="true"]')?.textContent,'On the days');
  }finally{await view.close();}
 }
});

test("keyboard creation focus immediately shows a slot and clears when focus leaves",async()=>{
 const slots:Array<{start:string;end:string;allDay:boolean}>=[];
 const view=await mount(<Calendar events={[]} date="2026-09-16" timeZone="Asia/Jakarta" view="day" onSlotSelect={slot=>slots.push(slot)}/>);
 const next=document.createElement('button');document.body.append(next);
 try {
  const axis=view.host.querySelector('.ui-calendar__shared-clock .ui-calendar__axis') as HTMLElement;
  const track=view.host.querySelector('.ui-calendar__track') as HTMLElement;
  await act(async()=>axis.focus());
  assert.ok(axis.querySelector('.ui-calendar__axis-hover'),'Tab into the axis shows the selected interval immediately');
  await act(async()=>{axis.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true}));});
  await act(async()=>axis.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true})));
  await act(async()=>track.focus());
  assert.equal(axis.querySelector('.ui-calendar__axis-hover'),null);
  assert.equal(track.querySelector('.ui-calendar__slot-preview')?.getAttribute('data-preview'),'card');
  await act(async()=>track.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true})));
  await act(async()=>track.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true})));
  assert.equal(slots.length,2);assert.equal(slots[0].start,slots[1].start);
  await act(async()=>next.focus());assert.equal(track.querySelector('.ui-calendar__slot-preview'),null);
  assert.equal(view.host.querySelector('[role="region"][tabindex="0"]'),null);
 }finally{next.remove();await view.close();}
});

test("resizing reuses event title/time styles without adding a day or date",async()=>{
 const view=await mount(<Calendar events={[event]} date="2026-09-16" timeZone="Asia/Jakarta" view="day" editable onEventChange={()=>{}}/>);
 try {
  const track=view.host.querySelector('.ui-calendar__track') as HTMLElement;
  const wrapper=view.host.querySelector('.ui-calendar__event-wrap') as HTMLElement;
  track.getBoundingClientRect=()=>({top:0,left:0,right:200,bottom:420,width:200,height:Number(track.dataset.windowEnd)-Number(track.dataset.windowStart),x:0,y:0,toJSON(){}} as DOMRect);
  wrapper.getBoundingClientRect=()=>({top:30,left:4,right:180,bottom:120,width:176,height:90,x:4,y:30,toJSON(){}} as DOMRect);
  document.elementFromPoint=()=>track;
  const end=view.host.querySelector('[aria-label="Resize Focus block end"]') as HTMLButtonElement;
  await act(async()=>{pointer(end,'pointerdown',50,120,91);pointer(document,'pointermove',50,150,91);});
  const preview=document.querySelector('.ui-calendar__gesture-preview')!;
  assert.equal(preview.querySelector('.ui-calendar__event-title')?.textContent,event.title);
  assert.equal(preview.querySelector('.ui-calendar__event-meta')?.textContent,'08:30–10:30');
  assert.doesNotMatch(preview.textContent??'',/Wed|Sep|2026/);
  assert.ok(end.classList.contains('ui-calendar__resize-handle--timed'));
  await act(async()=>pointer(document,'pointercancel',50,150,91));
  assert.equal(document.querySelector('.ui-calendar__gesture-preview'),null);
 }finally{await view.close();}
});

test("active gesture borders use defined color tokens",async()=>{
 const {readFileSync}=await import('node:fs');const {default:postcss}=await import('postcss');
 const css=postcss.parse(readFileSync('src/components/ui/calendar.css','utf8'));
 const tokens=new Set<string>();postcss.parse(readFileSync('design-system/tokens.css','utf8')).walkDecls(decl=>{if(decl.prop.startsWith('--'))tokens.add(decl.prop);});
 css.walkDecls('--calendar-event-accent',decl=>{
  for(const ref of decl.value.matchAll(/var\((--[\w-]+)\)/g))assert.ok(tokens.has(ref[1]),`Undefined event accent token ${ref[1]}`);
  tokens.add(decl.prop);
 });
 for(const selector of ['.ui-calendar__gesture-preview','.ui-calendar .ui-calendar__event[data-gesture-original="true"]']){
  let border='';css.walkRules(rule=>{if(rule.selector===selector)rule.walkDecls('border',decl=>{border=decl.value;});});
  assert.match(border,/^1px dashed /);
  for(const ref of border.matchAll(/var\((--[\w-]+)\)/g))assert.ok(tokens.has(ref[1]),`${selector} references undefined token ${ref[1]}`);
 }
});

test("resize grip focus retains its solid outline with the correct edge corners",async()=>{
 const {readFileSync}=await import('node:fs');const {default:postcss}=await import('postcss');
 const rules:string[]=[];postcss.parse(readFileSync('src/components/ui/calendar.css','utf8')).walkRules(rule=>{if(rule.parent?.type==='root'&&rule.selector.startsWith('.ui-calendar__resize-handle'))rules.push(rule.toString());});
 const css=rules.join('\n').replaceAll('var(--calendar-event-radius,var(--radius-md))','12px').replaceAll('var(--focus-border-width)','1px').replaceAll('var(--ring)','#333').replaceAll('var(--focus-outline-offset)','1px');
 for(const [mode,edge,corners] of [['timed','start',[12,12,0,0]],['timed','end',[0,0,12,12]],['date','start',[12,0,0,12]],['date','end',[0,12,12,0]]] as const){
  const page=new JSDOM(`<style>${css}</style><button class="ui-calendar__resize-handle ui-calendar__resize-handle--${mode} ui-calendar__resize-handle--${edge}">Resize</button>`);
  try {
   const grip=page.window.document.querySelector('button')!;grip.focus();const style=page.window.getComputedStyle(grip);
   assert.match(style.outline,/solid/);assert.equal(style.opacity,'1');
   assert.deepEqual(style.borderRadius.split(/\s+/).map(parseFloat),[...corners],`${mode} ${edge} corner radii`);
  }finally{page.window.close();}
 }
});

test('zoned day reuse avoids repeated Intl work and preserves independent caller data',()=>{
 const format=Intl.DateTimeFormat.prototype.formatToParts;
 let calls=0;
 Intl.DateTimeFormat.prototype.formatToParts=function(...args:Parameters<typeof format>){calls++;return format.apply(this,args);};
 try {
  const first=getCalendarDay('2037-06-17','Pacific/Auckland');
  assert.ok(calls>20,'first read resolves the actual zoned boundary');
  calls=0;
  const second=getCalendarDay('2037-06-17','Pacific/Auckland');
  assert.equal(calls,0,'repeat reads must not repeat boundary searches or tick formatting');
  first.ticks[0].label='changed';first.startMs=0;
  assert.notEqual(second.ticks[0].label,'changed');assert.notEqual(second.startMs,0);
  assert.notEqual(getCalendarDay('2037-06-17','UTC').startMs,second.startMs);
  assert.throws(()=>getCalendarDay('2026-02-31','UTC'));
 } finally {Intl.DateTimeFormat.prototype.formatToParts=format;}
});

test('switching a day calendar to Timeline keeps daily events readable and explicit year scales intact',async()=>{
 const view=await mount(<Calendar events={[event]} date='2026-09-16' timeZone='Asia/Jakarta' view='day'/>);
 try {
  await view.render(<Calendar events={[event]} date='2026-09-16' timeZone='Asia/Jakarta' view='timeline'/>);
  const card=view.host.querySelector('[data-calendar-event="focus"]') as HTMLElement;
  assert.ok(card.classList.contains('ui-calendar__year-event'));
  assert.ok(parseFloat(card.style.height)>90,'90 minute event has readable height');
  assert.equal(view.host.querySelectorAll('.ui-calendar__long-range-axis time').length,24);
  assert.ok((view.host.querySelector('.ui-calendar__long-range') as HTMLElement).scrollTop>0,'opens near the first event');
  await view.render(<Calendar events={[]} date='2026-01-01' timeZone='UTC' view='timeline' timeScale={{unit:'year',count:5}}/>);
  assert.equal(view.host.querySelectorAll('.ui-calendar__long-range-axis time').length,5);
 }finally{await view.close();}
});

test('touch grips move and resize only their event, ignore other fingers, and cancel cleanly',async()=>{
 const changes:Array<{next:CalendarEvent;action:string}>=[];
 const view=await mount(<Calendar events={[event,{...event,id:'other'}]} date='2026-09-16' timeZone='Asia/Jakarta' view='day' editable onEventChange={(next,{action})=>changes.push({next,action})}/>);
 const touch=(target:EventTarget,type:string,y:number,id=9)=>{const input=new dom.window.Event(type,{bubbles:true,cancelable:true});for(const [key,value] of Object.entries({pointerType:'touch',pointerId:id,button:0,isPrimary:id===9,clientX:30,clientY:y}))Object.defineProperty(input,key,{value});target.dispatchEvent(input);};
 try {
  const track=view.host.querySelector('.ui-calendar__track') as HTMLElement;
  track.getBoundingClientRect=()=>({left:0,top:0,width:200,height:Number(track.dataset.windowEnd)-Number(track.dataset.windowStart),right:200,bottom:600,x:0,y:0,toJSON(){}} as DOMRect);
  document.elementFromPoint=()=>track;
  const wrap=view.host.querySelector('[data-calendar-event="focus"]')!.parentElement!;
  const move=wrap.querySelector('.ui-calendar__move-handle')!;
  await act(async()=>{touch(move,'pointerdown',30);touch(document,'pointermove',60,10);touch(document,'pointerup',60,10);});
  assert.equal(changes.length,0,'second finger cannot commit');
  await act(async()=>{touch(document,'pointermove',60);touch(document,'pointerup',60);});
  assert.equal(changes.length,1);assert.equal(changes[0].next.id,'focus');assert.equal(changes[0].action,'move');
  const end=wrap.querySelector('.ui-calendar__resize-handle--end')!;
  await act(async()=>{touch(end,'pointerdown',120);touch(document,'pointermove',150);touch(document,'pointerup',150);});
  assert.equal(changes.length,2);assert.equal(changes[1].action,'resize-end');assert.equal(changes[1].next.start,event.start);assert.ok(Date.parse(changes[1].next.end!)>Date.parse(event.end!));
  await act(async()=>{touch(end,'pointerdown',120);touch(document,'pointermove',160);touch(document,'pointercancel',160);});
  assert.equal(changes.length,2);
 }finally{await view.close();}
});

test('normal Calendar demo exposes resources after switching views without losing unassigned events',async()=>{
 const {CalendarExample}=await import('../apps/web/src/demos/ui/calendar');
 const view=await mount(<CalendarExample/>);
 try {
  const trigger=view.host.querySelector('[aria-label="Calendar view"]') as HTMLButtonElement;
  assert.ok(trigger);
  await act(async()=>trigger.click());
  const resource=[...document.querySelectorAll<HTMLElement>('[role="menuitemradio"], [role="option"]')].find(item=>item.textContent?.includes('Resources'));
  assert.ok(resource,'view menu offers Resources');
  await act(async()=>resource.click());
  const selector=view.host.querySelector('[aria-label="Calendar resource"]');
  assert.ok(selector);assert.match(selector.textContent!,/Unassigned/);
  assert.ok(view.host.querySelector('[data-calendar-event]'),'switching keeps existing events');
 }finally{await view.close();}
});

test('gesture preview tracks the original card size without rendering the grid on each pointer move',async()=>{
 let renders=0;
 const view=await mount(<Calendar events={[event]} date='2026-09-16' timeZone='Asia/Jakarta' view='day' editable renderEvent={value=>{renders++;return value.title;}} onEventChange={()=>{}}/>);
 try {
  const wrap=view.host.querySelector('.ui-calendar__event-wrap') as HTMLElement;
  wrap.getBoundingClientRect=()=>({left:70,top:100,right:190,bottom:196,width:120,height:96,x:70,y:100,toJSON(){}} as DOMRect);
  const track=view.host.querySelector('.ui-calendar__track') as HTMLElement;
  track.getBoundingClientRect=()=>({left:60,top:80,right:360,bottom:500,width:300,height:Number(track.dataset.windowEnd)-Number(track.dataset.windowStart),x:60,y:80,toJSON(){}} as DOMRect);
  document.elementFromPoint=()=>track;
  const grip=wrap.querySelector('.ui-calendar__move-handle')!;
  const selection=document.getSelection()!,range=document.createRange();range.selectNodeContents(view.host);selection.removeAllRanges();selection.addRange(range);
  const down=new dom.window.Event('pointerdown',{bubbles:true,cancelable:true});
  for(const [key,value] of Object.entries({pointerId:1,button:0,isPrimary:true,clientX:170,clientY:140}))Object.defineProperty(down,key,{value});
  await act(async()=>grip.dispatchEvent(down));
  assert.equal(down.defaultPrevented,true,'editing controls must suppress native selection at press');
  assert.equal(document.activeElement,grip,'preventing selection preserves actual control focus');
  const atStart=renders;
  await act(async()=>pointer(document,'pointermove',176,164));
  assert.equal(selection.rangeCount,0,'a real drag clears stale native page selection');
  const preview=document.querySelector('.ui-calendar__gesture-preview') as HTMLElement;
  assert.equal(preview.parentElement,document.body,'viewport coordinates escape Calendar size containment and transformed preview ancestors');
  assert.equal(preview.style.width,'120px','preview retains the card width instead of expanding to300px track');
  assert.equal(preview.style.height,'96px');
  assert.equal(preview.style.transform,'translate3d(76px,124px,0)');
  await act(async()=>pointer(document,'pointermove',178,170));
  assert.equal(renders,atStart,'raw pointer moves must not rerender event contents');
  await act(async()=>pointer(document,'pointercancel',178,170));
  assert.equal(document.querySelector('.ui-calendar__gesture-preview'),null);
  const allDay:CalendarEvent={id:'span',title:'Release',allDay:true,start:'2026-09-16',end:'2026-09-18'};
  await view.render(<Calendar events={[allDay]} date='2026-09-16' timeZone='Asia/Jakarta' view='month' editable onEventChange={()=>{}}/>);
  const span=view.host.querySelector('[data-calendar-event="span"]')!.parentElement as HTMLElement;
  span.getBoundingClientRect=()=>({left:80,top:100,right:200,bottom:122,width:120,height:22,x:80,y:100,toJSON(){}} as DOMRect);
  const cell=view.host.querySelector('[data-calendar-month-cell][data-date="2026-09-18"]') as HTMLElement;
  document.elementFromPoint=()=>cell;
  const end=span.querySelector('.ui-calendar__resize-handle--end')!;
  await act(async()=>{pointer(end,'pointerdown',198,110);pointer(document,'pointermove',258,110);});
  const datePreview=document.querySelector('.ui-calendar__gesture-preview') as HTMLElement;
  assert.equal(datePreview.style.width,'180px');assert.equal(datePreview.style.height,'22px','date resize tracks horizontally');
  await act(async()=>pointer(document,'pointercancel',258,110));
 }finally{await view.close();}
});
