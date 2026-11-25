import { Download, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";

export default function Sizes() {
  return (
    <div style={{ display: "grid", justifyItems: "start", gap: "var(--space-4)" }}>
      {(["xs", "sm", "base", "lg"] as const).map((size) => (
        <ButtonGroup key={size} aria-label={`${size} file actions`}>
          <Button variant="outline" size={size} leadingIcon={<Download />}>Download</Button>
          <Button variant="outline" size={size} leadingIcon={<Share2 />}>Share</Button>
        </ButtonGroup>
      ))}
    </div>
  );
}
