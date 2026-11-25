import { createFileRoute } from "@tanstack/react-router";
import { pageMetadata } from "../brand/seo";
import { WebsiteHome } from "../website/HomePage";

import { HomeSkeleton } from "../website/LoadingState";

// The previous website is preserved in archives/website/v0.1-2026-10-30/.
export const Route = createFileRoute("/")({
  head: () => pageMetadata("/", "Ghost UI — React component library", "Browse React components with editable source, working examples and clear APIs. Build forms, data views and AI interfaces that feel at home in your product."),
  pendingComponent: HomeSkeleton,
  component: WebsiteHome,
});
