"use client";

import { useCallback, useEffect, useMemo, useRef, type ReactNode, type RefObject } from "react";
import {
  Chart as TanStackChart,
  RendererChart as TanStackRendererChart,
  type ChartProps as TanStackChartProps,
  type RendererChartProps as TanStackRendererChartProps,
  type ChartTooltipBodyRenderContext,
} from "@tanstack/react-charts/tooltip";
import type { ChartAxisPresentationOptions, ChartColorLegend, ChartColorLegendContext, ChartSpec, ChartValue, DomChartDefinition, ChartRenderContext, ChartRendererRenderContext, SceneNode } from "@tanstack/charts";
import { cn } from "@/lib/utils";
import { emphasizeChart } from "./internal/chart-emphasis";
import { avoidChartData, tooltipArrow } from "./internal/chart-tooltip";
import { useChartLabelContrast } from "./internal/chart-label-contrast";
import { PopoverArrowShape } from "./internal/popover-arrow";
import "./chart.css";

function regularChartText<TDatum, TX extends ChartValue, TY extends ChartValue>(
  definition: DomChartDefinition<TDatum, TX, TY>,
): DomChartDefinition<TDatum, TX, TY> {
  const axis = (value: ChartAxisPresentationOptions | undefined) => ({
    ...value,
    label: typeof value?.label === "string" ? { text: value.label, fontSize: 12, fontWeight: 400 } : value?.label ? { ...value.label, fontSize: value.label.fontSize ?? 12, fontWeight: 400 } : value?.label,
    tickLabels: value?.ticks === false || value?.tickLabels === false ? value.tickLabels : { ...value?.tickLabels, fontSize: value?.tickLabels?.fontSize ?? 12, fontWeight: 400 },
  });
  const spec = (value: ChartSpec): ChartSpec => ({
    ...value,
    scales: Object.fromEntries(Object.entries(value.scales).map(([key, scale]) => [key, scale && scale.axis !== false ? { ...scale, axis: axis(scale.axis) } : scale])) as ChartSpec["scales"],
    color: value.color?.legend ? { ...value.color, legend: regularLegend(value.color.legend) } : value.color,
  });
  return "chart" in definition
    ? { ...definition, chart: context => spec(definition.chart(context)) }
    : { ...definition, ...spec(definition) };
}

function regularLegend(legend: ChartColorLegend): ChartColorLegend {
  const context = (source: ChartColorLegendContext): ChartColorLegendContext => {
    const bottom = legend.placement === "bottom";
    const inset = Math.min(12, Math.max(0, source.width / 2));
    const bounds = bottom ? { ...source.bounds, x: inset, width: Math.max(0, source.width - inset * 2) } : source.bounds;
    const measureText = source.layout?.measureText;
    return {
      ...source,
      ...(bottom ? { chart: { ...source.chart, x: inset, width: bounds.width } } : {}),
      bounds,
      ...(source.layout ? { layout: { ...source.layout, ...(measureText ? { measureText: (text, options) => measureText(text, { ...options, fontWeight: 400 }) } : {}) } } : {}),
    };
  };
  const regularLabels = (node: SceneNode): SceneNode => node.kind === "label" ? { ...node, fontWeight: 400 } : node.kind === "group" ? { ...node, children: node.children.map(regularLabels) } : node;
  return {
    ...legend,
    height: (count, source) => legend.height(count, context(source)),
    render: source => regularLabels(legend.render(context(source))),
    ...(legend.control ? { control: source => legend.control!(context(source)) } : {}),
  };
}

export { ChartToolbar, type ChartToolbarProps } from "./chart-toolbar";

type ChartAppearanceProps = {
  /** Mute unfocused data through native mark states. Authored states take precedence. */
  focusEmphasis?: boolean;
  /** Prefer space that covers less chart data; `none` retains native placement. */
  tooltipAvoidance?: "data" | "none";
  /** Choose plain light/dark text for labels inside SVG data fills. */
  labelContrast?: boolean;
};

export type ChartProps<TDatum, TX extends ChartValue = ChartValue, TY extends ChartValue = ChartValue> = (
  | (TanStackChartProps<TDatum, TX, TY> & { renderer?: undefined; onRendererRender?: never })
  | (Omit<TanStackRendererChartProps<TDatum, TX, TY>, "onRender"> & {
    renderSvg?: never;
    onRender?: never;
    onRendererRender?: TanStackRendererChartProps<TDatum, TX, TY>["onRender"];
  })
) & ChartAppearanceProps;

