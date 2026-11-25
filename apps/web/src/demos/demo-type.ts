import type { ComponentType } from "react";

// Contract for P1b-2 demo registry fragments (coordinator-owned).
// Each fragment (registry-ui.ts, registry-base.ts) exports:
//   export const demosUi: DemoMap;  // resp. demosBase
// Keys are inventory slugs. registry.ts merges both; components.$slug.tsx
// renders the match or the placeholder for unknown slugs.
export interface DemoEntry {
  title: string;
  Component: ComponentType;
  Thumbnail?: ComponentType;
  /** Homepage tile specimen. Falls back to Thumbnail when absent. */
  Tile?: ComponentType;
}

export type DemoMap = Record<string, DemoEntry>;
