import "../four-preview-card-examples.css";
import * as React from "react";
import { PreviewCard } from "@/components/ui/preview-card";
import { Link } from "@/components/ui/link";
import { Avatar } from "@/components/ui/avatar";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import { Tabs } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";

type Source = { title: string; description: string; href: string; domain: string };
type Side = "top" | "right" | "bottom" | "left";
const interview: Source = {
  title: "User Interviews 101",
  description: "Plan interviews, ask useful questions, and follow up on what you learn.",
  href: "https://www.nngroup.com/articles/user-interviews/",
  domain: "nngroup.com",
};
const usability: Source = {
  title: "Usability Testing 101",
  description: "Observe people as they use a design to complete realistic tasks.",
  href: "https://www.nngroup.com/articles/usability-testing-101/",
  domain: "nngroup.com",
};
const artwork: Source = {
  title: "Spring Flowers",
  description: "Claude Monet · 1864",
  href: "https://www.clevelandart.org/art/1953.155",
  domain: "Cleveland Museum of Art · CC0",
};

function SourceContent({ source = interview, compact = false }: { source?: Source; compact?: boolean }) {
  return <div className="four-preview-card-content"><span>{source.title}</span><span className="ui-hint">{source.domain}</span>{!compact && <p>{source.description}</p>}</div>;
}

function PersonContent() {
  return <div className="four-preview-card-person"><Avatar name="Nielsen Norman Group" kind="human" aria-hidden="true" /><div className="four-preview-card-content"><span>Nielsen Norman Group</span><span className="ui-hint">UX research and consulting</span></div></div>;
}

function MediaContent() {
  return <div className="four-preview-card-content"><AspectRatio ratio={16 / 9}><img className="four-preview-card-image" src="/images/carousel/spring-flowers.jpg" alt="Spring Flowers by Claude Monet" /></AspectRatio><SourceContent source={artwork} /></div>;
}

function InlinePreview({ side = "bottom", align = "start", compact = false, body, href, trigger = "text", renderTrigger }: {
  side?: Side; align?: "start" | "center" | "end"; compact?: boolean;
  body?: React.ReactNode; href?: string; trigger?: "text" | "mention" | "image";
  renderTrigger?: React.ComponentProps<typeof PreviewCard.Trigger>["render"];
}) {
  return <PreviewCard.Root><p className="four-preview-card-prose">
    {trigger === "image" ? "Use " : trigger === "mention" ? "Read " : "Review the "}
    <PreviewCard.Trigger href={href ?? interview.href} delay={250} closeDelay={200}
      className={trigger === "image" ? "four-preview-card-image-trigger" : undefined}
      aria-label={trigger === "image" ? "View Spring Flowers artwork" : undefined}
      render={renderTrigger}>
      {trigger === "image" ? <img src="/images/carousel/spring-flowers.jpg" alt="Spring Flowers" /> : trigger === "mention" ? "@NNgroup" : "interview guide"}
    </PreviewCard.Trigger>
    {trigger === "image" ? " for the mood board." : trigger === "mention" ? " before you plan the research session." : " before the next research session."}
  </p><PreviewCard.Portal><PreviewCard.Positioner side={side} align={align} sideOffset={8} collisionPadding={12}><PreviewCard.Popup className={compact ? "four-preview-card-popup four-preview-card-popup--compact" : "four-preview-card-popup"}><PreviewCard.Arrow />{body ?? <SourceContent compact={compact} />}</PreviewCard.Popup></PreviewCard.Positioner></PreviewCard.Portal></PreviewCard.Root>;
}

