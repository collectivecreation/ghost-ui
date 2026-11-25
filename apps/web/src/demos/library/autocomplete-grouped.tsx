import { Field } from "@/components/ui/field";
import * as React from "react";
import { Autocomplete } from "@/components/ui/autocomplete";
import { Separator } from "@/components/ui/separator";
import { DemoFrame, GROUPS } from "./autocomplete-shared";

export default function GroupedDemo() {
  const inputId = React.useId();
  return <DemoFrame><Field.Label htmlFor={inputId}>Search pantry</Field.Label><Autocomplete.Root items={GROUPS} openOnInputClick>
    <Autocomplete.Input id={inputId} placeholder="Search by ingredient…" /><Autocomplete.Portal><Autocomplete.Positioner><Autocomplete.Popup aria-label="Grouped pantry options"><Autocomplete.List>{(group: (typeof GROUPS)[number], index: number) => <Autocomplete.Group key={group.value} items={group.items}>{index > 0 && <Autocomplete.Separator render={<Separator />} />}<Autocomplete.GroupLabel>{group.value}</Autocomplete.GroupLabel><Autocomplete.Collection>{(item: string) => <Autocomplete.Item key={item} value={item}>{item}</Autocomplete.Item>}</Autocomplete.Collection></Autocomplete.Group>}</Autocomplete.List><Autocomplete.Empty>No ingredients match that search.</Autocomplete.Empty></Autocomplete.Popup></Autocomplete.Positioner></Autocomplete.Portal>
  </Autocomplete.Root></DemoFrame>;
}
