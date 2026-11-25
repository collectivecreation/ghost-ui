import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs } from "@/components/ui/tabs";

type Variant = "reading" | "both-scrollbars" | "gradient-fade" | "tabs";

const PARAGRAPHS = [
  "Vernacular architecture grows from local materials, climate, and the habits of the people who build it. It is practical knowledge made visible in walls, roofs, windows, and courtyards.",
  "In warm regions, deep roof overhangs protect rooms from sun and rain. Openings on opposite walls let air move through the home without mechanical cooling.",
  "Builders often use stone, clay, or timber found nearby. These materials shape the color and texture of a place while reducing the need to transport heavy supplies.",
  "Courtyards provide light and shared outdoor space. Their proportions vary with the climate and with how families work, gather, and rest throughout the day.",
];

function Reading({ className = "" }: { className?: string }) {
  return (
    <ScrollArea.Root className={className} aria-label="Vernacular architecture reading">
      <ScrollArea.Viewport>
        <ScrollArea.Content style={{ padding: "4px 18px 4px 0" }}>
          {PARAGRAPHS.map((paragraph) => <p key={paragraph} style={{ margin: "0 0 16px" }}>{paragraph}</p>)}
        </ScrollArea.Content>
      </ScrollArea.Viewport>
      <ScrollArea.Scrollbar orientation="vertical"><ScrollArea.Thumb /></ScrollArea.Scrollbar>
    </ScrollArea.Root>
  );
}

function BothScrollbars() {
  return (
    <ScrollArea.Root aria-label="Scrollable project matrix" style={{ height: 170 }}>
      <ScrollArea.Viewport>
        <ScrollArea.Content style={{ minWidth: 560, padding: 12 }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(128px, 1fr))", gap: 8 }}>
            {Array.from({ length: 16 }, (_, index) => <div key={index} style={{ border: "1px solid var(--border)", borderRadius: "var(--radius-sm)", padding: 10 }}>Project {index + 1}</div>)}
          </div>
        </ScrollArea.Content>
      </ScrollArea.Viewport>
      <ScrollArea.Scrollbar orientation="vertical"><ScrollArea.Thumb /></ScrollArea.Scrollbar>
      <ScrollArea.Scrollbar orientation="horizontal"><ScrollArea.Thumb /></ScrollArea.Scrollbar>
      <ScrollArea.Corner />
    </ScrollArea.Root>
  );
}

function TabsExample() {
  return (
    <Tabs defaultValue="overview" style={{ width: "100%" }}>
      <Tabs.List aria-label="Reading sections"><Tabs.Tab value="overview">Overview</Tabs.Tab><Tabs.Tab value="notes">Notes</Tabs.Tab></Tabs.List>
      <Tabs.Panel value="overview"><Reading /></Tabs.Panel>
      <Tabs.Panel value="notes"><Reading className="ui-scroll-fade" /></Tabs.Panel>
    </Tabs>
  );
}

export default function Demo({ variant = "reading" }: { variant?: Variant }) {
  if (variant === "both-scrollbars") return <BothScrollbars />;
  if (variant === "tabs") return <TabsExample />;
  return <Reading className={variant === "gradient-fade" ? "ui-scroll-fade" : ""} />;
}
