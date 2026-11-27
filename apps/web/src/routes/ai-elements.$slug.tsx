import { createFileRoute } from "@tanstack/react-router";
import { ComponentPage, ComponentPending, componentHead, loadComponent } from "../website/ComponentPage";

export const Route = createFileRoute("/ai-elements/$slug")({
  loader: ({params, location}) => loadComponent(params.slug, location, "ai-elements"),
  head: ({params}) => componentHead(params.slug),
  pendingComponent: () => <ComponentPending slug={Route.useParams().slug}/>,
  component: () => <ComponentPage slug={Route.useParams().slug}/>,
});
