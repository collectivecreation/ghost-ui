// App-owned navigation inventory.
//
// The app builds its sidebar and placeholder routes from this static table.
// It does not import the retired root-site catalog or docs components. Every
// entry names the real library export it will document; slugs are kebab-case
// and stable.
//
// Button / Tabs document the library components (`Button`, `Tabs` in
//   `src/components/ui/`, Base UI behavior with owned styling) under canonical
//   slugs; the old `base-button` / `base-tabs` slugs redirect there.
// - Blocks note: block-level compositions (postcard, layer-card,
//   progress-background, charts) are surfaced under Data Display, not a separate
//   Blocks section. Table, grid/flow/surface primitives have no slugs yet.

export interface ComponentEntry {
  slug: string;
  label: string;
  /** Library provenance, e.g. "src/components/ui/Dialog". */
  source: string;
  /** Recently added (shows the New badge). */
  isNew?: boolean;
  /** Surfaced in featured placements. */
  featured?: boolean;
}

export function sentenceCaseComponentName(value: string): string {
  return value.replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2").replace(/([a-z\d])([A-Z])/g, "$1 $2").split(" ").map((word, index) => {
    if (index === 0 || /^(AI|OTP|UI|API)$/.test(word)) return word;
    return word.toLocaleLowerCase();
  }).join(" ");
}

export interface ComponentSection {
  id: string;
  heading: string;
  /** One-line intent for the section. */
  blurb?: string;
  entries: ComponentEntry[];
}

const editorial = (slug: string, label: string, exportName: string): ComponentEntry => ({
  slug,
  label,
  source: `src/components/ui/${slug}.tsx → ${exportName}`,
});

const foundation = (slug: string, exportName: string): ComponentEntry => ({
  slug,
  label: exportName.replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2").replace(/([a-z])([A-Z])/g, "$1 $2"),
  source: `src/components/ui/${slug}.tsx → ${exportName}`,
});

