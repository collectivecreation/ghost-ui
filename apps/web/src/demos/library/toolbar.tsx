import { useState } from "react";
import { Bold, ChevronDown, Grid2X2, Italic, RotateCw, ZoomIn, ZoomOut } from "lucide-react";
import { Astroid } from "@/components/ui/internal/astroid";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import { InputGroup } from "@/components/ui/input-group";
import { Select } from "@/components/ui/select";
import { Toggle } from "@/components/ui/toggle";
import { Toolbar } from "@/components/ui/toolbar";
import "./toggle-examples.css";

const fontSizes = [8, 10, 12, 14, 16, 18, 20, 24, 28, 32, 36, 48, 64, 72].map(String);

function FontSizePicker({ value, onChange, disabled }: { value: number; onChange: (value: number) => void; disabled?: boolean }) {
  const [draft, setDraft] = useState(String(value));
  const [open, setOpen] = useState(false);
  function commit(text: string) {
    const number = Number(text);
    const next = text.trim() && Number.isFinite(number) ? Math.min(72, Math.max(8, Math.round(number))) : value;
    onChange(next);
    setDraft(String(next));
    setOpen(false);
  }
  return <Combobox.Root items={fontSizes} value={String(value)} inputValue={draft} onInputValueChange={setDraft} open={open} onOpenChange={setOpen} disabled={disabled} onValueChange={next => { if (next !== null) commit(next); }}>
    <Combobox.InputGroup className="toolbar-demo__font-size">
      <Toolbar.Input render={<Combobox.Input />} aria-label="Font size" aria-description="8 to 72 pixels" inputMode="numeric" onBlur={event => commit(event.currentTarget.value)} onKeyDown={event => {
        if (event.key === "Enter" && !event.currentTarget.getAttribute("aria-activedescendant")) {
          event.preventDefault();
          commit(event.currentTarget.value);
        }
      }} />
      <InputGroup.Addon><Combobox.Trigger aria-label="Choose font size" /></InputGroup.Addon>
    </Combobox.InputGroup>
    <Combobox.Portal><Combobox.Positioner sideOffset={4}><Combobox.Popup><Combobox.Empty>Enter a size from 8 to 72.</Combobox.Empty><Combobox.List>{size => <Combobox.Item key={size} value={size}>{size}<Combobox.ItemIndicator /></Combobox.Item>}</Combobox.List></Combobox.Popup></Combobox.Positioner></Combobox.Portal>
  </Combobox.Root>;
}

export function ToolbarPreview({ compact = false, disabled = false, variant = "ghost" }: { compact?: boolean; disabled?: boolean; variant?: "ghost" | "outline" }) {
  const [bold, setBold] = useState(false), [italic, setItalic] = useState(true);
  const [fontSize, setFontSize] = useState(14);
  const [text, setText] = useState("Use the toolbar to format this text.");
  return <div className="toggle-demo toolbar-demo" data-preview-wide data-compact={compact || undefined}>
    <Toolbar.Root aria-label="Writing tools" variant={variant}>
      <Toolbar.Group disabled={disabled}>
        <Toolbar.Button render={<Toggle pressedAppearance="background" pressed={bold} onPressedChange={setBold} />} aria-label="Bold"><Bold /></Toolbar.Button>
        <Toolbar.Button render={<Toggle pressedAppearance="background" pressed={italic} onPressedChange={setItalic} />} aria-label="Italic"><Italic /></Toolbar.Button>
      </Toolbar.Group>
      <Toolbar.Separator />
      <Toolbar.Button render={<Button variant="ghost" shape={compact ? "square" : "base"} />} aria-label="Rewrite" onClick={() => setText("Try a different font size or style.")}><Astroid aria-hidden="true" />{!compact && "Rewrite"}</Toolbar.Button>
      <Toolbar.Separator />
      <FontSizePicker value={fontSize} onChange={setFontSize} disabled={disabled} />
    </Toolbar.Root>
    <p className="toggle-demo__answer" style={{ fontWeight: bold ? 600 : 400, fontStyle: italic ? "italic" : "normal", fontSize }}>{text}</p>
  </div>;
}
export function Thumbnail() { return <ToolbarPreview compact />; }
export function ToolbarOutline() { return <ToolbarPreview variant="outline" />; }

