// Lightweight, per-thumbnail silhouettes. Coordinates use each component's artboard.
export type LegacyTuple = readonly [x: number, y: number, width: number, height: number, radius?: number];

type Bounds = { x: number; y: number; w: number; h: number };

export type GridPart = Bounds & {
  kind: "grid";
  rows: number;
  columns: number;
  cell?: "line" | "square" | "circle" | "pill";
  header?: boolean;
  frame?: boolean;
};
export type TipPart = Bounds & {
  kind: "tip";
  shape: "tooltip" | "popover" | "badge";
  placement: "top" | "bottom" | "left" | "right";
};
export type BarsPart = Bounds & {
  kind: "bars";
  shape: "row" | "circle";
  count?: number;
  heights?: readonly number[];
};
export type LinePart = Bounds & {
  kind: "line";
  arrow?: "start" | "end";
};
export type SquarePart = Bounds & {
  kind: "square";
  size: number;
  radius?: number;
};
/** Empty outlined surface (e.g. a blank input). Unlike a frame, it needs no inner part. */
export type OutlinePart = Bounds & {
  kind: "outline";
  radius: number | `var(--radius-${string})`;
};
export type SemanticPart = GridPart | TipPart | BarsPart | LinePart | SquarePart | OutlinePart;
export type SkeletonPart = LegacyTuple | SemanticPart;
export type ThumbnailDefinition = { width: number; height: number; parts: readonly SkeletonPart[] };

// Semantic parts stay iterable as [x, y, w, h] so geometry checks share one shape with legacy tuples.
const located = <const T extends Bounds>(part: T): T =>
  Object.assign(part, { *[Symbol.iterator]() { yield part.x; yield part.y; yield part.w; yield part.h; } });

const bar = (x: number, y: number, width: number, height = 6, radius = 3): SkeletonPart => [x, y, width, height, radius];
const circle = (x: number, y: number, size: number): SkeletonPart => [x, y, size, size, size / 2];

export const grid = (x: number, y: number, w: number, h: number, rows: number, columns: number, options: Partial<Pick<GridPart, "cell" | "header" | "frame">> = {}): GridPart =>
  located({ kind: "grid", x, y, w, h, rows, columns, ...options });
export const tip = (x: number, y: number, w: number, h: number, shape: TipPart["shape"], placement: TipPart["placement"]): TipPart =>
  located({ kind: "tip", x, y, w, h, shape, placement });
export const bars = (x: number, y: number, w: number, h: number, shape: BarsPart["shape"], heights: readonly number[], count = heights.length): BarsPart =>
  located({ kind: "bars", x, y, w, h, shape, heights, count });
export const line = (x: number, y: number, w: number, h: number, arrow: "start" | "end" = "end"): LinePart =>
  located({ kind: "line", x, y, w, h, arrow });
export const square = (x: number, y: number, size: number, radius?: number): SquarePart =>
  located({ kind: "square", x, y, w: size, h: size, size, radius });
export const outline = (x: number, y: number, w: number, h: number, radius: OutlinePart["radius"] = 4): OutlinePart =>
  located({ kind: "outline", x, y, w, h, radius });
const messageFooter = (x: number, y: number): SkeletonPart[] =>
  [0, 22, 44, 66, 88].map(offset => square(x + offset, y, 16));

