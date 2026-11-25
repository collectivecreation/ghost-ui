import { Undo2, Redo2 } from "lucide-react";
import { IconButton } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";

export default function IconActions() {
  return (
    <ButtonGroup aria-label="Editing history">
      <IconButton variant="outline" aria-label="Undo" icon={<Undo2 />} />
      <IconButton variant="outline" aria-label="Redo" icon={<Redo2 />} />
    </ButtonGroup>
  );
}
