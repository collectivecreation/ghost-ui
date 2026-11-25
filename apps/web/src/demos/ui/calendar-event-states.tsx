import * as React from "react";
import { CalendarEventCard, CalendarEventDetails } from "@/components/ui/calendar";
import type { CalendarActor, CalendarEvent, CalendarEventAction, CalendarResponse } from "@/components/ui/calendar.types";
import { IconButton } from "@/components/ui/button";
import { X } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Card } from "@/components/ui/card";
import { CalendarExample } from "./calendar";
import { calendarParticipationEvents } from "./calendar-data";

const you: CalendarActor = { kind: "user", id: "alex", label: "Alex Rivera" };
const ai: CalendarActor = { kind: "ai", label: "AI assistant" };
const mina: CalendarActor = { kind: "contact", id: "mina", label: "Mina Patel" };
const base: CalendarEvent = { id: "review", title: "Onboarding flow review", start: "2026-10-21T10:00:00+07:00", end: "2026-10-21T10:30:00+07:00", location: "Google Meet", organizer: { id: "mina", label: "Mina Patel" }, participants: [{ id: "mina", label: "Mina Patel" }, { id: "alex", label: "Alex Rivera (you)" }, { id: "jo", label: "Jo Kim", response: "needs-action" }], creator: you, participation: { participantId: "alex", response: "confirmed", respondedBy: you } };
export const calendarSemanticEvents: readonly CalendarEvent[] = [
  base,
  { ...base, id: "external", creator: { kind: "external", label: "Mina Patel", provider: "Google Calendar" } },
  { ...base, id: "contact", creator: mina },
  { ...base, id: "ai-created", creator: ai, participation: { participantId: "alex", response: "needs-action" } },
  { ...base, id: "ai-proposed", creator: undefined, participation: undefined, participants: base.participants?.map(({response: _response,...person})=>person), proposal: { proposedBy: ai, state: "proposed", reason: "Keeps the review beside your research session." } },
  { ...base, id: "maybe", participation: { participantId: "alex", response: "tentative", respondedBy: you } },
  { ...base, id: "declined", participation: { participantId: "alex", response: "declined", respondedBy: you } },
  { ...base, id: "needs-reply", creator: mina, participation: { participantId: "alex", response: "needs-action" } },
  { ...base, id: "ai-replied", participation: { participantId: "alex", response: "confirmed", respondedBy: ai, respondedAt: "2026-10-18T09:42:00+07:00" } },
  { ...base, id: "attended", start: "2026-10-14T10:00:00+07:00", end: "2026-10-14T10:30:00+07:00", attendance: "attended" },
  { ...base, id: "not-attended", start: "2026-10-14T10:00:00+07:00", end: "2026-10-14T10:30:00+07:00", attendance: "not-attended" },
  { ...base, id: "combined", creator: ai, createdAt: "2026-10-18T09:20:00+07:00", participation: { participantId: "alex", response: "tentative", respondedBy: ai, respondedAt: "2026-10-18T09:42:00+07:00" }, conflict: { title: "Customer interview", start: "10:15", end: "10:30" } },
];

function EventStateCards({ initialEvents, inlineDetails = false }: { initialEvents: readonly CalendarEvent[]; inlineDetails?: boolean }) {
  const [events, setEvents] = React.useState(() => [...initialEvents]);
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const selected = events.find(event => event.id === selectedId);
  const respond = (event: CalendarEvent, response: Exclude<CalendarResponse, "needs-action">) => setEvents(current => current.map(item => item.id === event.id ? { ...item, participation: { ...item.participation, participantId: "alex", response, respondedBy: you, respondedAt: new Date().toISOString() }, action: item.action?.kind === "response" ? undefined : item.action } : item));
  const action = async (event: CalendarEvent, request: CalendarEventAction, decision: "accept" | "dismiss" | "retry") => {
    if (decision === "dismiss") { setEvents(current => current.map(item => item.id === event.id ? { ...item, action: undefined } : item)); return; }
    setEvents(current => current.map(item => item.id === event.id ? { ...item, action: { ...request, state: "pending", error: undefined } } : item));
    await new Promise(resolve => setTimeout(resolve, 900));
    setEvents(current => current.map(item => {
      if (item.id !== event.id || item.action?.id !== request.id || item.action.state !== "pending") return item;
      if (request.id === "fail-once" && decision !== "retry") return { ...item, action: { ...request, state: "failed", error: "Could not send response. Your reply has not changed." } };
      return request.kind === "response" ? { ...item, participation: { ...item.participation, participantId: "alex", response: request.response, respondedBy: request.actor, respondedAt: new Date().toISOString() }, action: item.action?.kind === "response" ? undefined : item.action } : { ...item, start: request.start, end: request.end, action: undefined };
    }));
  };
  return <><div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,280px),1fr))", gap: "var(--space-4)", width: "100%", minWidth: 0 }}>{events.map(event => inlineDetails ? <Card.Root key={event.id}><Card.Content><CalendarEventDetails event={event} timeZone="Asia/Jakarta" onEventResponse={respond} onEventAction={action}/></Card.Content></Card.Root> : <div key={event.id} style={{ display: "flex", flexDirection: "column", gap: "var(--space-3)", minWidth: 0 }}><CalendarEventCard event={event} timeZone="Asia/Jakarta" onSelect={() => setSelectedId(event.id)} /></div>)}</div>
    <Dialog.Root open={Boolean(selected)} onOpenChange={open => { if (!open) setSelectedId(null); }}><Dialog.Portal><Dialog.Backdrop /><Dialog.Viewport className="ui-calendar__dialog-viewport"><Dialog.Popup className="ui-calendar__dialog"><header className="ui-calendar__dialog-header"><Dialog.Title className="ui-sr-only">{selected?.title}</Dialog.Title><Dialog.Description className="ui-sr-only">Review the event and your response.</Dialog.Description><Dialog.Close render={<IconButton variant="ghost" icon={<X/>} aria-label="Close event details"/>}/></header><div className="ui-calendar__dialog-body">{selected && <CalendarEventDetails event={selected} timeZone="Asia/Jakarta" onEventResponse={respond} onEventAction={action} onSchedulingResponse={(event, decision) => { setEvents(current => decision === "dismiss" ? current.filter(item => item.id !== event.id) : current.map(item => item.id === event.id ? { ...item, proposal: undefined, creator: ai } : item)); setSelectedId(null); }} />}</div></Dialog.Popup></Dialog.Viewport></Dialog.Portal></Dialog.Root></>;
}
export function CalendarEventStatesDemo() { return <CalendarExample initialView="agenda" initialEvents={calendarParticipationEvents}/>; }
export function CalendarCombinedStateDemo() { return <EventStateCards initialEvents={calendarSemanticEvents.filter(event => event.id === "combined")} />; }
export function CalendarActionsDemo() { return <EventStateCards inlineDetails initialEvents={[
  { ...base, id: "reply", creator: mina, participation: { participantId: "alex", response: "needs-action" }, action: { id: "fail-once", actor: ai, kind: "response", response: "tentative", state: "proposed", reason: "You have a customer interview at10:15." } },
  { ...base, id: "reschedule", creator: mina, action: { id: "move-review", actor: ai, kind: "reschedule", start: "2026-10-21T11:00:00+07:00", end: "2026-10-21T11:30:00+07:00", state: "proposed", reason: "Move the review after the interview." } },
]}/>; }