const COMPONENT_SECTION_SOURCE: ComponentSection[] = [
  {
    id: "actions-inputs",
    heading: "Actions and inputs",
    blurb: "Controls and inputs that trigger actions or collect data.",
    entries: [
      {
        slug: "button",
        label: "Button",
        source: "src/components/ui/button.tsx → Button",
        featured: true,
      },
      foundation("button-group", "ButtonGroup"),
      foundation("input", "Input"),
      foundation("textarea", "Textarea"),
      { ...foundation("file-upload", "FileUpload"), isNew: true },
      { slug: "emoji-icon-picker", label: "Emoji Icon Picker", source: "src/components/ui/emoji-icon-picker.tsx", isNew: true },
      foundation("input-group", "InputGroup"),
      {slug:"label",label:"Label",source:"src/components/ui/label.tsx → Label",isNew:true},
      foundation("field", "Field"),
      foundation("fieldset", "Fieldset"),
      foundation("form", "Form"),
      foundation("checkbox", "Checkbox"),
      foundation("checkbox-group", "CheckboxGroup"),
      foundation("radio-group", "RadioGroup"),
      { ...foundation("choice-group", "ChoiceGroup"), isNew: true },
      { ...foundation("tag-group", "TagGroup"), isNew: true },
      { ...foundation("tag-item", "TagItem"), isNew: true },
      foundation("switch", "Switch"),
      foundation("slider", "Slider"),
      foundation("fill-in-the-blank", "FillInTheBlank"),
      foundation("ranking-field", "RankingField"),
      foundation("signature", "Signature"),
      foundation("choice-matrix", "ChoiceMatrix"),
      foundation("rating", "Rating"),
      foundation("number-field", "NumberField"),
      { ...foundation("stepper", "Stepper"), isNew: true },
      foundation("otp-field", "OTPField"),
      foundation("select", "Select"),
      foundation("combobox", "Combobox"),
      foundation("autocomplete", "Autocomplete"),
      foundation("command", "Command"),
      foundation("tag-input", "TagInput"),
      foundation("dropdown-menu", "DropdownMenu"),
      foundation("context-menu", "ContextMenu"),
      foundation("toolbar", "Toolbar"),
      foundation("toggle", "Toggle"),
      foundation("toggle-group", "ToggleGroup"),
    ],
  },
  {
    id: "navigation",
    heading: "Navigation",
    blurb: "Wayfinding between views, menus, and regions.",
    entries: [
      {
        slug: "tabs",
        label: "Tabs",
        source: "src/components/ui/tabs.tsx → Tabs",
      },
      foundation("navigation-menu", "NavigationMenu"),
      foundation("menubar", "Menubar"),
      foundation("drawer", "Drawer"),
      foundation("scroll-area", "ScrollArea"),
      {
        slug: "breadcrumb",
        label: "Breadcrumb",
        source: "src/components/ui/breadcrumb.tsx → Breadcrumb",
        isNew: true,
      },
    ],
  },
  {
    id: "data-display",
    heading: "Data display",
    blurb: "Cards, charts, and indicators that present data.",
    entries: [
      foundation("table", "Table"),
      foundation("attachment", "Attachment"),
      { slug: "data-grid", label: "DataGrid", source: "src/components/ui/data-grid.tsx" },
      { ...foundation("kanban", "Kanban"), isNew: true },
      { ...foundation("diagram", "Diagram"), isNew: true },
      { ...foundation("node-canvas", "NodeCanvas"), isNew: true },
      { ...editorial("node-card", "Node card", "NodeCard"), isNew: true },
      { ...foundation("node-port", "NodePort"), isNew: true },
      { ...editorial("node-path", "Node path", "NodePath"), isNew: true },
      { slug: "date-picker", label: "DatePicker", source: "src/components/ui/date-picker.tsx" },
      { slug: "date-input", label: "DateInput", source: "src/components/ui/date-input.tsx" },
      { slug: "time-input", label: "Time input", source: "src/components/ui/time-input.tsx" },
      { slug: "time-picker", label: "Time picker", source: "src/components/ui/time-picker.tsx" },
      { slug: "pagination", label: "Pagination", source: "src/components/ui/pagination.tsx" },
      { slug: "calendar", label: "Calendar", source: "src/components/ui/calendar.tsx → Calendar" },
      { ...foundation("timeline", "Timeline"), isNew: true },
      {slug:"carousel",label:"Carousel",source:"src/components/ui/carousel.tsx → Carousel",isNew:true},
      {slug:"resizable",label:"Resizable",source:"src/components/ui/resizable.tsx → Resizable",isNew:true},
      {slug:"audio-player",label:"Audio player",source:"src/components/ui/audio-player.tsx → AudioPlayer",isNew:true},
      {slug:"audio-recorder",label:"Audio recorder",source:"src/components/ui/audio-recorder.tsx → AudioRecorder",isNew:true},
      {slug:"card",label:"Card",source:"src/components/ui/card.tsx → Card",isNew:true},
      {slug:"item",label:"Item",source:"src/components/ui/item.tsx → Item",isNew:true},
      foundation("avatar", "Avatar"),
      foundation("badge", "Badge"),
      foundation("meter", "Meter"),
      foundation("kbd", "Kbd"),
      { ...editorial("layer-card", "Layer card", "LayerCard"), featured: true },
      {
        slug: "postcard",
        label: "Postcard",
        source: "src/components/ui/postcard.tsx → Postcard",
        featured: true,
      },
      { slug:"chart",label:"Chart",source:"src/components/ui/chart.tsx → Chart",isNew:true },
      {
        slug: "snippet-preview",
        label: "SnippetPreview",
        source: "src/components/ui/snippet-preview.tsx → SnippetPreview",
      },
      foundation("preview-card", "PreviewCard"),
      { slug: "scroll-spy", label: "Scroll spy", source: "src/components/ui/scroll-spy.ts → ScrollSpy", isNew: true },
      { slug: "table-of-contents", label: "Table of contents", source: "src/components/ui/table-of-contents.tsx → TableOfContents" },
      { slug: "tree-view", label: "Tree view", source: "src/components/ui/tree-view.tsx → TreeView" },
      { slug: "snippet", label: "Snippet", source: "src/components/ui/snippet.tsx → Snippet" },
    ],
  },
  {
    id: "layout",
    heading: "Layout",
    blurb: "Disclosure and dividers that structure a page.",
    entries: [
      foundation("accordion", "Accordion"),
      foundation("collapsible", "Collapsible"),
      foundation("sidebar", "Sidebar"),
      {
        slug: "shared-background",
        label: "Shared background",
        source:
          "src/components/ui/shared-background.tsx → SharedBackground",
        isNew: true,
      },
      {slug:"aspect-ratio",label:"Aspect ratio",source:"src/components/ui/aspect-ratio.tsx → AspectRatio",isNew:true},
      foundation("separator", "Separator"),
      { slug: "link", label: "Link", source: "src/components/ui/link.tsx" },
    ],
  },
  {
    id: "feedback",
    heading: "Feedback",
    blurb: "Overlays and status signals that respond to the user.",
    entries: [
      foundation("alert-dialog", "AlertDialog"),
      foundation("dialog", "Dialog"),
      foundation("popover", "Popover"),
      foundation("toast", "Toast"),
      foundation("empty-state", "EmptyState"),
      {
        slug: "banner",
        label: "Banner",
        source: "src/components/ui/banner.tsx → Banner",
        isNew: true,
      },
      {slug:"skeleton",label:"Skeleton",source:"src/components/ui/skeleton.tsx → Skeleton",isNew:true},
      {slug:"loader",label:"Loader",source:"src/components/ui/loader.tsx → Loader",isNew:true},
      foundation("progress", "Progress"),
      foundation("tooltip", "Tooltip"),
    ],
  },
  {
    id: "conversational",
    heading: "AI and conversational",
    blurb: "Messages and actions for a clear conversation.",
    entries: [
      foundation("chat", "Chat"),
      foundation("markdown", "Markdown"),
      { slug: "tool", label: "Tool approval", source: "src/components/ui/tool-approval.tsx → ToolApproval" },
      foundation("questionnaire", "Questionnaire"),
      foundation("conversation", "Conversation"),
      foundation("message-scroller", "MessageScroller"),
      { slug: "voice-indicator", label: "Voice indicator", source: "src/components/ui/voice-indicator.tsx → VoiceIndicator", isNew: true },
      { slug: "transcript", label: "Transcript", source: "src/components/ui/transcript.tsx → Transcript", isNew: true },
      { slug: "todo-list", label: "Task list", source: "src/components/ui/agent-todo-list.tsx → AgentTodoList" },
      foundation("citation", "Citation"),
      { ...foundation("activity", "Activity"), label: "Activity trace" },
      { slug: "shimmer", label: "Shimmer", source: "src/components/ui/shimmer.tsx → Shimmer", isNew: true },
      foundation("composer", "Composer"),
      foundation("message", "Message"),
      { ...foundation("message-sender", "MessageSender"), label: "Message sender" },
      foundation("message-actions", "MessageActions"),
      foundation("marker", "Marker"),
    ],
  },
];

