import * as React from "react"
import useEmblaCarousel, { type UseEmblaCarouselType } from "embla-carousel-react"
import { IconButton } from "./button"
import { cn } from "@/lib/utils"
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from "lucide-react"
import './carousel.css'

type Api = UseEmblaCarouselType[1]
type CarouselContextValue = {
  api: Api
  viewportRef: ReturnType<typeof useEmblaCarousel>[0]
  selected: number
  count: number
  inView: number[]
  orientation: "horizontal" | "vertical"
  direction: "ltr" | "rtl"
  appearance: "default" | "bare" | "glass"
}
const CarouselContext = React.createContext<CarouselContextValue | null>(null)
const IndicatorGroupContext = React.createContext<{ count: number; selected: number; appearance: "default" | "bare" | "glass"; onValueChange?: (index: number) => void } | null>(null)
const useIsomorphicLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect
function useCarouselContext() {
  const value = React.useContext(CarouselContext)
  if (!value) throw new Error("Carousel parts must be rendered inside Carousel.Root")
  return value
}

export type CarouselRootProps = React.ComponentPropsWithRef<"section"> & {
  opts?: Parameters<typeof useEmblaCarousel>[0]
  plugins?: Parameters<typeof useEmblaCarousel>[1]
  orientation?: "horizontal" | "vertical"
  appearance?: "default" | "bare" | "glass"
  /** Space between items in pixels. Defaults to the spacing token. */
  gap?: number
}
function Root({ children, className, opts, plugins, orientation = "horizontal", appearance = "default", gap, style, dir, ref: forwardedRef, ...props }: CarouselRootProps) {
  const rootRef = React.useRef<HTMLElement>(null)
  const setRootRef = React.useCallback((node: HTMLElement | null) => {
    rootRef.current = node
    if (typeof forwardedRef === "function") forwardedRef(node)
    else if (forwardedRef) forwardedRef.current = node
  }, [forwardedRef])
  const [direction, setDirection] = React.useState<"ltr" | "rtl">(dir === "rtl" ? "rtl" : "ltr")
  const [api, setApi] = React.useState<Api>(undefined)
  const [selected, setSelected] = React.useState(0)
  const [count, setCount] = React.useState(0)
  const [inView, setInView] = React.useState<number[]>([])
  const engineOptions = React.useMemo(() => {
    const axis: "x" | "y" = orientation === "vertical" ? "y" : "x"
    return { ...opts, axis, direction }
  }, [opts, orientation, direction])
  const [viewportRef, embla] = useEmblaCarousel(engineOptions, plugins)
  useIsomorphicLayoutEffect(() => {
    if (!rootRef.current) return
    const explicit = dir ?? rootRef.current.closest("[dir]")?.getAttribute("dir")
    const computed = getComputedStyle(rootRef.current).direction
    setDirection(explicit === "rtl" || (explicit !== "ltr" && computed === "rtl") ? "rtl" : "ltr")
  }, [dir])
  React.useEffect(() => {
    setApi(embla)
    if (!embla) return
    const update = () => {
      setSelected(embla.selectedScrollSnap())
      setCount(embla.scrollSnapList().length)
      setInView(embla.slidesInView())
    }
    embla.on("select", update)
    embla.on("reInit", update)
    embla.on("slidesInView", update)
    update()
    return () => {
      embla.off("select", update)
      embla.off("reInit", update)
      embla.off("slidesInView", update)
    }
  }, [embla])
  return <CarouselContext.Provider value={{ api, viewportRef, selected, count, inView, orientation, direction, appearance }}>
    <section {...props} style={{ ...(typeof gap === "number" && Number.isFinite(gap) && gap >= 0 ? { "--ui-carousel-gap": `${gap}px` } : {}), ...style } as React.CSSProperties} dir={dir} data-orientation={orientation} data-appearance={appearance} ref={setRootRef} aria-roledescription="carousel" className={cn("ui-carousel", className)}>
      {children}
    </section>
  </CarouselContext.Provider>
}

