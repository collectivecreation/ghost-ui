import { LayerCard } from "@/components/ui/layer-card";
import { Meter } from "@/components/ui/meter";
import "./progress-background-demo.css";

export default function ProgressBackgroundDemo() {
  return (
    <div className="web-grid web-progress-background-demo">
      {[
        ["Housing", 920, 1200, "$280 left"],
        ["Travel", 340, 500, "$160 left"],
        ["Learning", 180, 250, "$70 left"],
      ].map(([category, spent, budget, left]) => (
        <LayerCard.Primary key={category} render={<Meter.Background value={spent as number} max={budget as number} label={`${category} monthly budget`} />}>
          <div style={{ display: "grid", gap: "var(--space-1)" }}>
            <span>{category}</span>
            <strong>{left}</strong>
            <p className="web-note">{`$${spent} of $${budget} spent`}</p>
          </div>
        </LayerCard.Primary>
      ))}
    </div>
  );
}
