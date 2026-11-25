import { Badge } from "@/components/ui/badge";

export default function BadgeOutlineDemo() {
  return <div className="ui-row"><Badge variant="outline">Archived</Badge><Badge variant="outline" tone="success">Ready</Badge><Badge variant="outline" tone="warning">Pending</Badge><Badge variant="outline" tone="error">Failed</Badge><Badge variant="outline" tone="info">Info</Badge></div>;
}
