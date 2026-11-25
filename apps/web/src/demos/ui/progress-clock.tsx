import * as React from "react";
import { Check } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import "./progress-clock-demo.css";

const tasks = [
  {
    id: "plan",
    title: "Plan tomorrow",
    subtasks: ["Review calendar", "Choose top priority", "Set reminder"],
  },
  {
    id: "plants",
    title: "Water the plants",
    subtasks: ["Fill the can", "Water kitchen plants", "Water desk plant"],
  },
] as const;

export default function ProgressClockDemo() {
  const [checked, setChecked] = React.useState<Record<string, boolean>>({
    "plan-Review calendar": true,
  });

  return (
    <div className="web-progress-clock-demo">
      {tasks.map((task) => {
        const done = task.subtasks.filter((item) => checked[`${task.id}-${item}`]).length;
        return (
          <section className="web-progress-clock-demo__task" key={task.id} aria-label={task.title}>
            <div className="web-progress-clock-demo__heading">
              <strong>{task.title}</strong>
              <Progress.Clock value={done} max={task.subtasks.length} label={`${task.title} subtasks complete`} />
            </div>
            <div className="web-progress-clock-demo__subtasks">
              {task.subtasks.map((item) => {
                const id = `${task.id}-${item}`;
                return (
                  <label className="web-progress-clock-demo__subtask" key={id}>
                    <Checkbox.Root
                      checked={Boolean(checked[id])}
                      onCheckedChange={(value) =>
                        setChecked((current) => ({ ...current, [id]: value === true }))
                      }
                    >
                      <Checkbox.Indicator>
                        <Check size={14} aria-hidden="true" />
                      </Checkbox.Indicator>
                    </Checkbox.Root>
                    <span>{item}</span>
                  </label>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
