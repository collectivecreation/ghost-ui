import { Tabs } from "@/components/ui/tabs";

export default function TabsVerticalDemo() {
  return (
    <Tabs.Root orientation="vertical" variant="ghost" defaultValue="chat">
      <Tabs.List aria-label="Assistant workspace">
        <Tabs.Tab value="chat">Chat</Tabs.Tab>
        <Tabs.Tab value="instructions">Instructions</Tabs.Tab>
        <Tabs.Tab value="knowledge">Knowledge</Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="chat" style={{ width: 330, maxWidth: "100%" }}>
        <div>
          <p style={{ margin: 0 }}>Draft a shorter onboarding flow.</p>
          <p className="web-note" style={{ marginBottom: 0 }}>Start with one goal. Ask for workspace details after the first useful result.</p>
        </div>
      </Tabs.Panel>
      <Tabs.Panel value="instructions" style={{ width: 330, maxWidth: "100%" }}>Keep answers short. Ask before changing product decisions.</Tabs.Panel>
      <Tabs.Panel value="knowledge" style={{ width: 330, maxWidth: "100%" }}>Product brief.md · 4 interview notes · Design principles.md</Tabs.Panel>
    </Tabs.Root>
  );
}
