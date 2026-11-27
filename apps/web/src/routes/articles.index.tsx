import { createFileRoute, redirect } from "@tanstack/react-router";
import { canonicalCatalogHref } from "../lib/catalog-paths";

export const Route = createFileRoute("/articles/")({
  beforeLoad: ({location}) => {
    throw redirect({ href: canonicalCatalogHref("/articles" + location.searchStr + (location.hash ? `#${location.hash}` : "")), statusCode: 301 });
  },
});
