import { createFileRoute, redirect } from "@tanstack/react-router";
import { canonicalCatalogHref } from "../lib/catalog-paths";

export const Route = createFileRoute("/libraries/")({
  beforeLoad: ({location}) => {
    throw redirect({ href: canonicalCatalogHref("/libraries" + location.searchStr + (location.hash ? `#${location.hash}` : "")), statusCode: 301 });
  },
});
