import { Tabs } from "@/components/ui/tabs";

export default function TabsPanelsDemo() {
  return (
    <Tabs.Root variant="line" defaultValue="response">
      <Tabs.List aria-label="Response details">
        <Tabs.Tab value="response">Response</Tabs.Tab>
        <Tabs.Tab value="sources">Sources</Tabs.Tab>
        <Tabs.Tab value="activity">Activity</Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="response" style={{ width: 330, maxWidth: "100%" }}>
        <p>Move workspace setup after the first useful result.</p>
      </Tabs.Panel>
      <Tabs.Panel value="sources" style={{ width: 330, maxWidth: "100%" }}>
        <ul><li>Onboarding interviews.md</li><li>Activation funnel.csv</li></ul>
      </Tabs.Panel>
      <Tabs.Panel value="activity" style={{ width: 330, maxWidth: "100%" }}>
        <p>Reviewed 4 interviews and compared the current onboarding steps.</p>
      </Tabs.Panel>
    </Tabs.Root>
  );
}
