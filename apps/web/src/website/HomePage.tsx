import { componentPath } from "../lib/catalog-paths";
import { useRef, useState, type CSSProperties } from "react";
import { SiteLink as Link } from "./SiteLink";
import { ArrowRight, ArrowUpRight, Asterisk } from "lucide-react";
import { Tabs } from "@/components/ui/tabs";
import { LayerCard } from "@/components/ui/layer-card";
import { SharedBackground } from "@/components/ui/shared-background";
import { Tooltip, TooltipContent, TooltipProvider } from "@/components/ui/tooltip";
import { Mascot } from "../brand/Mascot";
import {
  COMPONENT_SECTIONS,
  COMPONENT_BY_SLUG,
  type ComponentEntry,
} from "../inventory";
import { demos } from "../demos/registry";
import "./home.css";
import { usePreviewVisible } from "./use-preview-visible";

import { PreviewSkeleton, PreviewComponentContext } from "./LoadingState";

const categories = [
  { id: "all", label: "All" },
  ...COMPONENT_SECTIONS.map(({ id, heading }) => ({ id, label: heading })),
];
const entries = COMPONENT_SECTIONS.flatMap((section) => section.entries);
const componentCount = `Build with ${entries.length} UI components`;
const exampleCount = "and 1,405 working examples";
const homepagePurpose = "for interfaces that give people space to think.";
export const homepageDescription = `${componentCount} ${exampleCount} ${homepagePurpose}`;
const featured = new Set([
  "calendar", "chart", "diagram", "data-grid", "emoji-icon-picker", "kanban", "slider", "switch",
  "signature", "postcard", "ranking-field", "choice-matrix", "fill-in-the-blank", "voice-indicator",
]);
const orderedEntries = [...entries].sort((a, b) =>
  Number(featured.has(b.slug)) - Number(featured.has(a.slug)) || a.label.localeCompare(b.label),
);
function categoryFor(slug: string) {
  return COMPONENT_SECTIONS.find(section => section.entries.some(entry => entry.slug === slug))?.id;
}
export function ComponentTile({ entry, forceState }: { entry: ComponentEntry; forceState?: "skeleton" | "displayed" }) {
  const stage = useRef<HTMLDivElement>(null);
  const observed = usePreviewVisible(stage);
  const visible = forceState ? forceState === "displayed" : observed;
  const demo = demos[entry.slug];
  const Specimen = demo?.Tile ?? demo?.Thumbnail ?? demo?.Component;
  return (
    <LayerCard
      variant="basic"
      secondaryPlacement="top"
      primarySurface="card"
      style={{ "--ui-layer-card-padding": "var(--space-1)" } as CSSProperties}
      className="website-tile"
      data-component={entry.slug}
    >
      <LayerCard.Secondary className="website-tile-heading">
        <Link
          to={componentPath(entry.slug)}
          className="website-tile-link"
        >
          <span>{entry.label}</span>
        </Link>
        <div className="website-tile-meta">
          {categoryFor(entry.slug) === "conversational" && <span className="website-tile-ai">AI</span>}
          {featured.has(entry.slug) && (
            <Tooltip.Root>
              <Tooltip.Trigger render={<span className="website-tile-featured" tabIndex={0} role="img" aria-label="Featured component"><Asterisk size={14} aria-hidden="true" /></span>} />
              <TooltipContent>Featured component</TooltipContent>
            </Tooltip.Root>
          )}
          <ArrowUpRight className="website-tile-arrow" size={14} aria-hidden="true" />
        </div>
      </LayerCard.Secondary>
      <LayerCard.Primary density="compact" className="website-tile-stage not-typeset" ref={stage}>
        <PreviewComponentContext.Provider value={entry.slug}><div className="website-tile-demo">
          {visible ? (Specimen ? <Specimen /> : <Mascot size={56} variant="filled" />) : <PreviewSkeleton />}
        </div></PreviewComponentContext.Provider>
      </LayerCard.Primary>
    </LayerCard>
  );
}
export function WebsiteHome() {
  const [category, setCategory] = useState("all");
  const ordered = orderedEntries.filter(
      (entry) => category === "all" || categoryFor(entry.slug) === category,
    );
  return (
    <div className="website-home">
      <header className="website-home-intro">
        <h1>Calm, considered components</h1>
        <p>
          {componentCount}<br className="website-home-description-break" />{" "}{exampleCount}
          <br />{" "}{homepagePurpose}
        </p>
      </header>
      <Tabs.Root
        value={category}
        onValueChange={(value) => setCategory(String(value))}
        variant="ghost"
      >
        <Tabs.List aria-label="Component categories">
          {categories.map((item) => (
            <Tabs.Tab key={item.id} value={item.id}>
              <span className="website-category-label">{item.label}</span>
            </Tabs.Tab>
          ))}
        </Tabs.List>
      </Tabs.Root>
      <SharedBackground
        orientation="horizontal"
        surface="secondary-hover"
        targetSelector=".website-tile"
        inset={0}
        className="website-gallery"
        aria-live="polite"
        aria-label={`${categories.find((item) => item.id === category)?.label ?? "All"} components`}
      >
        <TooltipProvider>
          {ordered.map((entry) => (
            <ComponentTile key={entry.slug} entry={entry} />
          ))}
        </TooltipProvider>
      </SharedBackground>
      <footer className="website-home-footer">
        <span>
          {Object.keys(COMPONENT_BY_SLUG).length} components. Room for your product.
        </span>
        <Link to="/docs/$" params={{ _splat: "installation" }}>
          Make it yours <ArrowRight size={14} />
        </Link>
      </footer>
    </div>
  );
}
