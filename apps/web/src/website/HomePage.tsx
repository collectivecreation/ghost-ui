import { useRef, useState, type CSSProperties } from "react";
import { SiteLink as Link } from "./SiteLink";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Tabs } from "@/components/ui/tabs";
import { LayerCard } from "@/components/ui/layer-card";
import { SharedBackground } from "@/components/ui/shared-background";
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
const featured = ["accordion", "button", "input", "postcard", "activity"];
const entries = COMPONENT_SECTIONS.flatMap((section) => section.entries);
function categoryFor(slug: string) {
  return COMPONENT_SECTIONS.find(section => section.entries.some(entry => entry.slug === slug))?.id;
}
function ComponentTile({ entry }: { entry: ComponentEntry }) {
  const stage = useRef<HTMLDivElement>(null);
  const visible = usePreviewVisible(stage);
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
      <LayerCard.Secondary>
        <Link
          to="/components/$slug"
          params={{ slug: entry.slug }}
          className="website-tile-link"
        >
          <span>{entry.label}</span>
          <ArrowUpRight size={14} aria-hidden="true" />
        </Link>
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
  const ordered = [...entries]
    .sort((a, b) => {
      const ai = featured.indexOf(a.slug),
        bi = featured.indexOf(b.slug);
      return ai >= 0 || bi >= 0
        ? (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi)
        : a.label.localeCompare(b.label);
    })
    .filter(
      (entry) => category === "all" || categoryFor(entry.slug) === category,
    );
  return (
    <div className="website-home">
      <header className="website-home-intro">
        <h1>Calm, considered components</h1>
        <p>Interfaces that give the human mind<br className="website-home-description-break"/> space to think.</p>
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
        {ordered.map((entry) => (
          <ComponentTile key={entry.slug} entry={entry} />
        ))}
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
