import { useState } from "react";
import { Switch } from "@/components/ui/switch";

export default function Demo() {
  const [webSearch, setWebSearch] = useState(true);
  return <Switch.Row>
    <Switch.Root checked={webSearch} data-variant="solid" onCheckedChange={setWebSearch}><Switch.Thumb /></Switch.Root>
    Web search
  </Switch.Row>;
}
