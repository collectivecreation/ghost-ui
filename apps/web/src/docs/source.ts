// Deliberately empty: page URLs use the current request/client origin. This
// export keeps stale development-module imports harmless during HMR.
export const DOCS_SITE_ORIGIN = "";
export const GITHUB_REPOSITORY = "https://github.com/collectivecreation/ghost-ui";
export const GITHUB_DEFAULT_BRANCH = "main";
import { REPOSITORY_PUBLIC } from "../site";

export function githubSourceHref(path?: string): string | undefined {
  return REPOSITORY_PUBLIC && path ? `${GITHUB_REPOSITORY}/blob/${GITHUB_DEFAULT_BRANCH}/${path}` : undefined;
}

export interface SourceMetadata {
  path?: string;
  githubUrl?: string;
  baseUI?: string;
}

import componentManifest from "../../../../src/components/ui/component-manifest.json";

type ManifestComponent = {
  exportName?: string;
  source?: string;
};

const manifestComponents = (componentManifest.components as ManifestComponent[]).filter(
  (component): component is ManifestComponent & { source: string } => typeof component.source === "string",
);

function normalizeExport(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

// Verified against the current imports under src/components/ui on 2026-10-01.
// Multi-primitive files only expose a relation when the export name identifies
// the matching primitive; this prevents guessed Base UI links.
const BASE_UI_IMPORTS: Record<string, string[]> = {
  "src/components/ui/accordion.tsx": ["accordion"],
  "src/components/ui/alert-dialog.tsx": ["alert-dialog"],
  "src/components/ui/autocomplete.tsx": ["autocomplete"],
  "src/components/ui/avatar.tsx": ["avatar"],
  "src/components/ui/button.tsx": ["button"],
  "src/components/ui/checkbox-group.tsx": ["checkbox-group"],
  "src/components/ui/checkbox.tsx": ["checkbox"],
  "src/components/ui/collapsible.tsx": ["collapsible"],
  "src/components/ui/combobox.tsx": ["combobox"],
  "src/components/ui/command.tsx": ["autocomplete"],
  "src/components/ui/components.tsx": ["dialog", "tabs"],
  "src/components/ui/context-menu.tsx": ["context-menu"],
  "src/components/ui/dialog.tsx": ["dialog"],
  "src/components/ui/drawer.tsx": ["drawer"],
  "src/components/ui/dropdown-menu.tsx": ["menu"],
  "src/components/ui/field.tsx": ["field"],
  "src/components/ui/fieldset.tsx": ["fieldset"],
  "src/components/ui/form.tsx": ["form"],
  "src/components/ui/input.tsx": ["input"],
  "src/components/ui/menubar.tsx": ["menubar"],
  "src/components/ui/meter.tsx": ["meter"],
  "src/components/ui/navigation-menu.tsx": ["navigation-menu"],
  "src/components/ui/number-field.tsx": ["number-field"],
  "src/components/ui/otp-field.tsx": ["otp-field"],
  "src/components/ui/popover.tsx": ["popover"],
  "src/components/ui/preview-card.tsx": ["preview-card"],
  "src/components/ui/progress.tsx": ["progress"],
  "src/components/ui/radio-group.tsx": ["radio", "radio-group"],
  "src/components/ui/scroll-area.tsx": ["scroll-area"],
  "src/components/ui/select.tsx": ["select"],
  "src/components/ui/separator.tsx": ["separator"],
  "src/components/ui/slider.tsx": ["slider"],
  "src/components/ui/switch.tsx": ["switch"],
  "src/components/ui/tabs.tsx": ["tabs"],
  "src/components/ui/toast.tsx": ["toast"],
  "src/components/ui/toggle-group.tsx": ["toggle-group"],
  "src/components/ui/toggle.tsx": ["toggle"],
  "src/components/ui/toolbar.tsx": ["toolbar"],
  "src/components/ui/tooltip.tsx": ["tooltip"],
};

function sourcePathFromEntry(entry: { source: string }): string | undefined {
  const [rawPath, rawExport] = entry.source.split(" → ", 2);
  const path = rawPath?.trim();
  const exportName = rawExport?.trim() || path?.split("/").at(-1)?.replace(/\.tsx$/, "");
  if (!path) return undefined;
  if (path === "registry/ui/calendar/calendar.tsx") return path;
  if (!path.startsWith("src/components/ui/")) return undefined;

  // The calendar registry item is intentionally not represented by the old
  // uppercase inventory path. It is the source users install and inspect.
  if (normalizeExport(exportName ?? "") === "calendar" && !path.endsWith(".tsx")) {
    return "registry/ui/calendar/calendar.tsx";
  }

  const candidate = path.endsWith(".tsx") ? path : `${path}.tsx`;
  if (manifestComponents.some((component) => component.source === candidate)) return candidate;

  const normalizedExport = normalizeExport(exportName ?? "");
  const byExport = manifestComponents.find(
    (component) => normalizeExport(component.exportName ?? "") === normalizedExport,
  );
  return byExport?.source;
}

export function sourceMetadata(entry: { source: string }, docPath?: string): SourceMetadata {
  const [, rawExport] = entry.source.split(" → ", 2);
  const path = sourcePathFromEntry(entry) ?? docPath;
  if (!path) return {};
  const inferredExport = rawExport?.trim() || entry.source.split("/").at(-1)?.replace(/\.tsx$/, "");
  const exportName = normalizeExport(inferredExport ?? "");
  const imported = BASE_UI_IMPORTS[path] ?? [];
  const base = imported.length === 1
    ? imported[0]
    : imported.find((candidate) => exportName.includes(candidate.replace(/-/g, "")));
  return {
    path,
    githubUrl: githubSourceHref(path),
    baseUI: base ? `https://base-ui.com/react/components/${base}#api-reference` : undefined,
  };
}
