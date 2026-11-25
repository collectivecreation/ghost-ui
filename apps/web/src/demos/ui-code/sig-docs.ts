// F2.2 single source of truth for signature doc data (lede, files, deps, usage, props, variants, a11y) (migrated from
// apps/web/src/routes/components.$slug.tsx; literals below are byte-identical
// to the pre-migration consts — verified by scripts, see evidence NOTES.md).
// Component MDX Preview/Code tabs import these modules; never paste copies.

export type SigSlug =
  | "button"
  | "tabs"
  | "postcard"
  | "layer-card"
  | "progress-clock"
  | "progress-background"
  | "banner";

export interface SigDoc {
  lede: string;
  files: string;
  deps: string;
  usage: string;
  props: [string, string, string][];
  variants: string[];
  a11y: string[];
}

export const SIG_DOCS: Record<SigSlug, SigDoc> = {
  button: {
    lede: "A clear next step, wherever you need it.",
    files: `src/components/ui/button.tsx
src/components/ui/button.css
src/lib/utils.ts
ui-tokens (registry dependency)`,
    deps: "Also install @base-ui/react, class-variance-authority, clsx, lucide-react, and tailwind-merge — the pinned versions are listed under Installation.",
    usage: `import { PlusIcon } from "lucide-react";

import { Button, IconButton } from "@/components/ui/button";

export default function Demo() {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
      <Button variant="ghost">Button</Button>
      <IconButton variant="ghost" aria-label="Add" icon={<PlusIcon size={16} />} />
      <Button variant="subtle">Button</Button>
      <IconButton variant="subtle" aria-label="Add" icon={<PlusIcon size={16} />} />
    </div>
  );
}`,
    props: [
      ["variant", '"ghost" | "subtle" | "solid" | "outline" | "destructive"', '"subtle"'],
      ["size", 'Button: "xs" | "sm" | "base" | "lg"; IconButton: "icon-xs" | "icon-sm" | "icon" | "icon-lg"', 'Button: "base"; IconButton: "icon"'],
      ["shape", '"base" | "square" | "circle"', '"base"'],
      ["asChild", "boolean", "false"],
      ["loading", "boolean", "false"],
      ["leadingIcon", "ReactNode", "—"],
      ["trailingIcon", "ReactNode", "—"],
      ["disabled", "boolean", "false"],
      ["children", "ReactNode", "required"],
    ],
    variants: [
      "Five variants from quiet ghost to solid primary emphasis and destructive action; subtle is the default.",
      "Four text sizes plus dedicated icon sizes; square and circle shapes for icon controls.",
      "Use leadingIcon or trailingIcon with text; use IconButton with an accessible name for icon-only controls.",
      "Loading shows a spinner, marks aria-busy, and keeps the control focusable but inert.",
    ],
    a11y: [
      "Base UI keeps native button semantics: Tab reaches it, Enter and Space activate it, and focus stays visible.",
      "Give icon-only buttons an accessible name, and keep labels short and unique.",
      "Use disabled for work that exists but is unavailable, never to hide the action entirely.",
    ],
  },
  tabs: {
    lede: "Switch between related views on the same page.",
    files: `src/components/ui/tabs.tsx
src/components/ui/tabs.css
src/lib/utils.ts
ui-tokens (registry dependency)`,
    deps: "Also install @base-ui/react — the pinned version is listed under Installation.",
    usage: `import { Tabs } from "@/components/ui/tabs";

export default function Demo() {
  return (
    <Tabs.Root variant="segmented" defaultValue="overview">
      <Tabs.List aria-label="Gallery views">
        <Tabs.Tab value="overview">Overview</Tabs.Tab>
        <Tabs.Tab value="activity">Activity</Tabs.Tab>
        <Tabs.Tab value="archived" disabled>Archived</Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="overview">Six components, one quiet page.</Tabs.Panel>
      <Tabs.Panel value="activity">Three saves this evening.</Tabs.Panel>
    </Tabs.Root>
  );
}`,
    props: [
      ["Root variant", '"segmented" | "line" | "ghost"', '"segmented"'],
      ["Root orientation", '"horizontal" | "vertical"', '"horizontal"'],
      ["Root width", '"content" | "full"', '"content"'],
      ["List itemWidth", '"content" | "equal"', '"content"'],
      ["Tab progress", "number (0–100)", "—"],
      ["Root size", '"base" | "sm"', '"base"'],
      ["Root value / defaultValue", "string", "—"],
      ["Root onValueChange", "(value: unknown) => void", "—"],
      ["List aria-label", "string", "required"],
      ["Tab value", "string", "required"],
      ["Tab disabled", "boolean", "false"],
      ["Panel value", "string", "required"],
    ],
    variants: [
      "Segmented is the default control; line keeps separate selected and hover underlines; ghost uses a quiet active background.",
      "Give a Tab a Panel with the same value to render content beneath the tab list.",
      "Mark unavailable views disabled; Base UI prevents selection.",
    ],
    a11y: [
      "Give the List an aria-label that describes the group, and keep each tab label short and unique.",
      "Base UI provides tab semantics and arrow-key movement out of the box.",
    ],
  },
  postcard: {
    lede: "A note with two sides. Made to send a little personality.",
    files: `src/components/ui/tokens.css
src/components/ui/postcard.css
src/components/ui/postcard.tsx
src/components/ui/postcard-only.tsx
src/components/ui/postcard-default.tsx
src/components/ui/postcard-progress.tsx`,
    deps: "Install @base-ui/react, motion, lucide-react, clsx, and tailwind-merge. Import the shared tokens before postcard.css. The component owns its layout; no Tailwind setup is required.",
    usage: `import { Postcard } from "@/components/ui/postcard";

export function Demo() {
  return (
    <Postcard
      front={{
        imageSrc: "/images/postcard_frontcover.webp",
        imageAlt: "A bicycle on a quiet road in the Santa Cruz mountains at dawn",
        quote: "a bicycle for the mind.",
        caption: "santa cruz mountains, 7:00 am.",
      }}
      back={{
        header: <p>I'm Steve.</p>,
        message: ["I work nights at a video game company. By day, my friend and I build a computer in a garage."],
        closing: "Stay hungry. Stay foolish.",
        senderLocation: "Los Altos, California",
        receiverLocation: "Somewhere, Earth",
      }}
    />
  );
}`,
    props: [
      ["front", "PostcardFrontData", "—"],
      ["back", "PostcardBackData (header, message, closing, address, stamp)", "—"],
      ["defaultFace", '"front" | "back"', '"front"'],
      ["variant", '"ghost" | "primary" | "progress"', '"ghost"'],
      ["showSwitcher", "boolean", "true"],
      ["autoplay", "boolean", "true"],
      ["autoplayInterval", "number", "8000"],
      ["flipKey", "string", '"f"'],
      ["activeFace", '"front" | "back"', "—"],
      ["onFaceChange", "(face: CardFace) => void", "—"],
      ["interactive", "boolean", "true"],
      ["isExpanded", "boolean", "false"],
      ["onExpandedChange", "(expanded: boolean) => void", "—"],
    ],
    variants: [
      "Turn the card over for a change of scenery: front carries the photograph, back carries the letter.",
      "PostcardOnly removes the face control and autoplay while keeping click and keyboard flipping.",
      "DefaultPostcard gives both faces an immediate paper surface.",
      "ProgressPostcard moves the autoplay timer into the active face background.",
      "Control the face with activeFace and onFaceChange, or set interactive false for a still card.",
      "Front imageEffect is none, misty, or vintage; the back sender clock ticks live when senderTimeZone is set.",
    ],
    a11y: [
      "Give imageAlt a useful description of the photograph.",
      "The switcher tabs are labeled Postcard face with Front and Back — flip by choosing a tab, clicking the card, or pressing F.",
      "Autoplay pauses on hover or focus and stays off when reduced motion is preferred; the expanded view closes with Escape.",
    ],
  },
  "layer-card": {
    lede: "Give related content a little structure.",
    files: `src/components/ui/tokens.css
src/components/ui/layer-card.tsx
src/components/ui/layer-card.css`,
    deps: "The card uses React and the shared Ghost UI tokens.",
    usage: `import { LayerCard } from "@/components/ui/layer-card";
import "@components/ui/tokens.css";

export function Demo() {
  return (
    <LayerCard title="Release checklist" description="Two items before launch." footer="Updated today">
      <p>Review copy and set the publish date.</p>
    </LayerCard>
  );
}`,
    props: [
      ["title", "string", "—"],
      ["description", "string", "—"],
      ["children", "ReactNode", "required"],
      ["footer", "ReactNode", "—"],
      ["variant", "\"basic\" | \"compact\"", "\"basic\""],
      ["className", "string", "—"],
    ],
    variants: [
      "Title, description, and footer are all optional — the optional-regions section below shows the full card beside the bare card.",
      "Set variant=\"compact\" and compose LayerCard.Secondary over LayerCard.Primary.",
    ],
    a11y: [
      "The title names the section for assistive technology; use aria-label for a custom name.",
      "Keep children and footer semantically meaningful; LayerCard provides structure but does not replace headings or labels for interactive controls.",
    ],
  },
  "progress-clock": {
    lede: "See completed work at a glance.",
    files: `src/components/ui/progress-clock.tsx
src/components/ui/progress-clock.css
src/lib/utils.ts`,
    deps: "Install the shared Ghost UI tokens and the pinned React dependencies listed under Installation.",
    usage: `import { Progress } from "@/components/ui/progress";

export function Demo() {
  return <Progress.Clock value={3} max={8} label="Tasks complete" />;
}`,
    props: [
      ["value", "number", "required"],
      ["max", "number", "100"],
      ["label", "string", "required"],
      ["shape", '"circle" | "rounded-square"', '"circle"'],
      ["size", '"sm" | "md" | "lg"', '"md"'],
      ["showValue", "boolean", "true"],
    ],
    variants: [
      "Choose a circle or rounded square. Both keep a small gap between the outline and fill.",
      "A positive completed target shows a checkmark. A zero target stays empty.",
    ],
    a11y: [
      "Set label to name the measured work. The progressbar announces the bounded value and target.",
      "The completed checkmark is decorative. The accessible text announces completion.",
    ],
  },
  "progress-background": {
    lede: "Show progress around the content that matters.",
    files: `src/components/ui/progress-background.tsx
src/components/ui/progress-background.css
src/lib/utils.ts`,
    deps: "Install the shared Ghost UI tokens and React dependencies listed under Installation.",
    usage: `import { Progress } from "@/components/ui/progress";

export function Demo() {
  return (
    <Progress.Background value={7} max={12} label="Checklist items reviewed">
      <div>
        <strong>Release checklist</strong>
        <p>5 items left to review</p>
      </div>
    </Progress.Background>
  );
}`,
    props: [
      ["value", "number", "required"],
      ["max", "number", "100"],
      ["children", "ReactNode", "required"],
      ["label", "string", '"Progress"'],
      ["className", "string", '""'],
      ["...props", "HTMLAttributes<HTMLElement>", "—"],
    ],
    variants: [
      "One container, whatever you put inside — the card never prescribes its content.",
      "Progress past the target marks overflow instead of clipping at full.",
      "A zero max renders the honest no-target state, never a full bar.",
      "The sections below exercise the tracker, overflow, and no-target states together.",
    ],
    a11y: [
      "Set label to name the measured work and include readable progress text in children.",
      "The component exposes a progressbar value, including a clear announcement when value exceeds max or no positive target exists.",
    ],
  },

  banner: {
    lede: "A quiet inline notice with calm pastel tones, an optional icon, title, and actions.",
    files: `src/components/ui/banner.tsx
src/components/ui/banner.css
design-system/tokens.css (for the --* color tokens)`,
    deps: "Also install lucide-react. The file imports the repo cn helper — copy src/lib/utils.ts too or adapt the import.",
    usage: `import { Button } from "@/components/ui/button";
import { Banner } from "@components/ui/banner";
import "@components/ui/banner.css";

export function Demo() {
  return (
    <div style={{ display: "grid", gap: 8 }}>
      <Banner tone="neutral">Sync finished for 3 lists.</Banner>
      <Banner tone="warning" title="Two categories need review">
        Grocery and transport are over pace.
      </Banner>
      <Banner
        tone="success"
        title="Budget is on track"
        actions={
          <Button variant="subtle" size="sm">
            Review
          </Button>
        }
      >
        Everything else looks calm this month.
      </Banner>
    </div>
  );
}`,
    props: [
      ["tone", '"neutral" | "primary" | "success" | "warning" | "danger"', '"neutral"'],
      ["title", "ReactNode", "—"],
      ["children", "ReactNode", "—"],
      ["icon", "ReactNode | null", "tone icon"],
      ["actions", "ReactNode", "—"],
      ["onDismiss", "() => void", "—"],
      ["dismissLabel", "string", '"Dismiss"'],
      ["role", '"status" | "alert"', '"status" ("alert" for danger)'],
      ["id", "string", "—"],
      ["className", "string", "—"],
    ],
    variants: [
      "Five tones with calm pastel surfaces: neutral, primary, success, warning, and danger.",
      "Title, actions, and dismiss are all optional — a bare banner is one quiet sentence.",
      "Pass icon={null} to drop the icon, or any node to replace it; the tone color follows.",
      "Dismiss is opt-in: without onDismiss there is no close button at all.",
    ],
    a11y: [
      "Danger banners announce with role alert; every other tone uses role status, and the whole notice announces atomically.",
      "Dismiss renders as a labeled button, and icon, title, and tone carry meaning together — never color alone.",
    ],
  },
}
