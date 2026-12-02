import { createFileRoute } from "@tanstack/react-router";
import { pageMetadata } from "../brand/seo";
import { SITE_DESCRIPTION } from "../site";
import { WebsiteHome } from "../website/HomePage";

import { HomeSkeleton } from "../website/LoadingState";

// The previous website is preserved in archives/website/v0.1-2026-10-30/.
export const Route = createFileRoute("/")({
  head: () => pageMetadata("/", "Ghost UI — React component library", SITE_DESCRIPTION),
  pendingComponent: HomeSkeleton,
  component: WebsiteHome,
});
