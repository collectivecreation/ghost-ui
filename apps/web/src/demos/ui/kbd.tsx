import type { CSSProperties } from "react";
import { Kbd, KbdGroup, type KbdKey } from "@/components/ui/kbd";

type Example = "keys" | "text" | "groups" | "long" | "surface" | "small" | "subtle" | "plain" | "symbols";
const symbols: KbdKey[] = ["Enter", "Shift", "Command", "Option", "Control", "Tab", "Backspace", "Escape", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];

export default function KbdDemo({ example = "groups" }: { example?: Example }) {
  if (example === "keys") return <KbdGroup aria-label="Enter and Escape keys"><Kbd keyName="Enter" /><Kbd keyName="Escape" /></KbdGroup>;
  if (example === "symbols") return <KbdGroup aria-label="Common keyboard keys">{symbols.map(keyName => <Kbd key={keyName} keyName={keyName} />)}</KbdGroup>;
  if (example === "surface") return <div style={{ display: "flex", alignItems: "center", gap: "var(--space-2)", padding: "var(--space-4)", borderRadius: "var(--radius-lg)", background: "var(--secondary)", "--ui-kbd-background": "light-dark(var(--palette-200), var(--palette-900))" } as CSSProperties}><Kbd keyName="Enter" /><Kbd keyName="Escape" /></div>;
  if (example === "text") return <div style={{ display: "flex", alignItems: "center", gap: "var(--space-2)" }}>Search<KbdGroup aria-label="Command K"><Kbd keyName="Command" /><Kbd>K</Kbd></KbdGroup></div>;
  if (example === "long") return <KbdGroup aria-label="Control Page Down"><Kbd>Ctrl</Kbd><Kbd>Page Down</Kbd><Kbd>+</Kbd></KbdGroup>;
  if (example === "small") return <KbdGroup aria-label="Compact keys"><Kbd size="sm" keyName="Enter" /><Kbd size="sm">:smile:</Kbd></KbdGroup>;
  if (example === "subtle" || example === "plain") return <KbdGroup aria-label="Command K"><Kbd variant={example} keyName="Command" /><Kbd variant={example}>K</Kbd></KbdGroup>;
  return <KbdGroup aria-label="Command K"><Kbd keyName="Command" /><Kbd>K</Kbd></KbdGroup>;
}
export { KbdDemo };
