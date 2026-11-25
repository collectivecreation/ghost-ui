import { ActivityDemoTurn, ActivityPlayback, activityAgent } from "./activity-demo-turn";
import { useState, type ReactNode } from "react";
import { ArrowUpRight, ChevronRight, FileText, ListChecks, Search, Terminal, X } from "lucide-react";
import {
  Activity,
  ActivityLine,
  ActivityIcon,
  ActivityTitle,
  ActivityDescription,
  ActivityAffordance,
  ActivityGroup,
  ActivityTrigger,
  ActivityContent,
  ActivitySummary,
  ActivityExplanation,
  type ActivityState,
} from "@/components/ui/activity";
import { Badge } from "@/components/ui/badge";
import { Dialog } from "@/components/ui/dialog";
import { Drawer } from "@/components/ui/drawer";
import { Button, IconButton } from "@/components/ui/button";
import { Link } from "@/components/ui/link";
import {
  Citation,
  CitationList,
  CitationProvider,
} from "@/components/ui/citation";
import { Snippet } from "@/components/ui/snippet";
import { TodoList } from "@/components/ui/todo-list";
import { Tool } from "@/components/ui/tool";
import { Avatar } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { MessageActions } from "@/components/ui/message-actions";

const Turn = ActivityDemoTurn;

