import { createFileRoute, redirect } from "@tanstack/react-router";
import { canonicalCatalogHref } from "../lib/catalog-paths";

export const Route = createFileRoute("/components/")({
  beforeLoad: ({location}) => {
    throw redirect({ href: canonicalCatalogHref("/components" + location.searchStr + (location.hash ? `#${location.hash}` : "")), statusCode: 301 });
  },
});