type PointPosition = { key: string; x: number; y: number };
type Appearance = {
  container: HTMLElement;
  element: Element;
  width: number;
  height: number;
  getPoints: () => readonly PointPosition[] | undefined;
  subscribe?: (listener: () => void) => () => void;
  animateTooltip: boolean;
};

/** Tooltip appearance. Native focus, collision, portal and pinning remain in TanStack. */
function TooltipSurface({ children, point, view, refresh }: {
  children: ReactNode;
  point?: PointPosition;
  view: RefObject<Appearance | null>;
  refresh: RefObject<(() => void) | null>;
}) {
  const body = useRef<HTMLDivElement>(null);
  const currentPoint = useRef(point);
  currentPoint.current = point;
  useEffect(() => {
    const node = body.current, host = view.current;
    if (!node || !host) return;
    const tooltip = node.closest<HTMLElement>(".ts-chart-tooltip");
    const win = node.ownerDocument.defaultView as (Window & typeof globalThis) | null;
    if (!tooltip || !win) return;
    let frame = 0;
    const transitions = new Set<string>();
    let observedSurface = host.element;
    let unsubscribe: (() => void) | undefined;
    const copiedTokens = new Set<string>();
    const hideArrow = () => { if (node.dataset.arrowSide) delete node.dataset.arrowSide; };
    const setToken = (key: string, value: string) => {
      if (node.style.getPropertyValue(key) !== value) node.style.setProperty(key, value);
    };
    const measure = () => {
      frame = 0;
      const active = view.current, datum = currentPoint.current;
      if (active) tooltip.dataset.uiChartMotion = active.animateTooltip ? "smooth" : "off";
      if (!active || !datum || !active.width || !active.height) { hideArrow(); return; }
      if (active.element !== observedSurface) {
        size.unobserve(observedSurface);
        size.observe(active.element);
        observedSurface = active.element;
        unsubscribe?.();
        unsubscribe = active.subscribe?.(queue);
      }
      const points = active.getPoints();
      const position = points === undefined ? datum : points.find(item => item.key === datum.key);
      if (!position) { hideArrow(); return; }
      const plot = active.element.getBoundingClientRect(), bounds = node.getBoundingClientRect();
      const x = plot.left + position.x * plot.width / active.width;
      const y = plot.top + position.y * plot.height / active.height;
      if (![x, y, bounds.width, bounds.height].every(Number.isFinite) || !bounds.width || !bounds.height) { hideArrow(); return; }
      const arrow = tooltipArrow({ x, y }, bounds);
      if (arrow) {
        if (node.dataset.arrowSide !== arrow.side) node.dataset.arrowSide = arrow.side;
        setToken("--ui-chart-arrow-x", `${arrow.x}px`);
        setToken("--ui-chart-arrow-y", `${arrow.y}px`);
      } else hideArrow();
      if (transitions.size) queue();
    };
    const queue = () => { if (!frame) frame = win.requestAnimationFrame(measure); };
    const motion = (event: TransitionEvent) => {
      if (event.target !== tooltip || !["left", "top"].includes(event.propertyName)) return;
      if (event.type === "transitionrun") transitions.add(event.propertyName);
      else transitions.delete(event.propertyName);
      queue();
    };
    tooltip.dataset.uiChartMotion = host.animateTooltip ? "smooth" : "off";
    for (const type of ["transitionrun", "transitionend", "transitioncancel"]) tooltip.addEventListener(type, motion as EventListener);
    const theme = () => {
      const source = view.current?.container;
      if (!source) return;
      const styles = win.getComputedStyle(source);
      // Copy resolved scope tokens once per theme change, not on pointer movement.
      const currentTokens = new Set<string>();
      for (let index = 0; index < styles.length; index++) {
        const key = styles.item(index);
        if (key.startsWith("--")) {
          currentTokens.add(key);
          setToken(key, styles.getPropertyValue(key));
        }
      }
      for (const key of copiedTokens) if (!currentTokens.has(key)) node.style.removeProperty(key);
      copiedTokens.clear();
      for (const key of currentTokens) copiedTokens.add(key);
      node.style.font = styles.font;
      node.style.direction = styles.direction;
      node.style.colorScheme = styles.colorScheme;
      queue();
    };
    const placement = new win.MutationObserver(queue);
    placement.observe(tooltip, { attributes: true, attributeFilter: ["style", "class"] });
    const scope = new win.MutationObserver(theme);
    for (let parent: HTMLElement | null = host.container; parent; parent = parent.parentElement) {
      scope.observe(parent, { attributes: true, attributeFilter: ["style", "class", "data-theme", "data-ui-theme", "dir"] });
    }
    const size = new win.ResizeObserver(queue);
    size.observe(node); size.observe(host.container); size.observe(host.element);
    unsubscribe = host.subscribe?.(queue);
    refresh.current = queue;
    theme();
    return () => {
      placement.disconnect(); scope.disconnect(); size.disconnect(); unsubscribe?.();
      for (const type of ["transitionrun", "transitionend", "transitioncancel"]) tooltip.removeEventListener(type, motion as EventListener);
      if (frame) win.cancelAnimationFrame(frame);
      refresh.current = null;
    };
  }, [view, refresh]);
  useEffect(() => { refresh.current?.(); }, [point?.key, point?.x, point?.y]);
  // Keep tooltip controls' keys out of the chart's navigation and pinning handler.
  return <div ref={body} className="ui-chart-tooltip-body" onKeyDown={event => { if (event.key !== "Escape") event.stopPropagation(); }}><span className="ui-chart-tooltip-arrow" aria-hidden="true"><PopoverArrowShape /></span>{children}</div>;
}

