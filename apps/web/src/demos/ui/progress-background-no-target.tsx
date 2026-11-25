import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

export default function ProgressBackgroundNoTarget() {
  return (
    <Card.Root style={{ position: "relative", isolation: "isolate" }}>
      <Progress.Background value={4} max={0} label="Tasks completed" />
      <div className="web-between">
        <div>
          <strong>Unscoped backlog</strong>
          <p className="web-note">Set a target to measure progress.</p>
        </div>
      </div>
    </Card.Root>
  );
}