/** One public display label; code identifiers and routes remain unchanged. */
export const COMPONENT_SECTIONS: ComponentSection[] = COMPONENT_SECTION_SOURCE.map(section => ({
  ...section, entries: section.entries.map(entry => ({...entry, label: sentenceCaseComponentName(entry.label)})).sort((a, b) => a.label.localeCompare(b.label)),
})).sort((a, b) => a.heading.localeCompare(b.heading));

export const COMPONENT_BY_SLUG: Record<string, ComponentEntry> = Object.fromEntries(
  COMPONENT_SECTIONS.flatMap((section) => section.entries.map((entry) => [entry.slug, entry])),
);

// App-owned mirror of the design Base UI order
// (design/ghost-ui/manifest.ts baseNames, slugified). The studio manifest is
// the authority; this table is a transcription because apps/web must not
// import design-studio code (see scripts/check-web-boundary.mjs). If either
// file changes, parity fingerprints invalidate until re-verified.
export const BASE_UI_ORDER: string[] = [
  "accordion",
  "alert-dialog",
  "autocomplete",
  "avatar",
  "button-group",
  "checkbox",
  "checkbox-group",
  "collapsible",
  "combobox",
  "context-menu",
  "dialog",
  "drawer",
  "field",
  "fieldset",
  "form",
  "input",
  "dropdown-menu",
  "menubar",
  "meter",
  "navigation-menu",
  "number-field",
  "otp-field",
  "popover",
  "preview-card",
  "progress",
  "radio-group",
  "scroll-area",
  "select",
  "separator",
  "slider",
  "switch",
  "toast",
  "toggle",
  "toggle-group",
  "toolbar",
  "tooltip",
];

