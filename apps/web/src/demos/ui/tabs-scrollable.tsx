import { Tabs } from "@/components/ui/tabs";

const views = [
  { value: "response", label: "Response", detail: "Move workspace setup after the first useful result." },
  { value: "sources", label: "Sources", detail: "4 interviews and the activation funnel support this change." },
  { value: "activity", label: "Activity", detail: "Reviewed the interviews and compared the onboarding steps." },
  { value: "evaluations", label: "Evaluations", detail: "The shorter flow passes all 12 onboarding checks." },
  { value: "settings", label: "Settings", detail: "Use concise answers and cite the product research." },
];

export default function TabsScrollableDemo() {
  return (
    <div style={{ width: 330, maxWidth: "100%" }}>
      <Tabs.Root defaultValue="response" width="full">
        <Tabs.List aria-label="Assistant response">
          {views.map((view) => <Tabs.Tab key={view.value} value={view.value}>{view.label}</Tabs.Tab>)}
        </Tabs.List>
        {views.map((view) => <Tabs.Panel key={view.value} value={view.value}><p style={{ margin: 0 }}>{view.detail}</p></Tabs.Panel>)}
      </Tabs.Root>
    </div>
  );
}
