// /design canvas: searchable board grid over the shared specimen registry.
// Ports design/ghost-ui/canvas.tsx behavior (search + empty state, zoom %,
// board header with title + dimensions + open-full-size link). Boards iframe
// same-app ?embed=1 routes — smallest diff from IframeBoard.
import { Link, createFileRoute } from "@tanstack/react-router";
import { useMemo, useRef, useState } from "react";
import { Button } from "../../../../src/components/ui/button";
import { SPECIMENS, type Specimen } from "../design/specimens";

export const Route = createFileRoute("/design/")({
  head: () => ({
    meta: [
      { name: "robots", content: "noindex, nofollow" },
      { title: "Design canvas · Ghost UI" },
    ],
  }),
  component: DesignCanvas,
});

function matches(s: Specimen, q: string): boolean {
  const query = q.trim().toLowerCase();
  if (!query) return true;
  return `${s.title} ${s.id} ${s.group}`.toLowerCase().includes(query);
}

function DesignCanvas() {
  const [query, setQuery] = useState("");
  const [zoom, setZoom] = useState(0.5);
  const viewportRef = useRef<HTMLDivElement>(null);
  const frames = useMemo(() => SPECIMENS.filter((s) => matches(s, query)), [query]);
  const groups = useMemo(() => Array.from(new Set(frames.map((f) => f.group))), [frames]);

  return (
    <div className="web-design">
      <p className="web-crumb">
        <Link to="/">Gallery</Link>
        <span aria-hidden="true"> / </span>
        <span aria-current="page">Design canvas</span>
        <span aria-hidden="true"> · </span>
        <Link to="/design/sitemap">Sitemap</Link>
        <span aria-hidden="true"> · </span>
        <Link to="/design/system">System</Link>
      </p>
      <h1>Design canvas</h1>
      <p className="web-note">
        Internal review surface. Same specimens as the gallery. Public nav never links here.
      </p>
      <div className="web-design-tools">
        <label className="web-home-search">
          <input
            type="search"
            aria-label="Search artboards"
            placeholder="Search by title or group"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <div className="web-design-zoom" aria-label="Canvas controls">
          <Button type="button" variant="subtle" size="sm" aria-label="Zoom out" disabled={zoom <= 0.25} onClick={() => setZoom((z) => Math.max(0.25, +(z - 0.1).toFixed(2)))}>−</Button>
          <span aria-live="polite">{Math.round(zoom * 100)}%</span>
          <Button type="button" variant="subtle" size="sm" aria-label="Zoom in" disabled={zoom >= 1} onClick={() => setZoom((z) => Math.min(1, +(z + 0.1).toFixed(2)))}>+</Button>
          <Button type="button" variant="subtle" size="sm" onClick={() => setZoom(0.5)}>Reset</Button>
        </div>
      </div>
      {frames.length === 0 ? (
        <p className="web-note" role="status">No matching artboards.</p>
      ) : (
        <div className="web-design-canvas" ref={viewportRef}>
          {groups.map((group) => (
            <section key={group} aria-label={group}>
              <h2 className="web-design-group">{group}</h2>
              <div className="web-design-boards">
                {frames
                  .filter((f) => f.group === group)
                  .map((frame) => (
                    <Board key={frame.id} frame={frame} zoom={zoom} />
                  ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function Board({ frame, zoom }: { frame: Specimen; zoom: number }) {
  return (
    <article className="web-design-board" aria-label={frame.title}>
      <header className="web-design-board-head">
        <div>
          <strong>{frame.title}</strong>
          <span>
            {frame.width}×{frame.height}
          </span>
        </div>
        <Link to="/design/$artboard" params={{ artboard: frame.id }} search={{ state: "default", theme: "light", width: 0, embed: 0 }}>
          Open
        </Link>
      </header>
      <div
        className="web-design-board-view"
        style={{ width: frame.width * zoom, height: frame.height * zoom }}
      >
        <iframe
          title={frame.title}
          src={`/design/${frame.id}?embed=1`}
          loading="lazy"
          style={{
            width: frame.width,
            height: frame.height,
            transform: `scale(${zoom})`,
            transformOrigin: "top left",
            border: 0,
          }}
        />
      </div>
    </article>
  );
}
