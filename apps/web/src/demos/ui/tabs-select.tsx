import { useId, useState, useSyncExternalStore } from "react";
import { Check, ChevronDown } from "lucide-react";
import { Select } from "@/components/ui/select";
import { Tabs } from "@/components/ui/tabs";

const views = [
  { value: "response", label: "Response", detail: "Move workspace setup after the first useful result." },
  { value: "sources", label: "Sources", detail: "4 interviews and the activation funnel support this change." },
  { value: "activity", label: "Activity", detail: "Reviewed the interviews and compared the onboarding steps." },
  { value: "evaluations", label: "Evaluations", detail: "The shorter flow passes all 12 onboarding checks." },
  { value: "settings", label: "Settings", detail: "Use concise answers and cite the product research." },
];
const query = "(max-width: 639px)";
function subscribe(onChange: () => void) {
  const media = window.matchMedia(query);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}
const getSnapshot = () => window.matchMedia(query).matches;
const getServerSnapshot = () => false;

export default function TabsSelectDemo() {
  const compact = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [value, setValue] = useState("response");
  const triggerId = useId();

  return (
    <div className="tabs-select-example" style={{ width: 330, maxWidth: "100%" }}>
      <style>{`
        .tabs-select-example .tabs-select-mobile { display: none; }
        @media (max-width: 639px) {
          .tabs-select-example .tabs-select-mobile { display: block; }
          .tabs-select-example .tabs-select-list { display: none; }
        }
      `}</style>
      <Tabs.Root width="full" value={value} onValueChange={(next) => setValue(String(next))}>
        <div className="tabs-select-mobile">
          <Select.Root key={String(compact)} items={views} value={value} onValueChange={(next) => { if (next !== null) setValue(next); }}>
            <Select.Trigger id={triggerId} aria-label="Assistant response" style={{ width: "100%" }}>
              <Select.Value /><Select.Icon><ChevronDown size={14} aria-hidden="true" /></Select.Icon>
            </Select.Trigger>
            <Select.Portal><Select.Positioner><Select.Popup>
              <Select.List>{views.map((view) => <Select.Item key={view.value} value={view.value}>
                <Select.ItemText>{view.label}</Select.ItemText>
                <Select.ItemIndicator><Check size={14} aria-hidden="true" /></Select.ItemIndicator>
              </Select.Item>)}</Select.List>
            </Select.Popup></Select.Positioner></Select.Portal>
          </Select.Root>
        </div>
        <Tabs.List aria-label="Assistant response" className="tabs-select-list">
          {views.map((view) => <Tabs.Tab key={view.value} value={view.value}>{view.label}</Tabs.Tab>)}
        </Tabs.List>
        {views.map((view) => <Tabs.Panel key={view.value} value={view.value}
          {...(compact ? { role: "region", "aria-labelledby": triggerId } : {})}>
          <p style={{ margin: 0 }}>{view.detail}</p>
        </Tabs.Panel>)}
      </Tabs.Root>
    </div>
  );
}
