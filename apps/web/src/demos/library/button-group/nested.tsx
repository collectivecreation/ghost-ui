import { Download, Share2, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";

export default function NestedActions() {
  return (
    <ButtonGroup aria-label="File actions">
      <ButtonGroup aria-label="Download and share">
        <Button variant="outline" leadingIcon={<Download />}>Download</Button>
        <Button variant="outline" leadingIcon={<Share2 />}>Share</Button>
      </ButtonGroup>
      <ButtonGroup aria-label="Print">
        <Button variant="outline" leadingIcon={<Printer />}>Print</Button>
      </ButtonGroup>
    </ButtonGroup>
  );
}
