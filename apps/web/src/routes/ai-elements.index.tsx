import { createFileRoute, redirect } from "@tanstack/react-router";
import { canonicalCatalogHref } from "../lib/catalog-paths";

export const Route = createFileRoute("/ai-elements/")({
  beforeLoad: ({location}) => {
    throw redirect({ href: canonicalCatalogHref("/ai-elements" + location.searchStr + (location.hash ? `#${location.hash}` : "")), statusCode: 301 });
  },
});
