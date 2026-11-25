import { useEffect, useRef, useState } from "react";
import { AlertDialog } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Banner } from "@/components/ui/banner";

export function PendingConfirmationDemo() {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [deleted, setDeleted] = useState(false);
  const attempt = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const cancel = useRef<HTMLButtonElement>(null);
  useEffect(() => () => { if (timer.current !== undefined) clearTimeout(timer.current); }, []);
  function removeDraft() {
    if (pending) return;
    setPending(true); setError("");
    // A local failure makes retry available without requiring a backend.
    const fail = attempt.current++ === 0;
    timer.current = setTimeout(() => {
      setPending(false);
      if (fail) setError("Could not delete the draft. Try again.");
      else { setDeleted(true); setOpen(false); }
    }, 400);
  }
  return <>
    <AlertDialog.Root open={open} onOpenChange={next => { if (!pending) { setOpen(next); if (next) setError(""); } }}>
      <AlertDialog.Trigger disabled={deleted} render={<Button variant="outline" />}>{deleted ? "Draft deleted" : "Delete draft"}</AlertDialog.Trigger>
      <AlertDialog.Portal><AlertDialog.Backdrop /><AlertDialog.Viewport><AlertDialog.Popup initialFocus={cancel}>
        <AlertDialog.Header><AlertDialog.Title>Delete this draft?</AlertDialog.Title>
        <AlertDialog.Description>This removes the generated draft.</AlertDialog.Description></AlertDialog.Header>
        {error && <AlertDialog.Core><Banner tone="warning" role="alert" width="fill">{error}</Banner></AlertDialog.Core>}
        <AlertDialog.Footer>
          <AlertDialog.Close render={<Button ref={cancel} variant="outline" disabled={pending} />}>Cancel</AlertDialog.Close>
          <Button variant="destructive" loading={pending} onClick={removeDraft}>Delete draft</Button>
        </AlertDialog.Footer>
      </AlertDialog.Popup></AlertDialog.Viewport></AlertDialog.Portal>
    </AlertDialog.Root>
    {deleted && <p role="status">Draft deleted.</p>}
  </>;
}
