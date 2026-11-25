import { useState } from "react";
import { Heart, Regex, ThumbsDown, ThumbsUp } from "lucide-react";
import { Message, MessageBody, MessageFooter } from "@/components/ui/message";
import { Toggle, type ToggleCounterPosition, type ToggleSize, type ToggleVariant } from "@/components/ui/toggle";
import "./toggle-examples.css";

export function TogglePreview({ compact = false }: { compact?: boolean }) {
  const [vote, setVote] = useState<"like" | "dislike" | null>("like");
  const actions = <>
    <Toggle aria-label="Like" pressed={vote === "like"} onPressedChange={pressed => setVote(pressed ? "like" : null)} pressedAppearance="icon" icon={<ThumbsUp />} pressedIcon={<ThumbsUp fill="currentColor" />} />
    <Toggle aria-label="Dislike" pressed={vote === "dislike"} onPressedChange={pressed => setVote(pressed ? "dislike" : null)} pressedAppearance="icon" icon={<ThumbsDown />} pressedIcon={<ThumbsDown fill="currentColor" />} />
  </>;
  if (compact) return <div className="toggle-demo__controls" role="group" aria-label="Response feedback">{actions}</div>;
  return <div className="toggle-demo"><Message actor="assistant"><MessageBody appearance="plain">Was this helpful?</MessageBody><MessageFooter><div className="toggle-demo__controls" role="group" aria-label="Response feedback">{actions}</div></MessageFooter></Message></div>;
}
export function Thumbnail() { return <TogglePreview compact />; }

export function ToggleText() { return <Toggle content="icon-text" pressedAppearance="background" icon={<Regex />} defaultPressed>Regular expression</Toggle>; }
export function ToggleIcon() { return <Toggle aria-label="Like" pressedAppearance="icon" icon={<Heart />} pressedIcon={<Heart fill="currentColor" />} />; }
export function ToggleOutline() { return <Toggle variant="outline" aria-label="Like" pressedAppearance="icon" icon={<Heart />} pressedIcon={<Heart fill="currentColor" />} defaultPressed />; }
export function ToggleSizes({ variant }: { variant?: ToggleVariant }) {
  return <div className="toggle-demo__size-variants">{(variant ? [variant] : ["ghost", "outline"] as ToggleVariant[]).map(style => <div key={style} className="toggle-demo__sizes">{(["xs", "sm", "base", "lg"] as ToggleSize[]).map(size => <Toggle key={size} size={size} variant={style} defaultPressed aria-label={`Like, ${style}, ${size}`} pressedAppearance="icon" icon={<Heart />} pressedIcon={<Heart fill="currentColor" />} />)}</div>)}</div>;
}
function CounterToggle({ position, variant }: { position: ToggleCounterPosition; variant: ToggleVariant }) {
  const [liked, setLiked] = useState(true);
  return <Toggle aria-label="Like" variant={variant} pressed={liked} onPressedChange={setLiked} counter={22 + Number(liked)} counterPosition={position} pressedAppearance="icon" icon={<Heart />} pressedIcon={<Heart fill="currentColor" />} />;
}
export function ToggleCounters({ variant = "ghost" }: { variant?: ToggleVariant }) {
  return <div className="toggle-demo__counter-rows">{([["right", "left"], ["bottom", "top"]] as ToggleCounterPosition[][]).map((positions, index) => <div key={index} className="toggle-demo__sizes">{positions.map(position => <CounterToggle key={position} position={position} variant={variant} />)}</div>)}</div>;
}
export function ToggleDisabled() { return <div className="toggle-demo__sizes"><Toggle disabled aria-label="Like" pressedAppearance="icon" icon={<ThumbsUp />} pressedIcon={<ThumbsUp fill="currentColor" />} /><Toggle disabled defaultPressed aria-label="Dislike" pressedAppearance="icon" icon={<ThumbsDown />} pressedIcon={<ThumbsDown fill="currentColor" />} /></div>; }
export default function Demo({ example = "preview" }: { example?: "preview" | "icon" | "text" | "icon-text" | "outline" | "sizes" | "sizes-outline" | "disabled" | "counters" | "counters-outline" }) {
  if (example === "icon") return <ToggleIcon />;
  if (example === "text" || example === "icon-text") return <ToggleText />;
  if (example === "outline") return <ToggleOutline />;
  if (example === "sizes") return <ToggleSizes />;
  if (example === "sizes-outline") return <ToggleSizes variant="outline" />;
  if (example === "disabled") return <ToggleDisabled />;
  if (example === "counters") return <ToggleCounters />;
  if (example === "counters-outline") return <ToggleCounters variant="outline" />;
  return <TogglePreview />;
}
