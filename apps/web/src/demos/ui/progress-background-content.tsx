import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

export default function ProgressBackgroundContent() {
  return (
    <Card.Root style={{ position: "relative", isolation: "isolate" }}>
      <Progress.Background value={3} max={5} label="Sections drafted" />
      <div className="web-between">
        <div>
          <strong>Homepage draft</strong>
          <p className="web-note">2 sections left to outline</p>
        </div>
      </div>
    </Card.Root>
  );
}
