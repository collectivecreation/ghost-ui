import "./empty-state-examples.css";
import type { ReactNode } from "react";
import { Files, MessageCircle, Search, Unplug } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { InputGroup } from "@/components/ui/input-group";
import { MascotMedia } from "../../brand/MascotMedia";

const title = "Add context to your project";
const description = "Give your assistant documents and notes to reference in its answers.";
const projectIcon = <Files />;

function ProjectContext({
  align, size = "base", thumbnail = false, long = false, media,
}: {
  align?: "start" | "center";
  size?: "sm" | "base";
  thumbnail?: boolean;
  long?: boolean;
  media: ReactNode;
}) {
  return (
    <EmptyState
      title={long ? "Give your assistant the context it needs" : title}
      description={thumbnail ? undefined : long
        ? "Add product documents, interview notes, technical decisions, and the references your team uses every day. Your assistant can use these sources to answer questions about your project."
        : description}
      media={media}
      align={align}
      size={size}
      action={<Button variant="solid" type="button">Add sources</Button>}
    />
  );
}

export default function EmptyStateDemo() { return <ProjectContext media={projectIcon} />; }
export function Thumbnail() { return <ProjectContext size="sm" thumbnail media={projectIcon} />; }
export function BasicEmptyStateDemo() { return <EmptyState title={title} description={description} />; }
export function EmptyStateWithMediaDemo() { return <EmptyState title={title} description={description} media={<MascotMedia purpose="empty" character="lumi" />} mediaBackground={false} />; }
export function EmptyStateWithActionDemo() { return <ProjectContext media={<MascotMedia purpose="empty" character="ember" />} />; }
export function CenteredEmptyStateDemo() { return <ProjectContext media={projectIcon} />; }
export function StartEmptyStateDemo() { return <ProjectContext align="start" media={projectIcon} />; }
export function CompactEmptyStateDemo() { return <ProjectContext size="sm" media={projectIcon} />; }
export function PlainMediaEmptyStateDemo() {
  return <EmptyState title="No saved conversations" description="Conversations you save will appear here." media={<MessageCircle />} mediaBackground={false} />;
}
export function CustomTitleEmptyStateDemo() {
  return <EmptyState title="What would you like to explore?" description="Start with a question or add a document to work with." titleSize={18} media={<MessageCircle />} />;
}

export function SearchEmptyStateDemo() {
  const search = (
    <form className="empty-state-example-search" role="search" onSubmit={(event) => event.preventDefault()}>
      <InputGroup.Root>
        <InputGroup.Addon><Search aria-hidden="true" /></InputGroup.Addon>
        <InputGroup.Control aria-label="Search conversations" placeholder="Search conversations…" defaultValue="pricing" />
      </InputGroup.Root>
      <Button variant="solid" type="submit">Search</Button>
    </form>
  );
  return (
    <EmptyState title="No matching conversations" description="Try another keyword from the title or message." media={<Search />} action={search} />
  );
}

export function RetryEmptyStateDemo() {
  return <EmptyState
    title="Project sources are unavailable"
    description="Your conversation is still here. Try loading the sources again or return to your project."
    media={<Unplug />}
    action={<><Button variant="solid" type="button">Try again</Button><Button variant="ghost" type="button">Back to project</Button></>}
  />;
}
export function LongEmptyStateDemo() { return <ProjectContext long media={projectIcon} />; }
