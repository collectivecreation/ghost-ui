import { useEffect, useRef, useState } from "react";
import { Sun, Moon } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";

export default function Demo() {
  const [webSearch, setWebSearch] = useState(true);
  const [citations, setCitations] = useState(true);
  const [dark, setDark] = useState(false);
  return <div style={{ display: "grid", gap: "var(--space-3)", width: "min(360px, 100%)" }}>
    <Switch.Row style={{ width: "100%", justifyContent: "space-between" }}>Web search<Switch.Root checked={webSearch} onCheckedChange={setWebSearch}><Switch.Thumb /></Switch.Root></Switch.Row>
    <Switch.Row style={{ width: "100%", justifyContent: "space-between" }}>Show citations<Switch.Root checked={citations} onCheckedChange={setCitations} data-icon="check-x"><Switch.Thumb /></Switch.Root></Switch.Row>
    <Switch.Row style={{ width: "100%", justifyContent: "space-between" }}>Dark appearance<Switch.Root checked={dark} onCheckedChange={setDark}><Switch.Thumb /></Switch.Root></Switch.Row>
  </div>;
}

export function AppearanceSwitchDemo() {
  const [dark, setDark] = useState(false);
  return <span style={{ display: "inline-flex", alignItems: "center", gap: "var(--space-3)", color: "var(--muted-foreground)" }}>
    <Sun aria-hidden="true" size={20} strokeWidth={1.5} style={{ color: dark ? "color-mix(in srgb, var(--muted-foreground) 50%, var(--background))" : "var(--muted-foreground)" }} />
    <Switch.Root aria-label="Dark appearance" checked={dark} onCheckedChange={setDark}><Switch.Thumb /></Switch.Root>
    <Moon aria-hidden="true" size={20} strokeWidth={1.5} style={{ color: dark ? "var(--muted-foreground)" : "color-mix(in srgb, var(--muted-foreground) 50%, var(--background))" }} />
  </span>;
}

export function VariantComparisonDemo() {
  const [primary, setPrimary] = useState(true);
  const [secondary, setSecondary] = useState(true);
  return <div style={{ display: "grid", gap: 12 }}>
    <Switch.Row style={{ width: "100%", justifyContent: "space-between" }}>
      Web search<Switch.Root checked={primary} data-variant="solid" onCheckedChange={setPrimary}><Switch.Thumb /></Switch.Root>
    </Switch.Row>
    <Switch.Row style={{ width: "100%", justifyContent: "space-between" }}>
      Conversation context<Switch.Root checked={secondary} data-variant="subtle" onCheckedChange={setSecondary}><Switch.Thumb /></Switch.Root>
    </Switch.Row>
  </div>;
}

export function ControlledPendingFailureDemo() {
  const [checked, setChecked] = useState(false);
  const [pending, setPending] = useState(false);
  const [failedOnce, setFailedOnce] = useState(false);
  const [error, setError] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => { if (timer.current !== undefined) clearTimeout(timer.current); }, []);
  const save = (next: boolean) => {
    setPending(true);
    setError(false);
    timer.current = setTimeout(() => {
      setPending(false);
      if (!failedOnce) {
        setFailedOnce(true);
        setError(true);
      } else {
        setChecked(next);
      }
    }, 500);
  };
  return <section aria-busy={pending} style={{ display: "grid", gap: 8, width: "min(100%, 300px)" }}>
    <Switch.Row style={{ width: "100%", justifyContent: "space-between" }}>
      Share usage data<Switch.Root checked={checked} disabled={pending} onCheckedChange={save}><Switch.Thumb /></Switch.Root>
    </Switch.Row>
    <span role={error ? "alert" : "status"}>{pending ? "Saving setting…" : error ? "Could not save this setting." : ""}</span>
    {error && <Button size="sm" variant="subtle" onClick={() => save(!checked)}>Try again</Button>}
  </section>;
}

export function Thumbnail() {
  return <div style={{ display: "grid", gap: "var(--space-3)", width: "min(300px, 100%)" }}>
    <Switch.Row style={{ width: "100%", justifyContent: "space-between" }}>Web search<Switch.Root defaultChecked><Switch.Thumb /></Switch.Root></Switch.Row>
    <Switch.Row style={{ width: "100%", justifyContent: "space-between" }}>Show citations<Switch.Root defaultChecked data-icon="check-x"><Switch.Thumb /></Switch.Root></Switch.Row>
  </div>;
}
