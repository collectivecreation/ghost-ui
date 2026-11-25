import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { MessageActions } from "@/components/ui/message-actions";
import { Message, MessageBody, MessageContent, MessageFooter } from "@/components/ui/message";
import { Citation, CitationList, CitationProvider, type SourceRecord } from "@/components/ui/citation";
import { useDemoSourceUrl } from "./demo-source-url";

const rolloutSources: SourceRecord[] = [
  { id: "plan", type: "url", title: "Mobile rollout plan", url: "https://product.acme.co/rollout", domain: "product.acme.co", snippet: "The staged rollout starts with 10% of eligible accounts." },
  { id: "sla", type: "url", title: "Staging support SLA", url: "https://support.acme.co/staging", domain: "support.acme.co", snippet: "Support coverage is on call during each rollout window." },
  { id: "review", type: "document", title: "launch-review.pdf", document: { name: "launch-review.pdf", page: 4, location: "Open risks" }, snippet: "The launch review lists unresolved owner assignments.", mediaType: "application/pdf", size: 245760 },
  { id: "drive", type: "document", title: "Rollout checklist", connectorName: "Drive", connectorType: "document", snippet: "The checklist tracks regional readiness." },
  { id: "experiment", type: "document", title: "Experiment brief", document: { name: "experiment.md", location: "Launch criteria" }, snippet: "Use the staged launch to compare completed first sessions before extending access." },
  { id: "owners", type: "document", title: "Launch handoff notes", document: { name: "handoff.md", location: "Owner assignments" }, snippet: "One owner still needs to confirm the support handoff before the next rollout window." },
];

function useSources() {
  const planUrl = useDemoSourceUrl("mobile-rollout-plan.html");
  const slaUrl = useDemoSourceUrl("staging-support-sla.html");
  return rolloutSources.map(source => source.id === "plan" ? { ...source, url: planUrl } : source.id === "sla" ? { ...source, url: slaUrl } : source);
}

function DemoFrame({ children, wide = false }: { children: React.ReactNode; wide?: boolean }) {
  return <div className="ui-demo-stack" data-preview-wide={wide ? true : undefined}>{children}</div>;
}

function RolloutAnswer({ sources }: { sources: readonly SourceRecord[] }) {
  const [vote, setVote] = useState<"up" | "down" | null>(null);
  const [notice, setNotice] = useState("");
  const answer = "The mobile rollout starts with 10% of eligible accounts. The launch review records one remaining owner for the support handoff.";
  const share = async () => {
    try {
      if (navigator.share) { await navigator.share({ text: answer }); setNotice("Response shared."); }
      else if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(answer); setNotice("Response copied for sharing."); }
      else setNotice("Sharing is unavailable in this browser.");
    } catch (error) { if (!(error instanceof DOMException && error.name === "AbortError")) setNotice("The response could not be shared."); }
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([answer], { type: "text/plain" }));
    const link = document.createElement("a"); link.href = url; link.download = "rollout-response.txt"; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 0); setNotice("Response downloaded.");
  };
  return <CitationProvider sources={sources} citationOrder={sources.map(({ id }) => id)}>
    <Message actor="assistant"><MessageContent>
      <MessageBody><p>The mobile rollout starts with 10% of eligible accounts. <Citation sourceIds={["plan"]} /></p><p>The launch review records one remaining owner for the support handoff. <Citation sourceIds={["review", "sla", "owners"]} /></p></MessageBody>
      <MessageFooter><MessageActions text={answer} vote={vote} onVote={setVote} onShare={() => void share()} onDownload={download} sources={<CitationList />} /></MessageFooter>
      {notice ? <p role="status">{notice}</p> : null}
    </MessageContent></Message>
  </CitationProvider>;
}

export function DefaultCitationDemo() {
  const sources = useSources();
  return <DemoFrame wide><RolloutAnswer sources={sources} /></DemoFrame>;
}

export function InlineCitationDemo() {
  const sources = useSources();
  return <DemoFrame wide><CitationProvider sources={sources} citationOrder={["plan", "sla"]}>
    <p>Start with a 10% rollout <Citation placement="inline" sourceIds={["plan"]} />, then confirm support coverage <Citation placement="inline" sourceIds={["sla"]} label="Staging support SLA" />.</p>
  </CitationProvider></DemoFrame>;
}

