import { Reply, Forward } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";

export default function QuietActions() {
  return (
    <ButtonGroup aria-label="Message actions">
      <Button variant="ghost" leadingIcon={<Reply />}>Reply</Button>
      <Button variant="ghost" leadingIcon={<Forward />}>Forward</Button>
    </ButtonGroup>
  );
}
