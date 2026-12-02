import { createFileRoute, notFound } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Tabs } from "@/components/ui/tabs";
import { COMPONENT_SECTIONS } from "../inventory";
import { ComponentTile } from "../website/HomePage";
import "../website/thumbnail-states.css";

export const Route = createFileRoute("/design/thumbnail-states")({
  // Internal review page: never serve it from a production build.
  beforeLoad: () => {
    if (import.meta.env.PROD) throw notFound();
  },
  head: () => ({
    meta: [
      { name: "robots", content: "noindex, nofollow" },
      { title: "Gallery thumbnail states · Ghost UI" },
    ],
  }),
  component: ThumbnailStates,
});

function ThumbnailStates() {
  const [state, setState] = useState<"skeleton" | "displayed">("skeleton");
  const [sidebar, setSidebar] = useState<HTMLElement | null>(null);
  const entries = COMPONENT_SECTIONS.flatMap((section) => section.entries);

  useEffect(() => {
    setSidebar(document.querySelector<HTMLElement>(".web-sidebar"));
  }, []);

  const control = (
    <Tabs.Root
      value={state}
      onValueChange={(value) => setState(value === "displayed" ? "displayed" : "skeleton")}
      variant="ghost"
    >
      <Tabs.List aria-label="Thumbnail state">
        <Tabs.Tab value="skeleton">Skeleton</Tabs.Tab>
        <Tabs.Tab value="displayed">Displayed</Tabs.Tab>
      </Tabs.List>
    </Tabs.Root>
  );

  return (
    <main className="website-home">
      <header className="website-home-intro">
        <h1>Gallery thumbnail states</h1>
        <p>Compare every homepage thumbnail in its loading silhouette and displayed form. Use the sidebar control to switch state.</p>
      </header>
      <div className="website-gallery">
        {entries.map((entry) => (
          <ComponentTile key={entry.slug} entry={entry} forceState={state} />
        ))}
      </div>
      {sidebar && createPortal(
        <section className="thumbnail-states-control" aria-label="Thumbnail state control">
          <span className="thumbnail-states-control-label">Thumbnail state</span>
          {control}
        </section>,
        sidebar,
      )}
    </main>
  );
}
