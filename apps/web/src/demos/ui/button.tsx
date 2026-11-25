import { Fragment } from "react";
import { PlusIcon } from "lucide-react";

import { Button, IconButton } from "@/components/ui/button";

export default function Demo() {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "112px 32px", alignItems: "center", gap: 12 }}>
      {(["solid", "subtle", "ghost", "outline"] as const).map(variant => (
        <Fragment key={variant}>
          <Button variant={variant}>{variant[0].toUpperCase() + variant.slice(1)}</Button>
          <IconButton variant={variant} aria-label={`${variant}: add member`} icon={<PlusIcon />} />
        </Fragment>
      ))}
    </div>
  );
}
