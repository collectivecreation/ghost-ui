import { lazyDemo } from "./lazy-demo";
const NodeCardDemo = lazyDemo(() => import("./library/node-card"), "default");
const NodeCardThumbnail = lazyDemo(() => import("./library/node-card"), "Thumbnail");
const DiagramDemo = lazyDemo(() => import("./library/diagram"), "default");
const DiagramThumbnail = lazyDemo(() => import("./library/diagram"), "Thumbnail");
const NodeCanvasDemo = lazyDemo(() => import("./library/node-canvas"), "default");
const NodeCanvasThumbnail = lazyDemo(() => import("./library/node-canvas"), "Thumbnail");
const NodePortDemo = lazyDemo(() => import("./library/node-port"), "default");
const NodePortThumbnail = lazyDemo(() => import("./library/node-port"), "Thumbnail");
const EdgePathDemo = lazyDemo(() => import("./library/edge-path"), "default");
const EdgePathThumbnail = lazyDemo(() => import("./library/edge-path"), "Thumbnail");
const TimeInputDemo = lazyDemo(() => import("./ui/time"), "TimeInputDemo");
const TimePickerDemo = lazyDemo(() => import("./ui/time"), "TimePickerDemo");
const AudioPlayerDemo = lazyDemo(() => import("./ui/audio-player"), "default");
const AudioPlayerThumbnail = lazyDemo(() => import("./ui/audio-player"), "Thumbnail");
const AudioRecorderDemo = lazyDemo(() => import("./ui/audio-recorder"), "default");
const AudioRecorderThumbnail = lazyDemo(() => import("./ui/audio-recorder"), "Thumbnail");
const VoiceIndicatorDemo = lazyDemo(() => import("./ui/voice-indicator"), "default");
const VoiceIndicatorThumbnail = lazyDemo(() => import("./ui/voice-indicator"), "Thumbnail");
const TranscriptDemo = lazyDemo(() => import("./ui/transcript"), "default");
const TranscriptThumbnail = lazyDemo(() => import("./ui/transcript"), "Thumbnail");
const EmojiIconPickerDemo = lazyDemo(() => import("./ui/emoji-icon-picker"), "default");
const EmojiIconPickerThumbnail = lazyDemo(() => import("./ui/emoji-icon-picker"), "Thumbnail");
const ChoiceGroupDemo = lazyDemo(() => import("./ui/choice-group"), "default");
const ChoiceGroupThumbnail = lazyDemo(() => import("./ui/choice-group"), "Thumbnail");
const TagGroupDemo = lazyDemo(() => import("./ui/tag-group"), "default");
const TagGroupThumbnail = lazyDemo(() => import("./ui/tag-group"), "Thumbnail");
const TagItemDemo = lazyDemo(() => import("./ui/tag-item"), "default");
const TagItemThumbnail = lazyDemo(() => import("./ui/tag-item"), "Thumbnail");
const ResizableDemo = lazyDemo(() => import("./ui/resizable"), "default");
const ResizableThumbnail = lazyDemo(() => import("./ui/resizable"), "Thumbnail");
const CarouselDemo = lazyDemo(() => import("./ui/carousel"), "default");
const CarouselThumbnail = lazyDemo(() => import("./ui/carousel"), "Thumbnail");
const LoaderDemo = lazyDemo(() => import("./ui/loader"), "default");
const LoaderThumbnail = lazyDemo(() => import("./ui/loader"), "Thumbnail");
const SkeletonDemo = lazyDemo(() => import("./ui/skeleton"), "default");
const SkeletonThumbnail = lazyDemo(() => import("./ui/skeleton"), "Thumbnail");
const LabelDemo = lazyDemo(() => import("./ui/label"), "default");
const LabelThumbnail = lazyDemo(() => import("./ui/label"), "Thumbnail");
const AspectRatioDemo = lazyDemo(() => import("./ui/aspect-ratio"), "default");
const AspectRatioThumbnail = lazyDemo(() => import("./ui/aspect-ratio"), "Thumbnail");
const ItemDemo = lazyDemo(() => import("./ui/item"), "default");
const ItemThumbnail = lazyDemo(() => import("./ui/item"), "Thumbnail");
const CardDemo = lazyDemo(() => import("./ui/card"), "default");
const CardThumbnail = lazyDemo(() => import("./ui/card"), "Thumbnail");
const ChartPreview = lazyDemo(() => import("./ui/chart/preview"), "ChartPreview");
const ChartThumbnail = lazyDemo(() => import("./ui/chart/preview"), "ChartThumbnail");
const KbdDemo = lazyDemo(() => import("./ui/kbd"), "default");
const DataGridTargetedDemo = lazyDemo(() => import("./ui/data-grid"), "default");
const DataGridThumbnail = lazyDemo(() => import("./ui/data-grid"), "Thumbnail");
const DatePickerTargetedDemo = lazyDemo(() => import("./ui/date-picker-variants"), "DatePickerPreviewDemo");
const DatePickerThumbnailDemo = lazyDemo(() => import("./ui/date-picker-variants"), "DatePickerThumbnailDemo");
const DateInputPreviewDemo = lazyDemo(() => import("./ui/date-input"), "DateInputPreviewDemo");
const DateInputThumbnailDemo = lazyDemo(() => import("./ui/date-input"), "DateInputThumbnailDemo");
const PaginationTargetedDemo = lazyDemo(() => import("./ui/pagination"), "default");
const CalendarTargetedDemo = lazyDemo(() => import("./ui/calendar"), "default");
const CalendarThumbnail = lazyDemo(() => import("./ui/calendar-thumbnail"), "CalendarThumbnail");
const NestedTableOfContentsDemo = lazyDemo(() => import("./ui/table-of-contents"), "NestedTableOfContentsDemo");
import type { DemoMap } from "./demo-type";
const BannerDemo = lazyDemo(() => import("./ui/banner"), "default");
const BannerThumbnail = lazyDemo(() => import("./ui/banner"), "Thumbnail");
const BreadcrumbDemo = lazyDemo(() => import("./ui/breadcrumb"), "default");
const BreadcrumbThumbnail = lazyDemo(() => import("./ui/breadcrumb"), "Thumbnail");
const StepperDemo = lazyDemo(() => import("./ui/stepper"), "default");
const StepperThumbnail = lazyDemo(() => import("./ui/stepper"), "Thumbnail");
const ButtonDemo = lazyDemo(() => import("./ui/button"), "default");
const TabsDemo = lazyDemo(() => import("./ui/tabs-thumbnail"), "default");
const PostcardDemo = lazyDemo(() => import("./ui/postcard"), "default");
const PostcardThumbnail = lazyDemo(() => import("./ui/postcard"), "Thumbnail");
const PostcardTile = lazyDemo(() => import("./ui/postcard"), "PostcardTile");
const LayerCardDemo = lazyDemo(() => import("./ui/layer-card"), "default");
const LayerCardThumbnail = lazyDemo(() => import("./ui/layer-card"), "Thumbnail");
const SnippetPreviewDemo = lazyDemo(() => import("./ui/snippet-preview"), "default");
const SnippetPreviewThumbnail = lazyDemo(() => import("./ui/snippet-preview"), "Thumbnail");
const TagInputDemo = lazyDemo(() => import("./ui/tag-input"), "default");
const TagInputThumbnail = lazyDemo(() => import("./ui/tag-input"), "Thumbnail");
const TableDemo = lazyDemo(() => import("./ui/table"), "default");
const TableThumbnail = lazyDemo(() => import("./ui/table"), "Thumbnail");
const EmptyStateDemo = lazyDemo(() => import("./ui/empty-state"), "default");
const EmptyStateThumbnail = lazyDemo(() => import("./ui/empty-state"), "Thumbnail");
const LinkDemo = lazyDemo(() => import("./ui/link"), "default");
const LinkThumbnail = lazyDemo(() => import("./ui/link"), "Thumbnail");

