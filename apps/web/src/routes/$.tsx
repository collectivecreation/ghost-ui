// Legacy studio redirect (F4): every deleted `design/ghost-ui/<id>.html`
// resolves here — the splat catches otherwise-unmatched paths — and 301s to
// its unified-surface target via `redirectForLegacyFile`
// (apps/web/src/design/specimens.ts). Old annotation/bookmark URLs never
// 404. Non-.html paths rethrow notFound so unknown-URL 404s are unchanged
// (e.g. /docs/nope, /components/nope still 404).
import { createFileRoute, notFound, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/$")({
  loader: async ({ params }) => {
    const splat = params._splat ?? "";
    const base = splat.split("/").pop() ?? "";
    const lower = base.toLowerCase();
    if (lower.endsWith(".html") || lower.endsWith(".htm")) {
      const { redirectForLegacyFile } = await import("../design/specimens");
      throw redirect({ href: redirectForLegacyFile(base), statusCode: 301 });
    }
    throw notFound();
  },
  component: () => null,
});
