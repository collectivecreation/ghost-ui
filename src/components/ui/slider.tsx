"use client";

import { Slider as BaseSlider } from "@base-ui/react/slider";
import * as React from "react";

import { styled } from "./base-styled";
import { Input } from "./input";
import "./label.css";
import "./slider.css";

export type SliderSize = "hairline" | "line" | "thin" | "track" | "compact" | "sm" | "base" | "lg" | "xl";
export type SliderRootProps<Value extends number | readonly number[] = number | readonly number[]> = BaseSlider.Root.Props<Value> & {
  size?: SliderSize;
  /** Filled rails grow with the value. Fixed thumbs keep their width and follow the rail height. */
  thumbVariant?: "fill" | "fixed";
  /** Where the composition presents its selected value. */
  valuePlacement?: "label" | "inside" | "thumb" | "below";
  ref?: React.Ref<HTMLDivElement>;
};

const FixedSliderContext = React.createContext(false);
const SliderFrameContext = React.createContext(false);

/** Keep Base UI's generic value/callback contract through the visual adapter. */
function SliderRoot<Value extends number | readonly number[]>({ size = "base", thumbVariant = "fill", valuePlacement = "label", className, style, thumbAlignment = "edge", ...props }: SliderRootProps<Value>) {
  const thinRail = size === "hairline" || size === "line" || size === "thin" || size === "track";
  const variant = thinRail || size === "compact" ? "fixed" : thumbVariant;
  return <FixedSliderContext.Provider value={variant === "fixed"}><BaseSlider.Root {...props} thumbAlignment={thumbAlignment} data-thumb-alignment={thumbAlignment} data-thumb-variant={variant} data-thin-rail={thinRail || undefined} data-size={size} data-value-placement={valuePlacement} style={state => {
    const percent = (value: number) => `${state.max > state.min ? Math.max(0, Math.min(100, (value - state.min) / (state.max - state.min) * 100)) : 0}%`;
    return {
      "--slider-selection-start": state.values.length > 1 ? percent(state.values[0] ?? state.min) : "0%",
      "--slider-selection-end": percent(state.values.at(-1) ?? state.min),
      ...(typeof style === "function" ? style(state) : style),
    } as React.CSSProperties;
  }} className={state => [
    "ui-stack ui-slider", state.values.length > 1 && "ui-slider-range",
    typeof className === "function" ? className(state) : className,
  ].filter(Boolean).join(" ")} /></FixedSliderContext.Provider>;
}

/** Decorative rail content, with the selected interval emphasized. */
const SliderMedia = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(function SliderMedia({ children, className, ...props }, ref) {
  return <div {...props} ref={ref} className={["ui-slider-media", className].filter(Boolean).join(" ")} aria-hidden="true">
    <div className="ui-slider-media-muted">{children}</div>
    <div className="ui-slider-media-selected">{children}</div>
  </div>;
});

/** Base UI keeps value/input ownership; close handles share readable visual space. */
function layoutThumbs(track: HTMLElement) {
  const root = track.closest<HTMLElement>(".ui-slider")!;
  if (root.dataset.orientation === "vertical") return;
  const control = track.closest<HTMLElement>(".ui-slider-control")!;
  const rail = (control.closest<HTMLElement>(".ui-slider-frame") ?? control).getBoundingClientRect();
  if (!rail.width) return;
  let lowEdge = rail.left + 3, highEdge = rail.right - 3;
  const trackBox = track.getBoundingClientRect();
  for (const slot of control.closest(".ui-slider-frame")?.querySelectorAll<HTMLElement>(":scope > .ui-slider-leading, :scope > .ui-slider-trailing") ?? []) {
    if (!slot.querySelector("button, a[href], input, select, textarea, [role=button]")) continue;
    const box = slot.getBoundingClientRect();
    if (box.right <= trackBox.left) lowEdge = Math.max(lowEdge, box.right + 4);
    if (box.left >= trackBox.right) highEdge = Math.min(highEdge, box.left - 4);
  }
  const inside = root.dataset.valuePlacement === "inside";
  const items = Array.from(track.querySelectorAll<HTMLElement>(".ui-slider-thumb"), thumb => {
    const box = thumb.getBoundingClientRect();
    const badge = thumb.querySelector<HTMLElement>(".ui-slider-value");
    return { thumb, badge, badgeWidth: badge?.getBoundingClientRect().width ?? 0, left: box.left, width: box.width, height: box.height, offset: 0 };
  }).sort((a, b) => a.left - b.left);
  const range = items.length > 1;
  root.removeAttribute("data-joined-thumbs");
  for (const item of items) item.thumb.removeAttribute("data-joined");
  if (items.length === 2) {
    const [first, last] = items;
    if (last.left - first.left < first.width + 4) {
      const width = first.width + last.width - 1;
      const center = (first.left + first.width / 2 + last.left + last.width / 2) / 2;
      const leftLimit = lowEdge + (inside ? first.badgeWidth + 4 : 0);
      const rightLimit = highEdge - (inside ? last.badgeWidth + 4 : 0);
      const left = Math.max(leftLimit, Math.min(rightLimit - width, center - width / 2));
      first.offset = left - first.left;
      last.offset = left + width - last.width - last.left;
      root.dataset.joinedThumbs = "true";
      first.thumb.dataset.joined = "first";
      last.thumb.dataset.joined = "last";
    }
  }
  const setStyle = (element: HTMLElement, name: string, value: string) => {
    if (element.style.getPropertyValue(name) !== value) element.style.setProperty(name, value);
  };
  for (const [index, item] of items.entries()) {
    const low = range ? index === 0 : item.left + item.width / 2 < (rail.left + rail.right) / 2;
    item.thumb.dataset.gripSide = low ? "left" : "right";
    setStyle(item.thumb, "--slider-visual-offset", `${item.offset}px`);
    if (item.badge && inside) {
      // Track readouts stay outside the selected area; thumb readouts stay inside it.
      const visualLeft = item.left + item.offset;
      const beforeRoom = visualLeft - lowEdge - 4;
      const afterRoom = highEdge - visualLeft - item.width - 4;
      let before = low;
      if ((before ? beforeRoom : afterRoom) < item.badgeWidth && (before ? afterRoom : beforeRoom) >= item.badgeWidth) before = !before;
      const desired = before ? -item.badgeWidth - 4 : item.width + 4;
      const left = Math.max(lowEdge, Math.min(highEdge - item.badgeWidth, visualLeft + desired));
      setStyle(item.badge, "--slider-value-left", `${left - item.left}px`);
      setStyle(item.badge, "--slider-value-height", `${item.height}px`);
      item.badge.dataset.valueInFill = "false";
    }
  }
}

