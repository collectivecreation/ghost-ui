import { Download, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";

export default function OutlineActions() {
  return (
    <ButtonGroup aria-label="File actions">
      <Button variant="outline" leadingIcon={<Download />}>Download</Button>
      <Button variant="outline" leadingIcon={<Share2 />}>Share</Button>
    </ButtonGroup>
  );
}
