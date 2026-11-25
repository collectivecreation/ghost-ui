import { ArrowRight, Check, FileText, PanelsTopLeft, ShieldCheck } from "lucide-react";
import { Astroid } from "@/components/ui/internal/astroid";
import { Badge, BadgeGroup } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CitationList, CitationProvider, type SourceRecord } from "@/components/ui/citation";
import { Popover } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import "./badge-examples.css";

const labels = ["Product", "Research", "Q4 launch", "Customer voice", "Pricing", "Roadmap"];
const overflowLabels = [...labels, "Activation", "Retention", "Onboarding", "Support", "Accessibility", "Research synthesis"];
const sources: SourceRecord[] = [
  { id: "interviews", type: "url", title: "Low Tide at Pourville", domain: "airtable.com", snippet: "Customers most often mention the time it takes to reach their first useful result." },
  { id: "notes", type: "url", title: "Usability testing notes", snippet: "Keep the first useful result close to the first step." },
  { id: "review", type: "document", title: "Onboarding review.pdf", document: { name: "Onboarding review.pdf", page: 4 }, snippet: "The review compares the first session across five onboarding flows." },
  { id: "summary", type: "document", title: "Research summary", connectorName: "Notion", snippet: "Prioritize the issues that appear across interviews and testing." },
];

export function SourceFooter() {
  return <CitationProvider sources={sources} citationOrder={sources.map(source => source.id)}>
    <CitationList title="Sources" leading={<BadgeGroup aria-hidden="true">
      <Badge kind="object"><img src="/examples/item/low-tide.jpg" alt="" /></Badge>
      <Badge kind="object"><PanelsTopLeft /></Badge>
      <Badge kind="object"><FileText /></Badge>
      <Badge kind="object">R</Badge>
    </BadgeGroup>} />
  </CitationProvider>;
}

export default function BadgeDemo() {
  return <div className="badge-preview">
    <div className="badge-labels"><Badge size="lg">Product research</Badge><Badge size="lg" tone="success">Published</Badge></div>
    <Card.Root variant="outline" className="badge-content"><Badge size="lg" leading={<Astroid />}>AI-generated content</Badge><div className="badge-placeholder-copy"><Skeleton animation="none" /><Skeleton animation="none" style={{ width: "82%" }} /></div></Card.Root>
  </div>;
}

export function Thumbnail() {
  return <div className="badge-thumbnail"><div className="badge-labels"><Badge>Product research</Badge><Badge tone="success">Published</Badge></div><Badge size="lg" leading={<Astroid />}>AI-generated content</Badge></div>;
}

export function BasicExample() { return <Badge>Draft</Badge>; }
export function LeadingExample() { return <div className="badge-example-row"><Badge leading={<Check />}>Saved</Badge><Badge tone="success" dot>Ready</Badge></div>; }
export function TrailingExample() { return <Badge trailing={<Check />}>Synced</Badge>; }
export function BothExample() { return <Badge leading={<ShieldCheck />} trailing={<Check />}>Verified source</Badge>; }
export function SubtleExample() { return <Badge variant="subtle">Research</Badge>; }
export function GhostExample() { return <AnnouncementBadge variant="ghost" />; }
export function GroupExample() { return <BadgeGroup>{labels.map(label => <Badge key={label}>{label}</Badge>)}</BadgeGroup>; }
export function WidthAwareGroupExample() { return <div className="badge-group-examples">{[480, 260, 112, 48].map(width => <div key={width} style={{ width, maxWidth: "100%" }}><BadgeGroup overflow>{labels.map(label => <Badge key={label}>{label}</Badge>)}</BadgeGroup></div>)}</div>; }
export function WrappingOverflowExample() { return <div className="badge-narrow"><BadgeGroup overflow maxRows={2}>{overflowLabels.map(label => <Badge key={label}>{label}</Badge>)}</BadgeGroup></div>; }
export function StackedOverflowExample() { return <div className="badge-narrow"><BadgeGroup overflow overflowLayout="stack" maxRows={3}>{overflowLabels.map(label => <Badge key={label}>{label}</Badge>)}</BadgeGroup></div>; }

function AnnouncementBadge({ variant = "subtle" }: { variant?: "subtle" | "outline" | "ghost" }) {
  return <Popover.Root><Popover.Trigger render={<Badge layered variant={variant} leading={<Badge>New</Badge>} trailing={<ArrowRight />} render={<Button variant="ghost" size="xs" />} />}>Search your workspace</Popover.Trigger><Popover.Portal><Popover.Positioner><Popover.Popup><Popover.Arrow /><Popover.Header><Popover.Title>Workspace search</Popover.Title></Popover.Header><Popover.Core>Find answers across your connected documents and notes.</Popover.Core></Popover.Popup></Popover.Positioner></Popover.Portal></Popover.Root>;
}

export function LayerExample() {
  return <div className="badge-example-row"><AnnouncementBadge /><AnnouncementBadge variant="outline" /><AnnouncementBadge variant="ghost" /><Badge layered trailing={<Badge kind="counter">12</Badge>}>Research sources</Badge><div className="badge-narrow"><Badge layered leading={<Badge>New</Badge>} trailing={<ArrowRight />}>Search your workspace</Badge></div></div>;
}
export function SourceFooterExample() { return <div className="badge-response"><div className="badge-placeholder-copy" aria-hidden="true"><Skeleton animation="none" /><Skeleton animation="none" style={{ width: "82%" }} /></div><SourceFooter /></div>; }
export function ObjectExample() { return <div className="badge-example-row"><Badge kind="object" label="Workspace only"><ShieldCheck /></Badge><Badge kind="object" label="Research summary">R</Badge><Badge kind="object" label="Low Tide at Pourville"><img src="/examples/item/low-tide.jpg" alt="" /></Badge></div>; }
export function CounterExample() { return <div className="badge-example-row"><Badge kind="counter" label="No unread messages">0</Badge><Badge kind="counter" label="4 sources">4</Badge><Badge kind="counter" label="12 sources">12</Badge><Badge kind="counter" label="More than 99 unread messages">99+</Badge></div>; }

export function AnnotationExample() { return <div className="badge-example-row"><Badge kind="annotation" label="Annotation 1">1</Badge><Badge kind="annotation" render={<Button variant="ghost" size="xs" />} aria-label="Inspect annotation 2">2</Badge></div>; }
