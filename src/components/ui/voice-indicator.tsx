"use client";

import "./foundation.css";
import * as React from "react";
import "./voice-indicator.css";

export type VoiceIndicatorState = "idle" | "connecting" | "listening" | "thinking" | "speaking" | "muted" | "error";
export type VoiceIndicatorSize = "sm" | "base" | "lg" | "xl" | number;
export type VoiceIndicatorProps = Omit<React.ComponentPropsWithoutRef<"div">, "children"> & {
  state?: VoiceIndicatorState;
  inputLevel?: number;
  outputLevel?: number;
  size?: VoiceIndicatorSize;
  orientation?: "vertical" | "horizontal";
  reducedMotion?: boolean;
  label?: string;
  description?: string;
  children?: React.ReactNode;
};

const Liquid = /* @__PURE__ */ React.lazy(() => import("./voice-indicator-liquid"));
const labels: Record<VoiceIndicatorState, string> = {
  idle: "Idle", connecting: "Connecting", listening: "Listening", thinking: "Thinking",
  speaking: "Speaking", muted: "Muted", error: "Error",
};
const sizePixels = { sm: 48, base: 96, lg: 160, xl: 240 };
function level(value: number | undefined) {
  return typeof value === "number" && Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
}

class GraphicsBoundary extends React.Component<{ children: React.ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.failed ? null : this.props.children; }
}

/** Static Liquid Glass art is also the SSR and unavailable-graphics fallback. */
function StillGlass({ id, state }: { id: string; state: VoiceIndicatorState }) {
  const listening = state === "listening", speaking = state === "speaking", thinking = state === "thinking";
  const lightX = listening ? 144 : thinking ? 179 : 141;
  const lightY = listening ? 102 : thinking ? 135 : 145;
  const rest = state === "connecting" ? .82 : state === "muted" ? .88 : thinking ? .94 : 1;
  const scaleX = (speaking ? 1.02 : 1) * rest;
  const scaleY = (listening ? 1.07 : speaking ? .996 : 1) * rest;
  return <svg className="ui-voice-indicator__fallback" viewBox="0 0 320 320" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={id + "-body"} x2="0" y2="1">
        <stop stopColor="var(--voice-edge)" />
        <stop offset=".22" stopColor="var(--voice-shade)" />
        <stop offset=".54" stopColor="var(--voice-body)" />
        <stop offset=".82" stopColor="var(--voice-pool)" />
      </linearGradient>
      <radialGradient id={id + "-rim"} cy="52%" r="52%">
        <stop offset=".73" stopColor="var(--voice-edge)" stopOpacity="0" />
        <stop offset=".93" stopColor="var(--voice-edge)" stopOpacity=".38" />
        <stop offset="1" stopColor="var(--voice-edge)" stopOpacity=".86" />
      </radialGradient>
      <radialGradient id={id + "-light"}>
        <stop stopColor="var(--voice-reflection)" stopOpacity=".66" />
        <stop offset=".36" stopColor="var(--voice-reflection)" stopOpacity=".32" />
        <stop offset="1" stopColor="var(--voice-reflection)" stopOpacity="0" />
      </radialGradient>
    </defs>
    <g transform={`translate(160 160) scale(${scaleX} ${scaleY}) translate(-160 -160)`}>
      <circle cx="160" cy="160" r="116" fill={`url(#${id}-body)`} />
      <circle cx="160" cy="160" r="116" fill={`url(#${id}-rim)`} />
      <ellipse cx={lightX} cy={lightY} rx="44" ry="38" fill={`url(#${id}-light)`} />
      {state === "connecting" && <path d="M84 84 A108 108 0 0 1 160 52" fill="none" stroke="var(--voice-reflection)" strokeWidth="2" opacity=".55" />}
    </g>
  </svg>;
}

