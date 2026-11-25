import { lazyDemo } from "./lazy-demo";
const TimelineDemo = lazyDemo(() => import("./library/timeline"), "default");
const TimelineThumbnail = lazyDemo(() => import("./library/timeline"), "Thumbnail");
const KanbanDemo = lazyDemo(() => import("./library/kanban"), "default");
const KanbanThumbnail = lazyDemo(() => import("./library/kanban"), "Thumbnail");
const SidebarDemo = lazyDemo(() => import("./library/sidebar"), "default");
const SidebarThumbnail = lazyDemo(() => import("./library/sidebar"), "Thumbnail");
const ScrollSpyDemo = lazyDemo(() => import("./library/scroll-spy"), "default");
const ScrollSpyThumbnail = lazyDemo(() => import("./library/scroll-spy"), "Thumbnail");
import type { DemoMap } from "./demo-type";
import { demosUi } from "./registry-ui";
import { demosBase } from "./registry-base";

// Merged P1b-2 demo registry (coordinator integration). Fragments are owned
// by their builders; this file only merges. Keys are inventory slugs.
export const demos: DemoMap = { ...demosUi, ...demosBase, timeline: { title: "Timeline", Component: TimelineDemo, Thumbnail: TimelineThumbnail }, kanban:{title:"Kanban", Component:KanbanDemo, Thumbnail:KanbanThumbnail}, sidebar:{title:"Sidebar", Component:SidebarDemo, Thumbnail:SidebarThumbnail}, "scroll-spy":{title:"Scroll spy", Component:ScrollSpyDemo, Thumbnail:ScrollSpyThumbnail} };
