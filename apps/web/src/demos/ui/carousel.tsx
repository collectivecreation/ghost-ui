import * as React from "react"
import { Carousel, useCarousel, type CarouselRootProps } from "@/components/ui/carousel"
import { Button, IconButton } from "@/components/ui/button"
import { AspectRatio } from "@/components/ui/aspect-ratio"
import { Database, FileText, Info, MessagesSquare, X } from "lucide-react"
import { Astroid } from "@/components/ui/internal/astroid";
import { Tabs } from "@/components/ui/tabs"
import { Link } from "@/components/ui/link"
import { Card } from "@/components/ui/card"
import { Avatar } from "@/components/ui/avatar"
import { Skeleton } from "@/components/ui/skeleton"
import { Loader } from "@/components/ui/loader"
import { EmptyState } from "@/components/ui/empty-state"
import Autoplay from "embla-carousel-autoplay"
import "../four-component-examples.css"
import { TooltipHint } from "@/components/ui/tooltip";

type Artwork = { title: string; image: string; year: string; source: string }
const artworks: Artwork[] = [
  { title: "Water Lilies (Agapanthus)", image: "/images/carousel/water-lilies.jpg", year: "c. 1915–26", source: "https://www.clevelandart.org/art/1960.81" },
  { title: "Gardener’s House at Antibes", image: "/images/carousel/garden-at-antibes.jpg", year: "1888", source: "https://www.clevelandart.org/art/1916.1044" },
  { title: "Low Tide at Pourville", image: "/images/carousel/low-tide.jpg", year: "1882", source: "https://www.clevelandart.org/art/1947.196" },
  { title: "Spring Flowers", image: "/images/carousel/spring-flowers.jpg", year: "1864", source: "https://www.clevelandart.org/art/1953.155" },
]
const secondPainting = { startIndex: 1 }
type Appearance = "default" | "bare" | "glass"
type Placement = "start" | "center" | "end"
type Rail = "above" | "below" | "inside" | "left" | "right"
type GalleryProps = {
  items?: Artwork[]
  dots?: "inside" | "outside" | "none"
  arrows?: "inside" | "outside" | "none"
  appearance?: Appearance
  indicatorAppearance?: Appearance
  align?: Placement
  thumbnails?: Rail
  orientation?: "horizontal" | "vertical"
  fit?: "contain" | "cover"
  aspect?: number
  mediaWidth?: React.CSSProperties["width"]
  basis?: string
  gap?: number
  opts?: CarouselRootProps["opts"]
  renderCaption?: (items: Artwork[]) => React.ReactNode
  showCount?: boolean
  maxVisible?: number
  thumbnailMaxHeight?: React.CSSProperties["maxHeight"]
  overflow?: "hidden" | "visible"
}
function ArtworkImage({ item, fit }: { item: Artwork; fit: "contain" | "cover" }) {
  const [failed, setFailed] = React.useState(false)
  return <div className="four-gallery__artwork">{failed
    ? <span className="four-gallery__image-state" role="img" aria-label={item.title + " could not be loaded"}>Image unavailable</span>
    : <img src={item.image} alt={item.title + " — Claude Monet, " + item.year} style={{ objectFit: fit }} onError={() => setFailed(true)} />}</div>
}
function ArtworkSlides({ items, fit, basis, overflow = "hidden" }: Pick<GalleryProps, "basis" | "overflow"> & { items: Artwork[]; fit: "contain" | "cover" }) {
  return <Carousel.Content overflow={overflow} className="four-gallery__track" viewportProps={{ className: "four-gallery__viewport", "aria-label": "Paintings" }}>
    {items.map(item => <Carousel.Item key={item.source} className="four-gallery__slide" style={{ flexBasis: basis ?? "100%" }}><ArtworkImage item={item} fit={fit} /></Carousel.Item>)}
  </Carousel.Content>
}
function ArtworkThumbnails({ items, placement, maxHeight }: { items: Artwork[]; placement: Rail; maxHeight?: React.CSSProperties["maxHeight"] }) {
  const vertical = placement === "left" || placement === "right"
  const rail = <Carousel.Thumbnails className={"four-gallery__thumbnails four-gallery__thumbnails--" + placement} orientation={vertical ? "vertical" : "horizontal"} appearance={placement === "inside" ? "bare" : "default"} maxHeight={maxHeight} aria-label="Choose a painting">
    {items.map((item, index) => <Carousel.Thumbnail key={item.source} index={index} aria-label={"Show " + item.title}><img src={item.image} alt="" /></Carousel.Thumbnail>)}
  </Carousel.Thumbnails>
  return vertical ? <div className={"four-gallery__rail four-gallery__rail--" + placement}>{rail}</div> : rail
}
function ArtworkCaption({ items, initiallyHidden = false }: { items: Artwork[]; initiallyHidden?: boolean }) {
  const { selected } = useCarousel()
  const [hidden, setHidden] = React.useState(initiallyHidden)
  const item = items[selected]
  if (!item) return null
  if (hidden) return <TooltipHint content="Show caption"><IconButton className="four-gallery__details" size="icon-xs" variant="ghost" aria-label={"Show caption for " + item.title} icon={<Info size={14} />} onClick={() => setHidden(false)} /></TooltipHint>
  return <div className="four-gallery__caption"><div><span>{item.title}</span><small className="ui-hint">Claude Monet · {item.year}</small></div><IconButton size="icon-xs" variant="ghost" aria-label="Hide caption" icon={<X size={12} />} onClick={() => setHidden(true)} /></div>
}
function renderArtworkCaption(items: Artwork[]) { return <ArtworkCaption items={items} /> }

