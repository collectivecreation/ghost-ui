import { forwardRef } from "react";
import { createLink } from "@tanstack/react-router";
import { Link as GhostLink, type LinkProps } from "../../../../src/components/ui/link";

const SiteLinkBase = forwardRef<HTMLAnchorElement, LinkProps>(function SiteLinkBase(
  { variant = "plain", ...props },
  ref,
) {
  return <GhostLink {...props} ref={ref} variant={variant} />;
});

export const SiteLink = createLink(SiteLinkBase);