export const COMPONENT_COUNT = Object.keys(COMPONENT_BY_SLUG).length;

export interface DocEntry {
  slug: string;
  label: string;
}

export interface DocGroup {
  id: string;
  /** Sidebar disclosure heading. */
  label: string;
  entries: DocEntry[];
}

// Canonical route identities; reading order lives in DOC_GROUPS and LIBRARIES.
const BASE_DOCS: DocEntry[] = [
  { slug: "guides", label: "Find the right component" },
  { slug: "choosing-react-components", label: "Choose a control" },
  { slug: "choosing-overlays", label: "Choose an overlay" },
  { slug: "choosing-data-views", label: "Choose a data view" },
  { slug: "accessible-forms", label: "Build a usable form" },
  { slug: "building-ai-chat", label: "Build an AI chat" },
  { slug: "ai-assisted-development", label: "Build with AI" },
  { slug: "acknowledgements", label: "Foundations and inspirations" },

  { slug: "introduction", label: "Introduction" },
  { slug: "extending", label: "Extend the library" },
  { slug: "skill/overview", label: "Overview and installation" },
  { slug: "libraries", label: "Libraries" },
  { slug: "skill/technical-writing", label: "Technical writing" },
  { slug: "styling", label: "Styling" },
  { slug: "ui-architecture", label: "UI architecture" },
  { slug: "tables", label: "Tables and data grid" },
  { slug: "table-state", label: "Table state and editing" },
  { slug: "charts", label: "Charts" },
  { slug: "chart-models", label: "Chart models and extensions" },
  { slug: "forms", label: "Forms" },
  { slug: "ai", label: "AI interfaces" },
  { slug: "ai-runtimes", label: "Choose an AI runtime" },
  { slug: "ai-contracts", label: "AI data and commands" },
  { slug: "ai-runtime", label: "AI runtime integration" },
  { slug: "ai-integrations", label: "AI SDK integrations" },
  { slug: "calendar", label: "Calendar and scheduling" },
  { slug: "calendar-data", label: "Calendar: Data model" },
  { slug: "calendar-state", label: "Calendar: State and operations" },
  { slug: "calendar-api", label: "Calendar: API reference" },
  { slug: "emoji-icon-picker-data", label: "Emoji and icons: Data model" },
  { slug: "emoji-icon-picker-state", label: "Emoji and icons: State and operations" },
  { slug: "emoji-icon-picker-api", label: "Emoji and icons: API reference" },
  { slug: "installation", label: "Installation" },
  { slug: "changelog", label: "Changelog" },
  { slug: "registry", label: "Registry" },
  { slug: "cli", label: "CLI" },
  { slug: "skill/component-design", label: "Component design" },
  { slug: "skill/ghost-ui", label: "Ghost UI skill" },
  { slug: "typeset", label: "Typeset" },
  { slug: "emoji-icon-picker", label: "Emoji and icons" },
  { slug: "primitives", label: "Theme tokens" },
  { slug: "blocks", label: "Blocks" },
  { slug: "principles", label: "Principles" },
];

