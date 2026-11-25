import type { ComponentType } from "react";
import type { TableOfContentsItem } from "./TableOfContents";

// F2.1: all 8 docs bodies migrated to `apps/web/content/docs/*.mdx`, served
// MDX-first by `routes/docs.$slug.tsx`. This record remains as the typed
// fallback contract (empty: every known slug has MDX); unknown slugs 404.

export interface DocContent {
  crumb: string;
  title: string;
  lede: string;
  toc: TableOfContentsItem[];
  Body: ComponentType;
}

export const DOC_CONTENT: Record<string, DocContent> = {};
