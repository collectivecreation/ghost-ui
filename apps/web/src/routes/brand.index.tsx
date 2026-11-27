import { createFileRoute, redirect } from "@tanstack/react-router";
import { canonicalCatalogHref } from "../lib/catalog-paths";

export const Route = createFileRoute("/brand/")({
  beforeLoad: ({location}) => {
    throw redirect({ href: canonicalCatalogHref("/brand" + location.searchStr + (location.hash ? `#${location.hash}` : "")), statusCode: 301 });
  },
});
