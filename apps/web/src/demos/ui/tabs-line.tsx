import { Tabs } from "@/components/ui/tabs";

export default function TabsLineDemo() {
  return (
    <Tabs.Root variant="line" size="base" width="content" defaultValue="chat">
      <Tabs.List aria-label="Assistant workspace" itemWidth="content">
        <Tabs.Tab value="chat">Chat</Tabs.Tab>
        <Tabs.Tab value="instructions">Instructions</Tabs.Tab>
        <Tabs.Tab value="knowledge">Knowledge</Tabs.Tab>
      </Tabs.List>
    </Tabs.Root>
  );
}
