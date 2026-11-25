import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Ban, Check, ChevronDown, ChevronRight, CircleAlert, Clock3, FileText, GitCommitHorizontal, Globe, Link2, Package, Search, X } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button, IconButton } from "@/components/ui/button";
import { Collapsible } from "@/components/ui/collapsible";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Timeline, TimelineContent, TimelineIndicator, TimelineItem, TimelineTime } from "@/components/ui/timeline";
import "./timeline.css";

const documents = [
  { name: "Search audit.pdf", summary: "Source inspection", heading: "Finding", text: "People check the source title before they use an answer. Keep the matching excerpt close to the citation." },
  { name: "Support themes.csv", summary: "Search support themes", heading: "Finding", text: "Missing sources and stale results need separate messages. Keep the original query available when a search fails." },
  { name: "Interview notes.md", summary: "Product research notes", heading: "Finding", text: "Participants compared the answer with the original document. A clear source label helped them choose what to open." },
];
const brief = { name: "Search quality brief.md", summary: "First draft · 6 Nov 2026", heading: "Recommendation", text: "Keep source titles beside each answer. Put the matching excerpt one action away." };

function DocumentButton({ document, variant = "ghost" }: { document: typeof brief; variant?: "ghost" | "outline" }) {
  return <Dialog.Root>
    <Dialog.Trigger render={<Button variant={variant} leadingIcon={<FileText aria-hidden="true" />} />}>{document.name}</Dialog.Trigger>
    <Dialog.Portal>
      {/* A closed host drawer still provides dialog context; this preview needs its own scrim. */}
      <Dialog.Backdrop forceRender />
      <Dialog.Viewport>
        <Dialog.Popup>
          <div className="timeline-document-header">
            <div className="timeline-document-heading">
              <Dialog.Title className="timeline-dialog-title">{document.name}</Dialog.Title>
              <Dialog.Description>{document.summary}</Dialog.Description>
            </div>
            <Dialog.Close render={<IconButton variant="ghost" icon={<X />} aria-label="Close document" />} />
          </div>
          <div className="timeline-document-section">
            <h4>{document.heading}</h4><p>{document.text}</p>
          </div>
          {document === brief && <div className="timeline-document-section"><h4>Evidence</h4><p>The audit and support interviews both show that people inspect the source before they trust an answer.</p></div>}
        </Dialog.Popup>
      </Dialog.Viewport>
    </Dialog.Portal>
  </Dialog.Root>;
}

function Sources({ controlled = false }: { controlled?: boolean }) {
  const [open, setOpen] = useState(false);
  return <Collapsible.Root className="timeline-sources" variant="plain" {...(controlled ? { open, onOpenChange: setOpen } : {})}>
    <Collapsible.Trigger render={(props, state) => <Button {...props} variant="ghost" leadingIcon={state.open ? <ChevronDown aria-hidden="true" /> : <ChevronRight aria-hidden="true" />} />}>View sources</Collapsible.Trigger>
    <Collapsible.Panel>
      <div className="timeline-source-list">{documents.map(document => <DocumentButton key={document.name} document={document} />)}</div>
    </Collapsible.Panel>
  </Collapsible.Root>;
}

function Scene({ title, meta = "6 Nov 2026 · UTC+7", children }: { title: string; meta?: string; children: ReactNode }) {
  return <section className="timeline-example" aria-label={title}>
    <div className="timeline-example-heading"><h3>{title}</h3>{meta && <p>{meta}</p>}</div>
    {children}
  </section>;
}

function Event({ title, time, dateTime, icon, detail, children }: {
  title: ReactNode; time?: string; dateTime?: string; icon?: ReactNode;
  detail?: ReactNode; children?: ReactNode;
}) {
  return <TimelineItem>
    <TimelineIndicator>{icon}</TimelineIndicator>
    {time && <TimelineTime dateTime={dateTime ?? `2026-11-06T${time}:00+07:00`}>{time}</TimelineTime>}
    <TimelineContent><p>{title}</p>{detail && <p className="timeline-muted">{detail}</p>}{children}</TimelineContent>
  </TimelineItem>;
}

export default function Demo() {
  return <Scene title="Search quality brief">
    <Timeline aria-label="Research brief events">
      <Event title="Maya requested a research brief" time="09:40" icon={<Avatar name="Maya Kim" kind="human" className="ui-avatar-small" aria-hidden="true" />} detail="Compare search quality across our workspace tools." />
      <Event title="Research agent added 3 sources" time="09:42" icon={<Search />}><Sources /></Event>
      <Event title="First draft saved" time="09:44" icon={<FileText />}><DocumentButton document={brief} variant="outline" /></Event>
      <Event title="Maya requested a revision" time="09:48" icon={<Avatar name="Maya Kim" kind="human" className="ui-avatar-small" aria-hidden="true" />} detail="“Add the failure cases from the support interviews.”" />
    </Timeline>
  </Scene>;
}

