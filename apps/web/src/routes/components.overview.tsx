import { createFileRoute } from "@tanstack/react-router";
import { catalogOverviewHead, ComponentsIndex } from "../website/ComponentsIndex";

export const Route = createFileRoute("/components/overview")({
  head: () => catalogOverviewHead("components"),
  component: () => <ComponentsIndex section="components"/>,
});
