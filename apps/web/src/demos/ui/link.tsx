import "../navigation-feedback-examples.css";
import { ArrowUpRight, FileText, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ContextMenu } from "@/components/ui/context-menu";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { Link } from "@/components/ui/link";

const brief = "/components/preview-card#research-brief";
const guide = "https://base-ui.com/react/overview/quick-start";

function References({ compact = true }: { compact?: boolean }) {
  const variant = compact ? "subtle" : "default";
  return <p className="navigation-feedback-prose">
    Ask <Link href="mailto:jules@example.com" variant={variant} tone="mention" icon={false} underline="hover">@Jules</Link> to review{" "}
    <Link href="#topic-links" variant={variant} tone="topic" icon={false} underline="hover">#research</Link> using{" "}
    <Link href="#skill-links" variant={variant} tone="skill" icon={false} underline="hover">$coresearch</Link>.
  </p>;
}
export default function LinkDemo() {
  return <div style={{ display: "grid", gap: "var(--space-4)" }}>
    <p className="navigation-feedback-prose">The summary draws on the <Link href={brief}>research brief</Link> and the <Link href={guide}>Base UI guide</Link>.</p>
    <References />
  </div>;
}
export function Thumbnail() { return <p className="navigation-feedback-prose">Read the <Link href={brief}>research brief</Link></p>; }
export function InternalLinkDemo() { return <p className="navigation-feedback-prose">Open the <Link href={brief}>research brief</Link></p>; }
export function HeadingLinkDemo() { return <p className="navigation-feedback-prose">Jump to the <Link href="#api">API reference</Link></p>; }
export function ExternalLinkDemo() { return <p className="navigation-feedback-prose">Read the <Link href={guide}>Base UI guide</Link></p>; }
export function NewTabLinkDemo() { return <p className="navigation-feedback-prose">Read the <Link href={guide} target="_blank" rel="noreferrer">Base UI guide<span className="sr-only"> (opens in a new tab)</span></Link></p>; }
export function EmailLinkDemo() { return <p className="navigation-feedback-prose">Contact <Link href="mailto:jules@example.com">Jules by email</Link></p>; }
export function SmsLinkDemo() { return <p className="navigation-feedback-prose">Send a <Link href="sms:+15555550100">text message</Link></p>; }
export function PhoneLinkDemo() { return <p className="navigation-feedback-prose">Call <Link href="tel:+15555550100">Jules</Link></p>; }
export function MentionLinkDemo() { return <p className="navigation-feedback-prose">Ask <Link href="mailto:jules@example.com" tone="mention" icon={false} underline="hover">@Jules</Link> to review the findings.</p>; }
export function TopicLinkDemo() { return <p className="navigation-feedback-prose">Follow <Link href="#topic-links" tone="topic" icon={false} underline="hover">#research</Link> for source updates.</p>; }
export function SkillLinkDemo() { return <p className="navigation-feedback-prose">Run <Link href="#skill-links" tone="skill" icon={false} underline="hover">$coresearch</Link> before writing the specification.</p>; }
export function CompactReferenceLinkDemo() { return <References />; }
export function TextReferenceLinkDemo() { return <References compact={false} />; }
export function AlwaysLinkDemo() { return <p className="navigation-feedback-prose">Read the <Link href={brief} underline="always" icon={false}>research brief</Link></p>; }
export function HoverLinkDemo() { return <p className="navigation-feedback-prose">Open the <Link href={brief} underline="hover" icon={false}>research brief</Link></p>; }
export function PlainLinkDemo() { return <p className="navigation-feedback-prose">See the <Link href={brief} underline="none" icon={false}>research brief</Link> for context.</p>; }
export function UnavailableLinkDemo() { return <p className="navigation-feedback-prose">The <Link href={brief} disabled>research brief</Link> is unavailable.</p>; }
export function KindOverrideLinkDemo() { return <p className="navigation-feedback-prose">Open the <Link href={brief} kind="internal">research brief</Link></p>; }
export function CustomIconLinkDemo() { return <p className="navigation-feedback-prose">Read the <Link href={brief} icon={<FileText />}>research brief</Link></p>; }
export function LongLinkDemo() { return <p className="navigation-feedback-prose">Read the <Link href="/docs/installation">workspace integration and deployment guide</Link> before you publish.</p>; }
export function RenderLinkDemo() { return <p className="navigation-feedback-prose">Read the <Link href={brief} render={(props) => <a {...props} data-research-source="brief" />}>research brief</Link></p>; }
export function HoverStateLinkDemo() { return <InternalLinkDemo />; }
export function FocusStateLinkDemo() { return <InternalLinkDemo />; }

const destinations = [
  { label: "Research brief", href: brief, Icon: FileText },
  { label: "Base UI guide", href: guide, Icon: ArrowUpRight },
  { label: "Email Jules", href: "mailto:jules@example.com", Icon: Mail },
];
function MenuLinks({ trailing = false, context = false }: { trailing?: boolean; context?: boolean }) {
  const Item = context ? ContextMenu.LinkItem : DropdownMenu.LinkItem;
  return destinations.map(({ label, href, Icon }) => <Item href="#" key={href} onClick={event => event.preventDefault()} onAuxClick={event => event.preventDefault()} closeOnClick>
    {!trailing && <Icon aria-hidden="true" />}
    <span>{label}</span>
    {trailing && <Icon data-menu-trailing aria-hidden="true" />}
  </Item>);
}
function DropdownLinks({ trailing = false }: { trailing?: boolean }) {
  return <DropdownMenu.Root>
    <DropdownMenu.Trigger render={<Button variant="outline" />}>Sources</DropdownMenu.Trigger>
    <DropdownMenu.Portal><DropdownMenu.Positioner><DropdownMenu.Popup>
      <MenuLinks trailing={trailing} />
    </DropdownMenu.Popup></DropdownMenu.Positioner></DropdownMenu.Portal>
  </DropdownMenu.Root>;
}
function ContextLinks({ trailing = false }: { trailing?: boolean }) {
  return <ContextMenu.Root>
    <ContextMenu.Trigger>research-brief.md</ContextMenu.Trigger>
    <ContextMenu.Portal><ContextMenu.Positioner><ContextMenu.Popup>
      <MenuLinks context trailing={trailing} />
    </ContextMenu.Popup></ContextMenu.Positioner></ContextMenu.Portal>
  </ContextMenu.Root>;
}
export function DropdownLeadingLinkDemo() { return <DropdownLinks />; }
export function DropdownTrailingLinkDemo() { return <DropdownLinks trailing />; }
export function ContextLeadingLinkDemo() { return <ContextLinks />; }
export function ContextTrailingLinkDemo() { return <ContextLinks trailing />; }

export function IconPlacementLinkDemo() { return <p className="navigation-feedback-prose">Open the <Link href={brief}>research brief</Link> or read the <Link href={guide} iconPlacement="top">Base UI guide</Link>.</p>; }
