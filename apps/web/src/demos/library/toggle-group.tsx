import { Fragment, useState } from "react";
import { AlignCenter, AlignLeft, AlignRight, Bold, CaseSensitive, Heart, Italic, Regex, ThumbsDown, ThumbsUp, Underline, WholeWord } from "lucide-react";
import { Toggle, type ToggleCounterPosition, type ToggleSize, type ToggleVariant } from "@/components/ui/toggle";
import { ToggleGroup } from "@/components/ui/toggle-group";
import "./toggle-examples.css";

const formats = [["bold", "Bold", Bold], ["italic", "Italic", Italic], ["underline", "Underline", Underline]] as const;
function Formatting({ compact = false, variant = "ghost", size = "base", vertical = false, disabled = false }: { compact?: boolean; variant?: ToggleVariant; size?: ToggleSize; vertical?: boolean; disabled?: boolean }) {
  const [value, setValue] = useState<string[]>(["italic"]);
  return <div className="toggle-demo">
    <ToggleGroup pressedAppearance="background" multiple aria-label="Text formatting" value={value} onValueChange={setValue} variant={variant} size={size} orientation={vertical ? "vertical" : "horizontal"}>
      {formats.map(([id, label, Icon]) => <Toggle key={id} value={id} aria-label={label} icon={<Icon />} disabled={disabled && id === "underline"} />)}
    </ToggleGroup>
    {!compact && <p className="toggle-demo__answer" style={{ fontWeight: value.includes("bold") ? 600 : 400, fontStyle: value.includes("italic") ? "italic" : "normal", textDecoration: value.includes("underline") ? "underline" : "none" }}>Press the toggles above to change this text.</p>}
  </div>;
}
export function ToggleGroupPreview({ compact = false }: { compact?: boolean }) { return <Formatting compact={compact} />; }
export function Thumbnail() { return <Formatting compact />; }
export function ToggleGroupMultiple() { return <Formatting variant="outline" compact />; }
export function ToggleGroupText() { return <div className="toggle-demo__search-options" data-preview-wide><ToggleGroup multiple aria-label="Search options" content="icon-text" defaultValue={["regex"]}><Toggle value="case" icon={<CaseSensitive />}>Match case</Toggle><Toggle value="word" icon={<WholeWord />}>Whole word</Toggle><Toggle value="regex" icon={<Regex />}>Regular expression</Toggle></ToggleGroup></div>; }
export function ToggleGroupIcons() {
  const [alignment, setAlignment] = useState<string[]>(["left"]);
  return <div className="toggle-demo"><ToggleGroup aria-label="Text alignment" value={alignment} onValueChange={setAlignment}><Toggle value="left" aria-label="Align left" icon={<AlignLeft />} /><Toggle value="center" aria-label="Align center" icon={<AlignCenter />} /><Toggle value="right" aria-label="Align right" icon={<AlignRight />} /></ToggleGroup><p className="toggle-demo__answer" style={{ textAlign: (alignment[0] || "left") as "left" | "center" | "right" }}>Make the next step clear.</p></div>;
}
export function ToggleGroupVertical() { return <Formatting vertical compact />; }
export function ToggleGroupOverrides() { return <ToggleGroup aria-label="Text formatting" multiple defaultValue={["bold"]}><Fragment><div className="toggle-demo__wrapper"><Toggle value="bold" aria-label="Bold" icon={<Bold />} /></div><Toggle value="italic" aria-label="Italic" size="sm" variant="outline" icon={<Italic />} /><Toggle value="underline" aria-label="Underline" icon={<Underline />} /></Fragment></ToggleGroup>; }
export function ToggleGroupDisabled() { return <Formatting disabled compact />; }
export function ToggleGroupSizes({ variant = "ghost" }: { variant?: ToggleVariant }) { return <div className="toggle-demo__sizes">{(["xs", "sm", "base", "lg"] as ToggleSize[]).map(size => <div key={size} className="toggle-demo__size-group"><Formatting compact size={size} variant={variant} /></div>)}</div>; }
function ReactionCounts({ position, variant }: { position: ToggleCounterPosition; variant: ToggleVariant }) {
  const [value, setValue] = useState<string[]>(["like"]);
  return <ToggleGroup pressedAppearance="icon" aria-label="Message reactions" multiple value={value} onValueChange={setValue} counterPosition={position} variant={variant}>
    <Toggle value="like" aria-label="Like" counter={22 + Number(value.includes("like"))} icon={<ThumbsUp />} pressedIcon={<ThumbsUp fill="currentColor" />} />
    <Toggle value="love" aria-label="Love" counter={8 + Number(value.includes("love"))} icon={<Heart />} pressedIcon={<Heart fill="currentColor" />} />
    <Toggle value="dislike" aria-label="Dislike" counter={Number(value.includes("dislike"))} icon={<ThumbsDown />} pressedIcon={<ThumbsDown fill="currentColor" />} />
  </ToggleGroup>;
}
export function ToggleGroupCounters({ variant = "ghost" }: { variant?: ToggleVariant }) { return <div className="toggle-demo__counter-groups">{(["right", "bottom", "left", "top"] as ToggleCounterPosition[]).map(position => <ReactionCounts key={position} position={position} variant={variant} />)}</div>; }
export default function Demo({ example = "preview" }: { example?: "preview" | "text" | "icon" | "icons" | "icon-text" | "outline" | "multiple" | "vertical" | "overrides" | "disabled" | "sizes" | "sizes-outline" | "counters" | "counters-outline" }) {
  if (["multiple", "outline"].includes(example)) return <ToggleGroupMultiple />;
  if (example === "text" || example === "icon-text") return <ToggleGroupText />;
  if (example === "icon" || example === "icons") return <ToggleGroupIcons />;
  if (example === "vertical") return <ToggleGroupVertical />;
  if (example === "overrides") return <ToggleGroupOverrides />;
  if (example === "disabled") return <ToggleGroupDisabled />;
  if (example === "sizes") return <ToggleGroupSizes />;
  if (example === "sizes-outline") return <ToggleGroupSizes variant="outline" />;
  if (example === "counters") return <ToggleGroupCounters />;
  if (example === "counters-outline") return <ToggleGroupCounters variant="outline" />;
  return <ToggleGroupPreview />;
}
