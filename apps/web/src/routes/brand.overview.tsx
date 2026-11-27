import {createFileRoute} from "@tanstack/react-router";
import {BrandGuidelines} from "../brand/BrandPages";
import {pageMetadata} from "../brand/seo";

export const Route = createFileRoute("/brand/overview")({
  head: () => pageMetadata("/brand/overview", "Brand guidelines · Ghost UI", "A quiet kind of presence. The Ghost UI identity, voice, and visual language."),
  component: BrandGuidelines,
});
