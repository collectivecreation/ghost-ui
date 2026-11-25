import { PlusIcon } from "lucide-react";
import { Button, IconButton, type ButtonProps } from "@/components/ui/button";

export default function ButtonSizes({ size }: { size?: ButtonProps["size"] }) {
  return (
    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
      {(!size || size === "xs") && <Button variant="subtle" size="xs">Extra small</Button>}
      {(!size || size === "sm") && <Button variant="subtle" size="sm">Small</Button>}
      {(!size || size === "base") && <Button variant="subtle" size="base">Base</Button>}
      {(!size || size === "lg") && <Button variant="subtle" size="lg">Large</Button>}
      {(!size || size === "touch") && <Button variant="subtle" size="touch">Touch</Button>}
      {(!size || size === "xs") && <IconButton variant="subtle" size="icon-xs" aria-label="Add item, extra small" icon={<PlusIcon size={14} />} />}
      {(!size || size === "sm") && <IconButton variant="subtle" size="icon-sm" aria-label="Add item, small" icon={<PlusIcon size={14} />} />}
      {(!size || size === "base") && <IconButton variant="subtle" size="icon" aria-label="Add item" icon={<PlusIcon size={16} />} />}
      {(!size || size === "lg") && <IconButton variant="subtle" size="icon-lg" aria-label="Add item, large" icon={<PlusIcon size={18} />} />}
      {!size && <IconButton variant="outline" shape="square" aria-label="Add item, square" icon={<PlusIcon size={16} />} />}
      {!size && <IconButton variant="outline" shape="circle" aria-label="Add item, circle" icon={<PlusIcon size={16} />} />}
    </div>
  );
}
