import { ArrowRightIcon, PlusIcon } from "lucide-react";
import { Button, IconButton } from "@/components/ui/button";

export default function ButtonIcon() {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
      <Button variant="subtle" leadingIcon={<PlusIcon size={16} />}>Add member</Button>
      <Button variant="subtle" trailingIcon={<ArrowRightIcon size={16} />}>Continue</Button>
      <IconButton variant="ghost" aria-label="Add member" icon={<PlusIcon size={16} />} />
    </div>
  );
}