function Gallery({ items = artworks, dots = "inside", arrows = "none", appearance = "glass", indicatorAppearance = "bare", align = "center", thumbnails, orientation = "horizontal", fit = "cover", aspect = 16 / 9, mediaWidth, basis, gap = 12, opts = secondPainting, renderCaption, showCount = false, maxVisible, thumbnailMaxHeight, overflow = "hidden" }: GalleryProps) {
  return <Carousel.Root aria-label="Claude Monet paintings" appearance={appearance} orientation={orientation} opts={orientation === "vertical" ? { align: "start", ...opts } : opts} gap={gap} className="four-gallery" data-axis={orientation} data-overflow={overflow} data-separated={gap > 0 || undefined} style={{ "--four-gallery-media-width": typeof mediaWidth === "number" ? mediaWidth + "px" : mediaWidth ?? "100%" } as React.CSSProperties}>
    {thumbnails === "above" && <ArtworkThumbnails items={items} placement="above" />}
    <div className="four-gallery__layout" data-rail={thumbnails}>
      {thumbnails === "left" && <ArtworkThumbnails items={items} placement="left" maxHeight={thumbnailMaxHeight} />}
      <AspectRatio ratio={aspect} fit={fit} className="four-gallery__media" style={orientation === "vertical" ? { height: 400, aspectRatio: "auto" } : undefined}>
        <ArtworkSlides items={items} fit={fit} basis={basis} overflow={overflow} />
        {arrows === "inside" && <><Carousel.Previous className="four-gallery__previous" /><Carousel.Next className="four-gallery__next" /></>}
        {dots === "inside" && !renderCaption && <Carousel.Indicators maxVisible={maxVisible} appearance={indicatorAppearance} className={"four-gallery__dots four-gallery__dots--" + align} />}
        {thumbnails === "inside" && <ArtworkThumbnails items={items} placement="inside" />}
        {renderCaption?.(items)}
      </AspectRatio>
      {thumbnails === "right" && <ArtworkThumbnails items={items} placement="right" maxHeight={thumbnailMaxHeight} />}
    </div>
    {thumbnails === "below" && <ArtworkThumbnails items={items} placement="below" />}
    {(dots === "outside" || !!renderCaption) && <div className={"four-gallery__outside-dots four-gallery__outside-dots--" + align}><Carousel.Indicators maxVisible={maxVisible} appearance="default" /></div>}
    {(arrows === "outside" || showCount) && <div className="four-gallery__footer">{arrows === "outside" && <Carousel.Previous appearance="default" />}{showCount && <Carousel.Count />}{arrows === "outside" && <Carousel.Next appearance="default" />}</div>}
  </Carousel.Root>
}
type GalleryOption = { value: string; label: string; props: GalleryProps }
function ConfigurationTabs({ label, options }: { label: string; options: GalleryOption[] }) {
  return <Tabs className="four-gallery-options" defaultValue={options[0].value} size="sm" variant="line" width="full"><Tabs.List aria-label={label}>{options.map(option => <Tabs.Tab key={option.value} value={option.value}>{option.label}</Tabs.Tab>)}</Tabs.List>{options.map(option => <Tabs.Panel key={option.value} value={option.value}><Gallery {...option.props} /></Tabs.Panel>)}</Tabs>
}
export function Preview() { return <div className="web-demo" data-preview-wide><Gallery /></div> }
export function Thumbnail() { return <div className="four-gallery-thumbnail"><Gallery /></div> }
export function ControlledIndicators() {
  const [value, setValue] = React.useState(1)
  const item = artworks[value]
  return <div className="web-demo" data-preview-wide><div className="four-gallery">
    <AspectRatio ratio={16 / 9} className="four-gallery__media"><ArtworkImage key={item.source} item={item} fit="cover"/></AspectRatio>
    <div className="four-gallery__outside-dots four-gallery__outside-dots--center"><Carousel.Indicators count={artworks.length} value={value} onValueChange={setValue} role="group" aria-label="Choose a painting"/></div>
  </div></div>
}
const promptTasks = [
  { title: "Summarize interviews", description: "Find themes across your research", icon: FileText },
  { title: "Draft a launch brief", description: "Turn planning notes into a first draft", icon: Astroid },
  { title: "Compare feedback", description: "Spot what changed between releases", icon: MessagesSquare },
  { title: "Explore a dataset", description: "Ask a question of your project data", icon: Database },
]
const researchSources = [
  { title: "Customer interviews · October", description: "12 interviews · Research workspace", domain: "nngroup.com", href: "https://www.nngroup.com/articles/user-interviews/" },
  { title: "Support themes for Q4", description: "Help center · Updated 2 days ago", domain: "nngroup.com", href: "https://www.nngroup.com/articles/customer-journey-mapping/" },
  { title: "Activation benchmarks", description: "Product analytics · 8 min read", domain: "nngroup.com", href: "https://www.nngroup.com/articles/product-development/" },
]
const articles = [
  { title: "A clearer view of customer needs", description: "How teams turn interviews into decisions.", meta: "Product research · 6 min read", href: "https://www.nngroup.com/articles/user-interviews/" },
  { title: "Designing useful AI workflows", description: "Keep evidence close to the next action.", meta: "Applied AI · 8 min read", href: "https://www.nngroup.com/articles/" },
  { title: "From signals to a shared plan", description: "Bring product and research context together.", meta: "Teams · 5 min read", href: "https://www.nngroup.com/articles/" },
]
const testimonials = [
  { quote: "We can move from a customer signal to a clear next step in one place.", name: "Maya Chen", title: "Maya Chen", role: "Product lead · Fieldnote", description: "Product lead · Fieldnote" },
  { quote: "The team spends less time rebuilding context and more time making decisions.", name: "Jordan Lee", title: "Jordan Lee", role: "Research director · Northstar", description: "Research director · Northstar" },
  { quote: "Our launch reviews feel calmer because the evidence travels with the work.", name: "Sam Rivera", title: "Sam Rivera", role: "Design manager · Commonroom", description: "Design manager · Commonroom" },
]
function FamilyRail({ family }: { family: "tasks" | "sources" | "articles" | "testimonials" }) {
  const [usedTask, setUsedTask] = React.useState<string | null>(null)
  const entries = family === "tasks" ? promptTasks : family === "sources" ? researchSources : family === "articles" ? articles : testimonials
  return <Carousel.Root className="four-gallery four-gallery__family" aria-label={{ tasks: "Suggested tasks", sources: "Research sources", articles: "Articles", testimonials: "Customer testimonials" }[family]} opts={{ align: "start", containScroll: "trimSnaps" }} gap={12}>
    <Carousel.Content viewportProps={{ "aria-label": "Carousel items" }}>
      {entries.map((entry, index) => <Carousel.Item key={entry.title} style={{ flexBasis: "80%" }}><Card.Root render={family === "articles" ? <a href={articles[index].href} /> : undefined} className="four-gallery__family-card">
        {family === "tasks" && <><Card.Header><span className="four-gallery__family-icon" aria-hidden="true">{React.createElement(promptTasks[index].icon, { size: 14, strokeWidth: 1.5 })}</span><Card.Title>{entry.title}</Card.Title><Card.Description>{entry.description}</Card.Description></Card.Header><Card.Footer><Button size="sm" aria-pressed={usedTask === entry.title} onClick={() => setUsedTask(entry.title)}>{usedTask === entry.title ? "Prompt selected" : "Use prompt"}</Button></Card.Footer></>}
        {family === "sources" && <><Card.Header><span className="four-gallery__family-meta ui-hint">{researchSources[index].domain}</span><Card.Title>{entry.title}</Card.Title><Card.Description>{entry.description}</Card.Description></Card.Header><Card.Footer><Link href={researchSources[index].href} target="_blank" rel="noreferrer" underline="always">Open source</Link></Card.Footer></>}
        {family === "articles" && <><Card.Header><span className="four-gallery__family-meta ui-hint">{articles[index].meta}</span><Card.Title>{entry.title}</Card.Title><Card.Description>{entry.description}</Card.Description></Card.Header><Card.Footer>Read article</Card.Footer></>}
        {family === "testimonials" && <><Card.Content><span className="four-gallery__family-quote">“{testimonials[index].quote}”</span></Card.Content><Card.Footer><span className="four-gallery__family-person"><Avatar name={testimonials[index].name} kind="human" className="four-gallery__family-avatar" aria-hidden="true" /><span>{testimonials[index].name}<small className="ui-hint">{testimonials[index].role}</small></span></span></Card.Footer></>}
      </Card.Root></Carousel.Item>)}
    </Carousel.Content>
    <div className="four-gallery__outside-dots"><Carousel.Indicators /></div>
  </Carousel.Root>
}
export function contentFamilies() { return <Tabs defaultValue="tasks" size="sm" variant="line" className="four-gallery-options"><Tabs.List aria-label="Carousel content"><Tabs.Tab value="tasks">Suggested tasks</Tabs.Tab><Tabs.Tab value="sources">Sources</Tabs.Tab><Tabs.Tab value="articles">Articles</Tabs.Tab><Tabs.Tab value="testimonials">Testimonials</Tabs.Tab></Tabs.List><Tabs.Panel value="tasks"><FamilyRail family="tasks" /></Tabs.Panel><Tabs.Panel value="sources"><FamilyRail family="sources" /></Tabs.Panel><Tabs.Panel value="articles"><FamilyRail family="articles" /></Tabs.Panel><Tabs.Panel value="testimonials"><FamilyRail family="testimonials" /></Tabs.Panel></Tabs> }
export { contentFamilies as ContentFamilies }
export function BasicUsage() { return <Gallery /> }
export function DotsNavigation() { return <Gallery /> }
export function ArrowNavigation() { return <Gallery dots="none" arrows="inside" /> }
export function ThumbnailsOnly() { return <Gallery dots="none" thumbnails="below" /> }
export function DotPlacement() { return <ConfigurationTabs label="Dot placement" options={[
  { value: "inside-center", label: "Inside · centre", props: {} },
  { value: "inside-end", label: "Inside · right", props: { align: "end" } },
  { value: "inside-start", label: "Inside · left", props: { align: "start" } },
  { value: "outside-center", label: "Below · centre", props: { dots: "outside" } },
  { value: "outside-end", label: "Below · right", props: { dots: "outside", align: "end" } },
]} /> }
export function ArrowPlacement() { return <ConfigurationTabs label="Arrow placement" options={
  [{ value: "inside", label: "Inside", props: { dots: "none", arrows: "inside" } }, { value: "outside", label: "Below", props: { dots: "none", arrows: "outside" } }]
} /> }
export function ThumbnailPlacement() { return <ConfigurationTabs label="Thumbnail placement" options={
  (["below", "above", "inside", "left", "right"] as Rail[]).map(placement => ({ value: placement, label: { below: "Below", above: "Above", inside: "Inside", left: "Left", right: "Right" }[placement], props: { dots: "none", thumbnails: placement, thumbnailMaxHeight: placement === "left" || placement === "right" ? 128 : undefined } }))
} /> }
export function NavigationCombinations() { return <ConfigurationTabs label="Navigation combination" options={[
  { value: "arrows-dots", label: "Arrows + dots", props: { arrows: "inside" } },
  { value: "arrows-thumbnails", label: "Arrows + thumbnails", props: { arrows: "inside", dots: "none", thumbnails: "below" } },
  { value: "dots-thumbnails", label: "Dots + thumbnails", props: { thumbnails: "below" } },
]} /> }
export function Orientations() { return <ConfigurationTabs label="Slide orientation" options={
  [
    { value: "horizontal", label: "Horizontal", props: {} },
    { value: "vertical-dots", label: "Vertical · dots", props: { orientation: "vertical" } },
    { value: "vertical-arrows", label: "Vertical · arrows", props: { orientation: "vertical", dots: "none", arrows: "inside" } },
    { value: "vertical-all", label: "Vertical · both", props: { orientation: "vertical", arrows: "inside" } },
  ]
} /> }
export function ControlSurfaces() { return <ConfigurationTabs label="Navigation appearance" options={[
  { value: "bare", label: "Bare", props: { appearance: "bare", arrows: "inside" } },
  { value: "glass", label: "Glass", props: { arrows: "inside", indicatorAppearance: "glass" } },
]} /> }
const paginationTasks = [...promptTasks,
  { title: "Review a proposal", description: "Spot risks before the next decision", icon: FileText },
  { title: "Plan a study", description: "Turn open questions into research", icon: MessagesSquare },
  { title: "Explore opportunities", description: "Find the next useful experiment", icon: Astroid },
]
function DotLimitExample({ maxVisible }: { maxVisible?: number }) {
  return <Carousel.Root className="four-gallery four-gallery__family" aria-label="Suggested tasks" opts={{ startIndex: 3 }}>
    <Carousel.Content>{paginationTasks.map(task => <Carousel.Item key={task.title}><Card.Root className="four-gallery__family-card"><Card.Header><span className="four-gallery__family-icon" aria-hidden="true">{React.createElement(task.icon, { size: 14, strokeWidth: 1.5 })}</span><Card.Title>{task.title}</Card.Title><Card.Description>{task.description}</Card.Description></Card.Header></Card.Root></Carousel.Item>)}</Carousel.Content>
    <div className="four-gallery__footer four-gallery__footer--split"><Carousel.Indicators maxVisible={maxVisible} /><div className="four-gallery__footer-controls"><Carousel.Previous /><Carousel.Count /><Carousel.Next /></div></div>
  </Carousel.Root>
}
export function DotLimit() { return <Tabs defaultValue="five" size="sm" variant="line" className="four-gallery-options"><Tabs.List aria-label="Visible dot count"><Tabs.Tab value="five">Five dots</Tabs.Tab><Tabs.Tab value="three">Three dots</Tabs.Tab><Tabs.Tab value="four">Four dots</Tabs.Tab><Tabs.Tab value="all">All dots</Tabs.Tab></Tabs.List><Tabs.Panel value="five"><DotLimitExample /></Tabs.Panel><Tabs.Panel value="three"><DotLimitExample maxVisible={3} /></Tabs.Panel><Tabs.Panel value="four"><DotLimitExample maxVisible={4} /></Tabs.Panel><Tabs.Panel value="all"><DotLimitExample maxVisible={paginationTasks.length} /></Tabs.Panel></Tabs> }
export function VisibleSlides() { return <ConfigurationTabs label="Visible slides and neighboring overflow" options={[
  { value: "one", label: "One", props: { opts: { startIndex: 0, align: "start" } } },
  { value: "one-half", label: "One and a half", props: { basis: "66.666667%", opts: { startIndex: 0, align: "start" } } },
  { value: "two", label: "Two", props: { basis: "50%", opts: { startIndex: 0, align: "start" } } },
  { value: "clipped", label: "Clipped", props: { mediaWidth: "75%", opts: { startIndex: 1, align: "center" } } },
  { value: "neighbors", label: "Visible neighbors", props: { mediaWidth: "75%", overflow: "visible", opts: { startIndex: 1, align: "center", loop: false } } },
]} /> }
export function SlideSpacing() { return <ConfigurationTabs label="Slide spacing" options={
  [0, 8, 16, 24].map(gap => ({ value: String(gap), label: gap + " px", props: { gap, basis: "66.666667%", opts: { startIndex: 0, align: "start" } } }))
} /> }
export function ScrollGroups() { return <ConfigurationTabs label="Advance by item or group" options={[
  { value: "item", label: "One item", props: { basis: "50%", showCount: true, opts: { startIndex: 0, align: "start", slidesToScroll: 1 } } },
  { value: "group", label: "Visible group", props: { basis: "50%", showCount: true, opts: { startIndex: 0, align: "start", slidesToScroll: "auto" } } },
]} /> }
export function OptionalCount() { return <ConfigurationTabs label="Position count" options={
  [{ value: "hidden", label: "Hidden", props: {} }, { value: "shown", label: "Shown", props: { showCount: true } }]
} /> }
export function CaptionOptions() { return <ConfigurationTabs label="Caption display" options={[
  { value: "none", label: "No caption", props: {} },
  { value: "visible", label: "Visible", props: { renderCaption: renderArtworkCaption } },
  { value: "hidden", label: "Initially hidden", props: { renderCaption: items => <ArtworkCaption items={items} initiallyHidden /> } },
]} /> }
export function WithCount() { return <Gallery arrows="inside" showCount /> }
export function OutsideDots() { return <Gallery dots="outside" /> }
export function OutsideDotsEnd() { return <Gallery dots="outside" align="end" /> }
export function Indicators() { return <OutsideDots /> }
export function InsideBare() { return <Gallery appearance="bare" arrows="inside" /> }
export function InsideGlass() { return <Gallery arrows="inside" indicatorAppearance="glass" /> }
export function InsideDots() { return <Gallery appearance="bare" /> }
export function GlassDots() { return <Gallery indicatorAppearance="glass" /> }
export function InsideDotsStart() { return <Gallery align="start" /> }
export function CornerDots() { return <Gallery align="end" /> }
export function BareArrows() { return <Gallery dots="none" appearance="bare" arrows="inside" /> }
export function ArrowsOnly() { return <ArrowNavigation /> }
export function ThumbnailNavigation() { return <ThumbnailsOnly /> }
export function ThumbnailsAbove() { return <Gallery thumbnails="above" dots="none" /> }
export function InsideThumbnails() { return <Gallery thumbnails="inside" dots="none" /> }
export function LeftThumbnails() { return <Gallery thumbnails="left" dots="none" /> }
export function RightThumbnails() { return <Gallery thumbnails="right" dots="none" /> }
export function ThumbnailVertical() { return <RightThumbnails /> }
export function Vertical() { return <Gallery orientation="vertical" /> }
export function MultipleVisible() { return <Gallery basis="50%" opts={{ startIndex: 0, align: "start" }} /> }
export function PortraitFrame() { return <Gallery aspect={9 / 16} fit="contain" mediaWidth={225} opts={{ startIndex: 3 }} /> }
export function SquareFrame() { return <Gallery aspect={1} mediaWidth={400} /> }
export function CoverCrop() { return <Gallery fit="cover" /> }
export function ContainImage() { return <Gallery fit="contain" /> }
export function Narrow() { return <div style={{ width: "min(100%, 310px)" }}><Gallery /></div> }
export function CaptionSafe() { return <Gallery renderCaption={renderArtworkCaption} /> }
export function ThumbnailOverflow() { return <Gallery items={[...artworks, ...artworks, ...artworks].map((item, index) => ({ ...item, source: item.source + "?view=" + index }))} thumbnails="below" dots="none" /> }
export function Looping() { return <Gallery opts={{ loop: true, startIndex: 1 }} /> }
export function LoopLast() { return <Gallery opts={{ loop: true, startIndex: 3 }} /> }
export function MediaFitting() { return <ConfigurationTabs label="Media fit and ratio" options={[
  { value: "cover", label: "Cover", props: {} },
  { value: "contain", label: "Contain", props: { fit: "contain" } },
  { value: "square", label: "Square", props: { aspect: 1, mediaWidth: 400 } },
  { value: "portrait", label: "Portrait", props: { aspect: 9 / 16, mediaWidth: 225, fit: "contain", opts: { startIndex: 3 } } },
]} /> }
export function ImageFeedback() { return <Tabs defaultValue="loading" size="sm" variant="line" width="full" className="four-gallery-options"><Tabs.List aria-label="Image state"><Tabs.Tab value="loading">Loading</Tabs.Tab><Tabs.Tab value="unavailable">Unavailable</Tabs.Tab></Tabs.List><Tabs.Panel value="loading"><LoadingImage /></Tabs.Panel><Tabs.Panel value="unavailable"><UnavailableImage /></Tabs.Panel></Tabs> }
export function Empty() { return <Carousel.Root aria-label="Quiet studies" className="four-gallery"><EmptyState title="No artworks yet" description="Add images to start a collection." size="sm" /><Carousel.Content /></Carousel.Root> }
export function OneSlide() { return <Gallery items={[artworks[1]]} opts={{ startIndex: 0 }} dots="none" /> }
/** Compatibility demo export retained for older local fixtures; the docs teach inherited direction without a separate example. */
export function RightToLeft() {
  const items = artworks.map((item, index) => ({ ...item, title: ["زنابق الماء", "منزل البستاني في أنتيب", "الجَزْر في بورفيل", "زهور الربيع"][index] }))
  return <div dir="rtl" style={{ width: "100%" }}><Gallery items={items} renderCaption={renderArtworkCaption} arrows="inside" /></div>
}
export function DynamicSlides() {
  const [expanded, setExpanded] = React.useState(false)
  return <div className="four-gallery four-gallery--dynamic"><Button variant="outline" size="sm" onClick={() => setExpanded(value => !value)}>{expanded ? "Remove painting" : "Add painting"}</Button><Gallery items={artworks.slice(0, expanded ? 3 : 2)} opts={{ startIndex: 0 }} /></div>
}
function ImageState({ unavailable = false }: { unavailable?: boolean }) {
  return <Carousel.Root aria-label="Painting image" className="four-gallery"><AspectRatio ratio={16 / 9} className="four-gallery__media"><Carousel.Content className="four-gallery__track" viewportProps={{ className: "four-gallery__viewport" }}><Carousel.Item className="four-gallery__slide"><div className="four-gallery__image-state">{unavailable ? <span role="status">Image unavailable</span> : <><Skeleton variant="rectangle" className="four-gallery__skeleton" style={{ height: "100%" }} /><Loader label="Loading painting" size={20} className="four-gallery__loading-indicator" /></>}</div></Carousel.Item></Carousel.Content></AspectRatio></Carousel.Root>
}
export function LoadingImage() { return <ImageState /> }
export function UnavailableImage() { return <ImageState unavailable /> }
export function ImageStates() { return <UnavailableImage /> }
export function FocusAndControls() { return contentFamilies() }