export function Thumbnail() {
  return <section className="timeline-thumbnail" aria-label="Search quality brief">
    <h3>Search quality brief</h3>
    <Timeline density="compact" aria-label="Brief events">
      <Event title="Brief requested" time="09:40" />
      <Event title="3 sources added" time="09:42" />
      <Event title="First draft saved" time="09:44" />
    </Timeline>
  </section>;
}

export function Basic() {
  return <Scene title="Search quality review">
    <Timeline aria-label="Project events">
      <TimelineItem><TimelineIndicator /><TimelineTime dateTime="2026-11-06T09:00:00+07:00">09:00</TimelineTime><TimelineContent><p>Project created</p></TimelineContent></TimelineItem>
      <TimelineItem><TimelineIndicator /><TimelineTime dateTime="2026-11-06T09:20:00+07:00">09:20</TimelineTime><TimelineContent><p>Research brief added</p></TimelineContent></TimelineItem>
      <TimelineItem><TimelineIndicator /><TimelineTime dateTime="2026-11-06T10:15:00+07:00">10:15</TimelineTime><TimelineContent><p>Review shared with the team</p></TimelineContent></TimelineItem>
    </Timeline>
  </Scene>;
}

export function EventIcons() {
  return <Scene title="Production deployment" meta="6 Nov 2026 · UTC">
    <Timeline aria-label="Deployment events">
      <Event title="Commit 8d31a4 pushed to main" time="11:04" dateTime="2026-11-06T11:04:00Z" icon={<GitCommitHorizontal />} detail="Improve citation rendering" />
      <Event title="Build completed" time="11:05" dateTime="2026-11-06T11:05:00Z" icon={<Package />} detail="42 checks passed · 38s" />
      <Event title="Deployment is live" time="11:06" dateTime="2026-11-06T11:06:00Z" icon={<Globe />} detail="Search workspace · Production" />
    </Timeline>
  </Scene>;
}

export function Actors() {
  return <Scene title="Citation review"><Timeline aria-label="Review events">
    <Event title="Maya opened the review" time="09:10" icon={<Avatar name="Maya Kim" kind="human" className="ui-avatar-small" aria-hidden="true" />} />
    <Event title="Jon left a comment" time="09:24" icon={<Avatar name="Jon Lee" kind="human" className="ui-avatar-small" aria-hidden="true" />}><blockquote>“Show the original source beside each answer.”</blockquote></Event>
    <Event title="Maya updated the brief" time="09:38" icon={<Avatar name="Maya Kim" kind="human" className="ui-avatar-small" aria-hidden="true" />} detail="Added source title, author and publication date." />
  </Timeline></Scene>;
}

export function TimeRail() {
  return <Scene title="Search incident #128" meta="6 Nov 2026 · UTC"><Timeline layout="rail" aria-label="Incident events">
    <Event title="Error rate increased" time="09:12" dateTime="2026-11-06T09:12:00Z" icon={<CircleAlert />} detail="Search requests began timing out." />
    <Event title="Fix deployed" time="09:21" dateTime="2026-11-06T09:21:00Z" icon={<GitCommitHorizontal />} detail="Restored the previous index configuration." />
    <Event title="Service recovered" time="09:28" dateTime="2026-11-06T09:28:00Z" icon={<Globe />} detail="Error rate returned to its normal range." />
  </Timeline></Scene>;
}

export function DateGroups() {
  const groupId = useId();
  return <Scene title="Workspace history" meta="UTC+7">
    <section className="timeline-date-group" aria-labelledby={`${groupId}-first`}><h4 id={`${groupId}-first`}>5 Nov 2026</h4><Timeline>
      <Event title="Maya added support interviews" time="08:45" dateTime="2026-11-05T08:45:00+07:00" icon={<FileText />} />
      <Event title="Research brief shared" time="09:20" dateTime="2026-11-05T09:20:00+07:00" icon={<Link2 />} />
    </Timeline></section>
    <section className="timeline-date-group" aria-labelledby={`${groupId}-second`}><h4 id={`${groupId}-second`}>6 Nov 2026</h4><Timeline>
      <Event title="Jon added a pricing comparison" time="10:00" icon={<Avatar name="Jon Lee" kind="human" className="ui-avatar-small" aria-hidden="true" />} />
      <Event title="Review closed" time="11:30" icon={<Check />} />
    </Timeline></section>
  </Scene>;
}

