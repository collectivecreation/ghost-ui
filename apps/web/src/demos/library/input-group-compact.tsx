import * as React from "react";
import { Search, X } from "lucide-react";
import { InputGroup } from "@/components/ui/input-group";
import { IconButton } from "@/components/ui/button";

export default function CompactInputGroupDemo() {
  const [names, setNames] = React.useState({ xs: "Research assistant", sm: "Launch checklist" });
  return <div style={{ display: "grid", gap: 12, width: 240, maxWidth: "100%" }}>
    {(["xs", "sm"] as const).map(controlSize => <InputGroup.Root key={controlSize} variant="ghost" controlSize={controlSize}>
      <InputGroup.Addon><Search aria-hidden="true" /></InputGroup.Addon>
      <InputGroup.Control aria-label={`${controlSize} page search`} value={names[controlSize]} onValueChange={value => setNames(previous => ({ ...previous, [controlSize]: value }))} />
      <InputGroup.Addon><IconButton variant="ghost" size="icon-xs" aria-label={`Clear ${controlSize} search`} icon={<X />} onClick={() => setNames(previous => ({ ...previous, [controlSize]: "" }))} /></InputGroup.Addon>
    </InputGroup.Root>)}
  </div>;
}
