import { ChevronDown } from "lucide-react";
import { Button, IconButton } from "@/components/ui/button";
import { ButtonGroup, ButtonGroupSeparator } from "@/components/ui/button-group";
import { DropdownMenu } from "@/components/ui/dropdown-menu";

export default function SolidActions() {
  return (
    <ButtonGroup aria-label="Publish actions">
      <Button variant="solid">Publish</Button>
      <ButtonGroupSeparator />
      <DropdownMenu.Root>
        <DropdownMenu.Trigger render={<IconButton variant="solid" aria-label="More publish options" icon={<ChevronDown />} />} />
        <DropdownMenu.Portal>
          <DropdownMenu.Positioner sideOffset={6} align="end">
            <DropdownMenu.Popup aria-label="Publish options">
              <DropdownMenu.Item>Publish and notify</DropdownMenu.Item>
              <DropdownMenu.Item>Schedule publish</DropdownMenu.Item>
            </DropdownMenu.Popup>
          </DropdownMenu.Positioner>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    </ButtonGroup>
  );
}
