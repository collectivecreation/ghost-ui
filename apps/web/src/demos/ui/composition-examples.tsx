import { Fragment, useId, useState } from "react";
import { Check, Plus } from "lucide-react";
import { Button, IconButton, buttonVariants } from "@/components/ui/button";
import { ButtonGroup, ButtonGroupSeparator } from "@/components/ui/button-group";
import { TimeInput } from "@/components/ui/time-input";
import { TimePicker } from "@/components/ui/time-picker";

export function ButtonVariantsExample() {
  const appearances = ["solid", "subtle", "ghost", "outline", "text", "destructive"] as const;
  return <div style={{ display: "grid", gridTemplateColumns: "112px 32px", alignItems: "center", gap: 12 }}>
    {appearances.map(variant => <Fragment key={variant}>
      <Button variant={variant}>{variant[0].toUpperCase() + variant.slice(1)}</Button>
      <IconButton variant={variant} aria-label={`${variant}: add member`} icon={<Plus />} />
    </Fragment>)}
  </div>;
}

export function ButtonSizesExample() {
  return <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
    {(["xs", "sm", "base", "lg", "touch"] as const).map(size => <Button key={size} size={size}>{size}</Button>)}
  </div>;
}

export function ButtonContentExample() {
  return <div style={{ display: "grid", justifyItems: "center", gap: 12 }}>
    <Button leadingIcon={<Plus />}>Leading</Button>
    <Button trailingIcon={<Check />}>Trailing</Button>
    <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
      <IconButton aria-label="Add member" icon={<Plus />} />
      <span>Icon-only</span>
    </span>
    <Button leadingIcon={<Plus />} trailingIcon={<Check />}>Leading and trailing</Button>
  </div>;
}

export function ButtonStatesExample() {
  return <div style={{ display: "grid", gridTemplateColumns: "repeat(2, auto)", alignItems: "center", gap: 12 }}>
    <Button loading>Saving</Button>
    <Button disabled>Unavailable</Button>
    <Button variant="destructive" loading>Deleting</Button>
    <Button variant="destructive" disabled>Delete</Button>
  </div>;
}

export function ButtonLinkExample() {
  return <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
    <a href="#variants" className={buttonVariants({ variant: "subtle" })}>Open settings</a>
  </div>;
}

export function ButtonGroupOrientationExample() {
  return <div style={{ display: "grid", gap: "var(--space-6)" }}>
    <div style={{ display: "flex", gap: "var(--space-6)", alignItems: "start", flexWrap: "wrap" }}>
      <ButtonGroup aria-label="Document actions"><Button variant="outline">Duplicate</Button><Button variant="outline">Archive</Button></ButtonGroup>
      <ButtonGroup aria-label="Stacked document actions" orientation="vertical"><Button variant="outline">Duplicate</Button><Button variant="outline">Archive</Button></ButtonGroup>
    </div>
    <div style={{ display: "flex", gap: "var(--space-6)", alignItems: "start", flexWrap: "wrap" }}>
      <ButtonGroup aria-label="Message actions"><Button variant="subtle">Reply</Button><ButtonGroupSeparator /><Button variant="subtle">Forward</Button></ButtonGroup>
      <ButtonGroup aria-label="Stacked message actions" orientation="vertical"><Button variant="subtle">Reply</Button><ButtonGroupSeparator /><Button variant="subtle">Forward</Button></ButtonGroup>
    </div>
  </div>;
}

export function TimeInputControlledExample() {
  const [value, setValue] = useState<string | null>("09:30");
  const [open, setOpen] = useState(false);
  return <TimeInput label="Start time" name="start-time" value={value} onValueChange={setValue} open={open} onOpenChange={setOpen} minuteStep={5} />;
}

export function TimeInputStatesExample() {
  const reviewErrorId = useId();
  return <div style={{ display: "grid", gap: 12, width: "min(100%, 320px)" }}>
    <TimeInput label="Required time" required />
    <div style={{ display: "grid", gap: 4 }}>
      <TimeInput label="Review time" value="14:00" invalid inputProps={{ "aria-describedby": reviewErrorId }} />
      <p id={reviewErrorId} role="alert" style={{ margin: 0, color: "var(--destructive)", fontSize: "var(--font-size-caption)" }}>This review time is already reserved.</p>
    </div>
    <TimeInput label="Saved time" value="14:00" readOnly />
    <TimeInput label="Unavailable time" value="14:00" disabled />
  </div>;
}

export function TimePickerStatesExample() {
  const [value, setValue] = useState<string | null>(null);
  return <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16, maxWidth: 520 }}>
    <div><TimePicker value={value} onValueChange={setValue} minuteStep={15} /></div>
    <div><p style={{ marginTop: 0 }}>Invalid minute step</p><TimePicker minuteStep={7} /></div>
  </div>;
}

export function TimePickerControlledExample() {
  const [value, setValue] = useState<string | null>("09:00");
  return <TimePicker value={value} onValueChange={setValue} minuteStep={5} />;
}

export function TimePickerReadOnlyDisabledExample() {
  return <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16, maxWidth: 520 }}>
    <div><p style={{ marginTop: 0 }}>Read only</p><TimePicker value="09:30" readOnly /></div>
    <div><p style={{ marginTop: 0 }}>Disabled</p><TimePicker value="14:00" disabled /></div>
  </div>;
}