const SnippetDemo = lazyDemo(() => import("./ui/snippet"), "default");

const TreeViewDemo = lazyDemo(() => import("./ui/tree-view"), "MenuTreeViewDemo");

export const demosUi: DemoMap = {
  "node-card": {title:"Node card", Component:NodeCardDemo, Thumbnail:NodeCardThumbnail},
  "node-canvas": {title:"NodeCanvas",Component:NodeCanvasDemo,Thumbnail:NodeCanvasThumbnail},
  "node-port": {title:"Node port",Component:NodePortDemo,Thumbnail:NodePortThumbnail},
  "node-path": {title:"Node path",Component:EdgePathDemo,Thumbnail:EdgePathThumbnail},
  "diagram": {title:"Diagram",Component:DiagramDemo,Thumbnail:DiagramThumbnail},
  "time-input": {title:"Time input",Component:TimeInputDemo},
  "time-picker": {title:"Time picker",Component:TimePickerDemo},
  "carousel": {title:"Carousel",Component:CarouselDemo,Thumbnail:CarouselThumbnail},
  "resizable": {title:"Resizable",Component:ResizableDemo,Thumbnail:ResizableThumbnail},
  "loader": {title:"Loader",Component:LoaderDemo,Thumbnail:LoaderThumbnail},
  "skeleton": {title:"Skeleton",Component:SkeletonDemo,Thumbnail:SkeletonThumbnail},
  "label": {title:"Label",Component:LabelDemo,Thumbnail:LabelThumbnail},
  "aspect-ratio": {title:"AspectRatio",Component:AspectRatioDemo,Thumbnail:AspectRatioThumbnail},
  "item": {title:"Item",Component:ItemDemo,Thumbnail:ItemThumbnail},
  "audio-player": { title: "Audio player", Component: AudioPlayerDemo, Thumbnail: AudioPlayerThumbnail },
  "audio-recorder": { title: "Audio recorder", Component: AudioRecorderDemo, Thumbnail: AudioRecorderThumbnail },
  "voice-indicator": { title: "Voice indicator", Component: VoiceIndicatorDemo, Thumbnail: VoiceIndicatorThumbnail },
  "transcript": { title: "Transcript", Component: TranscriptDemo, Thumbnail: TranscriptThumbnail },
  "card": {title:"Card",Component:CardDemo,Thumbnail:CardThumbnail},
  chart: {title:"Chart",Component:ChartPreview,Thumbnail:ChartThumbnail},
  kbd: {title: "Kbd", Component: KbdDemo},
  "data-grid": { title: "DataGrid", Component: DataGridTargetedDemo, Thumbnail: DataGridThumbnail },
  "date-picker": { title: "DatePicker", Component: DatePickerTargetedDemo, Thumbnail: DatePickerThumbnailDemo },
  "date-input": { title: "DateInput", Component: DateInputPreviewDemo, Thumbnail: DateInputThumbnailDemo },
  "pagination": { title: "Pagination", Component: PaginationTargetedDemo },
  "calendar": { title: "Calendar", Component: CalendarTargetedDemo, Thumbnail: CalendarThumbnail },
  "table-of-contents": { title: "Table of contents", Component: NestedTableOfContentsDemo },
  "tree-view": { title: "TreeView", Component: TreeViewDemo },
  "snippet": { title: "Snippet", Component: SnippetDemo },
  banner: { title: "Banner", Component: BannerDemo, Thumbnail: BannerThumbnail },
  "emoji-icon-picker": { title: "Emoji Icon Picker", Component: EmojiIconPickerDemo, Thumbnail: EmojiIconPickerThumbnail },
  breadcrumb: { title: "Breadcrumb", Component: BreadcrumbDemo, Thumbnail: BreadcrumbThumbnail },
  stepper: { title: "Stepper", Component: StepperDemo, Thumbnail: StepperThumbnail },
  button: { title: "Button", Component: ButtonDemo },
  tabs: { title: "Tabs", Component: TabsDemo },
  postcard: { title: "Postcard", Component: PostcardDemo, Thumbnail: PostcardThumbnail, Tile: PostcardTile },
  "layer-card": { title: "Layer card", Component: LayerCardDemo, Thumbnail: LayerCardThumbnail },
  "snippet-preview": { title: "Snippet Preview", Component: SnippetPreviewDemo, Thumbnail: SnippetPreviewThumbnail },
  "choice-group": { title: "Choice group", Component: ChoiceGroupDemo, Thumbnail: ChoiceGroupThumbnail },
  "tag-group": { title: "Tag group", Component: TagGroupDemo, Thumbnail: TagGroupThumbnail },
  "tag-item": { title: "Tag item", Component: TagItemDemo, Thumbnail: TagItemThumbnail },
  "tag-input": { title: "Tag input", Component: TagInputDemo, Thumbnail: TagInputThumbnail },
  table: { title: "Table", Component: TableDemo, Thumbnail: TableThumbnail },
  "empty-state": { title: "Empty state", Component: EmptyStateDemo, Thumbnail: EmptyStateThumbnail },
  link: { title: "Link", Component: LinkDemo, Thumbnail: LinkThumbnail },
};