function PlaybackContent({ plugin }: { plugin: ReturnType<typeof Autoplay> }) {
  const { api, selected, count } = useCarousel()
  const [paused, setPaused] = React.useState(false)
  const [progress, setProgress] = React.useState(0)
  const playingRef = React.useRef(false)
  const manuallyPaused = React.useRef(false)
  const pointerWasPaused = React.useRef<boolean | null>(null)
  const hovered = React.useRef(false)
  const visibleRef = React.useRef(false)
  const frameRef = React.useRef(0)
  const sample = React.useCallback(() => {
    const remaining = plugin.timeUntilNext()
    if (remaining !== null) setProgress(Math.min(1, Math.max(0, 1 - remaining / 5000)))
  }, [plugin])
  const stop = React.useCallback(() => {
    if (playingRef.current) sample()
    plugin.stop()
    playingRef.current = false
    cancelAnimationFrame(frameRef.current)
  }, [plugin, sample])
  const start = React.useCallback(() => {
    if (!api || count < 2 || playingRef.current || plugin.isPlaying() || !visibleRef.current || document.hidden || manuallyPaused.current || hovered.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    setProgress(0)
    plugin.play()
  }, [api, count, plugin])

  React.useEffect(() => {
    if (!api) return
    const paint = () => {
      if (!playingRef.current || !plugin.isPlaying()) return
      sample()
      frameRef.current = requestAnimationFrame(paint)
    }
    const onPlay = () => {
      playingRef.current = true
      cancelAnimationFrame(frameRef.current)
      frameRef.current = requestAnimationFrame(paint)
    }
    const onStop = () => {
      if (playingRef.current) sample()
      playingRef.current = false
      cancelAnimationFrame(frameRef.current)
    }
    const onTimer = () => setProgress(0)
    const onReInit = () => { stop(); setProgress(0) }
    const visibility = () => { if (document.hidden) stop(); else start() }
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const motionChanged = () => { if (motion.matches) stop(); else start() }
    api.on('autoplay:play', onPlay).on('autoplay:stop', onStop).on('autoplay:timerset', onTimer).on('select', onTimer).on('reInit', onReInit)
    document.addEventListener('visibilitychange', visibility)
    motion.addEventListener('change', motionChanged)
    motionChanged()
    return () => {
      api.off('autoplay:play', onPlay).off('autoplay:stop', onStop).off('autoplay:timerset', onTimer).off('select', onTimer).off('reInit', onReInit)
      document.removeEventListener('visibilitychange', visibility)
      motion.removeEventListener('change', motionChanged)
      cancelAnimationFrame(frameRef.current)
      plugin.stop()
    }
  }, [api, plugin, sample, start, stop])

  const onIndicator = (index: number, event: React.MouseEvent<HTMLButtonElement>) => {
    if (index === selected) {
      event.preventDefault()
      // Hover and focus can stop the clock before the click reaches its toggle.
      const resume = event.detail ? pointerWasPaused.current ?? manuallyPaused.current : manuallyPaused.current
      pointerWasPaused.current = null
      manuallyPaused.current = !resume
      setPaused(!resume)
      if (resume) start()
      else stop()
    } else {
      pointerWasPaused.current = null
      manuallyPaused.current = true
      setPaused(true)
      stop()
    }
  }
  const onVisibilityChange = React.useCallback((visible: boolean) => {
    visibleRef.current = visible
    if (visible) start()
    else stop()
  }, [start, stop])
  return <div className="four-gallery__playback" onMouseEnter={() => { hovered.current = true; stop() }} onMouseLeave={() => { hovered.current = false; start() }} onFocusCapture={() => { manuallyPaused.current = true; setPaused(true); stop() }}>
    <AspectRatio ratio={16 / 9} fit="cover" className="four-gallery__media">
      <ArtworkSlides items={artworks} fit="cover" />
      <Carousel.Previous className="four-gallery__previous" />
      <Carousel.Next className="four-gallery__next" />
      <Carousel.Indicators className="four-gallery__dots four-gallery__dots--center" appearance="bare">{artworks.map((item, index) => <Carousel.Indicator key={item.source} index={index} progress={index === selected ? progress : undefined} aria-label={index === selected ? (paused ? 'Resume automatic rotation' : 'Pause automatic rotation') : `Go to slide ${index + 1}`} aria-pressed={index === selected ? !paused : undefined}
        onPointerDown={() => { pointerWasPaused.current = manuallyPaused.current }}
        onPointerCancel={() => { pointerWasPaused.current = null }}
        onPointerLeave={() => { pointerWasPaused.current = null }}
        onClick={event => onIndicator(index, event)} />)}</Carousel.Indicators>
    </AspectRatio>
    <PlaybackVisibility onChange={onVisibilityChange} />
  </div>
}
function PlaybackVisibility({ onChange }: { onChange: (visible: boolean) => void }) {
  const ref = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => {
    const node = ref.current
    if (!node) return
    if (typeof IntersectionObserver === 'undefined') { onChange(true); return }
    const observer = new IntersectionObserver(entries => onChange(entries.some(entry => entry.isIntersecting && entry.intersectionRatio > 0)), { threshold: 0.01 })
    observer.observe(node)
    return () => observer.disconnect()
  }, [onChange])
  return <span ref={ref} className="four-gallery__visibility" aria-hidden="true" />
}
export function TimedPlayback() {
  const plugin = React.useMemo(() => Autoplay({ delay: 5000, playOnInit: false, stopOnInteraction: false, stopOnMouseEnter: false, stopOnFocusIn: false }), [])
  const plugins = React.useMemo(() => [plugin], [plugin])
  return <Carousel.Root className="four-gallery" aria-label="Claude Monet paintings with optional automatic rotation" appearance="glass" opts={{ ...secondPainting, loop: true }} plugins={plugins}><PlaybackContent plugin={plugin} /></Carousel.Root>
}
export default Preview
