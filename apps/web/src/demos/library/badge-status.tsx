import { Badge } from "@/components/ui/badge";
export default function BadgeDotDemo() { return <div className="ui-row"><Badge tone="success" dot>Ready</Badge><Badge tone="warning" dot>Pending</Badge><Badge tone="error" dot size="sm">Failed</Badge><Badge tone="info" dot size="sm">Info</Badge></div>; }
