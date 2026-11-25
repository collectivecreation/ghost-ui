// P0 shared specimen registry: one entry per component.
// Existing per-component modules (demos/ui/*, demos/library/*) already own the
// working JSX. This file joins them with inventory metadata + code strings so
// gallery, docs, and the new /design routes import one owner.
// Boundary-clean: imports only apps/web + shared src/components/ui.
// Never imports design/ (see scripts/check-web-boundary.mjs).
import { COMPONENT_BY_SLUG, COMPONENT_SECTIONS } from "../inventory";
import { demos } from "../demos/registry";
import { baseCode } from "../demos/demo-code";

export type SpecimenGroup = "ghost" | "base" | "foundations" | "pages";

export interface Specimen {
  /** Stable artboard id = inventory slug (e.g. "postcard", "button"). */
  id: string;
  title: string;
  group: SpecimenGroup;
  kind: "component" | "docs" | "tokens" | "page";
  width: number;
  height: number;
  /** Inventory slug for /components/<slug> links. Empty for pure pages. */
  slug: string;
  hasDemo: boolean;
  /** Code excerpt for the Code tab; sig pages own their own source. */
  code?: string;
}

function groupFor(slug: string): SpecimenGroup {
  const entry = COMPONENT_BY_SLUG[slug];
  if (!entry) return "pages";
  // Base UI-backed specimens are now individually owned. The inventory
  // keeps their source paths deliberately free of an aggregate marker.
  if (entry.source.startsWith("src/components/ui/") && !entry.source.includes("→")) return "base";
  return "ghost";
}

function sizeFor(group: SpecimenGroup): { width: number; height: number } {
  if (group === "ghost") return { width: 620, height: 620 };
  return { width: 620, height: 560 };
}

function titleFor(slug: string): string {
  return COMPONENT_BY_SLUG[slug]?.label ?? slug;
}

// One specimen per inventory entry, in inventory order.
export const SPECIMENS: Specimen[] = COMPONENT_SECTIONS.flatMap((section) =>
  section.entries.map((entry) => {
    const group = groupFor(entry.slug);
    const size = sizeFor(group);
    return {
      id: entry.slug,
      title: entry.label,
      group,
      kind: "component" as const,
      width: size.width,
      height: size.height,
      slug: entry.slug,
      hasDemo: Boolean(demos[entry.slug]),
      code: baseCode[entry.slug],
    };
  }),
);

export const SPECIMEN_BY_ID: Record<string, Specimen> = Object.fromEntries(
  SPECIMENS.map((s) => [s.id, s]),
);

// Pure design pages served by /design/* (no inventory slug).
export const DESIGN_PAGES: Specimen[] = [
  { id: "canvas", title: "Canvas", group: "pages", kind: "page", width: 1440, height: 900, slug: "", hasDemo: false },
  { id: "sitemap", title: "Sitemap", group: "pages", kind: "page", width: 1100, height: 900, slug: "", hasDemo: false },
  { id: "system", title: "Design system", group: "foundations", kind: "tokens", width: 1100, height: 1150, slug: "", hasDemo: false },
];

for (const page of DESIGN_PAGES) SPECIMEN_BY_ID[page.id] = page;

export function getSpecimen(id: string): Specimen | undefined {
  return Object.hasOwn(SPECIMEN_BY_ID, id) ? SPECIMEN_BY_ID[id] : undefined;
}

// P3 redirect map: legacy studio `<id>.html` → single-surface route.
// Rule-based so every *.html resolves without a 100-entry table:
// - canvas/sitemap/design-system → /design/*
// - getting-started → /docs/installation; home/foundations/principles → app equivalents
// - <slug>--* suffixes strip to the inventory slug → /design/<slug>
// - unknown ids fall back to /design (never a dead annotation link).
const LEGACY_PAGE_MAP: Record<string, string> = {
  "canvas.html": "/design",
  "sitemap.html": "/design/sitemap",
  "design-system.html": "/design/system",
  "index.html": "/",
  "getting-started.html": "/docs/installation",
  "home--desktop--default.html": "/",
  "home--mobile--default.html": "/",
  "home--desktop--dark.html": "/",
  "foundations--desktop--default.html": "/design/system",
  "principles.html": "/docs/principles",
  "design-skill.html": "/docs/skill",
  "website--desktop--default.html": "/design/system",
  "component--desktop--default.html": "/",
  "component--mobile--default.html": "/",
};

const LEGACY_COMPONENT_MAP: Record<string, string> = {
  "ghost-tabs": "tabs",
  "ui-tabs": "tabs",
  "harvey-ball": "progress",
  "progress-clock": "progress",
  "progress-card": "progress",
  "progress-background": "progress",
};

function slugFromLegacyId(id: string): string {
  // Strip known studio suffixes: --base--default, --docs--base,
  // --docs--default, --desktop--default, --desktop--front, etc.
  const bare = id.replace(/\.html$/, "");
  for (const suffix of ["--docs--base", "--docs--default", "--base--default"]) {
    if (bare.endsWith(suffix)) return bare.slice(0, -suffix.length);
  }
  const m = bare.match(/^(.*)--(desktop|mobile)--(default|dark|front|complete|overflow|disabled)$/);
  if (m) return m[1];
  return bare;
}

export function redirectForLegacyFile(file: string): string {
  const base = file.split("/").pop() ?? file;
  const direct = Object.hasOwn(LEGACY_PAGE_MAP, base) ? LEGACY_PAGE_MAP[base] : undefined;
  if (direct) return direct;
  const slug = slugFromLegacyId(base);
  if (Object.hasOwn(SPECIMEN_BY_ID, slug)) return `/design/${slug}`;
  // base- prefix variants (e.g. button--base--default.html already handled);
  // Legacy studio alias: old Ghost Tabs artboards resolve to the canonical
  // Tabs page. Keep both spellings while historical files are still linked.
  const canonical = Object.hasOwn(LEGACY_COMPONENT_MAP, slug) ? LEGACY_COMPONENT_MAP[slug] : undefined;
  if (canonical && Object.hasOwn(SPECIMEN_BY_ID, canonical)) return `/design/${canonical}`;
  return "/design";
}

/** Files that only resolve to the generic /design fallback (no exact page). */
export function unresolvedLegacyFiles(files: string[]): string[] {
  return files.filter((f) => {
    const base = f.split("/").pop() ?? f;
    return !Object.hasOwn(LEGACY_PAGE_MAP, base) && redirectForLegacyFile(f) === "/design";
  });
}

export { titleFor };
