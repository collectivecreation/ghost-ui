import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function Thumbnail() {
  return <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "100%" }}><Demo /></div>;
}

export default function Demo() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("Release brief");
  const [draft, setDraft] = useState(name);
  return <div style={{ display: "grid", gap: 8, justifyItems: "center", textAlign: "center" }}>
    <Dialog.Root open={open} onOpenChange={next => { setOpen(next); if (next) setDraft(name); }}>
      <Dialog.Trigger render={<Button variant="outline" />}>Rename project</Dialog.Trigger>
      <Dialog.Portal><Dialog.Backdrop /><Dialog.Popup render={<form onSubmit={event => { event.preventDefault(); setName(draft); setOpen(false); }} />}>
        <Dialog.Header><Dialog.Title>Rename project</Dialog.Title></Dialog.Header>
        <Dialog.Core><Field.Root><Field.Label>Project name</Field.Label><Input required value={draft} onValueChange={setDraft} /></Field.Root></Dialog.Core>
        <Dialog.Footer><Dialog.Close render={<Button />}>Cancel</Dialog.Close><Button type="submit" variant="solid">Save name</Button></Dialog.Footer>
      </Dialog.Popup></Dialog.Portal>
    </Dialog.Root>
    <span role="status" className="ui-hint">{name}</span>
  </div>;
}

export { Demo as MobileResponsivenessDemo };
