import { createFileRoute } from "@tanstack/react-router";
import { DocPageRoute, guideHead, guideSlug, loadGuide } from "../website/DocPageRoute";

export const Route = createFileRoute("/articles/$")({
  loader: ({params, location}) => loadGuide(params._splat ?? "", location, "articles"),
  head: ({params}) => guideHead(guideSlug(params._splat ?? "", "articles")),
  component: () => <DocPageRoute slug={guideSlug(Route.useParams()._splat ?? "", "articles")}/>,
});
