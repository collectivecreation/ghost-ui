import { ChevronDown } from "lucide-react";
import { Button, IconButton } from "@/components/ui/button";
import { ButtonGroup, ButtonGroupSeparator } from "@/components/ui/button-group";
import { DropdownMenu } from "@/components/ui/dropdown-menu";

export default function SplitActions() {
  return (
    <ButtonGroup aria-label="Export actions">
      <Button variant="subtle">Export PDF</Button>
      <ButtonGroupSeparator />
      <DropdownMenu.Root>
        <DropdownMenu.Trigger render={<IconButton variant="subtle" aria-label="More export formats" icon={<ChevronDown />} />} />
        <DropdownMenu.Portal>
          <DropdownMenu.Positioner sideOffset={6} align="end">
            <DropdownMenu.Popup aria-label="Export formats">
              <DropdownMenu.Item>Export PNG</DropdownMenu.Item>
              <DropdownMenu.Item>Export SVG</DropdownMenu.Item>
            </DropdownMenu.Popup>
          </DropdownMenu.Positioner>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    </ButtonGroup>
  );
}
