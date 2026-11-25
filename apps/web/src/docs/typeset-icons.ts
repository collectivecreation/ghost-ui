import { createLucideIcon } from "lucide-react";

// Official Lucide paths (ISC): https://github.com/lucide-icons/lucide/tree/main/icons
// These three icons are newer than the installed lucide-react release.
export const LineHeight = createLucideIcon("LineHeight", [
  ["path", { d: "M15 14H9", key: "0" }],
  ["path", { d: "M21 21H3", key: "1" }],
  ["path", { d: "M21 3H3", key: "2" }],
  ["path", { d: "m8 16 3.453-7.648a.6.6 0 011.094.001L16 16", key: "3" }],
]);
export const SquarePaddingHorizontal = createLucideIcon(
  "SquarePaddingHorizontal",
  [
    ["rect", { x: "3", y: "3", width: "18", height: "18", rx: "2", key: "0" }],
    ["path", { d: "M17 16V8", key: "1" }],
    ["path", { d: "M7 16V8", key: "2" }],
  ],
);
export const GapVertical = createLucideIcon("GapVertical", [
  ["path", { d: "M2 12h2", key: "0" }],
  ["path", { d: "M8 12h2", key: "1" }],
  ["path", { d: "M14 12h2", key: "2" }],
  ["path", { d: "M20 12h2", key: "3" }],
  ["path", { d: "M3 21v-3a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v3", key: "4" }],
  ["path", { d: "M3 3v3a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V3", key: "5" }],
]);
