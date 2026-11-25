import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Banner, type BannerProps } from "@/components/ui/banner";
import { Skeleton } from "@/components/ui/skeleton";

type ActionNoticeProps = Pick<BannerProps, "tone" | "iconPosition" | "actionPosition" | "icon" | "width"> & {
  dismissible?: boolean;
  multiple?: boolean;
  buttonVariant?: "solid" | "ghost";
};

function ActionNotice({ tone = "neutral", dismissible = false, multiple = false, buttonVariant = "solid", ...layout }: ActionNoticeProps) {
  const [visible, setVisible] = useState(true);
  const [reviewed, setReviewed] = useState(false);
  if (!visible) return <p role="status">Notice dismissed.</p>;
  const title = tone === "danger" ? "Source sync failed" : tone === "success" ? "Sources connected" : tone === "primary" ? "Workspace update" : tone === "warning" ? "3 sources need attention" : "Knowledge is ready";
  const action = tone === "danger" ? "Retry" : tone === "success" ? "View sources" : tone === "primary" ? "View update" : tone === "warning" ? "Review sources" : "View sources";
  return (
    <Banner
      {...layout}
      tone={tone}
      title={reviewed ? "Sources reviewed" : title}
      onDismiss={dismissible ? () => setVisible(false) : undefined}
      actions={<>
        <Button variant={buttonVariant} size="sm" disabled={reviewed} onClick={() => setReviewed(true)}>{reviewed ? "Reviewed" : action}</Button>
        {multiple && <Button variant="ghost" size="sm" onClick={() => setVisible(false)}>Later</Button>}
      </>}
    >
      {reviewed ? "The source review is complete." : tone === "danger" ? "Check the source connection and retry." : tone === "success" ? "Your assistant can reference the project knowledge." : tone === "primary" ? "Shared knowledge is available to your team." : tone === "warning" ? "Reconnect the sources to include the latest changes." : "24 sources are ready for your next conversation."}
    </Banner>
  );
}

function Notice({ dismissible = false, actionPosition }: { dismissible?: boolean; actionPosition?: BannerProps["actionPosition"] }) {
  const [visible, setVisible] = useState(true);
  return visible ? (
    <Banner title="Knowledge is up to date" actionPosition={actionPosition} onDismiss={dismissible ? () => setVisible(false) : undefined}>
      24 sources are ready for your next conversation.
    </Banner>
  ) : <p role="status">Notice dismissed.</p>;
}

export default function BannerDemo() { return <div className="web-demo" style={{ alignItems: "center" }} data-preview-wide><Notice dismissible /></div>; }
export function Thumbnail() { return <div className="web-demo" style={{ alignItems: "center" }} data-preview-wide><Banner title="Knowledge is up to date">Your sources are ready.</Banner></div>; }
export function NeutralBannerDemo() { return <div className="web-demo" style={{ alignItems: "center" }} data-preview-wide><Notice /></div>; }
export function PrimaryBannerDemo() { return <div className="web-demo" style={{ alignItems: "center" }} data-preview-wide><ActionNotice tone="primary" /></div>; }
export function SuccessBannerDemo() { return <div className="web-demo" style={{ alignItems: "center" }} data-preview-wide><ActionNotice tone="success" /></div>; }
export function WarningBannerDemo() { return <div className="web-demo" style={{ alignItems: "center" }} data-preview-wide><ActionNotice tone="warning" /></div>; }
export function DangerBannerDemo() { return <div className="web-demo" style={{ alignItems: "center" }} data-preview-wide><ActionNotice tone="danger" /></div>; }
export function WithActionBannerDemo() { return <div className="web-demo" style={{ alignItems: "center" }} data-preview-wide><ActionNotice /></div>; }
export function GhostActionBannerDemo() { return <div className="web-demo" style={{ alignItems: "center" }} data-preview-wide><ActionNotice tone="warning" buttonVariant="ghost" /></div>; }
export function TopIconBannerDemo() { return <div className="web-demo" style={{ alignItems: "center" }} data-preview-wide><ActionNotice tone="primary" iconPosition="top" dismissible /></div>; }
export function BottomActionBannerDemo() { return <div className="web-demo" style={{ alignItems: "center" }} data-preview-wide><ActionNotice tone="warning" actionPosition="bottom" dismissible /></div>; }
export function TopBottomBannerDemo() { return <div className="web-demo" style={{ alignItems: "center" }} data-preview-wide><ActionNotice tone="danger" iconPosition="top" actionPosition="bottom" buttonVariant="ghost" dismissible /></div>; }
export function MultipleActionsBannerDemo() { return <div className="web-demo" style={{ alignItems: "center" }} data-preview-wide><ActionNotice actionPosition="bottom" multiple dismissible /></div>; }
export function WithoutIconBannerDemo() { return <div className="web-demo" style={{ alignItems: "center" }} data-preview-wide><ActionNotice tone="success" icon={null} actionPosition="bottom" dismissible /></div>; }
export function DismissibleBannerDemo() { return <div className="web-demo" style={{ alignItems: "center" }} data-preview-wide><Notice dismissible /></div>; }
export function CloseOnlyBannerDemo() { return <div className="web-demo" style={{ alignItems: "center" }} data-preview-wide><Notice dismissible actionPosition="bottom" /></div>; }
export function DismissedBannerDemo() { return <div className="web-demo" style={{ alignItems: "center" }} data-preview-wide><p role="status">Notice dismissed.</p></div>; }
export function DescriptionOnlyBannerDemo() { return <div className="web-demo" style={{ alignItems: "center" }} data-preview-wide><Banner>Your sources are ready for the next conversation.</Banner></div>; }
export function LongBannerDemo() {
  const [visible, setVisible] = useState(true);
  return <div className="web-demo" style={{ alignItems: "center" }} data-preview-wide>{visible ? (
    <Banner tone="primary" title="Workspace update" actionPosition="bottom" onDismiss={() => setVisible(false)} actions={<Button variant="solid" size="sm" onClick={() => setVisible(false)}>Review project sources</Button>}>
      Your research assistant can now use the interview notes and source summaries that your team added to the project this week.
    </Banner>
  ) : <p role="status">Notice dismissed.</p>}</div>;
}