export function Compact() {
  return <Scene title="Prompt history" meta="6 Nov 2026 · UTC"><Timeline density="compact" aria-label="Prompt events">
    {[['Version 12 published', '09:14'], ['Evaluation started', '09:15'], ['Evaluation report saved', '09:18'], ['Version 13 created', '09:30'], ['Version 13 published', '09:42']].map(([title, time]) => <Event key={title} title={title} time={time} dateTime={`2026-11-06T${time}:00Z`} />)}
  </Timeline></Scene>;
}

export function ControlledDetail() {
  return <Scene title="Research sources"><Timeline aria-label="Source events">
    <Event title="Research started" time="09:40" icon={<Search />} />
    <Event title="3 sources added" time="09:42" icon={<FileText />}><Sources controlled /></Event>
    <Event title="Brief saved" time="09:44" icon={<FileText />} />
  </Timeline></Scene>;
}

export function Planned() {
  return <Scene title="Search rollout" meta="2026 · UTC+7"><Timeline aria-label="Rollout events">
    <Event title="Internal review completed" time="5 Nov" dateTime="2026-11-05" icon={<Search />} />
    <Event title="Pilot released" time="6 Nov" dateTime="2026-11-06" icon={<Globe />} detail="Available to the research team." />
    <Event title="Team rollout · Planned" time="10 Nov" dateTime="2026-11-10" icon={<span className="timeline-planned-marker" />} detail="Subject to pilot review." />
  </Timeline></Scene>;
}

export function NewestFirst() {
  return <Scene title="Prompt history" meta="6 Nov 2026 · Latest first · UTC"><Timeline aria-label="Newest prompt events first">
    <Event title="Version 13 published" time="09:42" dateTime="2026-11-06T09:42:00Z" icon={<Globe />} />
    <Event title="Version 13 created" time="09:30" dateTime="2026-11-06T09:30:00Z" icon={<FileText />} />
    <Event title="Version 12 published" time="09:14" dateTime="2026-11-06T09:14:00Z" icon={<Globe />} />
  </Timeline></Scene>;
}

const updateEvents = [
  { id: "request", title: "Brief requested", time: "09:40" },
  { id: "sources", title: "3 sources added", time: "09:42" },
  { id: "draft", title: "First draft saved", time: "09:44" },
  { id: "review", title: "Maya requested a revision", time: "09:48" },
  { id: "reply", title: "Revision request acknowledged", time: "09:49" },
];

export function NewEvents() {
  const [revealed, setRevealed] = useState(false);
  const latest = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { if (revealed) latest.current?.focus({ preventScroll: true }); }, [revealed]);
  const navigate = () => { setRevealed(true); if (revealed) latest.current?.focus(); };
  return <div className="timeline-history-window"><Scene title="Search quality brief">
    <Timeline aria-label="Brief history">
      {updateEvents.slice(0, revealed ? 5 : 3).map((event, index) => <TimelineItem key={event.id} data-event-id={event.id}>
        <TimelineIndicator /><TimelineTime dateTime={`2026-11-06T${event.time}:00+07:00`}>{event.time}</TimelineTime>
        <TimelineContent ref={index === 4 ? latest : undefined} tabIndex={index === 4 ? -1 : undefined}><p>{event.title}</p></TimelineContent>
      </TimelineItem>)}
    </Timeline>
    <div className="timeline-after-list"><Button variant="outline" onClick={navigate}>{revealed ? "Latest event" : "2 new events"}</Button><span className="ui-sr-only" role="status">{revealed ? "2 new events shown" : ""}</span></div>
  </Scene></div>;
}

