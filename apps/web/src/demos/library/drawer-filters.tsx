import * as React from "react";
import { Check, ChevronDown, X } from "lucide-react";
import { Button, IconButton } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Select } from "@/components/ui/select";
import "./drawer-demo.css";

const TASKS = [
  {
    title: "Review hero copy",
    owner: "Nora Nguyen",
    status: "In progress",
    due: "This week",
    priority: "High",
  },
  {
    title: "Approve shot list",
    owner: "You",
    status: "To do",
    due: "This week",
    priority: "High",
  },
  {
    title: "Upload product cutouts",
    owner: "Alex Rivera",
    status: "To do",
    due: "This week",
    priority: "Normal",
  },
  {
    title: "Schedule launch emails",
    owner: "Nora Nguyen",
    status: "To do",
    due: "Later",
    priority: "Normal",
  },
  {
    title: "Publish campaign brief",
    owner: "You",
    status: "Done",
    due: "This week",
    priority: "Normal",
  },
  {
    title: "Export email crops",
    owner: "Alex Rivera",
    status: "To do",
    due: "Later",
    priority: "High",
  },
];
const defaults = {
  query: "",
  status: "Any status",
  owner: "Anyone",
  due: "Any time",
  priority: "Any priority",
};
const choices = [
  {
    key: "status",
    label: "Status",
    values: ["Any status", "To do", "In progress", "Done"],
  },
  {
    key: "owner",
    label: "Assignee",
    values: ["Anyone", "You", "Nora Nguyen", "Alex Rivera"],
  },
  { key: "due", label: "Due date", values: ["Any time", "This week", "Later"] },
  {
    key: "priority",
    label: "Priority",
    values: ["Any priority", "High", "Normal"],
  },
] as const;

export default function Demo() {
  const [open, setOpen] = React.useState(false);
  const [draft, setDraft] = React.useState(defaults);
  const [applied, setApplied] = React.useState(defaults);
  const changed = Object.keys(defaults).some(
    (key) =>
      draft[key as keyof typeof draft] !== applied[key as keyof typeof applied],
  );
  const tasks = TASKS.filter(
    (task) =>
      task.title.toLowerCase().includes(applied.query.trim().toLowerCase()) &&
      (applied.status === defaults.status || task.status === applied.status) &&
      (applied.owner === defaults.owner || task.owner === applied.owner) &&
      (applied.due === defaults.due || task.due === applied.due) &&
      (applied.priority === defaults.priority ||
        task.priority === applied.priority),
  );
  return (
    <div className="drawer-workspace">
      <div className="drawer-media-toolbar drawer-media-toolbar--center">
        <div className="drawer-placeholder" aria-hidden="true">
          <Skeleton style={{ width: "42%", height: 18 }} />
          <Skeleton style={{ width: "64%" }} />
        </div>
        <Drawer.Root
          open={open}
          onOpenChange={(value) => {
            setOpen(value);
            if (value) setDraft({ ...applied });
          }}
          swipeDirection="right"
        >
          <Drawer.Trigger render={<Button variant="outline" />}>
            Filter tasks
          </Drawer.Trigger>
          <Drawer.Portal>
            <Drawer.Viewport className="ui-drawer-viewport--right">
              <Drawer.Backdrop />
              <Drawer.Popup>
                <Drawer.Content>
                  <Drawer.Header>
                    <div>
                      <Drawer.Title>Filter tasks</Drawer.Title>
                      <Drawer.Description>
                        Fieldwork · Spring campaign
                      </Drawer.Description>
                    </div>
                    <Drawer.Close
                      render={
                        <IconButton
                          variant="ghost"
                          aria-label="Close filters"
                          icon={<X />}
                        />
                      }
                    />
                  </Drawer.Header>
                  <Drawer.Core>
                    <Field.Root>
                      <Field.Label>Search</Field.Label>
                      <Input
                        value={draft.query}
                        onChange={(event) =>
                          setDraft((current) => ({
                            ...current,
                            query: event.target.value,
                          }))
                        }
                        placeholder="Search campaign tasks…"
                      />
                    </Field.Root>
                    {choices.map((choice) => (
                      <Field.Root key={choice.key}>
                        <Field.Label>{choice.label}</Field.Label>
                        <Select.Root
                          value={draft[choice.key]}
                          items={choice.values.map((value) => ({
                            value,
                            label: value,
                          }))}
                          onValueChange={(value) => {
                            if (value)
                              setDraft((current) => ({
                                ...current,
                                [choice.key]: value,
                              }));
                          }}
                        >
                          <Select.Trigger>
                            <Select.Value />
                            <Select.Icon>
                              <ChevronDown />
                            </Select.Icon>
                          </Select.Trigger>
                          <Select.Portal>
                            <Select.Positioner>
                              <Select.Popup>
                                {choice.values.map((value) => (
                                  <Select.Item key={value} value={value}>
                                    <Select.ItemText>{value}</Select.ItemText>
                                    <Select.ItemIndicator>
                                      <Check />
                                    </Select.ItemIndicator>
                                  </Select.Item>
                                ))}
                              </Select.Popup>
                            </Select.Positioner>
                          </Select.Portal>
                        </Select.Root>
                      </Field.Root>
                    ))}
                  </Drawer.Core>
                  <Drawer.Footer>
                    <Drawer.Close
                      disabled={!changed}
                      onClick={() => setApplied({ ...draft })}
                      render={<Button variant="solid" />}
                    >
                      Apply filters
                    </Drawer.Close>
                    <Drawer.Close render={<Button variant="outline" />}>
                      Cancel
                    </Drawer.Close>
                    <Button variant="ghost" onClick={() => setDraft({ ...defaults })}>
                      Reset filters
                    </Button>
                  </Drawer.Footer>
                </Drawer.Content>
              </Drawer.Popup>
            </Drawer.Viewport>
          </Drawer.Portal>
        </Drawer.Root>
      </div>
      <p role="status" style={{ textAlign: "center", margin: 0 }}>
        {tasks.length} of {TASKS.length} tasks shown
      </p>
      <ul className="drawer-task-list">
        {tasks.map((task) => (
          <li key={task.title}>
            <Skeleton style={{ width: "76%" }} />
            <Skeleton style={{ width: "52%" }} />
          </li>
        ))}
      </ul>
    </div>
  );
}
