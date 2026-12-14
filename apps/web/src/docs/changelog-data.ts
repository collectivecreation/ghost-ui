import { componentPath, guidePath } from "../lib/catalog-paths.ts";

type Change = {
  summary: string;
  pages: readonly { label: string; href: string }[];
};

const changes: readonly { date: string; entries: readonly Change[] }[] = [
  {
    date: "2026-12-15",
    entries: [
      { summary: "Drawer panels and backdrops finish closing together using the same duration.", pages: [{ label: "Drawer", href: componentPath("drawer") }] },
      { summary: "Kanban cards settle back after a cancelled reorder preview; reduced motion skips the movement.", pages: [{ label: "Kanban", href: componentPath("kanban") }] },
      { summary: "Horizontal toast dismissal preserves the vertical position of notifications in top stacks.", pages: [{ label: "Toast", href: componentPath("toast") }] },
      { summary: "Switch thumb movement is immediate for keyboard users while pointer toggles retain their short spring easing.", pages: [{ label: "Switch", href: componentPath("switch") }] },
      { summary: "Standalone buttons compress as one surface on press, keeping their outline, fill and label together.", pages: [{ label: "Button", href: componentPath("button") }] },
      { summary: "Swipe across either postcard face to flip it. Vertical scrolling and embedded controls keep their normal behavior.", pages: [{ label: "Postcard", href: componentPath("postcard") }] },
      { summary: "Installation tabs use consistent lowercase labels, including ai prompt.", pages: [{ label: "Installation", href: guidePath("installation") }] },
    ],
  },
  {
    date: "2026-12-14",
    entries: [
      {
        summary: "Calendar keeps edit handles out of the way on touch. Hold an event to reveal its available handles, or tap and choose Edit to change dates and times.",
        pages: [
          { label: "Calendar", href: componentPath("calendar") },
          { label: "State and operations", href: guidePath("calendar-state") },
        ],
      },
      {
        summary: "Standalone buttons give a small press response inside their existing hit area. Joined actions keep their segments aligned.",
        pages: [{ label: "Button", href: componentPath("button") }],
      },
      {
        summary: "The Switch thumb settles quickly with a damped spring while the track and checked state respond immediately. Reduced motion skips thumb travel.",
        pages: [{ label: "Switch", href: componentPath("switch") }],
      },
      {
        summary: "Drawers settle with a damped spring after a swipe. A faster dismissal finishes sooner, and the backdrop follows the drag.",
        pages: [{ label: "Drawer", href: componentPath("drawer") }],
      },
      {
        summary: "Toasts settle with a damped spring after an incomplete swipe or a change in the notification stack.",
        pages: [{ label: "Toast", href: componentPath("toast") }],
      },
      {
        summary: "Kanban cards settle into the reorder preview as you drag a card between positions.",
        pages: [{ label: "Kanban", href: componentPath("kanban") }],
      },
      {
        summary: "Clicking or tapping Fit view eases NodeCanvas into position. Keyboard activation and reduced motion fit the canvas immediately.",
        pages: [{ label: "NodeCanvas", href: componentPath("node-canvas") }],
      },
      {
        summary: "Installation snippets start with an AI Prompt you can copy into a coding assistant. Package manager commands remain available in their own tabs.",
        pages: [
          { label: "Installation", href: guidePath("installation") },
          { label: "Typeset", href: guidePath("typeset") },
        ],
      },
      {
        summary: "The Ghost UI skill helps coding assistants reuse your project’s installed components, choose documented APIs, and verify changes.",
        pages: [{ label: "Skills", href: guidePath("skill/overview") }],
      },
      {
        summary: "Mobile guides show the Ghost UI logo and navigation until the page title scrolls past the header. The Star link shows the GitHub repository’s star count.",
        pages: [],
      },
    ],
  },
];

export const changelogHeading = { id: "changelog", label: "Changelog", depth: 2 };

export function changelogFor(path?: string) {
  if (!path) return changes;
  return changes.map(group => ({
    ...group,
    entries: group.entries.filter(entry => entry.pages.some(page => page.href === path)),
  })).filter(group => group.entries.length > 0);
}

export function changelogMarkdown(path?: string) {
  const groups = changelogFor(path);
  if (!groups.length) return "";
  const entries = groups.map(({ date, entries }) => [
    `${path ? "###" : "##"} ${date}`,
    ...entries.map(entry => `- ${entry.summary}${!path && entry.pages.length ? ` ${entry.pages.map(page => `[${page.label}](${page.href}#changelog)`).join(" · ")}` : ""}`),
  ].join("\n\n"));
  return [path ? "## Changelog" : "", ...entries].filter(Boolean).join("\n\n") + "\n";
}
