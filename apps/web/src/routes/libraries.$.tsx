import { createFileRoute } from "@tanstack/react-router";
import { DocPageRoute, guideHead, guideSlug, loadGuide } from "../website/DocPageRoute";

export const Route = createFileRoute("/libraries/$")({
  loader: ({params, location}) => loadGuide(params._splat ?? "", location, "libraries"),
  head: ({params}) => guideHead(guideSlug(params._splat ?? "", "libraries")),
  component: () => <DocPageRoute slug={guideSlug(Route.useParams()._splat ?? "", "libraries")}/>,
});
