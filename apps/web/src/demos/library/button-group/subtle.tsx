import { Copy, Archive } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ButtonGroup, ButtonGroupSeparator } from "@/components/ui/button-group";

export default function SubtleActions() {
  return (
    <ButtonGroup aria-label="Document actions">
      <Button variant="subtle" leadingIcon={<Copy />}>Duplicate</Button>
      <ButtonGroupSeparator />
      <Button variant="subtle" leadingIcon={<Archive />}>Archive</Button>
    </ButtonGroup>
  );
}
