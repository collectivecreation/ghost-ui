import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import "../docs/examples/project-theme.css";

export function GuideVisual({ slug }: { slug: string }) {
  if (slug === "styling")
    return (
      <figure
        className="website-guide-visual not-typeset"
        aria-label="Neutral and Blue use the same components"
      >
        <div>
          <span>Neutral</span>
          <Input
            aria-label="Neutral workspace name"
            defaultValue="Team workspace"
          />
          <Button variant="solid">Save changes</Button>
        </div>
        <div className="project-ui">
          <span>Blue</span>
          <Input
            aria-label="Blue workspace name"
            defaultValue="Team workspace"
          />
          <Button variant="solid">Save changes</Button>
        </div>
      </figure>
    );

  return null;
}