export const thumbnailSkeletons: Record<string, ThumbnailDefinition> = {
  'node-card': {width:272, height:144, parts:[[0,0,272,144,8],bar(16,16,128,8),bar(16,34,210,6),circle(16,58,28),circle(50,58,28),bar(90,68,160,6),bar(16,116,120,6),[170,104,86,28,5]]},
  'message-sender': { width: 272, height: 116, parts: [circle(0, 4, 28), bar(38, 8, 92), bar(38, 20, 222, 6), bar(38, 32, 178, 6), circle(0, 66, 28), bar(38, 70, 84), bar(38, 82, 224, 6), bar(38, 94, 192, 6)] },
  'message-actions': { width: 272, height: 52, parts: [bar(0, 4, 206, 7), ...messageFooter(0, 28)] },
  'fill-in-the-blank': { width: 272, height: 72, parts: [bar(0, 5, 176, 7), [184, 0, 72, 24, 12], bar(192, 9, 56, 6), bar(0, 45, 104, 7), outline(112, 40, 72, 24, 12), bar(190, 45, 8, 7)] },
  'ranking-field': { width: 272, height: 100, parts: [bar(0, 0, 118, 7), bar(0, 16, 272, 36, 6), bar(12, 28, 18, 12, 3), bar(42, 31, 116), bar(0, 58, 272, 36, 6), bar(12, 70, 18, 12, 3), bar(42, 73, 92)] },
  signature: { width: 272, height: 132, parts: [bar(0, 0, 72, 7), [0, 14, 272, 108, 6], bar(22, 49, 102, 4, 2), bar(22, 70, 190, 4, 2), bar(22, 92, 90, 4, 2)] },
  'choice-matrix': { width: 272, height: 104, parts: [bar(0, 0, 104, 7), bar(0, 26, 60, 7), bar(143, 26, 34, 7), bar(213, 26, 34, 7), [0, 40, 272, 1, 0], bar(0, 52, 72, 7), circle(152, 50, 16), circle(222, 50, 16), [0, 76, 272, 1, 0], bar(0, 88, 72, 7), circle(152, 86, 16), circle(222, 86, 16)] },
  rating: { width: 272, height: 58, parts: [bar(0, 0, 106, 7), ...[0, 30, 60, 90, 120].map(x => circle(x, 23, 20))] },
  chat: { width: 272, height: 200, parts: [circle(0, 2, 22), bar(31, 5, 116, 30, 8), bar(39, 12, 74, 5), circle(0, 48, 22), bar(31, 50, 158, 34, 8), bar(39, 58, 108, 5), bar(39, 68, 82, 5), [0, 105, 272, 58, 8], bar(12, 118, 194, 6), bar(12, 132, 128, 6), [0, 171, 272, 28, 7], bar(12, 182, 188, 6)] },
  markdown: { width: 280, height: 94, parts: [bar(0, 0, 174, 9), bar(0, 21, 268, 6), bar(0, 34, 244, 6), bar(0, 57, 270, 6), bar(0, 70, 232, 6), bar(0, 83, 148, 6)] },
  questionnaire: { width: 272, height: 176, parts: [bar(0, 0, 128, 8), bar(0, 18, 244, 6), bar(0, 38, 210, 7), [0, 54, 272, 34, 5], bar(12, 68, 150), [0, 94, 272, 34, 5], bar(12, 108, 182), [0, 134, 272, 34, 5], bar(12, 148, 122)] },
  conversation: { width: 272, height: 174, parts: [bar(26, 4, 158, 26, 8), bar(36, 14, 112, 5), circle(238, 40, 22), bar(80, 42, 146, 36, 8), bar(90, 51, 104, 5), bar(90, 62, 118, 5), bar(26, 91, 152, 26, 8), bar(36, 102, 96, 5), circle(0, 132, 22), bar(32, 136, 164, 28, 8), bar(42, 147, 100, 5)] },
  'todo-list': { width: 272, height: 116, parts: [[0, 0, 272, 70, 7], bar(14, 10, 126, 6), ...[26, 42, 58].map(y => [14, y, 10, 10, 5] as SkeletonPart), ...[26, 42, 58].map((y, i) => bar(32, y + 2, [132, 176, 148][i], 6)), [0, 78, 272, 38, 7], bar(14, 94, 178, 6), circle(238, 88, 20)] },
  'message-scroller': { width: 272, height: 196, parts: [bar(0, 0, 144, 7), [0, 14, 132, 22, 7], bar(10, 22, 94, 5), [108, 39, 164, 22, 7], bar(120, 47, 126, 5), [0, 64, 146, 22, 7], bar(10, 72, 106, 5), [112, 89, 160, 22, 7], bar(124, 97, 126, 5), [0, 114, 132, 22, 7], bar(10, 122, 92, 5), [108, 139, 164, 22, 7], bar(120, 147, 128, 5), [0, 164, 142, 22, 7], bar(10, 172, 106, 5)] },
  citation: { width: 280, height: 90, parts: [bar(0, 0, 246, 7), bar(0, 16, 204, 6), [0, 34, 280, 48, 6], bar(12, 44, 108, 6), bar(12, 57, 244, 5), bar(12, 68, 188, 5)] },
  shimmer: { width: 272, height: 32, parts: [bar(0, 10, 162, 12, 5)] },
  activity: { width: 272, height: 82, parts: [[0, 0, 272, 82, 6], circle(12, 12, 16), bar(38, 17, 152, 7), bar(12, 42, 174, 5), bar(12, 56, 226, 5), bar(12, 69, 138, 5)] },
  textarea: { width: 300, height: 112, parts: [bar(0, 0, 112, 7), [0, 18, 300, 78, 5], bar(12, 31, 254, 5), bar(12, 44, 222, 5), bar(12, 57, 264, 5), bar(12, 70, 126, 5)] },
  composer: { width: 272, height: 72, parts: [[0, 0, 272, 72, 8], bar(14, 14, 204, 6), bar(14, 28, 152, 6), circle(228, 48, 16)] },
  attachment: { width: 272, height: 112, parts: [[0, 0, 272, 52, 7], bar(14, 12, 164, 6), bar(14, 25, 212, 5), [0, 60, 272, 44, 6], [10, 68, 32, 28, 4], bar(52, 72, 144, 6), bar(52, 84, 92, 5)] },
  'file-upload': { width: 272, height: 166, parts: [[0, 0, 272, 92, 8], bar(42, 18, 188, 7), bar(64, 35, 144, 22, 5), bar(76, 66, 120, 5), bar(0, 104, 272, 12), [0, 122, 272, 38, 6], [10, 128, 26, 26, 4], bar(46, 132, 136, 6), bar(46, 144, 102, 5)] },
  marker: { width: 272, height: 18, parts: [[0, 8, 104, 2, 0], bar(120, 6, 32, 6), [168, 8, 104, 2, 0]] },
  message: { width: 272, height: 128, parts: [circle(0, 0, 26), bar(36, 3, 168, 7), bar(36, 18, 214, 6), bar(36, 31, 182, 6), bar(36, 44, 212, 6), ...messageFooter(36, 68)] },
  accordion: { width: 272, height: 120, parts: [[0, 0, 272, 38, 5], bar(14, 15, 144), circle(246, 12, 14), [0, 42, 272, 38, 5], bar(14, 57, 162), circle(246, 54, 14), [0, 84, 272, 32, 5], bar(14, 97, 118), circle(246, 93, 14)] },
  'alert-dialog': { width: 112, height: 32, parts: [[0, 0, 112, 32, 5]] },
  autocomplete: { width: 272, height: 56, parts: [bar(0, 0, 84, 7), [0, 20, 272, 36, 5], bar(12, 34, 150)] },
  avatar: { width: 272, height: 124, parts: [...[28, 104, 180].map(x => circle(x, 4, 36)), ...[22, 98, 174].map(x => bar(x, 46, 48, 5)), ...[66, 142].map(x => circle(x, 72, 36)), ...[60, 136].map(x => bar(x, 114, 48, 5))] },
  badge: { width: 272, height: 66, parts: [[0, 0, 108, 22, 11], [118, 0, 78, 22, 11], [0, 34, 226, 26, 13]] },
  'button-group': { width: 272, height: 42, parts: [[0, 4, 132, 34, 5], [132, 4, 132, 34, 5], circle(12, 13, 14), circle(144, 13, 14), bar(36, 17, 72, 7), bar(168, 17, 54, 7)] },
  checkbox: { width: 272, height: 38, parts: [[0, 6, 18, 18, 4], bar(28, 11, 156, 7)] },
  'checkbox-group': { width: 260, height: 132, parts: [bar(0, 0, 64, 7), ...[20, 48, 76, 104].flatMap(y => [[0, y, 18, 18, 4] as SkeletonPart, bar(28, y + 5, 100 + (y % 3) * 14, 7)])] },
  collapsible: { width: 272, height: 104, parts: [[0, 0, 272, 34, 5], bar(14, 13, 112), circle(244, 10, 14), bar(14, 48, 186, 6), bar(14, 64, 222, 6), bar(14, 80, 134, 6)] },
  combobox: { width: 272, height: 56, parts: [bar(0, 0, 90, 7), [0, 20, 272, 36, 5], bar(12, 34, 132), circle(244, 30, 14)] },
  command: { width: 272, height: 140, parts: [[0, 0, 272, 140, 8], [0, 0, 272, 38, 8], circle(12, 12, 14), bar(36, 17, 180, 6), bar(14, 52, 240, 28, 5), bar(24, 63, 128, 6), bar(14, 88, 240, 28, 5), bar(24, 99, 172, 6), bar(14, 121, 140, 5)] },
  'context-menu': { width: 272, height: 96, parts: [[0, 0, 272, 96, 10], bar(56, 44, 160, 7)] },
  dialog: { width: 172, height: 74, parts: [[22, 0, 128, 32, 5], bar(54, 56, 64, 6)] },
  drawer: { width: 272, height: 102, parts: [bar(42, 0, 104, 18, 4), bar(0, 28, 272, 8), [86, 58, 100, 32, 5]] },
  field: { width: 312, height: 74, parts: [bar(0, 0, 94, 7), [0, 18, 312, 42, 5], bar(12, 35, 186, 7)] },
  fieldset: { width: 312, height: 122, parts: [bar(0, 0, 152, 7), bar(0, 20, 110, 6), [0, 34, 312, 40, 5], bar(12, 50, 178, 7), [0, 86, 312, 24, 5], [14, 91, 14, 14, 4], bar(38, 95, 110, 6)] },
  form: { width: 312, height: 196, parts: [bar(0, 0, 112, 8), bar(0, 26, 132, 6), [0, 42, 312, 38, 5], bar(12, 58, 192, 7), bar(0, 98, 62, 6), [0, 114, 312, 38, 5], bar(12, 130, 172, 7), [0, 164, 312, 32, 5]] },
  input: { width: 272, height: 38, parts: [[0, 0, 272, 38, 5], bar(12, 16, 150, 7)] },
  'input-group': { width: 300, height: 56, parts: [[0, 0, 300, 42, 5], [0, 0, 38, 42, 5], circle(12, 13, 14), bar(52, 17, 164, 7), [260, 0, 40, 42, 5]] },
  'dropdown-menu': { width: 176, height: 32, parts: [[0, 0, 176, 32, 5], bar(12, 13, 116), circle(154, 9, 14)] },
  menubar: { width: 272, height: 34, parts: [[0, 0, 272, 34, 5], ...[14, 78, 142, 206].map(x => bar(x, 13, 42, 7))] },
  meter: { width: 260, height: 72, parts: [bar(0, 0, 118, 7), bar(0, 15, 76, 6), [0, 31, 260, 12, 6], [0, 31, 92, 12, 6], bar(0, 53, 120, 6)] },
  'navigation-menu': { width: 272, height: 34, parts: [...[12, 94, 176].map(x => bar(x, 13, 58, 7)), bar(244, 13, 20, 7)] },
  'number-field': { width: 272, height: 66, parts: [bar(0, 0, 82, 7), outline(0, 17, 272, 38), square(8, 24, 24), bar(96, 33, 80, 6), square(240, 24, 24)] },
  'otp-field': { width: 232, height: 32, parts: [0, 40, 80, 120, 160, 200].map(x => square(x, 0, 32, 5)) },
  popover: { width: 176, height: 32, parts: [tip(0, 0, 176, 32, "popover", "bottom")] },
  'preview-card': { width: 272, height: 42, parts: [bar(0, 2, 246, 6), bar(76, 18, 108, 7), bar(0, 34, 178, 6)] },
  progress: { width: 272, height: 116, parts: [[0, 0, 272, 116, 8], circle(14, 14, 28), bar(52, 17, 126, 7), bar(52, 31, 88, 6), [14, 55, 244, 9, 5], [14, 55, 152, 9, 5], circle(14, 82, 14), bar(38, 86, 166, 6)] },
  'radio-group': { width: 260, height: 132, parts: [bar(0, 0, 76, 7), ...[20, 48, 76, 104].flatMap(y => [[0, y, 18, 18, 9] as SkeletonPart, bar(28, y + 5, 102 + (y % 3) * 14, 7)])] },
  'scroll-area': { width: 272, height: 144, parts: [[0, 0, 272, 144, 5], ...[14, 35, 56, 77, 98, 119].map((y, i) => bar(14, y, 190 + (i % 2) * 36, 6)), [262, 12, 4, 118, 2]] },
  select: { width: 112, height: 42, parts: [bar(0, 0, 54, 7), circle(66, 0, 14), bar(0, 26, 112, 6)] },
  separator: { width: 180, height: 36, parts: [bar(0, 0, 64, 8), [0, 17, 180, 1, 0], bar(0, 28, 82, 8)] },
  'shared-background': { width: 144, height: 148, parts: [[0, 0, 144, 148, 7], ...[10, 43, 76, 109].map(y => [6, y, 132, 28, 5] as SkeletonPart), ...[17, 50, 83, 116].map((y, i) => bar(18, y, [76, 94, 68, 88][i], 7))] },
  slider: { width: 272, height: 62, parts: [bar(0, 0, 96, 7), [0, 27, 272, 6, 3], [46, 22, 16, 16, 8], [188, 22, 16, 16, 8], bar(0, 49, 28, 5), bar(236, 49, 36, 5)] },
  switch: { width: 300, height: 108, parts: [bar(0, 19, 112, 7), [236, 8, 48, 28, 14], circle(254, 14, 16), bar(0, 71, 124, 7), [236, 60, 48, 28, 14], circle(254, 66, 16)] },
  toast: { width: 272, height: 88, parts: [bar(0, 0, 82, 7), [0, 20, 272, 58, 7], circle(14, 34, 18), bar(44, 32, 128, 7), bar(44, 46, 184, 6), [216, 55, 40, 16, 4]] },
  toggle: { width: 272, height: 48, parts: [[0, 0, 82, 34, 5], circle(12, 10, 14), bar(34, 13, 36, 7)] },
  'toggle-group': { width: 104, height: 32, parts: [square(8, 8, 16), [36, 0, 32, 32, 5], square(44, 8, 16), square(80, 8, 16)] },
  toolbar: { width: 272, height: 54, parts: [[0, 4, 210, 42, 7], ...[10, 46, 82, 118, 154].map(x => [x, 13, 30, 24, 5] as SkeletonPart), ...[18, 54, 90, 126, 162].map(x => bar(x, 21, 14, 7))] },
  tooltip: { width: 272, height: 68, parts: [tip(84, 0, 104, 38, "tooltip", "bottom"), [116, 46, 40, 20, 5]] },
  tool: { width: 280, height: 110, parts: [[0, 0, 280, 110, 8], circle(14, 14, 22), bar(46, 16, 108, 7), bar(46, 30, 176, 5), [14, 57, 252, 38, 5], bar(24, 73, 132, 6)] },
  'node-canvas': { width: 272, height: 168, parts: [[0, 0, 272, 168, 6], [16, 56, 88, 40, 6], [168, 56, 88, 40, 6], [104, 74, 64, 2, 1], [16, 136, 240, 22, 6]] },
  'node-port': { width: 272, height: 124, parts: [outline(46, 8, 180, 108), circle(128, 0, 16), circle(128, 108, 16)] },
  'node-path': { width: 272, height: 96, parts: [[0, 26, 96, 44, 6], [176, 26, 96, 44, 6], [96, 47, 80, 2, 0]] },
  diagram: { width: 272, height: 160, parts: [[76, 0, 120, 42, 6], circle(86, 10, 20), bar(112, 12, 66, 7), bar(112, 26, 46, 6), [8, 92, 112, 46, 6], circle(18, 104, 20), bar(44, 106, 58, 7), bar(44, 120, 40, 6), [152, 92, 112, 46, 6], circle(162, 104, 20), bar(188, 106, 58, 7), bar(188, 120, 40, 6)] },
  'time-input': { width: 272, height: 68, parts: [bar(0, 0, 70, 7), [0, 17, 272, 42, 5], bar(13, 34, 42, 10), bar(68, 37, 12, 6), bar(94, 34, 42, 10), bar(155, 37, 24, 6)] },
  'time-picker': { width: 168, height: 220, parts: [bar(24, 0, 36, 7), bar(102, 0, 48, 7), outline(4, 100, 160, 36), ...[34, 74, 114, 154, 194].flatMap(y => [bar(32, y, 20, 8), bar(116, y, 20, 8)])] },
  carousel: { width: 272, height: 136, parts: [[0, 0, 272, 136, 7], [0, 0, 272, 92, 6], [12, 12, 248, 68, 4], [8, 101, 52, 24, 4], [68, 101, 52, 24, 4], [128, 101, 52, 24, 4], [188, 101, 52, 24, 4], [248, 101, 16, 24, 4]] },
  resizable: { width: 280, height: 156, parts: [[0, 0, 280, 156, 6], [0, 0, 132, 156, 6], [148, 0, 132, 156, 6], [136, 56, 8, 44, 4], bar(16, 18, 90, 6), bar(164, 18, 90, 6), bar(16, 40, 98, 6), bar(164, 40, 92, 6)] },
  loader: { width: 272, height: 72, parts: [circle(22, 18, 34), circle(118, 18, 34), circle(214, 18, 34)] },
  skeleton: { width: 272, height: 116, parts: [circle(0, 0, 38), bar(50, 7, 132, 8), bar(50, 23, 98, 7), [0, 56, 272, 56, 7], bar(12, 68, 236, 6), bar(12, 82, 210, 6), bar(12, 96, 162, 6)] },
  label: { width: 280, height: 64, parts: [bar(0, 0, 94, 7), outline(0, 17, 280, 38)] },
  'aspect-ratio': { width: 280, height: 166, parts: [[0, 0, 280, 158, 8], [12, 12, 256, 134, 5]] },
  item: { width: 272, height: 82, parts: [[0, 0, 272, 82, 7], circle(14, 17, 46), bar(74, 18, 126, 7), bar(74, 34, 174, 6), bar(74, 49, 116, 6)] },
  'audio-player': { width: 272, height: 88, parts: [bar(0, 0, 132, 7), bar(0, 16, 100, 6), [0, 32, 272, 30, 4], [0, 72, 14, 14, 4], [22, 78, 180, 2, 1], bar(210, 75, 40, 6), [258, 72, 14, 14, 4]] },
  'audio-recorder': { width: 272, height: 56, parts: [[0, 0, 272, 56, 5], bar(16, 25, 88, 7), [168, 8, 96, 40, 5]] },
  'voice-indicator': { width: 180, height: 180, parts: [bars(20, 20, 140, 140, "circle", [26, 22, 18, 15, 13, 10, 8, 6, 5, 6, 8, 10, 13, 15, 18, 22, 26], 17)] },
  transcript: { width: 272, height: 148, parts: [bar(0, 0, 74, 7), ...[20, 48, 76, 104].map(y => [0, y, 30, 20, 5] as SkeletonPart), ...[21, 49, 77, 105].flatMap((y, i) => [bar(42, y, [202, 172, 216, 152][i], 6), bar(42, y + 11, [168, 204, 142, 184][i], 5)])] },
  card: { width: 272, height: 142, parts: [[0, 0, 272, 142, 8], [0, 0, 272, 46, 8], circle(14, 12, 22), bar(46, 19, 106, 7), bar(16, 63, 202, 6), bar(16, 78, 236, 6), bar(16, 93, 178, 6), [16, 116, 68, 14, 4]] },
  chart: { width: 272, height: 184, parts: [[0, 0, 272, 184, 7], bar(14, 12, 98, 7), [32, 42, 1, 118, 0], [32, 160, 220, 1, 0], [48, 126, 28, 34, 3], [88, 94, 28, 66, 3], [128, 112, 28, 48, 3], [168, 62, 28, 98, 3], [208, 78, 28, 82, 3], [48, 60, 28, 66, 3], [88, 76, 28, 18, 3], [128, 72, 28, 40, 3], [168, 42, 28, 20, 3], [208, 52, 28, 26, 3]] },
  kbd: { width: 44, height: 20, parts: [outline(0, 0, 20, 20, "var(--radius-control-keycap)"), bar(5, 7, 10, 6), outline(24, 0, 20, 20, "var(--radius-control-keycap)"), bar(31, 7, 6, 6)] },
  'data-grid': { width: 272, height: 152, parts: [grid(0, 0, 272, 152, 6, 4, {header:true})] },
  'date-picker': { width: 224, height: 190, parts: [outline(0, 0, 224, 190), bar(14, 16, 76, 7), square(174, 12, 12), square(198, 12, 12), ...[19, 47, 75, 103, 131, 159, 187].flatMap(x => [bar(x + 3, 40, 12, 5), ...[52, 74, 96, 118, 140, 162].map(y => square(x, y, 18))])] },
  'date-input': { width: 264, height: 62, parts: [bar(0, 0, 62, 7), [0, 17, 264, 38, 5], bar(12, 33, 132, 7), circle(236, 28, 16)] },
  pagination: { width: 272, height: 42, parts: [[0, 4, 34, 34, 5], ...[42, 82, 122, 162, 202].map((x, i) => [x, 4, 34, 34, i === 1 ? 5 : 4] as SkeletonPart), [238, 4, 34, 34, 5]] },
  calendar: { width: 272, height: 160, parts: [bar(0, 0, 72, 8), bar(84, 2, 8, 5, 1), bar(116, 2, 8, 5, 1), bar(132, 2, 8, 5, 1), bar(216, 0, 40, 8), bar(264, 2, 8, 5, 1), [0, 18, 272, 1, 0], bar(0, 34, 22, 5), bar(0, 72, 22, 5), bar(0, 110, 22, 5), bar(0, 148, 22, 5), [32, 28, 1, 130, 0], [46, 30, 210, 38, 6], [46, 78, 210, 32, 6]] },
  'table-of-contents': { width: 272, height: 152, parts: [bar(0, 0, 102, 7), ...[18, 42, 66, 90, 114, 138].map((y, i) => bar(i > 2 ? 18 : 0, y, [148, 190, 134, 180, 142, 166][i], 6))] },
  'tree-view': { width: 272, height: 128, parts: [bar(12, 11, 56, 7), bar(248, 11, 10, 6), bar(28, 43, 92, 7), bar(248, 43, 10, 6), outline(0, 64, 272, 32), bar(44, 75, 68, 7), bar(44, 107, 76, 7)] },
  snippet: { width: 272, height: 40, parts: [outline(0, 0, 272, 40), bar(12, 16, 154, 8), square(244, 12, 16)] },
  banner: { width: 272, height: 86, parts: [[0, 0, 272, 86, 8], circle(16, 16, 20), bar(48, 17, 162, 7), bar(48, 34, 194, 6), bar(48, 48, 142, 6)] },
  'emoji-icon-picker': { width: 80, height: 32, parts: [[0, 0, 32, 32, 6], [48, 0, 32, 32, 6]] },
  breadcrumb: { width: 272, height: 34, parts: [bar(0, 13, 62, 7), bar(74, 13, 8, 7), bar(94, 13, 78, 7), bar(184, 13, 8, 7), bar(204, 13, 64, 7)] },
  stepper: { width: 272, height: 78, parts: [circle(18, 0, 24), circle(124, 0, 24), circle(230, 0, 24), line(42, 11, 82, 2, "end"), [148, 11, 82, 2, 1], bar(0, 38, 62, 6), bar(106, 38, 62, 6), bar(212, 38, 60, 6), bar(12, 53, 40, 5), bar(118, 53, 40, 5), bar(224, 53, 40, 5)] },
  button: { width: 272, height: 164, parts: [[0, 0, 112, 32, 5], [124, 0, 32, 32, 5], [0, 44, 112, 32, 5], [124, 44, 32, 32, 5], [0, 88, 112, 32, 5], [124, 88, 32, 32, 5], [0, 132, 112, 32, 5], [124, 132, 32, 32, 5]] },
  tabs: { width: 272, height: 42, parts: [[0, 0, 64, 34, 6], [64, 0, 98, 34, 6], [162, 0, 104, 34, 6]] },
  postcard: { width: 272, height: 178, parts: [[0, 0, 272, 178, 7], [12, 12, 248, 154, 4]] },
  'layer-card': { width: 272, height: 116, parts: [[0, 0, 272, 116, 8], [0, 0, 272, 72, 8], bar(18, 18, 124, 7), bar(18, 36, 218, 6), [18, 84, 78, 20, 5], bar(170, 91, 72, 6)] },
  'snippet-preview': { width: 272, height: 156, parts: [[0, 0, 272, 156, 7], [0, 0, 272, 28, 7], bar(14, 11, 84, 6), ...[44, 64, 84, 104, 124].map((y, i) => bar(16, y, [188, 216, 140, 198, 112][i], 6))] },
  'choice-group': { width: 272, height: 114, parts: [[0, 0, 272, 34, 5], [0, 40, 272, 34, 5], [0, 80, 272, 34, 5], [12, 13, 16, 8, 4], [12, 53, 16, 8, 4], [12, 93, 16, 8, 4], bar(40, 13, 126, 7), bar(40, 53, 148, 7), bar(40, 93, 104, 7)] },
  'tag-group': { width: 272, height: 70, parts: [[0, 0, 92, 28, 14], [98, 0, 104, 28, 14], [0, 36, 86, 28, 14], [92, 36, 74, 28, 14]] },
  'tag-item': { width: 272, height: 36, parts: [[0, 2, 104, 30, 15], bar(14, 14, 76, 6)] },
  'tag-input': { width: 272, height: 58, parts: [[0, 0, 272, 58, 6], [10, 12, 76, 24, 12], [92, 12, 84, 24, 12], bar(186, 21, 64, 6)] },
  table: { width: 272, height: 152, parts: [grid(0, 0, 272, 152, 6, 3, {header:true})] },
  'empty-state': { width: 272, height: 154, parts: [circle(112, 0, 48), bar(82, 62, 108, 8), bar(46, 80, 180, 6), bar(64, 93, 144, 6), [96, 116, 80, 28, 6]] },
  link: { width: 272, height: 38, parts: [bar(0, 8, 54, 6), bar(60, 8, 130, 6), bar(194, 8, 66, 6)] },
  timeline: { width: 272, height: 172, parts: [bar(0, 0, 158, 8), [11, 30, 2, 128, 1], ...[34, 75, 116].flatMap((y, i) => [circle(3, y, 18), bar(32, y, [158, 142, 182][i], 7), bar(32, y + 15, [62, 70, 54][i], 5)])] },
  kanban: { width: 272, height: 200, parts: [bar(0, 0, 110, 7), ...[0, 94, 188].flatMap((x, i) => [[x, 17, 84, 176, 6] as SkeletonPart, bar(x + 8, 27, 48, 7), bar(x + 64, 27, 12, 7), [x + 7, 44, 70, 42, 5] as SkeletonPart, bar(x + 13, 53, 52, 6), ...(i === 0 ? [[x + 7, 92, 70, 42, 5] as SkeletonPart, bar(x + 13, 101, 46, 6)] : [])])] },
  sidebar: { width: 272, height: 200, parts: [[0, 0, 272, 200, 7], [0, 0, 72, 200, 7], circle(14, 14, 24), bar(44, 22, 18, 6), ...[54, 82, 110, 138, 166].map(y => [12, y, 48, 20, 4] as SkeletonPart), ...[61, 89, 117, 145, 173].map((y, i) => bar(20, y, [26, 30, 24, 28, 20][i], 6)), bar(92, 22, 116, 7), [92, 42, 164, 116, 6], ...[55, 78, 101, 124].map((y, i) => bar(104, y, [128, 112, 142, 96][i], 6))] },
  'scroll-spy': { width: 272, height: 180, parts: [[0, 0, 76, 180, 5], ...[16, 38, 60, 82, 104, 126, 148].map((y, i) => bar(12 + (i > 3 ? 12 : 0), y, [48, 54, 42, 52, 44, 50, 38][i], 6)), [88, 0, 184, 180, 4], bar(104, 16, 132, 7), ...[40, 62, 84, 106, 128, 150].map((y, i) => bar(104, y, [156, 136, 164, 128, 148, 108][i], 6))] },
};
