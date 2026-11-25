import { Badge } from "@/components/ui/badge";

export default function BadgeTonesDemo() {
  return <div className="ui-row"><Badge>Neutral</Badge><Badge tone="success">Success</Badge><Badge tone="warning">Warning</Badge><Badge tone="error">Error</Badge><Badge tone="info">Info</Badge></div>;
}