export function GroupedCitationFooterDemo() {
  const sources = useSources();
  return <DemoFrame wide><RolloutAnswer sources={sources} /></DemoFrame>;
}

export function PreviewCitationListDemo() {
  const sources = useSources();
  return <DemoFrame wide><CitationProvider sources={sources} citationOrder={sources.map(({ id }) => id)}><CitationList title="Rollout evidence" variant="preview" /></CitationProvider></DemoFrame>;
}

export function NumberedCitationDemo() {
  const sources = useSources();
  return <DemoFrame><CitationProvider sources={sources} citationOrder={["plan", "sla"]}><p>Start with a 10% rollout <Citation sourceIds={["plan"]} appearance="numbered" placement="inline" />, then expand when support confirms coverage.</p><p>The rollout plan <Citation sourceIds={["plan"]} appearance="inline" placement="inline" /> and the staging support SLA <Citation sourceIds={["sla"]} appearance="inline" placement="inline" /> define the review.</p></CitationProvider></DemoFrame>;
}

export function NumberedCitationListDemo() {
  const sources = useSources();
  return <DemoFrame wide><CitationProvider sources={sources} citationOrder={sources.map(({ id }) => id)}><CitationList variant="numbered" title="Rollout references" /></CitationProvider></DemoFrame>;
}

export function ProvidedSourcesDemo() {
  const sources = useSources();
  return <DemoFrame wide><CitationProvider mode="provided" sources={sources}><Message actor="assistant"><MessageContent><MessageBody>The model returned these documents with the answer.</MessageBody><MessageFooter><MessageActions text="The model returned these documents with the answer." sources={<CitationList mode="provided" />} /></MessageFooter></MessageContent></Message></CitationProvider></DemoFrame>;
}

export function UnresolvedCitationDemo() {
  const sources = useSources();
  return <DemoFrame><CitationProvider sources={sources} citationOrder={["plan", "future"]}><p>The plan is recorded <Citation sourceIds={["future"]} label="Unresolved source future">pending source</Citation>.</p><CitationList variant="preview" /></CitationProvider></DemoFrame>;
}

export function HoverCitationDemo() {
  const sources = useSources();
  const answer = "Review the rollout plan and support coverage before Friday.";
  return <DemoFrame wide><CitationProvider sources={sources} citationOrder={["plan", "sla"]}>
    <Message actor="assistant"><MessageContent><MessageBody><p>Review the rollout plan and support coverage before Friday. <Citation sourceIds={["plan", "sla"]} openOnHover /></p></MessageBody><MessageFooter><MessageActions text={answer} sources={<CitationList openOnHover />} /></MessageFooter></MessageContent></Message>
  </CitationProvider></DemoFrame>;
}

export function CustomViewAllDemo() {
  const sources = useSources();
  const [open, setOpen] = useState(false);
  const [selectedSourceId, setSelectedSourceId] = useState<string>();
  return <DemoFrame wide><CitationProvider sources={sources} citationOrder={sources.map(({ id }) => id)} onViewAll={sourceId => { setSelectedSourceId(sourceId); setOpen(true); }}>
    <p>The mobile rollout starts with 10% of eligible accounts. <Citation sourceIds={["plan", "sla"]} /></p>
    <Drawer.Root open={open} onOpenChange={setOpen}><Drawer.Portal><Drawer.Viewport className="ui-drawer-viewport--right"><Drawer.Backdrop /><Drawer.Popup grip={false} aria-label="Rollout evidence"><Drawer.Header><Drawer.Title>Rollout evidence</Drawer.Title><Drawer.Close render={<Button type="button" variant="ghost" size="sm">Close</Button>} /></Drawer.Header><Drawer.Core><CitationList variant="preview" showTitle={false} selectedSourceId={selectedSourceId} /></Drawer.Core></Drawer.Popup></Drawer.Viewport></Drawer.Portal></Drawer.Root>
  </CitationProvider></DemoFrame>;
}

export default function CitationDemo() {
  return <DefaultCitationDemo />;
}
