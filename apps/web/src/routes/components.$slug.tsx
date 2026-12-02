import { createFileRoute } from "@tanstack/react-router";
import { ComponentPage } from "../website/ComponentPage";
import { ComponentPending, componentHead, loadComponent } from "../website/component-route";

export const Route = createFileRoute("/components/$slug")({
  loader: ({params, location}) => loadComponent(params.slug, location, "components"),
  head: ({params}) => componentHead(params.slug),
  pendingComponent: () => <ComponentPending slug={Route.useParams().slug}/>,
  component: () => <ComponentPage slug={Route.useParams().slug}/>,
});
