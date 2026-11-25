// Internal design layout.
// Public nav never links here; head carries noindex (each leaf repeats it).
import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/design")({
  head: () => ({
    meta: [
      { name: "robots", content: "noindex, nofollow" },
      { title: "Design · Ghost UI" },
    ],
  }),
  component: DesignLayout,
});

function DesignLayout() {
  return <Outlet />;
}
