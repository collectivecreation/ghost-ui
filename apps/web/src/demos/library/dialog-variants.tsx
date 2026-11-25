import * as React from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { Banner } from "@/components/ui/banner";
import "./dialog-demo.css";

function Notice({ title, description }: { title: string; description: string }) {
  return <Dialog.Portal>
    <Dialog.Backdrop />
    <Dialog.Popup>
      <Dialog.Header><Dialog.Title>{title}</Dialog.Title>
      <Dialog.Description>{description}</Dialog.Description></Dialog.Header>
      <Dialog.Footer><Dialog.Close render={<Button variant="solid" />}>Close</Dialog.Close></Dialog.Footer>
    </Dialog.Popup>
  </Dialog.Portal>;
}

export function FullWidthActionsDemo() {
  return <Dialog.Root>
    <Dialog.Trigger render={<Button variant="outline" />}>Share summary</Dialog.Trigger>
    <Dialog.Portal><Dialog.Backdrop /><Dialog.Popup>
      <Dialog.Header>
        <Dialog.Title>Share summary</Dialog.Title>
        <Dialog.Description>Send this summary to your project team.</Dialog.Description>
      </Dialog.Header>
      <Dialog.Footer style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)" }}>
        <Dialog.Close render={<Button variant="solid" />}>Share</Dialog.Close>
        <Dialog.Close render={<Button variant="outline" />}>Cancel</Dialog.Close>
      </Dialog.Footer>
    </Dialog.Popup></Dialog.Portal>
  </Dialog.Root>;
}

export function StateDemo() {
  const [open, setOpen] = React.useState(false);
  const [title, setTitle] = React.useState("Release brief");
  const [draft, setDraft] = React.useState(title);
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState("");
  const [saved, setSaved] = React.useState(false);
  const attempt = React.useRef(0);
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  React.useEffect(() => () => { if (timer.current !== undefined) clearTimeout(timer.current); }, []);
  function save(event: React.FormEvent) {
    event.preventDefault();
    if (pending) return;
    setPending(true); setError("");
    const fail = attempt.current++ === 0;
    // Local failure demonstrates retaining the draft before a successful retry.
    timer.current = setTimeout(() => {
      setPending(false);
      if (fail) setError("Could not save the title. Try again.");
      else { setTitle(draft); setSaved(true); setOpen(false); }
    }, 400);
  }
  return <div className="ui-stack">
    <Dialog.Root open={open} onOpenChange={next => { if (!pending) { setOpen(next); if (next) { setDraft(title); setError(""); } } }}>
      <Dialog.Trigger render={<Button variant="outline" />}>Edit title</Dialog.Trigger>
      <Dialog.Portal><Dialog.Backdrop /><Dialog.Popup render={<form onSubmit={save} />}>
        <Dialog.Header><Dialog.Title>Edit project title</Dialog.Title></Dialog.Header>
        <Dialog.Core>
          <Field.Root disabled={pending}><Field.Label>Project title</Field.Label><Input required value={draft} onValueChange={setDraft} /></Field.Root>
          {error && <Banner tone="warning" role="alert" width="fill">{error}</Banner>}
        </Dialog.Core>
        <Dialog.Footer><Dialog.Close render={<Button disabled={pending} />}>Cancel</Dialog.Close><Button type="submit" variant="solid" loading={pending}>Save title</Button></Dialog.Footer>
      </Dialog.Popup></Dialog.Portal>
    </Dialog.Root>
    {saved && <p role="status">Saved title: {title}.</p>}
  </div>;
}

export function MenuDemo() {
  const [open, setOpen] = React.useState(false);
  const [name, setName] = React.useState("Weekend mix");
  const [draft, setDraft] = React.useState(name);
  return <div className="ui-stack ui-dialog-trigger-row">
    <DropdownMenu.Root>
      <DropdownMenu.Trigger render={<Button variant="outline" />}>Playlist</DropdownMenu.Trigger>
      <DropdownMenu.Portal><DropdownMenu.Positioner sideOffset={8}><DropdownMenu.Popup aria-label="Playlist actions">
        <DropdownMenu.Item onClick={() => { setDraft(name); setOpen(true); }}>Rename playlist</DropdownMenu.Item>
      </DropdownMenu.Popup></DropdownMenu.Positioner></DropdownMenu.Portal>
    </DropdownMenu.Root>
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal><Dialog.Backdrop /><Dialog.Popup>
        <Dialog.Header><Dialog.Title>Rename playlist</Dialog.Title>
        <Dialog.Description>Choose a name that makes this playlist easy to find.</Dialog.Description></Dialog.Header>
        <Dialog.Core><Field.Root><Field.Label>Playlist name</Field.Label><Input value={draft} onChange={(event) => setDraft(event.target.value)} /></Field.Root></Dialog.Core>
        <Dialog.Footer>
          <Dialog.Close render={<Button variant="outline" />}>Cancel</Dialog.Close>
          <Button variant="solid" disabled={!draft.trim()} onClick={() => { setName(draft.trim()); setOpen(false); }}>Save</Button>
        </Dialog.Footer>
      </Dialog.Popup></Dialog.Portal>
    </Dialog.Root>
    <span role="status" className="ui-caption">{name}</span>
  </div>;
}

