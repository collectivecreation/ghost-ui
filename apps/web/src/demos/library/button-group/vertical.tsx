import { Download, Share2, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";

export default function VerticalActions() {
  return (
    <ButtonGroup orientation="vertical" aria-label="File actions">
      <Button variant="outline" leadingIcon={<Download />}>Download</Button>
      <Button variant="outline" leadingIcon={<Share2 />}>Share</Button>
      <Button variant="outline" leadingIcon={<Printer />}>Print</Button>
    </ButtonGroup>
  );
}
