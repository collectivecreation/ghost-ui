import { createFileRoute } from "@tanstack/react-router";
import { catalogOverviewHead, ComponentsIndex } from "../website/ComponentsIndex";

export const Route = createFileRoute("/ai-elements/overview")({
  head: () => catalogOverviewHead("ai-elements"),
  component: () => <ComponentsIndex section="ai-elements"/>,
});
