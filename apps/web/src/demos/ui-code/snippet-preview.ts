// F2.2 single source of truth for signature preview code strings (migrated from
// apps/web/src/routes/components.$slug.tsx; literals below are byte-identical
// to the pre-migration consts — verified by scripts, see evidence NOTES.md).
// Component MDX SnippetPreview/Code tabs import these modules; never paste copies.

// Button and Tabs previews render the same sig demo module shown in the
// Code tab (single source, same as the base ?raw pattern); other literals
// below stay hand-mirrored to their inline previews.
import buttonExampleSource from "../ui/button.tsx?raw";
import tabsExampleSource from "../ui/tabs.tsx?raw";

export const BUTTON_PREVIEW_CODE = buttonExampleSource;

export const TABS_PREVIEW_CODE = tabsExampleSource;

// The rendered postcard and its code tab share the same example.
import postcardExampleSource from "../ui/postcard.tsx?raw";
export const POSTCARD_PREVIEW_CODE = postcardExampleSource;

import postcardOnlyExampleSource from "../ui/postcard-only.tsx?raw";
import postcardDefaultExampleSource from "../ui/postcard-default.tsx?raw";
import postcardProgressExampleSource from "../ui/postcard-progress.tsx?raw";

export const POSTCARD_ONLY_PREVIEW_CODE = postcardOnlyExampleSource;
export const POSTCARD_DEFAULT_PREVIEW_CODE = postcardDefaultExampleSource;
export const POSTCARD_PROGRESS_PREVIEW_CODE = postcardProgressExampleSource;

export const LAYER_PREVIEW_CODE = `<LayerCard
  title="Weekend reading"
  description="Three chapters queued for tonight."
  footer="Updated this evening"
>
  <ul className="web-list">
    <li>The quiet garden <span className="web-muted">Chapter 4</span></li>
    <li>A field guide to rain <span className="web-muted">Chapter 5</span></li>
  </ul>
</LayerCard>`;

export const PROGRESS_PREVIEW_CODE = `<Progress.Background value={7} max={12} label="Checklist items reviewed">
  <div className="web-between">
    <div>
      <strong>Release checklist</strong>
      <p className="web-note">5 items left to review</p>
    </div>
    <ProgressClock value={7} max={12} label="Items reviewed" size="sm" />
  </div>
</Progress.Background>`;
