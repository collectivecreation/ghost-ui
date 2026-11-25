// /design/sitemap: internal reading view (ports SitemapView in canvas.tsx).
import { Link, createFileRoute } from "@tanstack/react-router";
import { COMPONENT_SECTIONS } from "../inventory";

export const Route = createFileRoute("/design/sitemap")({
  head: () => ({
    meta: [
      { name: "robots", content: "noindex, nofollow" },
      { title: "Design sitemap · Ghost UI" },
    ],
  }),
  component: DesignSitemap,
});

function DesignSitemap() {
  return (
    <div className="web-design">
      <p className="web-crumb">
        <Link to="/design">Canvas</Link>
        <span aria-hidden="true"> / </span>
        <span aria-current="page">Sitemap</span>
      </p>
      <h1>Ghost UI sitemap</h1>
      <p className="web-note">The gallery is the front door. Every component has a place of its own.</p>
      {COMPONENT_SECTIONS.map((section) => (
        <section key={section.id} aria-label={section.heading}>
          <h2 className="web-design-group">{section.heading}</h2>
          <ul className="web-list">
            {section.entries.map((entry) => (
              <li key={entry.slug}>
                <Link
                  to="/design/$artboard"
                  params={{ artboard: entry.slug }}
                  search={{ state: "default", theme: "light", width: 0, embed: 0 }}
                >
                  {entry.label}
                </Link>
                <Link to="/components/$slug" params={{ slug: entry.slug }} className="web-muted">
                  Component page
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
