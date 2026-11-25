import { ArrowLeft, ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/components/ui/link";
import { CopyPageActions } from "./CopyPageActions";
import { Tooltip } from "@/components/ui/tooltip";
import type { AdjacentPage } from "./navigation";
import type { SourceMetadata } from "./source";

export interface PageActionsProps {
  markdown: string;
  pageUrl: string;
  markdownUrl: string;
  title: string;
  source?: SourceMetadata;
  previous?: AdjacentPage;
  next?: AdjacentPage;
  compact?: boolean;
  disabled?: boolean;
}

function AdjacentLink({ page, direction, small = false }: { page: AdjacentPage; direction: "previous" | "next"; small?: boolean }) {
  const label = `${direction === "previous" ? "Previous" : "Next"}: ${page.label}`;
  const icon = direction === "previous" ? <ArrowLeft aria-hidden="true" /> : <ArrowRight aria-hidden="true" />;
  return (
    <Tooltip.Root>
      <Tooltip.Trigger
        render={
          <Link
            href={page.href}
            variant="plain"
            icon={false}
            underline="none"
            className={buttonVariants({ size: small ? "icon-sm" : "icon", variant: "ghost", className: "web-page-action-link" })}
            data-icon-only="true"
            aria-label={label}
            title={label}
          >{icon}</Link>
        }
      />
      <Tooltip.Portal>
        <Tooltip.Positioner sideOffset={6}>
          <Tooltip.Popup>{label}</Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

export function PageNavigation({previous, next}: Pick<PageActionsProps, "previous" | "next">) {
  if (!previous && !next) return null;
  return <Tooltip.Provider><nav aria-label="Page navigation" style={{display:"flex", alignItems:"center", gap:4}}>
    {previous && <AdjacentLink page={previous} direction="previous" small/>}
    {next && <AdjacentLink page={next} direction="next" small/>}
  </nav></Tooltip.Provider>;
}

export function PageActions({
  markdown,
  pageUrl,
  markdownUrl,
  title,
  source,
  previous,
  next,
  compact = false,
  disabled = false,
}: PageActionsProps) {
  const resolvedPageUrl = resolveClientUrl(pageUrl);
  const resolvedMarkdownUrl = resolveClientUrl(markdownUrl);
  return (
    <Tooltip.Provider>
      <div className="web-page-actions" data-compact={compact ? "true" : undefined} data-markdown-url={markdownUrl} aria-label={`Actions for ${title}`}>
        <CopyPageActions
          markdown={markdown}
          pageUrl={resolvedPageUrl}
          markdownUrl={resolvedMarkdownUrl}
          githubUrl={source?.githubUrl}
          baseUIUrl={source?.baseUI}
          title={title}
          compact={compact}
          disabled={disabled || markdown.trim().length === 0}
          previous={previous}
          next={next}
        />
        {previous ? <AdjacentLink page={previous} direction="previous" /> : null}
        {next ? <AdjacentLink page={next} direction="next" /> : null}
      </div>
    </Tooltip.Provider>
  );
}

function resolveClientUrl(value: string): string {
  if (/^https?:\/\//i.test(value) || typeof window === "undefined") return value;
  try {
    return new URL(value, window.location.origin).toString();
  } catch {
    return value;
  }
}
