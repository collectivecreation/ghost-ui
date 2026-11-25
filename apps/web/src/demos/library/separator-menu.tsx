import { useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";

export default function Demo() {
  const [length, setLength] = useState("Concise");
  const [sources, setSources] = useState(true);

  return <DropdownMenu.Root>
    <DropdownMenu.Trigger render={<Button variant="outline" trailingIcon={<ChevronDown />} />}>Response options</DropdownMenu.Trigger>
    <DropdownMenu.Portal>
      <DropdownMenu.Positioner>
        <DropdownMenu.Popup aria-label="Response options">
          <DropdownMenu.Group>
            <DropdownMenu.GroupLabel>Response length</DropdownMenu.GroupLabel>
            <DropdownMenu.RadioGroup value={length} onValueChange={setLength}>
              {["Concise", "Detailed"].map(value => <DropdownMenu.RadioItem key={value} value={value}>
                <span>{value}</span>
                <DropdownMenu.RadioItemIndicator><Check aria-hidden="true" /></DropdownMenu.RadioItemIndicator>
              </DropdownMenu.RadioItem>)}
            </DropdownMenu.RadioGroup>
          </DropdownMenu.Group>
          <DropdownMenu.Separator render={<Separator />} />
          <DropdownMenu.CheckboxItem checked={sources} onCheckedChange={setSources}>
            <span>Include sources</span>
            <DropdownMenu.CheckboxItemIndicator><Check aria-hidden="true" /></DropdownMenu.CheckboxItemIndicator>
          </DropdownMenu.CheckboxItem>
        </DropdownMenu.Popup>
      </DropdownMenu.Positioner>
    </DropdownMenu.Portal>
  </DropdownMenu.Root>;
}
