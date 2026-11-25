import { Progress } from "@/components/ui/progress";

export default function ProgressClockSquare() {
  return <Progress.Clock value={2} max={5} label="Prepare lunch subtasks" shape="rounded-square" />;
}