export function TextOnlyBannerDemo() { return <div className="web-demo" style={{ alignItems: "center" }} data-preview-wide><Banner icon={null} title="Knowledge is up to date">24 sources are ready for your next conversation.</Banner></div>; }

export function ContentWidthBannerDemo() { return <div className="web-demo" style={{ alignItems: "center" }} data-preview-wide><Banner title="Sources connected">Your assistant can use the project knowledge.</Banner></div>; }
export function FillWidthBannerDemo() { return <div className="web-demo" style={{ alignItems: "center" }} data-preview-wide><Banner width="fill" title="Sources connected">Your assistant can use the project knowledge.</Banner></div>; }

export function AnnouncementBannerDemo() {
  const [headerVisible, setHeaderVisible] = useState(true);
  const [footerVisible, setFooterVisible] = useState(true);
  return (
    <div className="web-demo" style={{ alignItems: "center" }} data-preview-wide>
      <div style={{ position: "relative", isolation: "isolate", height: "calc(8 * var(--space-10))", width: "100%", overflowY: "auto", background: "var(--background)" }} role="region" aria-label="Page with header and footer announcements" tabIndex={0}>
        {headerVisible && (
          <Banner placement="top" tone="primary" title="Header announcement" onDismiss={() => setHeaderVisible(false)} dismissLabel="Dismiss header announcement">
            This banner stays at the top of the page.
          </Banner>
        )}
        <div style={{ display: "grid", alignContent: "start", minHeight: "calc(10 * var(--space-10))", gap: "var(--space-8)", padding: "var(--space-8)" }}>
          <Skeleton animation="none" style={{ width: "40%" }} />
          <div style={{ display: "grid", gap: "var(--space-4)" }}>
            <Skeleton animation="none" />
            <Skeleton animation="none" style={{ width: "94%" }} />
            <Skeleton animation="none" style={{ width: "76%" }} />
          </div>
          <div style={{ display: "grid", gap: "var(--space-4)" }}>
            <Skeleton animation="none" />
            <Skeleton animation="none" style={{ width: "90%" }} />
            <Skeleton animation="none" style={{ width: "64%" }} />
          </div>
        </div>
        {footerVisible && (
          <Banner placement="bottom" tone="primary" title="Footer announcement" onDismiss={() => setFooterVisible(false)} dismissLabel="Dismiss footer announcement">
            This banner stays at the bottom of the page.
          </Banner>
        )}
      </div>
    </div>
  );
}