export function NestedDemo() {
  return <Dialog.Root>
    <Dialog.Trigger render={<Button variant="outline" />}>View notifications</Dialog.Trigger>
    <Dialog.Portal><Dialog.Backdrop /><Dialog.Popup>
      <Dialog.Header><Dialog.Title>Notifications</Dialog.Title>
      <Dialog.Description>You are all caught up. Good job!</Dialog.Description></Dialog.Header>
      <Dialog.Footer>
        <Dialog.Close render={<Button variant="outline" />}>Close</Dialog.Close>
        <Dialog.Root>
          <Dialog.Trigger render={<Button variant="solid" />}>Notification settings</Dialog.Trigger>
          <Notice title="Notification settings" description="Choose which updates you want to receive." />
        </Dialog.Root>
      </Dialog.Footer>
    </Dialog.Popup></Dialog.Portal>
  </Dialog.Root>;
}

export function CloseConfirmationDemo() {
  const [open, setOpen] = React.useState(false);
  const [confirm, setConfirm] = React.useState(false);
  const [draft, setDraft] = React.useState("");
  function requestClose(next: boolean) {
    if (!next && draft.trim()) setConfirm(true);
    else setOpen(next);
  }
  return <Dialog.Root open={open} onOpenChange={requestClose}>
    <Dialog.Trigger render={<Button variant="outline" />}>Write a note</Dialog.Trigger>
    <Dialog.Portal><Dialog.Backdrop /><Dialog.Popup>
      <Dialog.Header><Dialog.Title>New note</Dialog.Title>
      <Dialog.Description>Save your note before closing.</Dialog.Description></Dialog.Header>
      <Dialog.Core><Field.Root><Field.Label>Note</Field.Label><Input value={draft} onChange={(event) => setDraft(event.target.value)} /></Field.Root></Dialog.Core>
      <Dialog.Footer>
        <Dialog.Close render={<Button variant="outline" />}>Cancel</Dialog.Close>
        <Button variant="solid" onClick={() => { setDraft(""); setOpen(false); }}>Save note</Button>
      </Dialog.Footer>
      <Dialog.Root open={confirm} onOpenChange={setConfirm}>
        <Dialog.Portal><Dialog.Backdrop /><Dialog.Popup>
          <Dialog.Header><Dialog.Title>Discard note?</Dialog.Title>
          <Dialog.Description>Your draft will be lost.</Dialog.Description></Dialog.Header>
          <Dialog.Footer>
            <Dialog.Close render={<Button variant="outline" />}>Keep editing</Dialog.Close>
            <Button variant="solid" onClick={() => { setConfirm(false); setDraft(""); setOpen(false); }}>Discard note</Button>
          </Dialog.Footer>
        </Dialog.Popup></Dialog.Portal>
      </Dialog.Root>
    </Dialog.Popup></Dialog.Portal>
  </Dialog.Root>;
}

export function FocusDemo() {
  const input = React.useRef<HTMLInputElement>(null);
  const final = React.useRef<HTMLButtonElement>(null);
  return <div className="ui-stack">
    <Button ref={final} variant="outline">Final focus</Button>
    <Dialog.Root>
      <Dialog.Trigger render={<Button variant="outline" />}>Open feedback</Dialog.Trigger>
      <Dialog.Portal><Dialog.Backdrop /><Dialog.Popup initialFocus={input} finalFocus={final}>
        <Dialog.Header><Dialog.Title>Feedback</Dialog.Title>
        <Dialog.Description>Tell us what we could improve.</Dialog.Description></Dialog.Header>
        <Dialog.Core><Field.Root><Field.Label>Feedback</Field.Label><Input ref={input} /></Field.Root></Dialog.Core>
        <Dialog.Footer><Dialog.Close render={<Button variant="solid" />}>Done</Dialog.Close></Dialog.Footer>
      </Dialog.Popup></Dialog.Portal>
    </Dialog.Root>
  </div>;
}

