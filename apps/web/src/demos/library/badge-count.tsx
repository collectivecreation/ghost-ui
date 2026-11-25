import { Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";
export default function BadgeIconDemo() { return <div className="ui-row"><Badge icon={<Check />}>Saved</Badge><Badge icon={<Check />} size="sm">Synced</Badge></div>; }