/** A themed TanStack host. The caller owns the definition and surrounding interface. */
export function Chart<TDatum, TX extends ChartValue = ChartValue, TY extends ChartValue = ChartValue>(
  props: ChartProps<TDatum, TX, TY>,
) {
  const { focusEmphasis = true, tooltipAvoidance = "data", labelContrast = true, ...chartProps } = props;
  const contrast = useChartLabelContrast(labelContrast);
  const definition = useMemo(() => {
    const regular = regularChartText(props.definition);
    const focused = focusEmphasis ? emphasizeChart(regular) : regular;
    return tooltipAvoidance === "data" ? avoidChartData(focused) : focused;
  }, [props.definition, focusEmphasis, tooltipAvoidance]);
  const view = useRef<Appearance | null>(null);
  const refresh = useRef<(() => void) | null>(null);
  const remember = useCallback((context: ChartRenderContext<TDatum, TX, TY> | ChartRendererRenderContext<TDatum, TX, TY>) => {
    const element = context.surface.defaultElement ?? context.surface.element;
    const Svg = context.container.ownerDocument.defaultView?.SVGSVGElement;
    contrast(Svg && element instanceof Svg ? { svg: element, scene: context.scene } : null);
    view.current = {
      container: context.container, element: context.surface.defaultElement ?? context.surface.element,
      width: context.scene.width, height: context.scene.height,
      getPoints: () => context.surface.getPresentationPoints?.(),
      subscribe: context.surface.subscribePresentationPoints
        ? listener => context.surface.subscribePresentationPoints!(listener) : undefined,
      animateTooltip: !context.surface.renderer.capabilities?.tooltipMotion && !(definition.tooltip && "motion" in definition.tooltip && definition.tooltip.motion === false),
    };
    refresh.current?.();
  }, [definition.tooltip, props.renderer, contrast]);
  const onRender = useCallback((context: ChartRenderContext<TDatum, TX, TY>) => {
    remember(context); props.onRender?.(context);
  }, [remember, props.onRender]);
  const onRendererRender = useCallback((context: ChartRendererRenderContext<TDatum, TX, TY>) => {
    remember(context); props.onRendererRender?.(context);
  }, [remember, props.onRendererRender]);
  const renderTooltipBody = useCallback((context: ChartTooltipBodyRenderContext<TDatum, TX, TY>) => {
    const content = props.renderTooltipBody ? props.renderTooltipBody(context) : context.defaultBody;
    if (content === null || content === undefined || content === false) return content;
    return <TooltipSurface point={context.primaryPoint} view={view} refresh={refresh}>{content}</TooltipSurface>;
  }, [props.renderTooltipBody]);
  const sizing = {
    height: props.height ?? (props.aspectRatio === undefined ? 320 : undefined),
    aspectRatio: props.aspectRatio,
    initialWidth: props.initialWidth ?? 640,
    className: cn("ui-chart ui-chart-host", props.className),
  };
  if (chartProps.renderer !== undefined) {
    if (chartProps.renderSvg !== undefined) throw new Error("Chart: renderSvg requires the SVG host. Pass one renderer.");
    if (chartProps.onRender !== undefined) throw new Error("Chart: use onRendererRender with a custom renderer.");
    const { onRendererRender: _onRendererRender, onRender: _onRender, ...rendererProps } = chartProps;
    return <TanStackRendererChart {...rendererProps} {...sizing} definition={definition} onRender={onRendererRender} renderTooltipBody={renderTooltipBody} />;
  }
  return <TanStackChart {...chartProps} {...sizing} definition={definition} onRender={onRender} renderTooltipBody={renderTooltipBody} />;
}
