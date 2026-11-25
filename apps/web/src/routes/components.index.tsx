import {createFileRoute} from "@tanstack/react-router";
import {pageMetadata} from "../brand/seo";
import {ComponentsIndex} from "../website/ComponentsIndex";

export const Route = createFileRoute("/components/")({
  head: () => pageMetadata("/components", "Components · Ghost UI", "Find AI and UI components by name and purpose."),
  component: ComponentsIndex,
});
