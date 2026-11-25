import { useId, useRef, useState, type CSSProperties } from "react";
import { flushSync } from "react-dom";
import { MoreHorizontal } from "lucide-react";
import { Button, IconButton } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { Card } from "@/components/ui/card";
import { Drawer } from "@/components/ui/drawer";
import { Field } from "@/components/ui/field";
import { NodePath } from "@/components/ui/node-path";
import { NodePort, NodePortGroup } from "@/components/ui/node-port";
import { Popover } from "@/components/ui/popover";
import { Select } from "@/components/ui/select";
import { TooltipHint } from "@/components/ui/tooltip";
import { getGraphConnectorPath, type GraphConnector } from "@/components/ui/diagram";
import { usePortEndpoints, useStackedScene } from "./graph-creative-layout";
import "./graph-creative-demo.css";
import "./edge-path-refinement.css";

type Marker = "none" | "open" | "arrow" | "dot";
const markerOptions = [{ value: "none", label: "None" }, { value: "open", label: "Open arrow" }, { value: "arrow", label: "Filled arrow" }, { value: "dot", label: "Dot" }];
const connectorOptions = [{ value: "bezier", label: "Curve" }, { value: "elbow", label: "Elbow" }, { value: "straight", label: "Straight" }];
function Choice({ label, value, onChange, options, inline = false }: { label: string; value: string; onChange: (value: string) => void; options: { value: string; label: string }[]; inline?: boolean }) {
  return <Field.Root placement={inline ? "left" : "top"}><Field.Label>{label}</Field.Label><Select.Root value={value} onValueChange={next => next && onChange(next)} items={options}>
    <Select.Trigger aria-label={label} compact={inline}><Select.Value /><Select.Icon /></Select.Trigger>
    <Select.Portal><Select.Positioner><Select.Popup>{options.map(item => <Select.Item key={item.value} value={item.value}><Select.ItemText>{item.label}</Select.ItemText><Select.ItemIndicator /></Select.Item>)}</Select.Popup></Select.Positioner></Select.Portal>
  </Select.Root></Field.Root>;
}
function Markers({ prefix }: { prefix: string }) {
  return <defs>{(["open", "arrow", "dot"] as const).map(kind => <marker key={kind} id={`${prefix}-${kind}`} viewBox="0 0 10 10" refX={kind === "dot" ? 5 : 9} refY="5" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
    {kind === "dot" ? <circle cx="5" cy="5" r="3" fill="var(--muted-foreground)" /> : <path d={kind === "open" ? "M1 1L9 5L1 9" : "M1 1L9 5L1 9Z"} fill={kind === "open" ? "none" : "var(--muted-foreground)"} stroke="var(--muted-foreground)" strokeWidth="1.5" strokeLinejoin="round" />}
  </marker>)}</defs>;
}
function EdgeExample({ compact = false, controls = false, markers = false }: { compact?: boolean; controls?: boolean; markers?: boolean }) {
  const { scene, stacked } = useStackedScene();
  const svg = useRef<SVGSVGElement>(null);
  const endpoints = usePortEndpoints(scene, svg, stacked);
  const [connected, setConnected] = useState(true);
  const prefix = `creative-edge-${useId().replace(/:/g, "")}`;
  const anchor = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false), [mobile, setMobile] = useState(false), [running, setRunning] = useState(false), [focused, setFocused] = useState(false);
  const [connector, setConnector] = useState<GraphConnector>("bezier"), [line, setLine] = useState<"solid" | "dashed" | "dotted">("solid"), [flow, setFlow] = useState<"dash" | "pulse">("pulse");
  const [start, setStart] = useState<Marker>("none"), [end, setEnd] = useState<Marker>(markers ? "arrow" : "none");
  const geometry = getGraphConnectorPath({ source: endpoints?.sources[0] ?? (stacked ? { x: 80, y: 0 } : { x: 0, y: 76 }), target: endpoints?.targets[0] ?? (stacked ? { x: 80, y: 200 } : { x: 160, y: 124 }), connector, direction: stacked ? "down" : "right" });
  const route = geometry.path;
  const showEditor = () => { setMobile(window.matchMedia("(max-width: 639px)").matches); setOpen(true); };
  const settings = <div className="creative-edge-settings">
    <Button size="sm" variant="subtle" onClick={() => { setConnected(value => !value); setRunning(false); setOpen(false); }}>{connected ? "Disconnect" : "Connect"}</Button>
    <Choice label="Connector" value={connector} onChange={value => setConnector(value as GraphConnector)} options={connectorOptions} />
    <Choice label="Line" value={line} onChange={value => setLine(value as typeof line)} options={[{ value: "solid", label: "Solid" }, { value: "dashed", label: "Dashed" }, { value: "dotted", label: "Dotted" }]} />
    <Choice label="Start marker" value={start} onChange={value => setStart(value as Marker)} options={markerOptions} />
    <Choice label="End marker" value={end} onChange={value => setEnd(value as Marker)} options={markerOptions} />
  </div>;
  return <div className={`creative-edge-example${compact ? " creative-edge-example--thumbnail" : ""}`}>
    <div ref={scene} className="creative-edge-scene" data-stacked={stacked || undefined}>
      <Card.Root variant="outline" className="creative-edge-scene__source"><Card.Header><Card.Title>Image brief</Card.Title></Card.Header><Card.Content><p>Quiet daylight.<br />Natural textures.</p></Card.Content><NodePortGroup side={stacked ? "bottom" : "right"}><NodePort label="Text brief" direction="output" variant="core" dataType="text" connected={connected} onActivate={compact ? undefined : showEditor} /></NodePortGroup></Card.Root>
      <div className="creative-edge-scene__route">
        <svg ref={svg} viewBox="0 0 160 200" preserveAspectRatio="none" aria-label="Image brief connected to coastal painting study" role="group">
          <Markers prefix={prefix} />
          {!compact && connected && <path d={route} className="creative-edge-hit" role="button" tabIndex={0} aria-label="Edit image connection" onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} onClick={showEditor} onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); showEditor(); } }} />}
          {connected && <NodePath d={route} line={line} status={running ? "running" : "idle"} dataType="text" flow={flow} flowColor="var(--link)" selected={focused || open} markerStart={start === "none" ? undefined : `url(#${prefix}-${start})`} markerEnd={end === "none" ? undefined : `url(#${prefix}-${end})`} action={!compact ? <TooltipHint content="Edit connection"><IconButton ref={anchor} icon={<MoreHorizontal />} size="icon-xs" variant="subtle" aria-label="Connection settings" onClick={showEditor} /></TooltipHint> : undefined} />}
        </svg>
      </div>
      <Card.Root variant="outline" className="creative-edge-scene__target"><Card.Header><Card.Title>Coastal painting study</Card.Title></Card.Header><Card.Content><img src="/graph-examples/studio-direction.jpg" alt="Studio image in soft daylight" draggable={false} /></Card.Content><NodePortGroup side={stacked ? "top" : "left"}><NodePort label="Prompt" direction="input" variant="core" dataType="text" connected={connected} onActivate={compact ? undefined : showEditor} /></NodePortGroup></Card.Root>
    </div>
    {!compact && <div className="creative-edge-toolbar">
      {controls && <ButtonGroup aria-label="Running line treatment">{(["dash", "pulse"] as const).map(value => <Button key={value} size="sm" variant={flow === value ? "subtle" : "ghost"} aria-pressed={flow === value} onClick={() => setFlow(value)}>{value === "dash" ? "Dashed flow" : "Solid with pulse"}</Button>)}</ButtonGroup>}
      <Button size="sm" variant="subtle" disabled={!connected} onClick={() => setRunning(value => !value)}>{running ? "Stop" : "Run"}</Button>
      <span className="creative-demo-sr" role="status">{running ? "Connection running" : "Connection idle"}</span>
    </div>}
    {mobile ? <Drawer.Root open={open} onOpenChange={setOpen} swipeDirection="down"><Drawer.Portal><Drawer.Viewport><Drawer.Backdrop /><Drawer.Popup grip><Drawer.Content><Drawer.Header><Drawer.Title>Connection settings</Drawer.Title><Drawer.Close render={<Button size="sm" variant="ghost">Done</Button>} /></Drawer.Header><Drawer.Core>{settings}</Drawer.Core></Drawer.Content></Drawer.Popup></Drawer.Viewport></Drawer.Portal></Drawer.Root> : <Popover.Root open={open} onOpenChange={setOpen}><Popover.Portal><Popover.Positioner anchor={anchor.current} side="top"><Popover.Popup className="creative-edge-popover"><Popover.Arrow /><Popover.Header><Popover.Title>Connection settings</Popover.Title><Popover.Close /></Popover.Header><Popover.Core>{settings}</Popover.Core></Popover.Popup></Popover.Positioner></Popover.Portal></Popover.Root>}
  </div>;
}
export default function Demo() { return <EdgeExample />; }
export function Thumbnail() { const scene = useRef<HTMLDivElement>(null), svg = useRef<SVGSVGElement>(null); const endpoints = usePortEndpoints(scene, svg); return <div className="creative-edge-example creative-edge-example--thumbnail creative-edge-example--static-thumbnail" inert aria-hidden="true"><div ref={scene} className="creative-edge-scene creative-edge-scene--static-thumbnail"><Card.Root variant="outline" className="creative-edge-scene__source"><Card.Header><Card.Title>Brief</Card.Title></Card.Header><NodePortGroup side="right"><NodePort label="Text" direction="output" variant="core" showLabel={false} dataType="text" connected /></NodePortGroup></Card.Root><div className="creative-edge-scene__route"><svg ref={svg} viewBox="0 0 160 200" preserveAspectRatio="none" aria-hidden="true"><NodePath d={`M ${endpoints?.sources[0]?.x ?? 0} ${endpoints?.sources[0]?.y ?? 100} L ${endpoints?.targets[0]?.x ?? 160} ${endpoints?.targets[0]?.y ?? 100}`} /></svg></div><Card.Root variant="outline" className="creative-edge-scene__target"><Card.Header><Card.Title>Image</Card.Title></Card.Header><NodePortGroup side="left"><NodePort label="Prompt" direction="input" variant="core" dataType="text" connected /></NodePortGroup></Card.Root></div></div>; }
export function FlowExamples() { return <EdgeExample controls />; }
export function EdgeStates() { return <EdgeExample markers />; }
export function EdgeCrossing({ gripSize = 18 }: { gripSize?: number } = {}) {
  const { scene, stacked } = useStackedScene();
  const [bundled, setBundled] = useState(true);
  const [connector, setConnector] = useState<GraphConnector>("bezier");
  const [movement, setMovement] = useState<"both" | "x" | "y">("both");
  const [tie, setTie] = useState({ x: 80, y: 100 });
  const activePointer = useRef<{ id: number; offsetX: number; offsetY: number; position: { x: number; y: number } } | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const endpoints = usePortEndpoints(scene, svg, stacked);
  const constrainTie = ({ x, y }: { x: number; y: number }, current: { x: number; y: number }) => {
    const width = svg.current?.getBoundingClientRect().width || 160;
    // Keep the entire 44px grip target inside the rendered corridor.
    const inset = Math.min(80, Math.max(24, 22 * 160 / width));
    return { x: movement === "y" ? current.x : Math.min(160 - inset, Math.max(inset, x)), y: movement === "x" ? current.y : Math.min(160, Math.max(40, y)) };
  };
  const visibleGripSize = Number.isFinite(gripSize) ? Math.min(32, Math.max(8, gripSize)) : 18;
  const point = (clientX: number, clientY: number) => {
    const rect = svg.current?.getBoundingClientRect();
    if (!rect?.width || !rect.height) return null;
    return { x: (clientX - rect.left) * 160 / rect.width, y: (clientY - rect.top) * 200 / rect.height };
  };
  const cablePath = (index: number, tie: { x: number; y: number }) => {
          const y = 76 + index * 24, x = 56 + index * 24;
          const lane = (stacked ? tie.x : tie.y) + (index - 1) * 3;
          const source = endpoints?.sources[index] ?? (stacked ? { x, y: 0 } : { x: 0, y }), target = endpoints?.targets[index] ?? (stacked ? { x, y: 200 } : { x: 160, y });
          let d: string;
          if (connector === "bezier") {
            d = stacked
              ? bundled ? `M${source.x} ${source.y} C${source.x} ${source.y + (tie.y - source.y) * .45} ${lane} ${tie.y - 10} ${lane} ${tie.y} C${lane} ${tie.y + 10} ${target.x} ${target.y - (target.y - tie.y) * .45} ${target.x} ${target.y}` : `M${source.x} ${source.y} C${source.x - 32 + index * 18} 65 ${target.x + 32 - index * 18} 135 ${target.x} ${target.y}`
              : bundled ? `M${source.x} ${source.y} C${source.x + (tie.x - source.x) * .45} ${source.y} ${tie.x - 10} ${lane} ${tie.x} ${lane} C${tie.x + 10} ${lane} ${target.x - (target.x - tie.x) * .45} ${target.y} ${target.x} ${target.y}` : `M${source.x} ${source.y} C52 ${source.y - 32 + index * 18} 108 ${target.y + 32 - index * 18} ${target.x} ${target.y}`;
          } else if (bundled && connector === "straight") {
            d = `M${source.x} ${source.y} L${stacked ? lane : tie.x} ${stacked ? tie.y : lane} L${target.x} ${target.y}`;
          } else {
            d = getGraphConnectorPath({ source, target, connector, direction: stacked ? "down" : "right", points: bundled ? stacked ? [{ x: lane, y: tie.y - 10 }, { x: lane, y: tie.y + 10 }] : [{ x: tie.x - 10, y: lane }, { x: tie.x + 10, y: lane }] : undefined }).path;
          }
    return d;
  };
  const finishDrag = (pointerId: number, element: HTMLButtonElement) => {
    const drag = activePointer.current;
    if (drag?.id !== pointerId) return;
    activePointer.current = null;
    // Commit once at release; the grip and its wires track imperatively while held.
    flushSync(() => setTie(drag.position));
    element.style.transform = "";
  };
  const finishTracking = () => {
    const grip = svg.current?.parentElement?.querySelector<HTMLButtonElement>(".creative-cable-grip");
    if (activePointer.current && grip) finishDrag(activePointer.current.id, grip);
  };
  return <div data-preview-wide className="creative-edge-example">
    <div ref={scene} className="creative-cable-scene" data-stacked={stacked || undefined}>
    <Card.Root variant="outline"><Card.Header><Card.Title>Studio</Card.Title></Card.Header><Card.Content><p>3 takes</p></Card.Content><NodePortGroup side={stacked ? "bottom" : "right"} gap={24}>{[0, 1, 2].map(index => <NodePort key={index} label={`Variation ${index + 1}`} direction="output" variant="core" showLabel={false} dataType="image" connected />)}</NodePortGroup></Card.Root>
    <div className="creative-cable-scene__route">
      <svg ref={svg} viewBox="0 0 160 200" preserveAspectRatio="none" role="img" aria-label="Three distinct image connections">
        {[0, 1, 2].map(index => <NodePath key={index} className="creative-cable-path" d={cablePath(index, activePointer.current?.position ?? tie)} casing={false} dataType="image" />)}
      </svg>
      {bundled && <button type="button" className="creative-cable-grip" aria-label="Move cable tie" data-movement={movement} style={{ left: `${tie.x / 160 * 100}%`, top: `${tie.y / 200 * 100}%`, "--creative-cable-grip-size": `${visibleGripSize}px` } as CSSProperties}
        onPointerDown={event => {
          if (!event.isPrimary || event.button !== 0 || activePointer.current) return;
          const position = point(event.clientX, event.clientY);
          if (!position) return;
          activePointer.current = { id: event.pointerId, offsetX: tie.x - position.x, offsetY: tie.y - position.y, position: tie };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={event => {
          const drag = activePointer.current;
          if (!drag || drag.id !== event.pointerId) return;
          const position = point(event.clientX, event.clientY);
          if (!position) return;
          const next = constrainTie({ x: position.x + drag.offsetX, y: position.y + drag.offsetY }, drag.position);
          drag.position = next;
          const bounds = svg.current!.getBoundingClientRect();
          event.currentTarget.style.transform = `translate(${(next.x - tie.x) * bounds.width / 160}px, ${(next.y - tie.y) * bounds.height / 200}px)`;
          svg.current!.querySelectorAll<SVGPathElement>(".creative-cable-path").forEach((path, index) => path.setAttribute("d", cablePath(index, next)));
        }}
        onPointerUp={event => finishDrag(event.pointerId, event.currentTarget)}
        onPointerCancel={event => finishDrag(event.pointerId, event.currentTarget)}
        onLostPointerCapture={event => finishDrag(event.pointerId, event.currentTarget)}
        onKeyDown={event => {
          if (activePointer.current) return;
          const step = event.shiftKey ? 10 : 1;
          const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] } as const;
          const move = moves[event.key as keyof typeof moves];
          if (!move) return;
          event.preventDefault();
          setTie(current => constrainTie({ x: current.x + move[0], y: current.y + move[1] }, current));
        }} />}
    </div>
    <Card.Root variant="outline"><Card.Header><Card.Title>Images</Card.Title></Card.Header><Card.Content><p>3 inputs</p></Card.Content><NodePortGroup side={stacked ? "top" : "left"} gap={24}>{[0, 1, 2].map(index => <NodePort key={index} label={`Image ${index + 1}`} direction="input" variant="core" showLabel={false} dataType="image" connected />)}</NodePortGroup></Card.Root>
  </div><div className="creative-edge-toolbar creative-cable-controls">
    <Choice inline label="Line" value={connector} onChange={value => { finishTracking(); setConnector(value as GraphConnector); }} options={connectorOptions} />
    <Choice inline label="Movement" value={movement} onChange={value => { finishTracking(); setMovement(value as typeof movement); }} options={[{ value: "both", label: "Free" }, { value: "x", label: "X only" }, { value: "y", label: "Y only" }]} />
    <Button size="sm" variant="subtle" aria-pressed={bundled} onClick={() => { finishTracking(); setBundled(value => !value); }}>{bundled ? "Separate cables" : "Bundle cables"}</Button>
  </div>
  </div>;
}