type ViewportProps = React.ComponentPropsWithRef<"div">
type ContentProps = React.ComponentPropsWithRef<"div"> & { viewportProps?: ViewportProps; overflow?: "hidden" | "visible" }
function Content({ children, className, ref: contentRef, viewportProps, overflow = "hidden", ...props }: ContentProps) {
  const { viewportRef, orientation, direction, api } = useCarouselContext()
  const slides = React.Children.toArray(children)
  const slideIdentity = slides.map((child, index) => React.isValidElement(child) ? String(child.key ?? index) : `node-${index}`).join("\u0000")
  React.useEffect(() => { api?.reInit() }, [api, slideIdentity])
  const onViewportKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    props.onKeyDown?.(event)
    if (event.defaultPrevented) return
    viewportProps?.onKeyDown?.(event)
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
    if (event.target !== event.currentTarget) return
    const previous = orientation === "vertical" ? "ArrowUp" : direction === "rtl" ? "ArrowRight" : "ArrowLeft"
    const next = orientation === "vertical" ? "ArrowDown" : direction === "rtl" ? "ArrowLeft" : "ArrowRight"
    if (event.key === previous && api?.canScrollPrev()) { event.preventDefault(); api.scrollPrev(prefersReducedMotion()) }
    else if (event.key === next && api?.canScrollNext()) { event.preventDefault(); api.scrollNext(prefersReducedMotion()) }
  }
  const setViewportRef = React.useCallback((node: HTMLDivElement | null) => {
    viewportRef(node)
    const externalRef = viewportProps?.ref
    if (typeof externalRef === "function") externalRef(node)
    else if (externalRef) (externalRef as React.MutableRefObject<HTMLDivElement | null>).current = node
  }, [viewportRef, viewportProps?.ref])
  return <div {...viewportProps} data-overflow={overflow} className={cn("ui-carousel__viewport", `ui-carousel__viewport--${orientation}`, viewportProps?.className)} ref={setViewportRef} tabIndex={viewportProps?.tabIndex ?? 0} onKeyDown={onViewportKeyDown} aria-label={viewportProps?.['aria-label'] ?? "Slides"} role={viewportProps?.role ?? "group"}>
    <div {...props} onKeyDown={undefined} ref={contentRef} className={cn("ui-carousel__content", className)}>{slides.map((child, index) => React.isValidElement(child) ? React.cloneElement(child as React.ReactElement<Record<string, unknown>>, { "data-carousel-index": index, "data-carousel-count": slides.length, key: child.key ?? index }) : <Item key={index} data-carousel-index={index} data-carousel-count={slides.length}>{child}</Item>)}</div>
  </div>
}
type ItemProps = React.ComponentPropsWithRef<"div"> & { "data-carousel-index"?: number; "data-carousel-count"?: number }
function Item({ children, className, "data-carousel-index": index = 0, "data-carousel-count": total = 0, ...props }: ItemProps) {
  const { inView } = useCarouselContext()
  const visible = inView.includes(Number(index))
  return <div {...props} className={cn("ui-carousel__item", className)} role="group" aria-roledescription="slide" aria-label={`${Number(index) + 1} of ${total} slides`} aria-hidden={inView.length > 0 ? !visible : undefined} inert={inView.length > 0 ? !visible : undefined}>{children}</div>
}
function Chevron({ direction }: { direction: "previous" | "next" }) {
  const { orientation, direction: readingDirection } = useCarouselContext()
  const previous = direction === "previous"
  const Icon = orientation === "vertical"
    ? previous ? ChevronUp : ChevronDown
    : (previous !== (readingDirection === "rtl")) ? ChevronLeft : ChevronRight
  return <Icon size={14} strokeWidth={1.5} aria-hidden="true" />
}
type NavigationProps = Omit<React.ComponentProps<typeof IconButton>, "icon" | "aria-label"> & { appearance?: "default" | "bare" | "glass" }
function Previous({ className, appearance, ...props }: NavigationProps) {
  const { api, count, appearance: rootAppearance } = useCarouselContext()
  const resolvedAppearance = appearance ?? rootAppearance
  const disabled = !api || count < 2 || (!api.canScrollPrev())
  return <IconButton variant={resolvedAppearance === "default" ? "outline" : "ghost"} {...props} size={props.size ?? "icon-xs"} data-appearance={resolvedAppearance} icon={<Chevron direction="previous" />} aria-label="Previous slide" disabled={props.disabled || disabled} onClick={e => { props.onClick?.(e); if (!e.defaultPrevented) api?.scrollPrev(prefersReducedMotion()) }} className={cn("ui-carousel__control", "ui-button-on-media", className)} />
}
function prefersReducedMotion() { return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true }
function Next({ className, appearance, ...props }: NavigationProps) {
  const { api, count, appearance: rootAppearance } = useCarouselContext()
  const resolvedAppearance = appearance ?? rootAppearance
  const disabled = !api || count < 2 || !api.canScrollNext()
  return <IconButton variant={resolvedAppearance === "default" ? "outline" : "ghost"} {...props} size={props.size ?? "icon-xs"} data-appearance={resolvedAppearance} icon={<Chevron direction="next" />} aria-label="Next slide" disabled={props.disabled || disabled} onClick={e => { props.onClick?.(e); if (!e.defaultPrevented) api?.scrollNext(prefersReducedMotion()) }} className={cn("ui-carousel__control", "ui-button-on-media", className)} />
}
function Count({ className, "aria-live": ariaLive = "polite", ...props }: React.HTMLAttributes<HTMLSpanElement>) {
  const { selected, count } = useCarouselContext()
  return <span {...props} className={cn("ui-carousel__count", className)} aria-live={ariaLive} aria-atomic="true">{count ? `${selected + 1} / ${count}` : "0 / 0"}</span>
}
type IndicatorProps = React.ComponentPropsWithRef<"button"> & { index: number; progress?: number; appearance?: "default" | "bare" | "glass" }
function Indicator({ index, progress, appearance, className, onClick, ref, children, style, ...props }: IndicatorProps) {
  const carousel = React.useContext(CarouselContext)
  const group = React.useContext(IndicatorGroupContext)
  if (!carousel && !group) throw new Error("Indicators require Carousel.Root or controlled Carousel.Indicators")
  const count = group?.count ?? carousel?.count ?? 0
  const selected = group?.selected ?? carousel?.selected ?? -1
  const select = group?.onValueChange ?? (carousel?.api ? (index: number) => carousel.api?.scrollTo(index, prefersReducedMotion()) : undefined)
  const valid = Number.isInteger(index) && index >= 0 && index < count
  const timed = progress !== undefined
  const boundedProgress = typeof progress === "number" && Number.isFinite(progress) ? Math.min(1, Math.max(0, progress)) : 0
  return <button {...props} ref={ref} type={props.type ?? "button"} disabled={props.disabled || !valid || !select} className={cn("ui-carousel__indicator", className)} data-appearance={appearance ?? group?.appearance ?? carousel?.appearance} data-timed={timed || undefined} style={timed ? { ...style, "--ui-carousel-indicator-progress": boundedProgress } as React.CSSProperties : style} aria-label={props["aria-label"] ?? `Go to slide ${index + 1}`} aria-current={valid && index === selected ? "true" : undefined} onClick={event => { onClick?.(event); if (!event.defaultPrevented && valid) select?.(index) }}>
    {children ?? <span aria-hidden="true" className="ui-carousel__indicator-fill">{timed && <span className="ui-carousel__indicator-progress" />}</span>}
  </button>
}
export type CarouselIndicatorsProps = React.HTMLAttributes<HTMLDivElement> & {
  appearance?: "default" | "bare" | "glass"; orientation?: "horizontal" | "vertical"; maxVisible?: number
  /** Decorate each visible indicator without changing its window or navigation. */
  renderIndicator?: (indicator: React.ReactElement, index: number) => React.ReactNode
} & ({ count: number; value: number; onValueChange: (index: number) => void } | { count?: never; value?: never; onValueChange?: never })
function Indicators({ className, children, renderIndicator, appearance, orientation, maxVisible = 5, count: suppliedCount, value, onValueChange, ...props }: CarouselIndicatorsProps) {
  const carousel = React.useContext(CarouselContext)
  const controlled = suppliedCount !== undefined
  if (!carousel && !controlled) throw new Error("Indicators require Carousel.Root or count, value and onValueChange")
  const count = controlled ? (Number.isInteger(suppliedCount) && suppliedCount >= 0 ? suppliedCount : 0) : carousel?.count ?? 0
  const selected = controlled ? (value !== undefined && Number.isInteger(value) && value >= 0 && value < count ? value : -1) : carousel?.selected ?? -1
  const select = controlled ? onValueChange : carousel?.api ? (index: number) => carousel.api?.scrollTo(index, prefersReducedMotion()) : undefined
  const resolvedAppearance = appearance ?? carousel?.appearance ?? "default"
  const resolvedOrientation = orientation ?? carousel?.orientation ?? "horizontal"
  const custom = React.Children.count(children) > 0
  const limit = Number.isInteger(maxVisible) && maxVisible > 0 ? maxVisible : 5
  const visibleCount = Math.min(count, limit)
  const activeOffset = Math.max(0, visibleCount - 2)
  const [windowStart, setWindowStart] = React.useState(() => Math.max(0, Math.min(selected - activeOffset, count - visibleCount)))
  const firstAllowed = selected - activeOffset
  const lastAllowed = selected - Math.min(1, activeOffset)
  const start = Math.max(0, Math.min(count - visibleCount, Math.max(firstAllowed, Math.min(windowStart, lastAllowed))))
  if (start !== windowStart) setWindowStart(start)
  const groupRef = React.useRef<HTMLDivElement>(null)
  const previousWindow = React.useRef({ start, count, limit, orientation: resolvedOrientation, custom })
  useIsomorphicLayoutEffect(() => {
    const previous = previousWindow.current
    previousWindow.current = { start, count, limit, orientation: resolvedOrientation, custom }
    const group = groupRef.current
    if (!group || custom || previous.custom || previous.start === start || previous.count !== count || previous.limit !== limit || previous.orientation !== resolvedOrientation || prefersReducedMotion()) return
    const axis = resolvedOrientation === "vertical" ? "Y" : "X"
    const direction = axis === "X" && getComputedStyle(group).direction === "rtl" ? -1 : 1
    const distance = Math.sign(start - previous.start) * direction * 6
    const animations = Array.from(group.querySelectorAll<HTMLElement>('.ui-carousel__indicator:not([aria-current="true"]) > .ui-carousel__indicator-fill'), dot => dot.animate?.([
      { transform: `translate${axis}(${distance}px)`, opacity: 0.5 },
      { transform: `translate${axis}(0)`, opacity: 1 },
    ], { duration: 160, easing: "cubic-bezier(0.2, 0, 0, 1)" }))
    return () => animations.forEach(animation => animation?.cancel())
  }, [start, selected, count, limit, resolvedOrientation, custom])
  return <IndicatorGroupContext.Provider value={{count, selected, appearance: resolvedAppearance, onValueChange: select}}><div {...props} ref={groupRef} data-orientation={resolvedOrientation} data-appearance={resolvedAppearance} className={cn("ui-carousel__indicators", className)}>{custom ? children : Array.from({ length: visibleCount }, (_, offset) => {
    const index = start + offset
    const leadingSize = start > 0 ? 3 + offset : 5
    const trailingSize = start + visibleCount < count ? 2 + visibleCount - offset : 5
    const size = index === selected ? 5 : Math.min(5, leadingSize, trailingSize)
    const indicator = <Indicator index={index} style={{ "--ui-carousel-indicator-size": `${size}px` } as React.CSSProperties} />
    return <React.Fragment key={index}>{renderIndicator ? renderIndicator(indicator, index) : indicator}</React.Fragment>
  })}</div></IndicatorGroupContext.Provider>
}
type ThumbnailProps = React.ComponentPropsWithRef<"button"> & { index: number }
function Thumbnail({ index, className, onClick, ref, ...props }: ThumbnailProps) {
  const { api, count, selected } = useCarouselContext()
  const valid = Number.isInteger(index) && index >= 0 && index < count
  return <button {...props} ref={ref} type={props.type ?? "button"} disabled={props.disabled || !valid || !api} className={cn("ui-carousel__thumbnail", className)} aria-label={props["aria-label"] ?? `Go to slide ${index + 1}`} aria-current={valid && selected === index ? "true" : undefined} onClick={event => { onClick?.(event); if (!event.defaultPrevented && valid) api?.scrollTo(index, prefersReducedMotion()) }} />
}
function Thumbnails({ className, orientation = "horizontal", appearance = "default", maxHeight, ref, style, ...props }: React.ComponentPropsWithRef<"div"> & { orientation?: "horizontal" | "vertical"; appearance?: "default" | "bare" | "glass"; maxHeight?: React.CSSProperties["maxHeight"] }) {
  const { selected, direction } = useCarouselContext()
  const railRef = React.useRef<HTMLDivElement>(null)
  const setRef = React.useCallback((node: HTMLDivElement | null) => {
    railRef.current = node
    if (typeof ref === "function") ref(node)
    else if (ref) ref.current = node
  }, [ref])
  React.useEffect(() => {
    const rail = railRef.current
    const active = rail?.querySelector<HTMLElement>('[aria-current="true"]')
    if (!rail || !active) return
    const box = rail.getBoundingClientRect(), item = active.getBoundingClientRect()
    const left = item.left < box.left ? item.left - box.left : item.right > box.right ? item.right - box.right : 0
    const top = item.top < box.top ? item.top - box.top : item.bottom > box.bottom ? item.bottom - box.bottom : 0
    // Scroll this rail only; scrolling an ancestor would jump the documentation page on mount.
    if (rail.scrollWidth > rail.clientWidth && left) rail.scrollLeft += left
    if (rail.scrollHeight > rail.clientHeight && top) rail.scrollTop += top
  }, [selected, orientation, direction])
  return <div {...props} ref={setRef} style={{ ...(orientation === "vertical" ? { maxHeight: "100%" } : {}), ...style, ...(maxHeight !== undefined ? { maxHeight } : {}) }} data-orientation={orientation} data-appearance={appearance} className={cn("ui-carousel__thumbnails", className)} />
}
export const Carousel = Object.assign(Root, { Root, Content, Item, Previous, Next, Count, Indicators, Indicator, Thumbnails, Thumbnail })
export { Root, Content, Item, Previous, Next, Count, Indicators, Indicator, Thumbnails, Thumbnail, useCarouselContext as useCarousel }
