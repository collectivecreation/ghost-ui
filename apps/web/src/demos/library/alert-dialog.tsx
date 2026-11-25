import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { AlertDialog } from "@/components/ui/alert-dialog";

export default function Demo() {
  const [discarded, setDiscarded] = useState(false);
  const cancelRef = useRef<HTMLButtonElement>(null);

  return (
    <div style={{ display: "grid", gap: 12, minWidth: 0, maxWidth: "100%" }}>
      <div>
        <AlertDialog.Root>
          <AlertDialog.Trigger
            disabled={discarded}
            render={
              <Button variant="outline">
                {discarded ? "Draft discarded" : "Discard draft"}
              </Button>
            }
          />
          <AlertDialog.Portal>
            <AlertDialog.Backdrop />
            <AlertDialog.Popup initialFocus={cancelRef}>
              <AlertDialog.Header><AlertDialog.Title>
                Discard draft?
              </AlertDialog.Title>
              <AlertDialog.Description>
                Your changes will be lost. This action cannot be undone.
              </AlertDialog.Description></AlertDialog.Header>
              <AlertDialog.Footer>
                <AlertDialog.Close render={<Button ref={cancelRef} variant="outline">Cancel</Button>} />
                <AlertDialog.Close
                  render={
                    <Button
                      variant="destructive"
                      onClick={() => setDiscarded(true)}
                    >
                      Discard
                    </Button>
                  }
                />
              </AlertDialog.Footer>
            </AlertDialog.Popup>
          </AlertDialog.Portal>
        </AlertDialog.Root>
      </div>
      {discarded && (
        <p role="status" style={{ margin: 0 }}>
          Draft discarded.
        </p>
      )}
    </div>
  );
}

export { Demo as MobileResponsivenessDemo };
