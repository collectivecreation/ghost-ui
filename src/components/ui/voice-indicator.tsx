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
  const error = state === "error";
  const lightX = listening ? 151 : thinking ? 190 : speaking ? 149 : 139;
  const lightY = listening ? 108 : thinking ? 142 : speaking ? 153 : 134;
  const shape = error ? "M160 50C215 45 273 95 268 155C263 177 280 197 258 222C235 256 198 274 155 270C94 272 48 222 50 158C54 128 44 113 67 89C93 60 123 52 160 50Z" : thinking
    ? "M160 50C223 47 274 96 271 161C277 222 219 273 155 270C91 272 48 220 50 158C48 96 99 50 160 50Z"
    : "M160 50C221 50 270 99 270 160C270 221 221 270 160 270C99 270 50 221 50 160C50 99 99 50 160 50Z";
  return <svg className="ui-voice-indicator__fallback" viewBox="0 0 320 320" aria-hidden="true" focusable="false">
    <defs>
      <radialGradient id={id + "-body"} cx="44%" cy="34%" r="72%">
        <stop stopColor="var(--voice-sky)" />
        <stop offset=".52" stopColor="var(--voice-blue)" />
        <stop offset="1" stopColor="var(--voice-deep)" />
      </radialGradient>
      <radialGradient id={id + "-light"}>
        <stop stopColor="var(--voice-white)" stopOpacity=".85" />
        <stop offset=".18" stopColor="var(--voice-white)" stopOpacity=".65" />
        <stop offset=".48" stopColor="var(--voice-white)" stopOpacity=".2" />
        <stop offset=".76" stopColor="var(--voice-sky)" stopOpacity=".12" />
        <stop offset="1" stopColor="var(--voice-sky)" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={id + "-rim"} x2="1" y2="1">
        <stop stopColor="var(--voice-sky)" />
        <stop offset=".5" stopColor="var(--voice-white)" stopOpacity=".15" />
        <stop offset="1" stopColor="var(--voice-sky)" stopOpacity=".7" />
      </linearGradient>
      <clipPath id={id + "-clip"}><path d={shape} /></clipPath>
    </defs>
    <g transform={"translate(160 160) scale(" + (speaking ? 1.08 : thinking ? .94 : state === "connecting" ? .82 : state === "muted" ? .88 : 1) + " " + (listening ? 1.1 : thinking ? .94 : state === "muted" ? .88 : 1) + ") translate(-160 -160)"}>
      <path d={shape} fill={"url(#" + id + "-body)"} />
      <g clipPath={"url(#" + id + "-clip)"}>
        <ellipse cx={lightX} cy={lightY} rx={speaking ? 86 : 76} ry={listening ? 82 : 72} fill={"url(#" + id + "-light)"} />
        <ellipse cx="205" cy="202" rx="60" ry="54" opacity=".24" fill={"url(#" + id + "-light)"} />
      </g>
      <path d={shape} fill="none" stroke={"url(#" + id + "-rim)"} strokeWidth="1" opacity=".45" />
      {state === "connecting" && <circle cx="160" cy="160" r="126" fill="none" stroke="var(--voice-sky)" strokeWidth="3" strokeDasharray="36 18" opacity=".7" />}
    </g>
  </svg>;
}

export const VoiceIndicator = React.forwardRef<HTMLDivElement, VoiceIndicatorProps>(function VoiceIndicator({
  state = "idle", inputLevel, outputLevel, size = "base", orientation = "vertical", reducedMotion, label, description,
  children, className, style, "aria-describedby": callerDescriptionId, ...props
}, forwardedRef) {
  const id = "voice-indicator-" + React.useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const art = React.useRef<HTMLDivElement>(null);
  const interaction = React.useRef({ pressed: false, hovered: false, age: 5, origin: { x: 0, y: 0 }, pointer: { x: 0, y: 0 } });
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
    let disposed = false, intersecting = typeof IntersectionObserver === "undefined";
    const update = () => {
      if (disposed) return;
      const next = intersecting && !document.hidden;
      if (!next) { setReady(false); interaction.current.pressed = false; interaction.current.hovered = false; }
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
    if (!bounds.width || !bounds.height) return;
    interaction.current.pointer.x = Math.max(-1, Math.min(1, (event.clientX - bounds.left) / bounds.width * 2 - 1));
    interaction.current.pointer.y = Math.max(-1, Math.min(1, 1 - (event.clientY - bounds.top) / bounds.height * 2));
  };
  const release = () => { interaction.current.pressed = false; };
  const live = visible && graphicsSupported === true && !graphicsFailed;
  const loadState = graphicsFailed || graphicsSupported === false ? "unavailable" : live && ready ? "ready" : "loading";

  return <div {...props} ref={forwardedRef} role={props.role ?? "group"}
    aria-labelledby={props["aria-labelledby"] ?? (props["aria-label"] ? undefined : label ? id + "-label " + id + "-state" : id + "-state")}
    aria-describedby={descriptionIds} className={["ui-voice-indicator", className].filter(Boolean).join(" ")}
    data-state={state} data-size={typeof size === "number" ? "number" : size} data-orientation={orientation} data-reduced-motion={effectivelyReduced ? "true" : "false"}
    style={{ ...style, "--voice-indicator-size": sizeValue + "px" } as React.CSSProperties}>
    <div ref={art} className="ui-voice-indicator__art" aria-hidden="true" data-renderer={live && ready ? "webgl" : "static"} data-load-state={loadState}
      style={{ "--voice-level": state === "speaking" ? output : input } as React.CSSProperties}
      onPointerDown={event => { if (event.isPrimary && event.button === 0) { point(event); interaction.current.pressed = true; } }}
      onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}
      onPointerEnter={event => { interaction.current.hovered = event.pointerType === "mouse"; }}
      onPointerLeave={() => { release(); interaction.current.hovered = false; }} onPointerMove={point}
      onClick={event => {
        interaction.current.origin.x = event.detail === 0 ? 0 : interaction.current.pointer.x * 1.5;
        interaction.current.origin.y = event.detail === 0 ? 0 : interaction.current.pointer.y * 1.5;
        interaction.current.age = 0;
      }}>
      <StillGlass id={id + "-art"} state={state} />
      {live && <GraphicsBoundary onError={onGraphicsError}><React.Suspense fallback={null}>
        <Liquid state={state} input={input} output={output} error={state === "error"} reducedMotion={effectivelyReduced} interaction={interaction} onReady={onReady} />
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