function Row({
  state,
  children,
  icon,
  detail,
  affordance,
}: {
  state?: ActivityState;
  children: ReactNode;
  icon?: ReactNode;
  detail?: ReactNode;
  affordance?: ReactNode;
}) {
  return (
    <ActivityLine state={state} icon={icon}>
      <ActivityIcon />
      <ActivityTitle>{children}</ActivityTitle>
      {detail}
      {affordance}
    </ActivityLine>
  );
}
export function StaticDemo() {
  return (
    <Turn prompt="Check the release notes." answer="I found the release notes.">
      <Activity defaultOpen>
        <ActivitySummary state="complete" icon={<ListChecks />}>Review release notes</ActivitySummary>
        <ActivityContent>
          <ActivityGroup>
            <Row icon={<FileText />}>Read release notes</Row>
            <Row icon={<Search />}>Find affected packages</Row>
            <Row state="complete">Check compatibility</Row>
            <Row icon={<Progress.Clock value={3} max={3} showCount={false} label="Review complete" tabIndex={-1} />}>Review changes</Row>
            <Row icon={<Avatar name="Review agent" kind="agent" size="xs" />}>Ask the review agent</Row>
            <Row icon={null}>Prepare the summary</Row>
          </ActivityGroup>
        </ActivityContent>
      </Activity>
    </Turn>
  );
}
export function StatusDemo() {
  return (
    <Turn prompt="Check the last release job." answer="The job includes pending, active, failed, stopped and completed work.">
      <Activity>
        <Row state="pending">Review compatibility results</Row>
        <Row state="active">Checking package compatibility</Row>
        <Row state="error">Compatibility check failed</Row>
        <Row state="cancelled">Previous check stopped</Row>
        <Row state="complete">Read release notes</Row>
      </Activity>
    </Turn>
  );
}
export function DescriptionDemo() {
  return (
    <Turn prompt="Compare the package changes." answer="The compatibility check found changes that need review.">
      <Activity>
        <Row icon={<FileText />} detail={<ActivityDescription><Badge size="sm" tone="success">+48</Badge> <Badge size="sm" tone="error">−12</Badge></ActivityDescription>}>
          Compared package changes
        </Row>
        <ActivityLine icon={<FileText />}>
          <ActivityIcon />
          <ActivityTitle>ReDoS in path-to-regexp 0.1.7</ActivityTitle>
          <Badge size="md" tone="error">
            high
          </Badge>
        </ActivityLine>
      </Activity>
    </Turn>
  );
}
export function CollapsibleDemo() {
  return (
    <Turn prompt="Run the release checks." answer="Expand the release checks to inspect each recorded step.">
      <Activity>
        <ActivityTrigger>
          <Row icon={<Terminal />} detail={<ActivityDescription>14s</ActivityDescription>}>
            Ran compatibility checks
          </Row>
        </ActivityTrigger>
        <ActivityContent>
          <Snippet
            value="24 checks passed"
            title="Compatibility output"
            variant="block"
            contentType="text"
          />
        </ActivityContent>
      </Activity>
    </Turn>
  );
}
export function ControlledDemo() {
  const [open, setOpen] = useState(false);
  return (
    <Turn onReplay={() => setOpen(false)} prompt="Show the release steps." answer="The completed release steps are ready to inspect.">
      {progress =>
      <Activity open={open} onOpenChange={setOpen}>
        <ActivityTrigger>
          <Row icon={<ListChecks />}>Review release steps</Row>
        </ActivityTrigger>
        <ActivityContent>
          <ActivityGroup as="ol">
            <li>
              <Row icon={<FileText />}>Read release notes</Row>
            </li>
            <li>
            <Row state={progress === 1 ? "complete" : "active"}>{progress === 1 ? "Ran compatibility checks" : "Run compatibility checks"}</Row>
            </li>
          </ActivityGroup>
        </ActivityContent>
      </Activity>
      }
    </Turn>
  );
}
export function LinkDemo() {
  return (
    <Turn prompt="Review the staging SLA." answer="The staging SLA is available in the linked document.">
      <Activity defaultOpen>
        <ActivitySummary state="complete" statusText="1 link">
          Reviewed the staging SLA
        </ActivitySummary>
        <ActivityContent>
          <Link href="/examples/staging-support-sla.html" kind="external" variant="plain" underline="hover" target="_blank" rel="noopener noreferrer" icon={false} className="ui-activity-destination">
            <ActivityLine>
              <ActivityIcon>
                <FileText />
              </ActivityIcon>
              <ActivityTitle>
                Read the staging support SLA<span className="ui-sr-only"> (opens in a new tab)</span>
              </ActivityTitle>
              <ActivityAffordance>
                <ArrowUpRight />
              </ActivityAffordance>
            </ActivityLine>
          </Link>
        </ActivityContent>
      </Activity>
    </Turn>
  );
}
export function DialogDemo() {
  return (
    <Turn prompt="Show the changed files." answer="Open the file review to inspect the package changes.">
      <Activity defaultOpen>
        <ActivitySummary state="complete">
          Found changed files
        </ActivitySummary>
        <ActivityContent>
          <Dialog.Root>
            <Dialog.Trigger render={<Button variant="ghost" className="ui-activity-trigger" />}>
              <Row icon={<FileText />} detail={<ActivityDescription>1 file</ActivityDescription>} affordance={<ActivityAffordance><ChevronRight /></ActivityAffordance>}>Review changed files</Row>
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Backdrop />
              <Dialog.Popup>
                <Dialog.Header>
                  <Dialog.Title>Changed files</Dialog.Title>
                  <Dialog.Close render={<IconButton variant="ghost" size="icon-sm" aria-label="Close changed files" icon={<X />} />} />
                </Dialog.Header>
                <Dialog.Core>
                  <ActivityDescription>One package file changed in this release.</ActivityDescription>
                  <Snippet value="package.json | 4 +++−" title="Changed files" contentType="text" variant="block" />
                </Dialog.Core>
              </Dialog.Popup>
            </Dialog.Portal>
          </Dialog.Root>
        </ActivityContent>
      </Activity>
    </Turn>
  );
}
export function DrawerDemo() {
  return (
    <Turn prompt="Inspect the test output." answer="Open the output panel to inspect the recorded checks.">
      <Activity defaultOpen>
        <ActivitySummary state="complete">
          Ran compatibility checks
        </ActivitySummary>
        <ActivityContent>
          <Drawer.Root swipeDirection="right">
            <Drawer.Trigger render={<Button variant="ghost" className="ui-activity-trigger" />}>
              <Row icon={<Terminal />} detail={<ActivityDescription>24 checks</ActivityDescription>} affordance={<ActivityAffordance><ChevronRight /></ActivityAffordance>}>Inspect test output</Row>
            </Drawer.Trigger>
            <Drawer.Portal>
              <Drawer.Viewport className="ui-drawer-viewport--right">
                <Drawer.Backdrop />
                <Drawer.Popup>
                  <Drawer.Content>
                    <Drawer.Header>
                      <Drawer.Title>Compatibility checks</Drawer.Title>
                      <Drawer.Close render={<IconButton variant="ghost" size="icon-sm" aria-label="Close test output" icon={<X />} />} />
                    </Drawer.Header>
                    <Drawer.Core>
                      <ActivityDescription>Results from the current release review.</ActivityDescription>
                      <Snippet
                        value="24 checks passed"
                        title="Test output"
                        contentType="text"
                        variant="block"
                      />
                    </Drawer.Core>
                  </Drawer.Content>
                </Drawer.Popup>
              </Drawer.Viewport>
            </Drawer.Portal>
          </Drawer.Root>
        </ActivityContent>
      </Activity>
    </Turn>
  );
}
export function GroupDemo() {
  return (
    <Turn prompt="Gather the release context." answer="I reviewed the launch review and staging notes.">
      {progress =>
      <Activity>
        <Row state={progress === 1 ? "complete" : "active"}>{progress === 1 ? "Gathered context" : "Gathering context"}</Row>
        <ActivityGroup as="ol">
          <li>
            <Row icon={<FileText />}>Read launch-review.pdf</Row>
          </li>
          <li>
            <Row state={progress === 1 ? "complete" : "active"}>{progress === 1 ? "Read staging-notes.csv" : "Reading staging-notes.csv"}</Row>
          </li>
        </ActivityGroup>
      </Activity>
      }
    </Turn>
  );
}
export function SourcesDemo() {
  const sources = [
    {
      id: "notes",
      type: "url" as const,
      title: "TanStack release notes",
      url: "https://tanstack.com/blog",
      domain: "tanstack.com",
      snippet: "Updates from the TanStack maintainers.",
    },
    { id: "migration", type: "url" as const, title: "Migration guide", url: "https://tanstack.com/router/latest/docs/how-to/migrate-from-react-router", domain: "tanstack.com", snippet: "Review route configuration and navigation when migrating an existing app." },
    { id: "review", type: "document" as const, title: "launch-review.pdf", document: { name: "launch-review.pdf", page: 4 }, snippet: "The release checklist requires a migration review before rollout." },
  ];
  const answer = "The release notes and migration guide describe the upgrade. The attached launch review requires a migration check before rollout.";
  return (
    <CitationProvider sources={sources} citationOrder={["notes", "migration", "review"]}>
    <Turn prompt="Review the release notes and attached launch review." answer={answer}
      footer={<MessageActions text={answer} sources={<CitationList />} />}
      renderers={{ text: part => part.type === "text" ? <p>{part.text}{part.state === "complete" ? <> <Citation sourceIds={["notes", "migration", "review"]} appearance="inline" placement="inline" /></> : null}</p> : null }}>
      {progress =>
        <Activity defaultOpen>
          <ActivitySummary state={progress === 1 ? "complete" : "active"} statusText="3 sources">
            {progress === 1 ? "Reviewed release evidence" : "Reviewing release evidence"}
          </ActivitySummary>
          <ActivityContent>
            <ActivityGroup as="ol">
              <li><Row icon={<Search />}>{progress === 1 ? "Searched release notes" : "Searching release notes"} <Citation sourceIds={["notes", "migration"]} appearance="inline" placement="inline" /></Row></li>
              <li><Row icon={<FileText />}>{progress === 1 ? "Read launch-review.pdf" : "Reading launch-review.pdf"} <Citation sourceIds={["review"]} appearance="inline" placement="inline" /></Row></li>
            </ActivityGroup>
          </ActivityContent>
        </Activity>
      }
    </Turn>
    </CitationProvider>
  );
}
export function ChangeDemo() {
  return (
    <Turn prompt="Update the release notes." answer="The recorded changes are shown above.">
      <Activity defaultOpen>
        <ActivityTrigger>
          <Row icon={<FileText />} detail={<ActivityDescription><Badge size="sm" tone="success">+4</Badge> <Badge size="sm" tone="error">−1</Badge></ActivityDescription>}>
            Updated release notes
          </Row>
        </ActivityTrigger>
        <ActivityContent>
          <Snippet
            value={"+ Document the migration steps\n− Remove the outdated installation command"}
            title="release-notes.md"
            language="diff"
            variant="block"
          />
        </ActivityContent>
      </Activity>
    </Turn>
  );
}
export function ReasoningDemo() {
  return (
    <Turn prompt="How did you check compatibility?" answer="The summary describes the compatibility review.">
      <Activity defaultOpen>
        <ActivityTrigger>
          <Row icon={<ListChecks />}>Reviewed compatibility constraints</Row>
        </ActivityTrigger>
        <ActivityContent>
          <ActivityExplanation
            kind="reasoning-summary"
            source="application-summary"
          >
            The exported API stays compatible. The change only adds optional
            fields.
          </ActivityExplanation>
        </ActivityContent>
      </Activity>
    </Turn>
  );
}
export function ToolDemo() {
  return (
    <Turn prompt="Check package compatibility." answer="The compatibility output is available for inspection.">
      <Tool name="Check package compatibility" state="output-ready" defaultOpen>
        <Snippet value="npm run check:compatibility" title="Input" language="bash" variant="block" />
        <Snippet value="24 checks passed" title="Result" contentType="text" variant="block" />
      </Tool>
    </Turn>
  );
}
export function PlanDemo() {
  return (
    <Turn prompt="Review the release." answer="The release notes and compatibility checks are complete.">
      {progress =>
      <TodoList
        title="Release review"
        defaultOpen
        items={[
          { id: "notes", label: "Read release notes", status: "complete" },
          { id: "checks", label: "Run compatibility checks", status: progress === 1 ? "complete" : "active" },
        ]}
      />
      }
    </Turn>
  );
}