// Retained for consumers that identify design-system documentation.
const DESIGN_SYSTEM_SLUGS = ["typeset", "primitives", "ui-architecture", "blocks", "styling"] as const;

export const DESIGN_SYSTEM_SLUG_SET: ReadonlySet<string> = new Set(
  DESIGN_SYSTEM_SLUGS,
);

function docBySlugOrThrow(slug: string): DocEntry {
  const entry = DOCS.find((candidate) => candidate.slug === slug);
  if (!entry) throw new Error(`inventory: unknown doc slug "${slug}"`);
  return entry;
}

/** Libraries are domain contracts, with focused views rather than duplicated owners. */
const LIBRARY_SOURCE = [
  { id: "calendar", label: "Calendar and scheduling", overview: "calendar", guides: [{slug:"calendar",label:"Overview and setup"},{slug:"calendar-data",label:"Data model"},{slug:"calendar-state",label:"State and operations"},{slug:"calendar-api",label:"API reference"}], components: ["calendar", "date-input", "date-picker", "time-input", "time-picker"] },
  { id: "emoji-icons", label: "Emoji and icons", overview: "emoji-icon-picker", guides: [{slug:"emoji-icon-picker",label:"Overview and setup"},{slug:"emoji-icon-picker-data",label:"Data model"},{slug:"emoji-icon-picker-state",label:"State and operations"},{slug:"emoji-icon-picker-api",label:"API reference"}], components: ["emoji-icon-picker"] },
  { id: "tables", label: "Tables and data grid", overview: "tables", guides: [{slug:"tables",label:"Overview and integration"},{slug:"table-state",label:"State and editing"}], components: ["table", "data-grid"] },
  { id: "charts", label: "Charts", overview: "charts", guides: [{slug:"charts",label:"Overview and integration"},{slug:"chart-models",label:"Models and extensions"}], components: ["chart"] },
  { id: "forms", label: "Forms", overview: "forms", guides: [{slug:"forms",label:"Integration and validation"}], components: ["form", "field", "fieldset"] },
  { id: "ai", label: "AI interfaces", overview: "ai", guides: [{"slug":"ai","label":"Overview and plain data"},{"slug":"ai-runtimes","label":"Choose a runtime"},{"slug":"ai-runtime","label":"Runtime architecture","group":"Concepts"},{"slug":"ai-adapters","label":"Adapters","group":"Concepts"},{"slug":"ai-threads","label":"Threads and runs","group":"Concepts"},{"slug":"ai-stability","label":"Stability","group":"Concepts"},{"slug":"ai-migration","label":"Migrate AI views","group":"Concepts"},{"slug":"ai-contracts","label":"Data and commands","group":"Concepts"},{"slug":"ai-integrations","label":"SDK integrations","group":"Concepts"},{"slug":"ai-runtime-local","label":"Local/simple API","group":"By need"},{"slug":"ai-runtime-streams","label":"Data streams","group":"By need"},{"slug":"ai-runtime-state","label":"Full agent state","group":"By need"},{"slug":"ai-runtime-vercel","label":"Vercel AI SDK","group":"Frameworks and protocols"},{"slug":"ai-runtime-tanstack","label":"TanStack AI","group":"Frameworks and protocols"},{"slug":"ai-runtime-langchain","label":"LangChain useStream","group":"Frameworks and protocols"},{"slug":"ai-runtime-langgraph","label":"LangGraph SDK","group":"Frameworks and protocols"},{"slug":"ai-runtime-eve","label":"Eve","group":"Frameworks and protocols"},{"slug":"ai-runtime-ag-ui","label":"AG-UI","group":"Frameworks and protocols"},{"slug":"ai-runtime-adk","label":"Google ADK","group":"Frameworks and protocols"},{"slug":"ai-runtime-a2a","label":"A2A","group":"Frameworks and protocols"},{"slug":"ai-runtime-opencode","label":"OpenCode","group":"Frameworks and protocols"},{"slug":"ai-runtime-openai","label":"OpenAI Agents SDK","group":"Frameworks and protocols"},{"slug":"ai-runtime-mastra","label":"Mastra","group":"Frameworks and protocols"},{"slug":"ai-runtime-cloudflare","label":"Cloudflare Agents","group":"Frameworks and protocols"},{"slug":"ai-runtime-pydantic","label":"Pydantic AI","group":"Frameworks and protocols"},{"slug":"ai-runtime-claude","label":"Claude Managed Agents","group":"Frameworks and protocols"},{"slug":"ai-runtime-openrouter","label":"OpenRouter","group":"Frameworks and protocols"},{"slug":"ai-runtime-agno","label":"Agno","group":"Frameworks and protocols"},{"slug":"ai-runtime-crewai","label":"CrewAI","group":"Frameworks and protocols"}], components: ["chat", "conversation", "message", "message-actions", "message-scroller", "composer", "activity", "tool", "citation", "markdown", "questionnaire", "todo-list"] },
] as const;
export const LIBRARIES = [...LIBRARY_SOURCE].sort((a, b) =>
  a.id === "ai" ? -1 : b.id === "ai" ? 1 : a.label.localeCompare(b.label),
);
// Routes and search add library pages from their canonical navigation inventory.
export const DOCS: DocEntry[] = [
  ...BASE_DOCS,
  ...LIBRARIES.flatMap((library): DocEntry[] => library.guides.map(guide => ({ slug: guide.slug, label: guide.label }))).filter(guide => !BASE_DOCS.some(entry => entry.slug === guide.slug)),
];
export const DOC_BY_SLUG: Record<string, DocEntry> = Object.fromEntries(
  DOCS.map((entry) => [entry.slug, entry]),
);

