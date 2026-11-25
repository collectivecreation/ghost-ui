import { useId } from "react";
import { Info } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { IconButton } from "@/components/ui/button";
import { Popover } from "@/components/ui/popover";

export default function LabelPreview() {
  const id = useId();
  return <div style={{ display: "grid", gap: "var(--field-label-gap)", width: "min(100%, 360px)" }}>
    <Label htmlFor={id}>Assistant name</Label>
    <Input id={id} />
  </div>;
}

export function Thumbnail() {
  const id = useId();
  return <div style={{ display: "grid", gap: "var(--field-label-gap)", width: "min(100%, 280px)" }}>
    <Label htmlFor={id}>Assistant name</Label>
    <Input id={id} />
  </div>;
}

export function SubtleExample() {
  const id = useId();
  return <div style={{ display: "grid", gap: "var(--field-label-gap)", width: "min(100%, 360px)" }}>
    <Label variant="subtle" htmlFor={id}>Project name</Label>
    <Input variant="subtle" id={id} />
  </div>;
}

export function RequiredExample() {
  const id = useId();
  return <div style={{ display: "grid", gap: "var(--field-label-gap)", width: "min(100%, 360px)" }}>
    <Label htmlFor={id} required>Assistant name</Label>
    <Input id={id} required />
  </div>;
}

export function OptionalExample() {
  const id = useId();
  return <div style={{ display: "grid", gap: "var(--field-label-gap)", width: "min(100%, 360px)" }}>
    <Label htmlFor={id} optional>Assistant name</Label>
    <Input id={id} />
  </div>;
}

export function DescriptionExample() {
  const id = useId();
  const helpId = useId();
  return <div style={{ display: "grid", gap: "var(--field-label-gap)", width: "min(100%, 360px)" }}>
    <Label htmlFor={id}>Assistant name</Label>
    <Input id={id} aria-describedby={helpId} />
    <p id={helpId} style={{ margin: 0, color: "var(--muted-foreground)", fontSize: "var(--font-size-xs)", lineHeight: "20px" }}>Visible to everyone in this workspace.</p>
  </div>;
}

export function TooltipExample() {
  const id = useId();
  return <div style={{ display: "grid", gap: "var(--field-label-gap)", width: "min(100%, 360px)" }}>
    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
      <Label htmlFor={id}>Assistant name</Label>
      <Popover.Root>
        <Popover.Trigger openOnHover render={<IconButton variant="ghost" size="icon-xs" aria-label="About assistant names" icon={<Info size={14} />} />} />
        <Popover.Portal>
          <Popover.Positioner side="top" sideOffset={8}>
            <Popover.Popup aria-label="About assistant names" style={{ width: "max-content", padding: "var(--space-2) var(--space-3)" }}>
              <Popover.Arrow />
              <Popover.Description>Used in shared conversations.</Popover.Description>
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
    </div>
    <Input id={id} />
  </div>;
}

export function DisabledExample() {
  const id = useId();
  return <div style={{ display: "grid", gap: "var(--field-label-gap)", width: "min(100%, 360px)" }}>
    <Label htmlFor={id} disabled>Assistant name</Label>
    <Input id={id} disabled />
  </div>;
}

export function InvalidExample() {
  const id = useId();
  const errorId = useId();
  return <div style={{ display: "grid", gap: "var(--field-label-gap)", width: "min(100%, 360px)" }}>
    <Label htmlFor={id} invalid>Assistant name</Label>
    <Input id={id} aria-invalid="true" aria-describedby={errorId} />
    <p id={errorId} style={{ margin: 0, color: "var(--destructive)", fontSize: "var(--font-size-xs)", lineHeight: "18px" }}>Choose a name that is not in use.</p>
  </div>;
}

export function WrappingExample() {
  const id = useId();
  return <div style={{ display: "grid", gap: "var(--field-label-gap)", width: "min(100%, 280px)" }}>
    <Label htmlFor={id}>Instructions for the research assistant shared with your team</Label>
    <Input id={id} />
  </div>;
}