export function ThinkingDemo() {
  return (
    <Turn prompt="Find the release notes." answer="I found the release notes and the migration guide.">
      {progress =>
      <Activity>
        <ActivityLine state={progress === 1 ? "complete" : "active"}><ActivityTitle>{progress === 1 ? "Found release notes" : "Searching release notes"}</ActivityTitle></ActivityLine>
      </Activity>
      }
    </Turn>
  );
}

export function NoIconDemo() {
  return <Turn prompt="Check the receipt date and total." answer="Both the date and total match the order.">
    {progress => <Activity status={progress === 1 ? "complete" : "active"} defaultOpen>
      <ActivityTrigger><ActivityLine><ActivityTitle>{progress === 1 ? "Checked the receipt" : "Checking the receipt"}</ActivityTitle></ActivityLine></ActivityTrigger>
      <ActivityContent><ActivityGroup as="ol">
        <li><ActivityLine state="complete"><ActivityTitle>Matched the order date</ActivityTitle></ActivityLine></li>
        <li><ActivityLine state={progress === 1 ? "complete" : "active"}><ActivityTitle>{progress === 1 ? "Matched the total" : "Checking the total"}</ActivityTitle></ActivityLine></li>
      </ActivityGroup></ActivityContent>
    </Activity>}
  </Turn>;
}

/** Identity is useful in a shared conversation; the same row owns the speaker and action. */
export function SpeakerActivityDemo() {
  return <ActivityPlayback prompt="Review the receipt with Marta." answer="The receipt date and total match the order."
    participants={[{ id: "user", name: "You", kind: "human" }, activityAgent, { id: "marta", name: "Marta", kind: "human" }]}
    parts={[{ type: "activity", id: "receipt-review", event: { id: "review", kind: "review", state: "complete", label: "checked the receipt", meta: "2 checks", children: [{ id: "date", kind: "check", state: "complete", label: "Matched the order date" }, { id: "amount", kind: "check", state: "complete", label: "Matched the receipt total" }] } }]}>{null}</ActivityPlayback>;
}
