import { Separator } from "@/components/ui/separator";

export default function Demo() {
  return <div style={{ display: "grid", gap: "var(--space-2)", width: "min(100%, 180px)" }}>
    <span>Run a pilot</span>
    <Separator />
    <span>Review results</span>
  </div>;
}
