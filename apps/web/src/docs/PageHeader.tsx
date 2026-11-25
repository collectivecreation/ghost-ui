import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type CSSProperties } from "react";
import { TableOfContents, type TableOfContentsItem } from "./TableOfContents";
import { PageActions, type PageActionsProps } from "./PageActions";

export interface PageHeaderProps {
  /** Ordered trail segments, first (root) to current page, as <li> items. */
  crumbs: ReactNode[];
  title: ReactNode;
  description?: ReactNode;
  /** Existing caller-owned actions for non-documentation pages. */
  actions?: ReactNode;
  /** The docs action master stays mounted while its compact state changes. */
  pageActions?: Omit<PageActionsProps, "compact">;
  /** A single docs TOC adapter instance. It owns heading observation. */
  tocItems?: TableOfContentsItem[];
}

export function PageHeader({
  crumbs,
  title,
  description,
  actions,
  pageActions,
  tocItems,
}: PageHeaderProps) {
  const sentinelRef = useRef<HTMLSpanElement>(null);
  const [compact, setCompact] = useState(false);
  const slotRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const tocRef = useRef<HTMLDivElement>(null);
  const [geometry, setGeometry] = useState({ left: 0, width: 0, fullHeight: 0, tocHeight: 0, headerHeight: 0, dividerStart: 0, dividerEnd: 0 });

  useLayoutEffect(() => {
    function measure() {
      const slot = slotRef.current;
      const header = headerRef.current;
      if (!slot || !header) return;
      const rect = slot.getBoundingClientRect();
      const headerRect = header.getBoundingClientRect();
      const outerRect = slot.closest(".web-main")?.getBoundingClientRect() ?? rect;
      const headerHeight = headerRect.height;
      const margin = parseFloat(window.getComputedStyle(header).marginBottom) || 0;
      const tocHeight = tocRef.current?.getBoundingClientRect().height ?? 0;
      setGeometry(previous => {
        const next = { left: rect.left, width: rect.width, headerHeight,
          dividerStart: Math.max(0, rect.left - outerRect.left),
          dividerEnd: Math.max(0, outerRect.right - rect.right),
          fullHeight: compact ? previous.fullHeight : headerHeight + margin,
          tocHeight: compact ? previous.tocHeight : tocHeight };
        return Object.keys(next).every(key => next[key as keyof typeof next] === previous[key as keyof typeof previous]) ? previous : next;
      });
    }
    measure();
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : undefined;
    if (slotRef.current) observer?.observe(slotRef.current);
    if (headerRef.current) observer?.observe(headerRef.current);
    if (tocRef.current) observer?.observe(tocRef.current);
    window.addEventListener("resize", measure);
    return () => { observer?.disconnect(); window.removeEventListener("resize", measure); };
  }, [compact, title, description]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || typeof IntersectionObserver === "undefined") return;
    const query = window.matchMedia("(max-width: 700px)");
    let observer: IntersectionObserver;
    function observe() {
      observer?.disconnect();
      const offset = query.matches ? 66 : 0;
      observer = new IntersectionObserver(
        ([entry]) => setCompact(entry ? entry.boundingClientRect.top < offset : false),
        { rootMargin: `-${offset}px 0px 0px` },
      );
      observer.observe(sentinel!);
    }
    observe();
    query.addEventListener("change", observe);
    return () => { observer.disconnect(); query.removeEventListener("change", observe); };

  }, []);

  const hasToc = Array.isArray(tocItems) && tocItems.length > 0;

  return (
    <div className="web-pagehead-shell" data-sticky={compact ? "true" : undefined}
      style={{ "--web-header-left": `${geometry.left}px`, "--web-header-width": `${geometry.width}px`, "--web-compact-header-height": `${geometry.headerHeight}px`, "--web-divider-start": `${geometry.dividerStart}px`, "--web-divider-end": `${geometry.dividerEnd}px` } as CSSProperties}>
      <span ref={sentinelRef} className="web-pagehead-sentinel" aria-hidden="true" />
      <div ref={slotRef} className="web-pagehead-slot" style={geometry.fullHeight ? { minHeight: geometry.fullHeight } : undefined}>
      <header ref={headerRef} className="web-pagehead">
        <nav aria-label="Breadcrumb" className="web-pagehead-crumb">
          <ol>
            {crumbs.map((crumb, index) => (
              <li key={index}>{crumb}</li>
            ))}
          </ol>
        </nav>
        <div className="web-pagehead-head">
          <h1>{title}</h1>
          {description != null && description !== "" ? (
            <p className="web-pagehead-desc">{description}</p>
          ) : null}
        </div>
        {pageActions ? (
          <PageActions {...pageActions} compact={compact} />
        ) : actions ? <div className="web-pagehead-actions">{actions}</div> : null}
      </header>
      </div>
      {hasToc ? (
        <div className="web-pagehead-toc-slot" style={geometry.tocHeight ? { minHeight: geometry.tocHeight } : undefined}>
        <div ref={tocRef} className="web-pagehead-toc">
          <TableOfContents items={tocItems} compact="select" />
        </div>
        </div>
      ) : null}
    </div>
  );
}