const blocks = [{ value: "paragraph", label: "Paragraph" }, { value: "h1", label: "H1" }, { value: "h2", label: "H2" }, { value: "h3", label: "H3" }];
export function ToolbarMixed() {
  const [kind, setKind] = useState<string | null>("paragraph"), [bold, setBold] = useState(false);
  const text = "A clearer start";
  const Block = kind === "h1" || kind === "h2" || kind === "h3" ? kind : "p";
  return <div className="toggle-demo toolbar-demo" data-preview-wide>
    <Toolbar.Root aria-label="Document tools">
      <Select.Root items={blocks} value={kind} onValueChange={setKind}>
        <Toolbar.Button render={<Select.Trigger variant="ghost" compact aria-label="Block style" />}><Select.Value /><Select.Icon><ChevronDown /></Select.Icon></Toolbar.Button>
        <Select.Portal><Select.Positioner><Select.Popup><Select.List>{blocks.map(item => <Select.Item value={item.value} key={item.value}><Select.ItemText>{item.label}</Select.ItemText><Select.ItemIndicator /></Select.Item>)}</Select.List></Select.Popup></Select.Positioner></Select.Portal>
      </Select.Root>
      <Toolbar.Separator />
      <Toolbar.Button render={<Toggle pressedAppearance="background" pressed={bold} onPressedChange={setBold} />} aria-label="Bold"><Bold /></Toolbar.Button>
      <Toolbar.Button render={<Button variant="ghost" />} onClick={() => { setKind("paragraph"); setBold(false); }}>Reset</Toolbar.Button>
    </Toolbar.Root>
    <article className="toolbar-demo__draft">
      <div className="toolbar-demo__document" data-block-style={kind}><Block style={{ fontWeight: bold ? 600 : 400 }}>{text}</Block></div>
      <p>New projects now open with a short setup guide. You can skip it and return to it at any time.</p>
    </article>
  </div>;
}

export function ToolbarVertical() {
  const [zoom, setZoom] = useState(100), [rotation, setRotation] = useState(0), [grid, setGrid] = useState(false);
  return <div className="toolbar-demo__viewer" data-preview-wide>
    <Toolbar.Root orientation="vertical" aria-label="Document view">
      <Toolbar.Button aria-label="Zoom in" disabled={zoom >= 200} onClick={() => setZoom(value => Math.min(200, value + 10))}><ZoomIn /></Toolbar.Button>
      <Toolbar.Button aria-label="Zoom out" disabled={zoom <= 50} onClick={() => setZoom(value => Math.max(50, value - 10))}><ZoomOut /></Toolbar.Button>
      <Toolbar.Button aria-label="Rotate clockwise" onClick={() => setRotation(value => (value + 90) % 360)}><RotateCw /></Toolbar.Button>
      <Toolbar.Separator />
      <Toolbar.Button render={<Toggle pressedAppearance="background" pressed={grid} onPressedChange={setGrid} />} aria-label="Show grid"><Grid2X2 /></Toolbar.Button>
    </Toolbar.Root>
    <div className="toolbar-demo__viewport" data-grid={grid}>
      <div className="toolbar-demo__page" style={{ transform: `scale(${zoom / 100}) rotate(${rotation}deg)` }}><span>Document</span><output className="toolbar-demo__zoom" aria-label="Zoom">{zoom}%</output></div>
    </div>
  </div>;
}
export function ToolbarDisabled() { return <ToolbarPreview disabled />; }
export default function Demo({ variant = "preview" }: { variant?: "preview" | "formatting" | "outline" | "mixed" | "search" | "vertical" | "disabled" }) {
  if (variant === "outline") return <ToolbarOutline />;
  if (variant === "mixed" || variant === "search") return <ToolbarMixed />;
  if (variant === "vertical") return <ToolbarVertical />;
  if (variant === "disabled") return <ToolbarDisabled />;
  return <ToolbarPreview />;
}
