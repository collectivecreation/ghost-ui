import { Tabs } from "@/components/ui/tabs";

export default function TabsDisabledDemo() {
  return (
    <div style={{ maxWidth: "100%" }}>
      <Tabs.Root variant="segmented" defaultValue="backlog">
        <Tabs.List aria-label="Project view">
          <Tabs.Tab value="backlog">Backlog</Tabs.Tab>
          <Tabs.Tab value="progress">In progress</Tabs.Tab>
          <Tabs.Tab value="done" disabled>Done</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="backlog">Items waiting to be started.</Tabs.Panel>
        <Tabs.Panel value="progress">Work in progress today.</Tabs.Panel>
      </Tabs.Root>
    </div>
  );
}
