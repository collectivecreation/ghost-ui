import { Pagination } from "@/components/ui/pagination";
import { SiteLink } from "../website/SiteLink";
import type { AdjacentPage } from "./navigation";

export interface DocsFooterProps {
  previous?: AdjacentPage;
  next?: AdjacentPage;
}

export function DocsFooter({ previous, next }: DocsFooterProps) {
  if (!previous && !next) return null;
  return <Pagination.Navigation className="web-docs-footer"
    previous={previous && {...previous, render:<SiteLink to={previous.href} variant="plain" icon={false}/>}}
    next={next && {...next, render:<SiteLink to={next.href} variant="plain" icon={false}/>}}
  />;
}
