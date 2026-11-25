import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

export default function ProgressBackgroundOverflow() {
  return (
    <Card.Root style={{ position: "relative", isolation: "isolate" }}>
      <Progress.Background value={14} max={12} label="Tasks completed" />
      <div className="web-between">
        <div>
          <strong>Migration checklist</strong>
          <p className="web-note">2 tasks past this sprint&apos;s target</p>
        </div>
      </div>
    </Card.Root>
  );
}
