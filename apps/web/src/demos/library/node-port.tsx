import { useLayoutEffect, useRef, useState } from "react";
import { Button, IconButton } from "@/components/ui/button";
import { MoreHorizontal } from "lucide-react";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { NodeCard } from "@/components/ui/node-card";
import { Skeleton } from "@/components/ui/skeleton";
import { EdgePath } from "@/components/ui/edge-path";
import { NodePort, NodePortGroup, getNodePortOffsets } from "@/components/ui/node-port";
import { ButtonGroup } from "@/components/ui/button-group";
import { useStackedScene } from "./graph-creative-layout";
import "./graph-creative-demo.css";
import "./node-port-refinement.css";

function PortActions({ label, connected, onChange, open, onOpenChange, anchorRef }: { label: string; connected: boolean; onChange: (value: boolean) => void; open?: boolean; onOpenChange?: (open: boolean) => void; anchorRef?: React.RefObject<HTMLSpanElement | null> }) {
  // The badge pill already opens these actions, so it stays the single visible trigger.
  // The menu is controlled and anchored at the port indicator; only standalone uses
  // (such as a card header with no badge) keep their own trigger button.
  return <DropdownMenu.Root open={open} onOpenChange={onOpenChange}>{anchorRef ? null : <DropdownMenu.Trigger render={<IconButton icon={<MoreHorizontal />} size="icon-xs" variant="ghost" aria-label={`${label} actions`} />} />}<DropdownMenu.Portal><DropdownMenu.Positioner align="end" anchor={anchorRef}><DropdownMenu.Popup aria-label={`${label} actions`}>{connected ? <DropdownMenu.Item onClick={() => onChange(false)}>Disconnect</DropdownMenu.Item> : <DropdownMenu.Item onClick={() => onChange(true)}>{label === "Reference" ? "Add reference source" : "Connect Brief"}</DropdownMenu.Item>}</DropdownMenu.Popup></DropdownMenu.Positioner></DropdownMenu.Portal></DropdownMenu.Root>;
}
function PortScene({ connected, referenceConnected = false, compact = false, onChange, onReferenceChange = () => {} }: { connected: boolean; referenceConnected?: boolean; compact?: boolean; onChange: (next: boolean) => void; onReferenceChange?: (next: boolean) => void }) {
  const scene = useRef<HTMLDivElement>(null), brief = useRef<HTMLSpanElement>(null), prompt = useRef<HTMLSpanElement>(null), source = useRef<HTMLSpanElement>(null), reference = useRef<HTMLSpanElement>(null);
  const [stacked, setStacked] = useState(false);
  const [activePort, setActivePort] = useState<string | null>(null);
  const [wires, setWires] = useState<{ width: number; height: number; brief?: string; reference?: string }>({ width: 1, height: 1 });
  useLayoutEffect(() => {
    const measure = () => {
      const bounds = scene.current?.getBoundingClientRect();
      if (!bounds?.width || !bounds.height) return;
      setStacked(bounds.width < 520);
      const path = (from: HTMLSpanElement | null, to: HTMLSpanElement | null) => {
        if (!from || !to) return;
        const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
        const x = a.left + a.width / 2 - bounds.left, y = a.top + a.height / 2 - bounds.top, endX = b.left + b.width / 2 - bounds.left, endY = b.top + b.height / 2 - bounds.top;
        if (stacked && referenceConnected && from === brief.current) return `M${x} ${y} V${y + 24} H-12 V${endY - 40} H${endX} V${endY}`;
        if (stacked) { const bend = Math.max(24, Math.abs(endY - y) / 2); return `M${x} ${y} C${x} ${y + bend} ${endX} ${endY - bend} ${endX} ${endY}`; }
        return `M${x} ${y} C${x + Math.max(40, Math.abs(endX - x) / 2)} ${y} ${endX - Math.max(40, Math.abs(endX - x) / 2)} ${endY} ${endX} ${endY}`;
      };
      setWires({ width: bounds.width, height: bounds.height, brief: connected ? path(brief.current, prompt.current) : undefined, reference: referenceConnected ? path(source.current, reference.current) : undefined });
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (scene.current) { observer.observe(scene.current); for (const child of scene.current.children) if (child instanceof HTMLElement) observer.observe(child); }
    return () => observer.disconnect();
  }, [connected, referenceConnected, compact, stacked]);
  return <div ref={scene} className="creative-port-scene" data-reference={referenceConnected || undefined} data-stacked={stacked || undefined}>
    <svg className="creative-port-scene__wire" width={wires.width} height={wires.height} viewBox={`0 0 ${wires.width} ${wires.height}`} aria-hidden="true">{wires.brief && <EdgePath d={wires.brief} dataType="text" />}{wires.reference && <EdgePath d={wires.reference} dataType="image" />}</svg>
    <NodeCard.Root variant="outline"><NodeCard.Header><NodeCard.Title>Creative brief</NodeCard.Title></NodeCard.Header><NodeCard.Content><p className="graph-creative-demo__prompt">{compact ? "Soft studio light" : "Soft morning light. Natural textures with room to breathe."}</p></NodeCard.Content><NodePortGroup side={stacked ? "bottom" : "right"}><NodePort onActivate={compact ? undefined : () => setActivePort("brief")} indicatorRef={brief} label="Brief" direction="output" variant="core" dataType="text" connected={connected} menuOpen={activePort === "brief"}>{!compact && <PortActions label="Brief" connected={connected} onChange={onChange} open={activePort === "brief"} onOpenChange={open => setActivePort(open ? "brief" : null)} anchorRef={brief} />}</NodePort></NodePortGroup></NodeCard.Root>
    <NodeCard.Root className="creative-port-scene__target" variant="outline"><NodeCard.Header><NodeCard.Title>Image generation</NodeCard.Title></NodeCard.Header><NodeCard.Content><img src="/graph-examples/studio-direction.jpg" alt="Generated studio image with natural textures" draggable={false} /></NodeCard.Content><NodePortGroup side={stacked ? "top" : "left"} gap={stacked ? 112 : 44}><NodePort onActivate={compact ? undefined : () => setActivePort("prompt")} indicatorRef={prompt} label="Text" direction="input" variant="core" dataType="text" connected={connected} menuOpen={activePort === "prompt"}>{!compact && <PortActions label="Prompt" connected={connected} onChange={onChange} open={activePort === "prompt"} onOpenChange={open => setActivePort(open ? "prompt" : null)} anchorRef={prompt} />}</NodePort>{!compact && <NodePort onActivate={() => setActivePort("reference")} indicatorRef={reference} label="Image" direction="input" variant="core" dataType="image" connected={referenceConnected} menuOpen={activePort === "reference"}>{!compact && <PortActions label="Reference" connected={referenceConnected} onChange={onReferenceChange} open={activePort === "reference"} onOpenChange={open => setActivePort(open ? "reference" : null)} anchorRef={reference} />}</NodePort>}</NodePortGroup></NodeCard.Root>
    {referenceConnected && <NodeCard.Root className="creative-port-scene__reference" variant="outline"><NodeCard.Header><NodeCard.Title>Visual reference</NodeCard.Title><PortActions label="Reference source" connected onChange={onReferenceChange} /></NodeCard.Header><NodeCard.Content><img src="/graph-examples/studio-reference.jpg" alt="Water lilies and reflections in a painted pond" draggable={false} /></NodeCard.Content><NodePortGroup side={stacked ? "bottom" : "right"}><NodePort onActivate={() => setActivePort("source")} indicatorRef={source} label="Reference" direction="output" variant="core" dataType="image" connected menuOpen={activePort === "source"}><PortActions label="Reference source" connected onChange={onReferenceChange} open={activePort === "source"} onOpenChange={open => setActivePort(open ? "source" : null)} anchorRef={source} /></NodePort></NodePortGroup></NodeCard.Root>}
  </div>;
}
export default function Demo() {
  const [connected, setConnected] = useState(true);
  const [referenceConnected, setReferenceConnected] = useState(false);
  return <div data-preview-wide className="creative-port-demo"><PortScene connected={connected} referenceConnected={referenceConnected} onChange={setConnected} onReferenceChange={setReferenceConnected} /></div>;
}
export function Thumbnail() { return <div data-preview-wide className="creative-port-demo creative-port-demo--thumbnail creative-port-demo--static-thumbnail" inert aria-hidden="true"><NodeCard.Root variant="outline" className="creative-port-demo__thumbnail-card"><NodeCard.Content className="creative-port-demo__thumbnail-skeleton"><Skeleton animation="none" /></NodeCard.Content><NodePortGroup side="top"><NodePort label="Text input" direction="input" variant="core" dataType="text" connected /></NodePortGroup><NodePortGroup side="bottom"><NodePort label="Image output" direction="output" variant="core" dataType="image" connected /></NodePortGroup></NodeCard.Root></div>; }
export function PortStates() {
  const { scene, stacked } = useStackedScene();
  const [state, setState] = useState<"open" | "connected" | "invalid" | "disabled">("open");
  return <div data-preview-wide ref={scene} data-stacked={stacked || undefined} className="creative-port-example">
    <NodeCard.Root className="creative-port-example__card" variant="outline">
      <NodeCard.Header><NodeCard.Title>Image generation</NodeCard.Title></NodeCard.Header>
      <NodeCard.Content><p>Reference image</p>{state === "invalid" && <Button size="sm" variant="ghost" onClick={() => setState("connected")}>Use an image source</Button>}</NodeCard.Content>
      <NodePortGroup side="top"><NodePort label="Image" direction="input" variant="core" dataType="image" connected={state === "connected"} disabled={state === "disabled"} error={state === "invalid" ? "Text cannot connect to an image input." : undefined} /></NodePortGroup>
    </NodeCard.Root>
    <ButtonGroup aria-label="Reference input state">{(["open", "connected", "invalid", "disabled"] as const).map(value => <Button key={value} size="sm" variant={state === value ? "subtle" : "ghost"} aria-pressed={state === value} onClick={() => setState(value)}>{value.charAt(0).toUpperCase() + value.slice(1)}</Button>)}</ButtonGroup>
  </div>;
}

export function PortLayoutExamples() {
  return <GrowingPorts />;
}

export function GrowingPorts() {
  const { scene, stacked } = useStackedScene();
  const [count, setCount] = useState(1);
  const offsets = getNodePortOffsets(count, stacked ? 88 : 44);
  return <div data-preview-wide ref={scene} data-stacked={stacked || undefined} className="creative-port-example">
    <NodeCard.Root className="creative-port-example__card" variant="outline">
      <NodeCard.Header><NodeCard.Title>Image generation</NodeCard.Title></NodeCard.Header>
      <NodeCard.Content><p>Compose a product scene</p></NodeCard.Content>
      <NodePortGroup side={stacked ? "top" : "left"}>{offsets.map((offset, index) => <NodePort key={index} dataType="text" label={`Prompt ${index + 1}`} direction="input" offset={offset} />)}</NodePortGroup>
      <NodePortGroup side={stacked ? "bottom" : "right"}><NodePort label="Image" direction="output" variant="core" dataType="image" /></NodePortGroup>
    </NodeCard.Root>
    <ButtonGroup aria-label="Number of prompt inputs">{[1, 2, 3].map(value => <Button key={value} size="sm" variant={count === value ? "subtle" : "ghost"} aria-pressed={count === value} onClick={() => setCount(value)}>{value}</Button>)}</ButtonGroup>
  </div>;
}

export function PortPlacement() {
  const [layout, setLayout] = useState<"left-right" | "top-bottom">("left-right");
  return <div data-preview-wide className="creative-port-example creative-port-example--placement">
    <NodeCard.Root className="creative-port-example__card" variant="outline">
      <NodeCard.Header><NodeCard.Title>Creative assistant</NodeCard.Title></NodeCard.Header>
      <NodeCard.Content><p>Summarize the brand direction</p></NodeCard.Content>
      <NodePortGroup side={layout === "left-right" ? "left" : "top"}><NodePort label="Brief" direction="input" variant="core" dataType="text" /></NodePortGroup>
      <NodePortGroup side={layout === "top-bottom" ? "bottom" : "right"}><NodePort label="Image" direction="output" variant="core" dataType="image" /></NodePortGroup>
    </NodeCard.Root>
    <ButtonGroup aria-label="Port side layout">{(["left-right", "top-bottom"] as const).map(value => <Button key={value} size="sm" variant={layout === value ? "subtle" : "ghost"} aria-pressed={layout === value} onClick={() => setLayout(value)}>{value === "left-right" ? "Left / right" : "Top / bottom"}</Button>)}</ButtonGroup>
  </div>;
}

export function PortVariants() {
  const { scene, stacked } = useStackedScene();
  const [variant, setVariant] = useState<"icon" | "core">("core");
  const [showLabel, setShowLabel] = useState<boolean | undefined>();
  const [size, setSize] = useState<"sm" | "md" | "lg" | "xl">("lg");
  return <div data-preview-wide ref={scene} data-stacked={stacked || undefined} className="creative-port-example">
    <NodeCard.Root className="creative-port-example__card" variant="outline">
      <NodeCard.Header><NodeCard.Title>Image generation</NodeCard.Title></NodeCard.Header>
      <NodeCard.Content><p>Studio image · Landscape</p></NodeCard.Content>
      <NodePortGroup side={stacked ? "top" : "left"} gap={stacked ? 80 : 44}>{(["text", "image", "model"] as const).map(type => <NodePort key={type} label={type.charAt(0).toUpperCase() + type.slice(1)} direction="input" variant={variant} showLabel={showLabel} size={size} dataType={type} connected />)}</NodePortGroup>
      <NodePortGroup side={stacked ? "bottom" : "right"}><NodePort label="Image" direction="output" variant={variant} showLabel={showLabel} size={size} dataType="image" /></NodePortGroup>
    </NodeCard.Root>
    <div className="creative-port-controls" role="group" aria-label="Port display options">
    <ButtonGroup aria-label="Port presentation">{(["icon", "core"] as const).map(value => <Button key={value} size="sm" variant={variant === value ? "subtle" : "ghost"} aria-pressed={variant === value} onClick={() => setVariant(value)}>{value === "icon" ? "Icon" : "Core"}</Button>)}</ButtonGroup>
    <Button size="sm" variant="ghost" aria-pressed={showLabel ?? variant === "core"} onClick={() => setShowLabel(!(showLabel ?? variant === "core"))}>Label</Button>
    <ButtonGroup aria-label="Port size">{(["sm", "md", "lg", "xl"] as const).map(value => <Button key={value} size="sm" variant={size === value ? "subtle" : "ghost"} aria-pressed={size === value} onClick={() => setSize(value)}>{value === "sm" ? "Small" : value === "md" ? "Medium" : value === "lg" ? "Large" : "Extra large"}</Button>)}</ButtonGroup>
    </div>
  </div>;
}