// Drop the trigger classes so the mention tone wins at equal specificity.
function renderMention({ className: _triggerClasses, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <Link {...props} variant="subtle" tone="mention" icon={false} underline="hover" />;
}

function Configuration({ label, values, children }: { label: string; values: readonly string[]; children: (value: string) => React.ReactNode }) {
  const [value, setValue] = React.useState(values[0]);
  return <Tabs.Root className="four-preview-card-config" value={value} onValueChange={(next) => setValue(String(next))} size="sm" variant="line" width="full"><Tabs.List aria-label={label}>{values.map((option) => <Tabs.Tab key={option} value={option}>{option}</Tabs.Tab>)}</Tabs.List><Tabs.Panel value={value} key={value}><div className="four-preview-card-stage">{children(value)}</div></Tabs.Panel></Tabs.Root>;
}

export default function PreviewCardDemo() {
  return <div className="four-preview-card-preview"><InlinePreview /></div>;
}
export function Thumbnail() {
  return <div className="four-preview-card-thumbnail"><InlinePreview compact side="top" align="center" /></div>;
}
export function TriggerExample() {
  return <Configuration label="Trigger composition" values={["Text link", "Mention", "Image link"]}>{(value) => value === "Image link"
    ? <InlinePreview trigger="image" href={artwork.href} body={<MediaContent />} />
    : value === "Mention" ? <InlinePreview trigger="mention" renderTrigger={renderMention} href="https://www.nngroup.com/" body={<PersonContent />} /> : <InlinePreview />}</Configuration>;
}
export function ContentExample() {
  return <Configuration label="Preview content" values={["Text", "Image and text", "Avatar and text"]}>{(value) => value === "Image and text"
    ? <InlinePreview href={artwork.href} body={<MediaContent />} />
    : value === "Avatar and text" ? <InlinePreview body={<div className="four-preview-card-person"><Avatar name="Nielsen Norman Group" kind="human" aria-hidden="true" /><SourceContent /></div>} /> : <InlinePreview />}</Configuration>;
}
export function PlacementExample() {
  return <Configuration label="Preferred side" values={["Top", "Right", "Bottom", "Left"]}>{(value) => <InlinePreview side={value.toLowerCase() as Side} align="center" />}</Configuration>;
}
export function ArrowPreview() {
  return <div className="four-preview-card-preview"><InlinePreview renderTrigger={(props) => <Link {...props} underline="always" icon={undefined} />} /></div>;
}
export function MultipleSourcesPreview() {
  const handle = React.useMemo(() => PreviewCard.createHandle<Source>(), []);
  return <div className="four-preview-card-preview"><p className="four-preview-card-prose">Combine <PreviewCard.Trigger handle={handle} payload={interview} href={interview.href}>interviews</PreviewCard.Trigger> with <PreviewCard.Trigger handle={handle} payload={usability} href={usability.href}>usability tests</PreviewCard.Trigger> to study the problem and the design.</p><PreviewCard.Root handle={handle}>{({ payload }) => <PreviewCard.Portal><PreviewCard.Positioner side="bottom" align="start" sideOffset={8} collisionPadding={12}><PreviewCard.Popup className="four-preview-card-popup"><PreviewCard.Arrow />{payload && <SourceContent source={payload} />}</PreviewCard.Popup></PreviewCard.Positioner></PreviewCard.Portal>}</PreviewCard.Root></div>;
}
export function ControlledOpenPreview() {
  const [open, setOpen] = React.useState(false);
  const triggerId = React.useId();
  const controlRef = React.useRef<HTMLLabelElement>(null);
  return <div className="four-preview-card-controlled"><label ref={controlRef} className="four-preview-card-switch"><Switch.Root checked={open} onCheckedChange={setOpen}><Switch.Thumb /></Switch.Root><span>Open preview</span></label><PreviewCard.Root open={open} onOpenChange={(next, details) => {
    // Let the switch own its click; an outside-press close must not toggle it twice.
    if (details.reason === "outside-press" && details.event.target instanceof Node && controlRef.current?.contains(details.event.target)) {
      details.cancel();
      return;
    }
    setOpen(next);
  }} triggerId={triggerId}><p className="four-preview-card-prose">Review the <PreviewCard.Trigger id={triggerId} href={interview.href}>interview guide</PreviewCard.Trigger> before the next research session.</p><PreviewCard.Portal><PreviewCard.Positioner side="bottom" align="start" sideOffset={8} collisionPadding={12}><PreviewCard.Popup className="four-preview-card-popup"><PreviewCard.Arrow /><SourceContent /></PreviewCard.Popup></PreviewCard.Positioner></PreviewCard.Portal></PreviewCard.Root></div>;
}
function FeedbackContent({ state }: { state: string }) {
  return <div className="four-preview-card-content" role={state === "Loading" ? "status" : undefined} aria-label={state === "Loading" ? "Loading preview" : undefined}>{state === "Loading" ? <><Skeleton style={{ width: "85%", height: 12 }} /><Skeleton style={{ width: "60%", height: 12 }} /></> : state === "Unavailable" ? <><span>Preview unavailable</span><span className="ui-hint">The link is still available.</span></> : <><span>A practical guide to planning and conducting interviews with people who use your product</span><span className="ui-hint">nngroup.com</span></>}</div>;
}
export function ContentStatesExample() {
  return <Configuration label="Content state" values={["Loading", "Unavailable", "Long title"]}>{(state) => <PreviewCard.Root><p className="four-preview-card-prose">Review the <PreviewCard.Trigger href={interview.href}>interview guide</PreviewCard.Trigger> before the next research session.</p><PreviewCard.Portal><PreviewCard.Positioner side="bottom" align="start" sideOffset={8} collisionPadding={12}><PreviewCard.Popup className="four-preview-card-popup"><PreviewCard.Arrow /><FeedbackContent state={state} /></PreviewCard.Popup></PreviewCard.Positioner></PreviewCard.Portal></PreviewCard.Root>}</Configuration>;
}

// Retain old fixture exports. Documentation uses the independent configuration examples above.
export function DocumentSourcePreview() { return <PreviewCardDemo />; }
export function PersonPreview() { return <div className="four-preview-card-preview"><InlinePreview trigger="mention" renderTrigger={renderMention} href="https://www.nngroup.com/" body={<PersonContent />} /></div>; }
export function AssetPreview() { return <div className="four-preview-card-preview"><InlinePreview trigger="image" href={artwork.href} body={<MediaContent />} /></div>; }
export function TopPlacementPreview() { return <div className="four-preview-card-preview"><InlinePreview side="top" /></div>; }
export function SidePlacementPreview() { return <div className="four-preview-card-preview"><InlinePreview side="right" /></div>; }
export function RightEdgePreview() { return <PlacementExample />; }
export function ClosedPreview() { return <PreviewCardDemo />; }
export function OpenPreview() { return <ControlledOpenPreview />; }
export function DetachedTriggerPreview() { return <MultipleSourcesPreview />; }
export function LongContentPreview() { return <ContentStatesExample />; }
export function LoadingSourcePreview() { return <ContentStatesExample />; }
export function RestrictedSourcePreview() { return <ContentStatesExample />; }
export function MissingMetadataPreview() { return <ContentStatesExample />; }
export function ImageFailurePreview() { return <ContentStatesExample />; }
export function IssuePlanPreview() { return <ContentExample />; }
export function PullRequestActivityPreview() { return <ContentExample />; }
export function DatasetCellPreview() { return <ContentExample />; }
export function MeetingPreview() { return <TriggerExample />; }
export function ApiReferencePreview() { return <ArrowPreview />; }
