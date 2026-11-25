import { Progress } from "@/components/ui/progress";

export default function ProgressClockEmpty() {
  return <Progress.Clock value={0} max={0} label="Call the dentist subtasks" />;
}
