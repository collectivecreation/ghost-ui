import { useState } from "react";
import { Check } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Collapsible } from "@/components/ui/collapsible";

const RECOVERY_KEYS = ["demo-violet-orbit", "demo-silver-maple", "demo-copper-field"];

function Keys() {
  return (
    <div style={{ display: "grid", gap: "var(--space-1)" }}>
      {RECOVERY_KEYS.map((key) => <code key={key}>{key}</code>)}
    </div>
  );
}

export default function Demo({ hoverBackground = true }: { hoverBackground?: boolean } = {}) {
  return (
    <Collapsible.Root hoverBackground={hoverBackground}>
      <Collapsible.Trigger>Recovery keys</Collapsible.Trigger>
      <Collapsible.Panel><Keys /></Collapsible.Panel>
    </Collapsible.Root>
  );
}

export function ControlledDemo() {
  const [open, setOpen] = useState(false);
  return <section aria-label="Controlled recovery keys">
    <Collapsible.Root open={open} onOpenChange={setOpen}>
      <Collapsible.Trigger>Recovery keys</Collapsible.Trigger>
      <Collapsible.Panel><Keys /></Collapsible.Panel>
    </Collapsible.Root>
  </section>;
}

export function InlineDemo() {
  return (
    <Collapsible.Root variant="inline">
      <Collapsible.Trigger>Recovery keys</Collapsible.Trigger>
      <Collapsible.Panel><Keys /></Collapsible.Panel>
    </Collapsible.Root>
  );
}

export function HeadingDemo() {
  return <section aria-labelledby="context-heading">
    <h2 id="context-heading" style={{fontSize:24, fontWeight:400, margin:'0 0 16px'}}>Project context</h2>
    <Collapsible.Root variant="plain">
      <h3 style={{fontSize:20, fontWeight:400, margin:0}}><Collapsible.Trigger className="ui-disclosure" style={{display:'inline-flex', alignItems:'center', gap:8, font:'inherit'}} indicator={<Collapsible.Indicator />}>Supporting sources</Collapsible.Trigger></h3>
      <p style={{color:'var(--muted-foreground)', margin:'8px 0 16px'}}>Optional references to help the team explore the project.</p>
      <Collapsible.Panel><ul style={{margin:0, paddingInlineStart:20}}><li>Research notes</li><li>Product decisions</li><li>Technical references</li></ul></Collapsible.Panel>
    </Collapsible.Root>
  </section>;
}

export function LongTitleDemo() {
  return (
    <div style={{ width: "100%", maxWidth: 320 }}>
      <Collapsible.Root>
        <Collapsible.Trigger>Review recovery keys before updating the security settings for this workspace</Collapsible.Trigger>
        <Collapsible.Panel><Keys /></Collapsible.Panel>
      </Collapsible.Root>
    </div>
  );
}

export function InlineLongTitleDemo() {
  return (
    <div style={{ width: "100%", maxWidth: 320 }}>
      <Collapsible.Root variant="inline">
        <Collapsible.Trigger>Review recovery keys before updating the security settings for this workspace</Collapsible.Trigger>
        <Collapsible.Panel><Keys /></Collapsible.Panel>
      </Collapsible.Root>
    </div>
  );
}

export function DisabledDemo() {
  return (
    <Collapsible.Root disabled>
      <Collapsible.Trigger>Recovery keys unavailable</Collapsible.Trigger>
      <Collapsible.Panel><Keys /></Collapsible.Panel>
    </Collapsible.Root>
  );
}

export function NestedContentDemo() {
  const [saved, setSaved] = useState(false);
  return (
    <Collapsible.Root>
      <Collapsible.Trigger>Recovery keys</Collapsible.Trigger>
      <Collapsible.Panel>
        <Keys />
        <label style={{ display: "flex", alignItems: "center", gap: "var(--space-2)", marginTop: "var(--space-2)" }}>
          <Checkbox.Root checked={saved} onCheckedChange={(value) => setSaved(value === true)}>
            <Checkbox.Indicator><Check size={14} aria-hidden="true" /></Checkbox.Indicator>
          </Checkbox.Root>
          I saved these keys
        </label>
      </Collapsible.Panel>
    </Collapsible.Root>
  );
}