export function Approval() {
  const [decision, setDecision] = useState<"pending" | "approved" | "denied">("pending");
  const description = decision === "pending"
    ? "Share 12 interview notes with the product team? No export will start."
    : decision === "approved"
      ? "You approved sharing 12 interview notes with the product team. No export has started."
      : "You denied sharing 12 interview notes with the product team. The notes were not shared.";
  return <Scene title="Share interview notes"><Timeline aria-label="Export history">
    <Event title="Export requested" time="10:02" icon={<FileText />} detail="12 customer interview notes" />
    <Event title="Approval required" time="10:03" icon={<Clock3 className="timeline-warning" />} detail="The agent needs permission to share these notes with the product team.">
      <Dialog.Root><Dialog.Trigger render={<Button variant="outline" />}>Review request</Dialog.Trigger><Dialog.Portal><Dialog.Backdrop forceRender /><Dialog.Viewport><Dialog.Popup>
        <Dialog.Header>
          <Dialog.Title className="timeline-dialog-title">Share interview notes</Dialog.Title>
          <Dialog.Description>{description}</Dialog.Description>
        </Dialog.Header>
        <Dialog.Footer>
          {decision === "pending" ? <>
            <Dialog.Close onClick={() => setDecision("denied")} render={<Button variant="ghost" />}>Deny</Dialog.Close>
            <Dialog.Close onClick={() => setDecision("approved")} render={<Button variant="solid" />}>Allow sharing</Dialog.Close>
          </> : <Dialog.Close render={<Button variant="ghost" />}>Close</Dialog.Close>}
        </Dialog.Footer>
      </Dialog.Popup></Dialog.Viewport></Dialog.Portal></Dialog.Root>
    </Event>
    {decision !== "pending" && <Event title={decision === "approved" ? "Approval recorded" : "Request denied"} time="10:04" icon={<Check />} detail={decision === "approved" ? "No export has started." : "The notes were not shared."} />}
  </Timeline></Scene>;
}

export function RunOutcomes() {
  return <Scene title="Interview export"><Timeline aria-label="Export events">
    <Event title={<span className="timeline-error">Export failed</span>} time="10:02" icon={<CircleAlert className="timeline-error" />} detail="Storage connection timed out." />
    <Event title="Retry requested" time="10:03" icon={<Clock3 />} />
    <Event title="Retry cancelled" time="10:04" icon={<Ban />} detail="Cancelled by Maya. No new export was sent." />
    <Event title="Status unavailable" time="10:05" icon={<CircleAlert />} detail="The current run state could not be confirmed." />
  </Timeline></Scene>;
}

export function EmptyHistory() {
  return <Scene title="Workspace history" meta=""><EmptyState align="start" title="No events yet" description="Events appear when work starts." headingLevel={3} /></Scene>;
}

export function LoadingHistory() {
  return <Scene title="Workspace history" meta=""><div role="status" className="timeline-muted">Loading history…</div><div className="timeline-skeletons" aria-hidden="true">
    {[280, 340, 220].map((width, i) => <div key={width} className="timeline-skeleton-row"><Skeleton variant="circle" style={{ width: 24, height: 24 }} /><div className="timeline-skeleton-body"><Skeleton style={{ width, maxWidth: "100%", height: 12 }} /><Skeleton style={{ width: i === 0 ? 400 : 240, maxWidth: "100%", height: 12 }} /></div></div>)}
  </div></Scene>;
}

export function LoadError() {
  const [failed, setFailed] = useState(true);
  return <Scene title="Workspace history" meta="">{failed ? <EmptyState align="start" title="Could not load history" description="Check your connection, then try again." action={<Button variant="outline" onClick={() => setFailed(false)}>Retry</Button>} headingLevel={3} /> : <Timeline aria-label="Workspace events"><Event title="Project created" time="09:00" /><Event title="Research brief added" time="09:20" /><Event title="Review shared with the team" time="10:15" /></Timeline>}<span className="ui-sr-only" role="status">{failed ? "" : "3 events loaded"}</span></Scene>;
}

export function LongContent() {
  return <div style={{ width: "100%", maxWidth: 342 }}><Scene title="Search quality review"><Timeline layout="rail" aria-label="Long research events">
    <Event title="Maya added the support interview findings to the research brief" time="09:40" icon={<Avatar name="Maya Kim" kind="human" className="ui-avatar-small" aria-hidden="true" />} detail="Keep the original source and the failure cases beside the recommendation." />
    <Event title="Research agent attached the raw source" time="09:42" icon={<FileText />} detail="workspace_source_7c4926cda17842d7ae00eab3457cbd98b02e1c41b320cd08c0f9b366adb9d9a3"><DocumentButton document={brief} variant="outline" /></Event>
  </Timeline></Scene></div>;
}

export function IncompleteHistory() {
  return <Scene title="Imported project history" meta=""><p className="timeline-muted">Earlier events are unavailable.</p><Timeline aria-label="Available imported events">
    <TimelineItem><TimelineIndicator><FileText /></TimelineIndicator><TimelineContent><span className="timeline-time-unavailable">Time unavailable</span><p>Project imported</p><p className="timeline-muted">Imported from the previous workspace.</p></TimelineContent></TimelineItem>
  </Timeline></Scene>;
}