export const LIBRARY_GUIDE_SLUGS: ReadonlySet<string> = new Set(LIBRARIES.flatMap(library => library.guides.map(guide => guide.slug)));

export const DOC_GROUPS: DocGroup[] = [
  {
    id: "getting-started",
    label: "Getting started",
    entries: ["introduction", "installation", "changelog"].map(docBySlugOrThrow),
  },
  {
    id: "guides",
    label: "Guides",
    entries: ["principles", "styling", "primitives", "typeset", "ui-architecture", "extending", "blocks", "registry", "cli", "acknowledgements"].map(docBySlugOrThrow),
  },
  { id: "skills", label: "Skills", entries: ["skill/overview", "skill/ghost-ui", "skill/component-design", "skill/technical-writing"].map(docBySlugOrThrow) },
  { id: "articles", label: "Articles", entries: ["guides", "choosing-react-components", "choosing-overlays", "choosing-data-views", "accessible-forms", "building-ai-chat", "ai-assisted-development"].map(docBySlugOrThrow) },
];

export const LIBRARY_COMPONENT_SLUGS: ReadonlySet<string> = new Set(LIBRARIES.flatMap(library => [...library.components]));
export const SIDEBAR_COMPONENT_SECTIONS: ComponentSection[] = [
  ...COMPONENT_SECTIONS.map(section => ({ ...section, entries: section.entries.filter(entry => !LIBRARY_COMPONENT_SLUGS.has(entry.slug)) })).filter(section => section.entries.length),
  ...LIBRARIES.map(library => ({ id: library.id, heading: library.label, entries: library.components.map(slug => COMPONENT_BY_SLUG[slug]).filter((entry): entry is ComponentEntry => !!entry) })),
];
