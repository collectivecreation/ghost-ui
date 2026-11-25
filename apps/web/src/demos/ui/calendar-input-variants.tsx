import * as React from "react";
import { DateInput } from "@/components/ui/date-input";
import { TimeInput } from "@/components/ui/time-input";
import { DayOfMonthPicker } from "@/components/ui/date-picker";
import { Select } from "@/components/ui/select";
import { Avatar } from "@/components/ui/avatar";
import { TagInput } from "@/components/ui/tag-input";
import { Toggle } from "@/components/ui/toggle";
import { UserRound, UserRoundMinus } from "lucide-react";

const participantOptions = [{ id: "mina", label: "Mina Patel" }, { id: "alex", label: "Alex Rivera" }, { id: "jo", label: "Jo Kim" }];

export function ParticipantTagInputDemo() {
  const [participants, setParticipants] = React.useState<Array<{id:string;label:string;optional?:boolean}>>([{ ...participantOptions[0] }, { ...participantOptions[1], optional: true }]);
  return <TagInput placeholder="Search people" aria-label="Participants" layout="vertical" surfaceVariant="subtle" suggestions={participantOptions.map(person => person.id)} value={participants.map(person => person.id)} getValueLabel={id => participantOptions.find(person => person.id === id)?.label ?? id} renderLeading={id => <Avatar name={participantOptions.find(person => person.id === id)?.label ?? id} seed={id} kind="human" size="sm" aria-hidden="true" />} validateValue={id => participantOptions.some(person => person.id === id)} onValueChange={ids => setParticipants(ids.flatMap(id => { const current = participants.find(person => person.id === id); const known = participantOptions.find(person => person.id === id); return current ? [current] : known ? [known] : []; }))} renderActions={id => { const person = participants.find(item => item.id === id); return person && <Toggle type="button" size="xs" icon={<UserRound />} pressedIcon={<UserRoundMinus />} aria-label={`Optional attendee: ${person.label}`} pressed={person.optional ?? false} pressedAppearance="background" onPressedChange={optional => setParticipants(current => current.map(item => item.id === id ? { ...item, optional } : item))} />; }} />;
}

export function SubtleDateInputDemo() {
  const [value,setValue]=React.useState<string|null>("2026-11-17");
  return <DateInput label="Starts" variant="subtle" value={value} onValueChange={next=>setValue(typeof next==="string"?next:null)}/>;
}
export function SubtleTimeInputDemo() {
  const [value,setValue]=React.useState<string|null>("09:00");
  return <TimeInput label="Start time" variant="subtle" value={value} onValueChange={setValue}/>;
}
export function MonthDaysDemo() {
  const [days,setDays]=React.useState([1,15,31]);
  return <DayOfMonthPicker variant="subtle" value={days} onValueChange={setDays}/>;
}
export function SubtleSelectDemo() {
  const items=[{value:"never",label:"Never"},{value:"daily",label:"Daily"},{value:"weekly",label:"Weekly"}];
  return <Select.Root items={items} defaultValue="never"><Select.Trigger variant="subtle" aria-label="Repeat"><Select.Value/><Select.Icon/></Select.Trigger><Select.Portal><Select.Positioner><Select.Popup>{items.map(item=><Select.Item key={item.value} value={item.value}><Select.ItemText>{item.label}</Select.ItemText><Select.ItemIndicator/></Select.Item>)}</Select.Popup></Select.Positioner></Select.Portal></Select.Root>;
}
