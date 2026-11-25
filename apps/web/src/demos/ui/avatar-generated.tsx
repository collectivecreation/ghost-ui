import { Avatar } from "@/components/ui/avatar";
import { DICE_SHOWCASE, diceAvatarUrl } from "@/components/ui/avatar-starters";
import "./avatar-demo.css";

export default function GeneratedDemo() {
  return (
    <div className="ui-avatar-demo-grid" aria-label="Nine DiceBear avatar styles">
      {DICE_SHOWCASE.map((style) => (
        <div className="ui-avatar-demo-item" key={style}>
          <Avatar.Root role="img" aria-label={style + " avatar by DiceBear"}>
            <Avatar.Image src={diceAvatarUrl(style, "ghost", { size: 84 })} alt="" />
            <Avatar.Fallback />
          </Avatar.Root>
          <span>{style.split("-").map((word) => word[0].toUpperCase() + word.slice(1)).join(" ")}</span>
        </div>
      ))}
    </div>
  );
}