const SliderTrack = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<typeof BaseSlider.Track>>(function SliderTrack({ className, ...props }, ref) {
  const local = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => local.current!);
  React.useLayoutEffect(() => {
    const track = local.current!, root = track.closest<HTMLElement>(".ui-slider")!;
    const refresh = () => layoutThumbs(track);
    refresh();
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(refresh);
    for (const element of [root, track, ...track.querySelectorAll(".ui-slider-thumb, .ui-slider-value")]) resize?.observe(element);
    const changes = new MutationObserver(refresh);
    changes.observe(root, { attributes: true, subtree: true, childList: true, characterData: true, attributeFilter: ["style", "class", "dir", "data-size", "data-thumb-variant"] });
    return () => { resize?.disconnect(); changes.disconnect(); };
  }, []);
  return <BaseSlider.Track {...props} ref={local} className={state => ["ui-slider-track", typeof className === "function" ? className(state) : className].filter(Boolean).join(" ")} />;
});

const SliderFrame = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(function SliderFrame({ className, ...props }, ref) {
  const fixed = React.useContext(FixedSliderContext);
  const Component = fixed ? Input.Surface : "div";
  return <SliderFrameContext.Provider value={true}><Component {...props} ref={ref} {...(fixed ? { variant: "subtle" as const } : {})} className={["ui-slider-frame", className].filter(Boolean).join(" ")} /></SliderFrameContext.Provider>;
});
const StyledControl = styled(BaseSlider.Control, "ui-slider-control");
const SliderControl = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<typeof BaseSlider.Control>>(function SliderControl(props, ref) {
  const fixed = React.useContext(FixedSliderContext), framed = React.useContext(SliderFrameContext);
  return <StyledControl {...props} ref={ref} render={props.render ?? (fixed && !framed ? <Input.Surface variant="subtle" style={{ background: "var(--slider-rail-background)" }} /> : undefined)} />;
});
const SliderValue = React.forwardRef<HTMLOutputElement, BaseSlider.Value.Props>(function SliderValue({ children, className, ...props }, ref) {
  return <BaseSlider.Value {...props} ref={ref} className={state => ["ui-slider-value", typeof className === "function" ? className(state) : className].filter(Boolean).join(" ")}>
    {(formatted, values) => <span>{children ? children(formatted, values) : formatted.join(" – ")}</span>}
  </BaseSlider.Value>;
});
const SliderPanel = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(function SliderPanel({ className, ...props }, ref) {
  return <div {...props} aria-hidden="true" ref={ref} className={["ui-slider-panel", className].filter(Boolean).join(" ")} />;
});

export const Slider = {
  ...BaseSlider,
  Root: SliderRoot,
  Label: /* @__PURE__ */ styled(BaseSlider.Label, "ui-form-label ui-slider-label"),
  Frame: SliderFrame,
  Leading: /* @__PURE__ */ styled("div", "ui-slider-leading"),
  Trailing: /* @__PURE__ */ styled("div", "ui-slider-trailing"),
  Panel: SliderPanel,
  Control: SliderControl,
  Track: SliderTrack,
  Indicator: /* @__PURE__ */ styled(BaseSlider.Indicator, "ui-slider-indicator"),
  Thumb: /* @__PURE__ */ styled(BaseSlider.Thumb, "ui-slider-thumb"),
  ThumbValue: /* @__PURE__ */ styled("span", "ui-slider-thumb-value"),
  Media: SliderMedia,
  Value: SliderValue,
  Ruler: /* @__PURE__ */ styled("div", "ui-slider-ruler"),
  Mark: /* @__PURE__ */ styled("span", "ui-slider-mark"),
  RulerValue: /* @__PURE__ */ styled("span", "ui-slider-ruler-value"),
};
