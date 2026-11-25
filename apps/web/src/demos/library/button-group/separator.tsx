import { Reply, Forward } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ButtonGroup, ButtonGroupSeparator } from "@/components/ui/button-group";

export default function SeparatorActions() {
  return (
    <ButtonGroup aria-label="Message actions">
      <Button variant="ghost" leadingIcon={<Reply />}>Reply</Button>
      <ButtonGroupSeparator />
      <Button variant="ghost" leadingIcon={<Forward />}>Forward</Button>
    </ButtonGroup>
  );
}
