import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import "./save-filter.css";

export interface SaveFilterActionProps {
  onSave: () => void;
  pending?: boolean;
  error?: string;
}

export function SaveFilterAction({
  onSave,
  pending = false,
  error,
}: SaveFilterActionProps) {
  return (
    <div className="save-filter-action">
      <Button loading={pending} onClick={onSave}>Save filter</Button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}

export default function SaveFilterExample() {
  const attempts = useRef(0);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const [saved, setSaved] = useState(false);

  async function save() {
    setPending(true);
    setError(undefined);
    setSaved(false);
    try {
      // Local demonstration: fail once, then accept a retry.
      await new Promise(resolve => window.setTimeout(resolve, 400));
      if (attempts.current++ === 0) {
        throw new Error("Could not save the filter. Try again.");
      }
      setSaved(true);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not save the filter.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="save-filter-example">
      <SaveFilterAction
        onSave={() => { void save(); }}
        pending={pending}
        error={error}
      />
      {saved && <p role="status">Filter saved in this example.</p>}
    </div>
  );
}
