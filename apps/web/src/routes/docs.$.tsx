import { createFileRoute } from "@tanstack/react-router";
import { DocPageRoute, guideHead, guideSlug, loadGuide } from "../website/DocPageRoute";

export const Route = createFileRoute("/docs/$")({
  loader: ({params, location}) => loadGuide(params._splat ?? "", location, "docs"),
  head: ({params}) => guideHead(guideSlug(params._splat ?? "", "docs")),
  component: () => <DocPageRoute slug={guideSlug(Route.useParams()._splat ?? "", "docs")}/>,
});