const detached = Dialog.createHandle();
export function DetachedDemo() {
  return <>
    <Dialog.Trigger handle={detached} render={<Button variant="outline" />}>View notifications</Dialog.Trigger>
    <Dialog.Root handle={detached}>
      <Notice title="Notifications" description="You are all caught up. Good job!" />
    </Dialog.Root>
  </>;
}

const multiple = Dialog.createHandle<{ source: string }>();
export function MultipleTriggersDemo() {
  return <div className="ui-stack">
    <div className="ui-actions ui-dialog-trigger-row">
      <Dialog.Trigger handle={multiple} payload={{ source: "header" }} render={<Button variant="outline" />}>Open from header</Dialog.Trigger>
      <Dialog.Trigger handle={multiple} payload={{ source: "footer" }} render={<Button variant="outline" />}>Open from footer</Dialog.Trigger>
    </div>
    <Dialog.Root handle={multiple}>{({ payload }) =>
      <Notice title="Notifications" description={`Opened from the ${payload?.source ?? "page"}.`} />
    }</Dialog.Root>
  </div>;
}

const DETAILS = [
  "Review release notes", "Check product screenshots", "Confirm pricing", "Verify sign-in", "Check password reset",
  "Review empty states", "Check error messages", "Confirm form labels", "Test keyboard navigation", "Review focus order",
  "Test narrow layouts", "Check dark theme", "Check reduced motion", "Review loading states", "Test long names",
  "Check disabled actions", "Verify email links", "Review help text", "Check time zones", "Verify date formats",
  "Review analytics events", "Check saved drafts", "Confirm support links", "Approve final copy", "Publish release notes",
  "Verify search results", "Check menu actions", "Review table sorting", "Test file uploads", "Check download links",
  "Verify invitation flow", "Review account settings", "Check notification copy", "Test offline recovery", "Review mobile touch targets",
  "Check color contrast", "Verify screen reader names", "Review privacy links", "Confirm billing emails", "Mark release ready",
];

export function OutsideScrollDemo() {
  const popup = React.useRef<HTMLDivElement>(null);
  return <Dialog.Root>
    <Dialog.Trigger render={<Button variant="outline" />}>Open long dialog</Dialog.Trigger>
    <Dialog.Portal><Dialog.Backdrop /><Dialog.Viewport>
      <Dialog.Popup ref={popup} initialFocus={popup}>
        <Dialog.Header><Dialog.Title>Project checklist</Dialog.Title>
        <Dialog.Description>Review these items before release.</Dialog.Description></Dialog.Header>
        <Dialog.Core><ul>{DETAILS.map((detail) => <li key={detail}>{detail}</li>)}</ul></Dialog.Core>
        <Dialog.Footer><Dialog.Close render={<Button variant="solid" />}>Done</Dialog.Close></Dialog.Footer>
      </Dialog.Popup>
    </Dialog.Viewport></Dialog.Portal>
  </Dialog.Root>;
}

export function InsideScrollDemo() {
  return <Dialog.Root>
    <Dialog.Trigger render={<Button variant="outline" />}>Open checklist</Dialog.Trigger>
    <Dialog.Portal><Dialog.Backdrop /><Dialog.Popup className="ui-dialog--inside-scroll">
      <Dialog.Header><Dialog.Title>Project checklist</Dialog.Title>
      <Dialog.Description>Scroll inside the dialog to review every item.</Dialog.Description></Dialog.Header>
      <Dialog.Core><ul>{DETAILS.map((detail) => <li key={detail}>{detail}</li>)}</ul></Dialog.Core>
      <Dialog.Footer><Dialog.Close render={<Button variant="solid" />}>Done</Dialog.Close></Dialog.Footer>
    </Dialog.Popup></Dialog.Portal>
  </Dialog.Root>;
}

export function UncontainedDemo() {
  return <Dialog.Root>
    <Dialog.Trigger render={<Button variant="outline" />}>Open dialog with outside action</Dialog.Trigger>
    <Dialog.Portal><Dialog.Backdrop /><Dialog.Popup className="ui-dialog--uncontained">
      <Dialog.Close className="ui-dialog-outside-action" render={<Button variant="outline" />}>Close</Dialog.Close>
      <div className="ui-dialog-card">
        <Dialog.Header><Dialog.Title>Notifications</Dialog.Title>
        <Dialog.Description>You are all caught up. Good job!</Dialog.Description></Dialog.Header>
      </div>
    </Dialog.Popup></Dialog.Portal>
  </Dialog.Root>;
}
