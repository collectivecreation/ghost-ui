import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { Card } from "@/components/ui/card";
import { NodeCard } from "@/components/ui/node-card";
import { LayerCard } from "@/components/ui/layer-card";
import { NodePort, NodePortGroup } from "@/components/ui/node-port";
import { useStackedScene } from "./graph-creative-layout";
import "./graph-creative-demo.css";

function GenerationCard({ selected = false, status = "idle", compact = false, verticalPorts = false }: { selected?: boolean; status?: "idle" | "running" | "error"; compact?: boolean; verticalPorts?: boolean }) {
  return <NodeCard.Root variant="outline" className="graph-node-demo__card" selected={selected} status={status} aria-label="Image generation">
    <NodeCard.Header><NodeCard.Title>Image generation</NodeCard.Title><NodeCard.Description>Spring campaign</NodeCard.Description></NodeCard.Header>
    <NodeCard.Content><img className="graph-node-demo__media" src="/graph-examples/studio-direction.jpg" alt="A painted house near the Mediterranean shore" draggable={false} /></NodeCard.Content>
    <NodeCard.Footer><span>{status === "running" ? "Generating…" : status === "error" ? "Generation failed. Try again." : "Studio image"}</span>{!compact && <span>16:9</span>}</NodeCard.Footer>
    <NodePortGroup side={verticalPorts ? "top" : "left"} gap={verticalPorts ? 96 : 32}><NodePort label="Text" direction="input" variant="core" showLabel={compact ? false : undefined} dataType="text" connected /><NodePort label="Image" direction="input" variant="core" showLabel={compact ? false : undefined} dataType="image" connected /></NodePortGroup>
    <NodePortGroup side={verticalPorts ? "bottom" : "right"}><NodePort label="Image" direction="output" variant="core" dataType="image" connected={status === "idle"} /></NodePortGroup>
  </NodeCard.Root>;
}

export default function Demo() { const { scene, stacked } = useStackedScene(); return <div data-preview-wide ref={scene} data-stacked={stacked || undefined} className="creative-node-demo"><GenerationCard verticalPorts={stacked} /></div>; }
export function Thumbnail() { return <div data-preview-wide className="creative-node-demo creative-node-demo--thumbnail" inert aria-hidden="true"><GenerationCard compact /></div>; }
export function NodeStates() {
  const { scene, stacked } = useStackedScene();
  const [state, setState] = useState<"idle" | "selected" | "running" | "error">("selected");
  return <div data-preview-wide ref={scene} data-stacked={stacked || undefined} className="creative-node-demo creative-node-demo--states"><GenerationCard verticalPorts={stacked} selected={state === "selected"} status={state === "selected" ? "idle" : state} /><ButtonGroup aria-label="Node appearance">{(["idle", "selected", "running", "error"] as const).map(value => <Button key={value} size="sm" variant={state === value ? "subtle" : "ghost"} aria-pressed={state === value} onClick={() => setState(value)}>{value.charAt(0).toUpperCase() + value.slice(1)}</Button>)}</ButtonGroup></div>;
}
export function CardAlternatives() {
  const { scene, stacked } = useStackedScene();
  return <div data-preview-wide ref={scene} className="graph-node-demo__alternatives">
    <Card.Root variant="outline" className="graph-node-demo__card"><Card.Header><Card.Title>Creative brief</Card.Title></Card.Header><Card.Content><p>Soft coastal light. Natural textures with room to breathe.</p></Card.Content><NodePortGroup side={stacked ? "bottom" : "right"}><NodePort label="Text" direction="output" variant="core" dataType="text" /></NodePortGroup></Card.Root>
    <LayerCard variant="compact" className="creative-node-layer" aria-label="Model configuration"><LayerCard.Secondary>Image settings</LayerCard.Secondary><LayerCard.Primary><p>Studio image</p><p>Landscape · 16:9</p></LayerCard.Primary><NodePortGroup side="bottom"><NodePort label="Settings" direction="output" variant="core" /></NodePortGroup></LayerCard>
  </div>;
}
