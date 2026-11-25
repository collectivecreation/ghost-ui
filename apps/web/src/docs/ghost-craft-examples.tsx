import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Collapsible } from "@/components/ui/collapsible";
import { SharedBackground } from "@/components/ui/shared-background";
import { Check } from "lucide-react";
import { Structure } from "./Structure";
import { CodeBlock } from "./CodeBlock";
import "./ghost-craft-examples.css";

type Example = "hierarchy" | "corners" | "emphasis" | "continuity" | "motion" | "anatomy";

function Pair({ good, avoid }: { good: React.ReactNode; avoid: React.ReactNode }) {
  return <div className="craft-pair not-typeset"><div className="craft-case"><p className="craft-label">Before</p><div className="craft-stage">{avoid}</div></div><div className="craft-case"><p className="craft-label">After</p><div className="craft-stage">{good}</div></div></div>;
}

function Hierarchy({ heavy = false }: { heavy?: boolean }) {
  return <section className={`craft-copy${heavy ? " craft-copy--heavy" : ""}`}><h3>Project access</h3><p>Only invited people can open this project.</p><span>Updated today</span></section>;
}
function Corners({ concentric = true }: { concentric?: boolean }) {
  return <div className="craft-outer"><div className={concentric ? "craft-inner" : "craft-inner craft-inner--same"}>Private workspace</div></div>;
}
function Emphasis({ noisy = false }: { noisy?: boolean }) {
  const [saved, setSaved] = useState(false);
  return <div className="craft-actions"><Button variant="solid" onClick={() => setSaved(true)}>{saved ? "Saved" : "Save changes"}</Button><Button variant={noisy ? "solid" : "ghost"} onClick={() => setSaved(false)}>Cancel</Button></div>;
}
function Continuity({ isolated = false }: { isolated?: boolean }) {
  const [value, setValue] = useState("Overview");
  const rows = ["Overview", "Activity", "Settings"].map(label => <Button key={label} variant="ghost" className={isolated ? "craft-row craft-row--isolated" : "craft-row"} data-ui-shared-background-row="" aria-pressed={value === label} onClick={() => setValue(label)}><span>{label}</span><span aria-hidden="true" style={{ width: 16, flexShrink: 0 }}>{value === label ? <Check size={16} /> : null}</span></Button>);
  return isolated ? <div className="craft-rows craft-rows--isolated">{rows}</div> : <SharedBackground surface="secondary" inset={0} className="craft-rows">{rows}</SharedBackground>;
}
function Motion({ abrupt = false }: { abrupt?: boolean }) {
  return <Collapsible.Root className={abrupt ? "craft-disclosure craft-disclosure--abrupt" : "craft-disclosure"}><Collapsible.Trigger>Source details</Collapsible.Trigger><Collapsible.Panel>Three files changed in this revision.</Collapsible.Panel></Collapsible.Root>;
}
function Anatomy({ flat = false }: { flat?: boolean }) {
  if (!flat) return <Structure label="Dialog public structure" items={[{ id: "dialog-root", label: "Dialog.Root", code: true, children: [{ id: "dialog-trigger", label: "Dialog.Trigger", code: true }, { id: "dialog-portal", label: "Dialog.Portal", code: true, children: [{ id: "dialog-backdrop", label: "Dialog.Backdrop", code: true }, { id: "dialog-popup", label: "Dialog.Popup", code: true, children: [{ id: "dialog-title", label: "Dialog.Title", code: true }, { id: "dialog-description", label: "Dialog.Description", code: true }, { id: "dialog-content", label: "Caller content" }, { id: "dialog-close", label: "Dialog.Close", code: true }] }] }] }]} />;
  return <div className={flat ? "craft-anatomy craft-anatomy--flat" : "craft-anatomy"}><code>Dialog.Root</code><div><code>Dialog.Trigger</code><code>Dialog.Portal</code><div><code>Dialog.Popup</code><div><code>Dialog.Title</code><code>Caller content</code></div></div></div></div>;
}
export function CraftExample({ kind }: { kind: Example }) {
  switch (kind) {
    case "hierarchy": return <Pair good={<Hierarchy />} avoid={<Hierarchy heavy />} />;
    case "corners": return <Pair good={<Corners />} avoid={<Corners concentric={false} />} />;
    case "emphasis": return <Pair good={<Emphasis />} avoid={<Emphasis noisy />} />;
    case "continuity": return <Pair good={<Continuity />} avoid={<Continuity isolated />} />;
    case "motion": return <Pair good={<Motion />} avoid={<Motion abrupt />} />;
    case "anatomy": return <><Pair good={<Anatomy />} avoid={<Anatomy flat />} /><div className="website-craft-ownership not-typeset"><CodeBlock language="tsx" code={'import { Dialog } from "@/components/ui/dialog";\n\n<Dialog.Root>\n  <Dialog.Popup>\n    <Dialog.Title>Details</Dialog.Title>\n    <p>Your application content.</p>\n  </Dialog.Popup>\n</Dialog.Root>'} /><div><p>Caller content belongs to your application.</p><ul><li>Across the product → Theme tokens</li><li>Inside every Button → Button</li><li>Only this workflow → Your application</li></ul></div></div></>;
  }
}