export const VoiceIndicator = React.forwardRef<HTMLDivElement, VoiceIndicatorProps>(function VoiceIndicator({
  state = "idle", inputLevel, outputLevel, size = "base", orientation = "vertical", reducedMotion, label, description,
  children, className, style, "aria-describedby": callerDescriptionId, ...props
}, forwardedRef) {
  const id = "voice-indicator-" + React.useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const art = React.useRef<HTMLDivElement>(null);
  const interaction = React.useRef({ pressed: false, pointerId: null as number | null, hovered: false, age: 5, origin: { x: 0, y: 0 }, pointer: { x: 0, y: 0 } });
  const [dark, setDark] = React.useState(false);
  const [osReduced, setOsReduced] = React.useState(false);
  const [visible, setVisible] = React.useState(false);
  const [graphicsSupported, setGraphicsSupported] = React.useState<boolean | null>(null);
  const [ready, setReady] = React.useState(false);
  const [graphicsFailed, setGraphicsFailed] = React.useState(false);
  const input = state === "listening" ? level(inputLevel) : 0;
  const output = state === "speaking" ? level(outputLevel) : 0;
  const effectivelyReduced = reducedMotion === true || osReduced;
  const sizeValue = typeof size === "number" && Number.isFinite(size) ? Math.max(1, size)
    : sizePixels[size as keyof typeof sizePixels] ?? sizePixels.base;
  const descriptionIds = [callerDescriptionId, description ? id + "-description" : undefined].filter(Boolean).join(" ") || undefined;
  const onReady = React.useCallback((value: boolean) => setReady(value), []);
  const onGraphicsError = React.useCallback(() => { setReady(false); setGraphicsFailed(true); }, []);

  React.useEffect(() => {
    setGraphicsSupported(typeof window.WebGL2RenderingContext !== "undefined");
    if (typeof window.matchMedia !== "function") return;
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setOsReduced(query.matches);
    update(); query.addEventListener?.("change", update);
    return () => query.removeEventListener?.("change", update);
  }, []);

  React.useEffect(() => {
    const element = art.current;
    if (!element) return;
    const preference = window.matchMedia?.("(prefers-color-scheme: dark)");
    const update = () => {
      const schemes = getComputedStyle(element).colorScheme.split(" ");
      setDark(schemes.includes("dark") && (!schemes.includes("light") || preference?.matches === true));
    };
    const observer = typeof MutationObserver === "undefined" ? undefined : new MutationObserver(update);
    for (let node: HTMLElement | null = element.parentElement; node; node = node.parentElement) {
      observer?.observe(node, { attributes: true, attributeFilter: ["class", "style", "data-theme", "data-ui-theme"] });
    }
    update();
    preference?.addEventListener?.("change", update);
    return () => {
      observer?.disconnect();
      preference?.removeEventListener?.("change", update);
    };
  }, []);

  React.useEffect(() => {
    const element = art.current;
    if (!element) return;
    let disposed = false, intersecting = typeof IntersectionObserver === "undefined";
    const update = () => {
      if (disposed) return;
      const next = intersecting && !document.hidden;
      if (!next) {
        setReady(false);
        Object.assign(interaction.current, { pressed: false, pointerId: null, hovered: false, age: 5 });
      }
      setVisible(next);
    };
    const observer = typeof IntersectionObserver === "undefined" ? undefined : new IntersectionObserver(entries => {
      intersecting = entries.some(entry => entry.isIntersecting); update();
    });
    observer?.observe(element); update();
    document.addEventListener("visibilitychange", update);
    return () => { disposed = true; observer?.disconnect(); document.removeEventListener("visibilitychange", update); };
  }, []);

  const point = (event: React.PointerEvent<HTMLDivElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return false;
    const x = (event.clientX - bounds.left) / bounds.width * 2 - 1;
    const y = 1 - (event.clientY - bounds.top) / bounds.height * 2;
    interaction.current.pointer.x = Math.max(-1, Math.min(1, x));
    interaction.current.pointer.y = Math.max(-1, Math.min(1, y));
    return Math.abs(x) <= 1 && Math.abs(y) <= 1;
  };
  const release = (event: React.PointerEvent<HTMLDivElement>) => {
    if (interaction.current.pointerId !== event.pointerId) return;
    interaction.current.pressed = false;
    interaction.current.pointerId = null;
  };
  const live = visible && graphicsSupported === true && !graphicsFailed;
  const loadState = graphicsFailed || graphicsSupported === false ? "unavailable" : live && ready ? "ready" : "loading";

  return <div {...props} ref={forwardedRef} role={props.role ?? "group"}
    aria-labelledby={props["aria-labelledby"] ?? (props["aria-label"] ? undefined : label ? id + "-label " + id + "-state" : id + "-state")}
    aria-describedby={descriptionIds} className={["ui-voice-indicator", className].filter(Boolean).join(" ")}
    data-state={state} data-size={typeof size === "number" ? "number" : size} data-orientation={orientation} data-reduced-motion={effectivelyReduced ? "true" : "false"}
    style={{ ...style, "--voice-indicator-size": sizeValue + "px" } as React.CSSProperties}>
    <div ref={art} className="ui-voice-indicator__art" aria-hidden="true" data-renderer={live && ready ? "webgl" : "static"} data-load-state={loadState}
      style={{ "--voice-level": state === "speaking" ? output : input } as React.CSSProperties}
      onPointerDown={event => {
        if (!live || !ready || effectivelyReduced || !event.isPrimary || event.button !== 0 || interaction.current.pointerId !== null) return;
        point(event);
        interaction.current.pressed = true;
        interaction.current.pointerId = event.pointerId;
      }}
      onPointerUp={event => {
        const current = interaction.current;
        if (current.pointerId !== event.pointerId) return;
        release(event);
        if (effectivelyReduced || !ready || !point(event)) return;
        current.origin.x = current.pointer.x * 1.5;
        current.origin.y = current.pointer.y * 1.5;
        current.age = 0;
      }}
      onPointerCancel={release} onLostPointerCapture={release}
      onPointerEnter={event => {
        if (event.pointerType !== "mouse") return;
        interaction.current.hovered = true;
        point(event);
      }}
      onPointerLeave={event => {
        release(event);
        if (event.pointerType === "mouse") interaction.current.hovered = false;
      }}
      onPointerMove={event => {
        if (interaction.current.pointerId === event.pointerId || (interaction.current.pointerId === null && event.pointerType === "mouse")) point(event);
      }}>
      <StillGlass id={id + "-art"} state={state} />
      {live && <GraphicsBoundary onError={onGraphicsError}><React.Suspense fallback={null}>
        <Liquid state={state} input={input} output={output} dark={dark} reducedMotion={effectivelyReduced} interaction={interaction} onReady={onReady} />
      </React.Suspense></GraphicsBoundary>}
    </div>
    <div className="ui-voice-indicator__copy">
      {label && <span id={id + "-label"} className="ui-voice-indicator__label">{label}</span>}
      <span id={id + "-state"} className="ui-voice-indicator__state">{labels[state]}</span>
      {description && <span id={id + "-description"} className="ui-voice-indicator__description">{description}</span>}
      {children}
    </div>
  </div>;
});

VoiceIndicator.displayName = "VoiceIndicator";
