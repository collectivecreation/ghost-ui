// /design/system: internal tokens view. The token truth stays
// design-system/tokens.css (already imported by web.css); this page names it
// instead of copying values, so docs cannot drift from shipped source.
import { Link, createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/design/system")({
  head: () => ({
    meta: [
      { name: "robots", content: "noindex, nofollow" },
      { title: "Design system · Ghost UI" },
    ],
  }),
  component: DesignSystem,
});

function DesignSystem() {
  return (
    <div className="web-design">
      <p className="web-crumb">
        <Link to="/design">Canvas</Link>
        <span aria-hidden="true"> / </span>
        <span aria-current="page">Design system</span>
      </p>
      <h1>Design system</h1>
      <p className="web-note">
        Quiet minimal. IBM Plex Sans for headings and body. Monospace for code only.
      </p>
      <section aria-label="Tokens">
        <h2 className="web-design-group">Tokens</h2>
        <p className="web-note">
          Single source of truth: <code>design-system/tokens.css</code> plus{" "}
          <code>src/components/ui/tokens.css</code>. Components use{" "}
          <code>--ui-*</code> tokens. Shared values come from the canonical
          token stylesheets.
        </p>
      </section>
      <section aria-label="Review states">
        <h2 className="web-design-group">Review states</h2>
        <p className="web-note">
          Every specimen reviews at <code>?state=default</code>,{" "}
          <code>?theme=dark</code>, and <code>?width=390</code>. Keyboard tab
          order keeps a visible ring; touch targets stay reachable; reduced
          motion is respected.
        </p>
      </section>
    </div>
  );
}
