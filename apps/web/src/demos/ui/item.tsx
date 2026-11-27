import * as React from "react";
import {
  ChevronRight, Ellipsis, FileText, Image as ImageIcon,
} from "lucide-react";
import { Item } from "@/components/ui/item";
import { Button, IconButton } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { Dialog } from "@/components/ui/dialog";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Link } from "@/components/ui/link";
import { Tabs } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import "../four-item-examples.css";

type Thread = { id: string; title: string; time: string; messages: string[] };
type CollectionEntry = { id: string; title: string; description: string; image?: string; kind: "skill" | "app" | "artifact" };
type Painting = CollectionEntry & { image: string; source: string };

const initialThreads: Thread[] = [
  { id: "interview-synthesis", title: "Interview synthesis", time: "Last message 2 minutes ago", messages: ["I grouped the interviews around the moments customers hesitate.", "The clearest theme is uncertainty before the first successful import."] },
  { id: "onboarding-review", title: "Onboarding flow review", time: "Last message 1 hour ago", messages: ["The shorter setup path keeps the first decision visible.", "I saved the two open questions for the next review."] },
  { id: "release-notes", title: "Release notes", time: "Last message yesterday", messages: ["The draft covers the new workspace controls and import flow.", "I left the migration detail out until the wording is confirmed."] },
];
const skills: CollectionEntry[] = [
  { id: "summarize", title: "summarize", description: "Summarize a document or conversation", kind: "skill" },
  { id: "skill-creator", title: "skill-creator", description: "Create a reusable skill", kind: "skill" },
];
const apps: CollectionEntry[] = [
  { id: "photoshop", title: "Coastal collection", description: "Browse paintings from the coast", image: "/examples/item/garden-at-antibes.jpg", kind: "app" },
  { id: "airtable", title: "Landscape archive", description: "Find landscape reference images", image: "/examples/item/low-tide.jpg", kind: "app" },
  { id: "canva", title: "Botanical studies", description: "Collect floral color studies", image: "/examples/item/spring-flowers.jpg", kind: "app" },
];
const artifacts: Painting[] = [
  { id: "antibes", title: "Gardener’s House at Antibes", description: "Claude Monet · 1888", image: "/images/carousel/garden-at-antibes.jpg", source: "https://www.clevelandart.org/art/1916.1044", kind: "artifact" },
  { id: "pourville", title: "Low Tide at Pourville", description: "Claude Monet · 1882", image: "/images/carousel/low-tide.jpg", source: "https://www.clevelandart.org/art/1947.196", kind: "artifact" },
  { id: "water-lilies", title: "Water Lilies (Agapanthus)", description: "Claude Monet · c. 1915–26", image: "/images/carousel/water-lilies.jpg", source: "https://www.clevelandart.org/art/1960.81", kind: "artifact" },
  { id: "spring-flowers", title: "Spring Flowers", description: "Claude Monet · 1864", image: "/images/carousel/spring-flowers.jpg", source: "https://www.clevelandart.org/art/1953.155", kind: "artifact" },
];

function Cover({ src, alt, ratio = 8 / 5 }: { src: string; alt: string; ratio?: number }) {
  const [failedSource, setFailedSource] = React.useState<string>();
  return <div className="four-item-cover" style={{ "--item-image-ratio": ratio } as React.CSSProperties}>{failedSource === src
    ? <div className="four-item-cover-fallback"><ImageIcon aria-hidden="true" /><span>Preview unavailable</span></div>
    : <img src={src} alt={alt} onError={() => setFailedSource(src)} />}</div>;
}

function CollectionDialog({ entry, onClose }: { entry: CollectionEntry | null; onClose: () => void }) {
  return <Dialog.Root open={entry !== null} onOpenChange={(open) => { if (!open) onClose(); }}>
    {entry && <Dialog.Portal><Dialog.Backdrop /><Dialog.Popup className="four-item-detail">
      <Dialog.Header><Dialog.Title>{entry.title}</Dialog.Title><Dialog.Description>{entry.description}</Dialog.Description></Dialog.Header>
      {entry.kind === "artifact" && entry.image && <Dialog.Core><Cover src={entry.image} alt={entry.title} /></Dialog.Core>}
      <Dialog.Footer><Dialog.Close render={<Button type="button" variant="outline" />}>Close</Dialog.Close></Dialog.Footer>
    </Dialog.Popup></Dialog.Portal>}
  </Dialog.Root>;
}

function ThreadCollection({ compact = false, variant = "ghost", titleOnly = false, disabledId, longTitle = false }: { compact?: boolean; variant?: Item.Variant; titleOnly?: boolean; disabledId?: string; longTitle?: boolean }) {
  const [threads, setThreads] = React.useState(initialThreads);
  const [selected, setSelected] = React.useState<Thread | null>(null);
  const [renameId, setRenameId] = React.useState<string | null>(null);
  const [renameValue, setRenameValue] = React.useState("");
  const [renamedThreads, setRenamedThreads] = React.useState<Record<string, string>>({});
  const listRef = React.useRef<HTMLDivElement>(null);
  const returnFocus = React.useRef<HTMLButtonElement | null>(null);
  const focusAfterChange = React.useRef(false);
  React.useEffect(() => {
    if (!focusAfterChange.current) return;
    focusAfterChange.current = false;
    const timer = setTimeout(() => listRef.current?.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus(), 0);
    return () => clearTimeout(timer);
  }, [threads]);
  const renameThread = threads.find((thread) => thread.id === renameId);
  const restoreThreads = () => { focusAfterChange.current = true; setThreads(initialThreads); setRenamedThreads({}); };
  const titleFor = (thread: Thread) => renamedThreads[thread.id] ?? (longTitle && thread.id === "interview-synthesis" ? "Compare interview themes across new users, returning users and workspace administrators" : thread.title);

  return <div className={`four-item-thread-collection${compact ? " is-compact" : ""}`} aria-label="Recent conversations">
    <Item.Group ref={listRef} role={threads.length ? "list" : undefined} aria-label="Chat threads">
    {threads.length ? threads.map((thread) => <Item.Root className="four-item-thread" role="listitem" key={thread.id} variant={variant} size={compact ? "sm" : "default"}>
      <Item.Root render={<button type="button" disabled={thread.id === disabledId} data-thread-id={thread.id} onClick={(event) => { returnFocus.current = event.currentTarget; setSelected(thread); }} />} size={compact ? "sm" : "default"} className="four-item-thread-main">
        <Item.Content><Item.Title>{titleFor(thread)}</Item.Title>{!titleOnly && <Item.Description>{thread.time}</Item.Description>}</Item.Content>
      </Item.Root>
      <Item.Actions><DropdownMenu.Root>
        <DropdownMenu.Trigger render={<IconButton type="button" data-thread-menu={thread.id} disabled={thread.id === disabledId} size={compact ? "icon-xs" : "icon"} variant="ghost" aria-label={`Actions for ${titleFor(thread)}`} icon={<Ellipsis aria-hidden="true" />} />} />
        <DropdownMenu.Portal><DropdownMenu.Positioner><DropdownMenu.Popup aria-label={`Actions for ${thread.title}`}>
          <DropdownMenu.Item onClick={() => { returnFocus.current = listRef.current?.querySelector<HTMLButtonElement>(`[data-thread-menu="${thread.id}"]`) ?? null; setRenameId(thread.id); setRenameValue(renamedThreads[thread.id] ?? thread.title); }}>Rename</DropdownMenu.Item>
          <DropdownMenu.Item onClick={() => { returnFocus.current = listRef.current?.querySelector<HTMLButtonElement>(`[data-thread-menu="${thread.id}"]`) ?? null; setSelected(thread); }}>Open details</DropdownMenu.Item>
          <DropdownMenu.Separator />
          <DropdownMenu.Item data-variant="destructive" onClick={() => { focusAfterChange.current = true; setThreads((current) => current.filter((item) => item.id !== thread.id)); }}>Remove conversation</DropdownMenu.Item>
        </DropdownMenu.Popup></DropdownMenu.Positioner></DropdownMenu.Portal>
      </DropdownMenu.Root></Item.Actions>
    </Item.Root>) : <EmptyState className="four-item-empty" title="No conversations" description="Your recent conversations will appear here." size="sm" action={<Button type="button" variant="outline" size="sm" onClick={restoreThreads}>Restore conversations</Button>} />}
    </Item.Group>
    <Dialog.Root open={selected !== null} onOpenChange={(open) => { if (!open) setSelected(null); }}>
      {selected && <Dialog.Portal><Dialog.Backdrop /><Dialog.Popup className="four-item-detail" finalFocus={returnFocus}>
        <Dialog.Header><Dialog.Title>{titleFor(selected)}</Dialog.Title><Dialog.Description>{selected.time}</Dialog.Description></Dialog.Header>
        <Dialog.Core><div className="four-item-messages">{selected.messages.map((message, index) => <p key={`${selected.id}-message-${index}`}>{message}</p>)}</div></Dialog.Core>
        <Dialog.Footer><Dialog.Close render={<Button type="button" variant="outline" />}>Close</Dialog.Close></Dialog.Footer>
      </Dialog.Popup></Dialog.Portal>}
    </Dialog.Root>
    <Dialog.Root open={renameId !== null} onOpenChange={(open) => { if (!open) setRenameId(null); }}>
      {renameThread && <Dialog.Portal><Dialog.Backdrop /><Dialog.Popup finalFocus={returnFocus}>
        <Dialog.Header><Dialog.Title>Rename conversation</Dialog.Title><Dialog.Description>Choose a name for this conversation.</Dialog.Description></Dialog.Header>
        <Dialog.Core><Field.Root><Field.Label>Conversation name</Field.Label><Input autoFocus value={renameValue} onChange={(event) => setRenameValue(event.target.value)} /></Field.Root></Dialog.Core>
        <Dialog.Footer><Dialog.Close render={<Button type="button" variant="outline" />}>Cancel</Dialog.Close><Button type="button" variant="solid" disabled={!renameValue.trim()} onClick={() => { setRenamedThreads((current) => ({ ...current, [renameThread.id]: renameValue.trim() })); setRenameId(null); }}>Save name</Button></Dialog.Footer>
      </Dialog.Popup></Dialog.Portal>}
    </Dialog.Root>
  </div>;
}

function EntryRow({ entry, media = "icon", mark, onOpen }: { entry: CollectionEntry; media?: "icon" | "brand" | "painting"; mark?: React.ReactNode; onOpen: (entry: CollectionEntry) => void }) {
  return <Item.Root render={<button type="button" onClick={() => onOpen(entry)} />} className={entry.kind === "artifact" ? "four-item-entry-row four-item-painting-row" : "four-item-entry-row"}>
    <Item.Media variant={media === "icon" ? "icon" : "image"} className={media === "brand" ? "four-item-brand" : undefined}>{mark ?? (media === "painting" && entry.image ? <Cover src={entry.image} alt="" ratio={1} /> : <img src={entry.image} alt="" style={{ display: "block", width: 26, height: 26, objectFit: "contain" }} />)}</Item.Media>
    <Item.Content><Item.Title>{entry.title}</Item.Title>{entry.kind !== "skill" && <Item.Description>{entry.description}</Item.Description>}</Item.Content>
    <Item.Actions><ChevronRight aria-hidden="true" className="four-item-row-chevron" /></Item.Actions>
  </Item.Root>;
}

function EntryCollection({ entries, label, media = "icon", mark }: { entries: CollectionEntry[]; label: string; media?: "icon" | "brand" | "painting"; mark?: React.ReactNode }) {
  const [selected, setSelected] = React.useState<CollectionEntry | null>(null);
  return <div className="four-item-entry-collection" role="list" aria-label={label}>
    {entries.map((entry) => <div role="listitem" key={entry.id}><EntryRow entry={entry} media={media} mark={mark} onOpen={setSelected} /></div>)}
    <CollectionDialog entry={selected} onClose={() => setSelected(null)} />
  </div>;
}

function ArtifactTile({ entry, onOpen }: { entry: CollectionEntry; onOpen: (entry: CollectionEntry) => void }) {
  return <Item.Root render={<button type="button" onClick={() => onOpen(entry)} />} variant="outline" orientation="vertical" align="start" className="four-item-artifact-tile">
    <Item.Header cover="top"><Cover src={entry.image ?? ""} alt="" /></Item.Header>
    <Item.Content><Item.Title>{entry.title}</Item.Title><Item.Description>{entry.description}</Item.Description></Item.Content>
  </Item.Root>;
}

function ArtifactCollection({ grid = false }: { grid?: boolean }) {
  const [selected, setSelected] = React.useState<CollectionEntry | null>(null);
  return <>
    <div className={grid ? "four-item-artifact-grid" : "four-item-artifact-strip"} role="list" aria-label="Paintings">
      {artifacts.map((entry) => <div role="listitem" key={entry.id}><ArtifactTile entry={entry} onOpen={setSelected} /></div>)}
    </div>
    <CollectionDialog entry={selected} onClose={() => setSelected(null)} />
  </>;
}

function ArtifactHeaderCollection() {
  const [selected, setSelected] = React.useState<CollectionEntry | null>(null);
  return <>
    <div className="four-item-artifact-strip four-item-artifact-header-strip" role="list" aria-label="Paintings with image headers">
      {artifacts.slice(0, 3).map((entry) => <div role="listitem" key={entry.id} style={{ flex: "0 0 280px", minWidth: 0 }}>
        <Item.Root render={<button type="button" onClick={() => setSelected(entry)} />} variant="outline" className="four-item-leading-painting">
          <Item.Header cover="leading"><Cover src={entry.image} alt="" /></Item.Header>
          <Item.Content><Item.Title>{entry.title}</Item.Title><Item.Description>{entry.description}</Item.Description></Item.Content>
          <Item.Actions><ChevronRight className="four-item-row-chevron" aria-hidden="true" /></Item.Actions>
        </Item.Root>
      </div>)}
    </div>
    <CollectionDialog entry={selected} onClose={() => setSelected(null)} />
  </>;
}

function PromptCard({ reference, onUse }: { reference: Painting; onUse: (reference: Painting, trigger: HTMLButtonElement) => void }) {
  return <Item.Root variant="outline" orientation="vertical" align="start" className="four-item-prompt-card">
    <Item.Header cover="top"><Cover src={reference.image} alt="" ratio={5 / 3} /></Item.Header>
    <Item.Content><Item.Title>{reference.title}</Item.Title><Item.Description>{reference.description}</Item.Description></Item.Content>
    <Item.Footer className="four-item-prompt-actions">
      <Button type="button" variant="subtle" size="sm" onClick={event => onUse(reference, event.currentTarget)}>Add reference</Button>
      <Button render={<a href={reference.source} />} nativeButton={false} variant="ghost" size="sm">View source</Button>
    </Item.Footer>
  </Item.Root>;
}

function PromptCollection() {
  const [draftImage, setDraftImage] = React.useState<Painting | null>(null);
  const returnFocus = React.useRef<HTMLButtonElement>(null);
  const useReference = (reference: Painting, trigger: HTMLButtonElement) => {
    returnFocus.current = trigger;
    setDraftImage(reference);
  };
  return <>
    <div className="four-item-prompt-grid" role="list" aria-label="Saved image references">
      {artifacts.slice(0, 2).map(reference => <div role="listitem" key={reference.id}><PromptCard reference={reference} onUse={useReference} /></div>)}
    </div>
    <Dialog.Root open={draftImage !== null} onOpenChange={open => { if (!open) setDraftImage(null); }}>
      {draftImage && <Dialog.Portal><Dialog.Backdrop /><Dialog.Popup className="four-item-detail" finalFocus={returnFocus}>
        <Dialog.Header><Dialog.Title>Reference draft</Dialog.Title><Dialog.Description>{draftImage.title}</Dialog.Description></Dialog.Header>
        <Dialog.Core><div className="four-item-draft-image"><Cover src={draftImage.image} alt="" ratio={4 / 3} /></div><Field.Root><Field.Label>Description</Field.Label><Textarea rows={4} placeholder="Describe the image you want to create…" /></Field.Root></Dialog.Core>
        <Dialog.Footer><Dialog.Close render={<Button type="button" variant="outline" />}>Close draft</Dialog.Close></Dialog.Footer>
      </Dialog.Popup></Dialog.Portal>}
    </Dialog.Root>
  </>;
}

function CollectionPreview({ compact = false }: { compact?: boolean }) {
  return <div className={`four-item-preview${compact ? " is-compact" : ""}`}><ThreadCollection compact={compact} /></div>;
}

export default function ItemPreview() { return <CollectionPreview />; }
export function Thumbnail() { return <CollectionPreview compact />; }

/* Previous public demo names remain useful stable entry points. */
export function GhostExample() { return <div className="four-item-preview"><ThreadCollection /></div>; }
export function OutlineExample() { return <div className="four-item-preview"><ThreadCollection variant="outline" /></div>; }
export function SubtleExample() { return <div className="four-item-preview"><ThreadCollection variant="subtle" /></div>; }
export function CompactExample() { return <div className="four-item-preview is-compact"><ThreadCollection compact /></div>; }
export function TitleOnlyExample() { return <div className="four-item-preview"><ThreadCollection titleOnly /></div>; }
export function TextOnlyExample() { return <CollectionPreview />; }
export function MediaExample() { return <Tabs defaultValue="icon" size="sm" variant="line" width="full"><Tabs.List aria-label="Item media"><Tabs.Tab value="icon">Icon</Tabs.Tab><Tabs.Tab value="avatar">Avatar</Tabs.Tab><Tabs.Tab value="brand">Brand</Tabs.Tab></Tabs.List><Tabs.Panel value="icon"><EntryCollection entries={skills} label="Personal skills" mark={<FileText aria-hidden="true" />} /></Tabs.Panel><Tabs.Panel value="avatar"><Item.Group role="list" aria-label="Shared with">{["Maya Chen", "Alex Morgan"].map(name => <Item.Root key={name} role="listitem"><Item.Media variant="avatar"><Avatar name={name} kind="human" aria-hidden="true" /></Item.Media><Item.Content><Item.Title>{name}</Item.Title></Item.Content></Item.Root>)}</Item.Group></Tabs.Panel><Tabs.Panel value="brand"><EntryCollection entries={apps} label="Connected apps" media="brand" /></Tabs.Panel></Tabs>; }
export function AvatarExample() { return <MediaExample />; }
export function ImageExample() { return <div className="four-item-artifact-gallery"><ArtifactCollection grid /></div>; }
export function HeaderExample() { return <div className="four-item-artifact-gallery"><ArtifactHeaderCollection /></div>; }
export function FooterExample() { return <div className="four-item-prompt-gallery"><PromptCollection /></div>; }
export function TrailingMetadataExample() { return <Item.Group role="list" aria-label="Recent conversations">{initialThreads.map(thread => <Item.Root role="listitem" key={thread.id}><Item.Content><Item.Title>{thread.title}</Item.Title></Item.Content><Item.Actions><span className="ui-hint">{thread.time.replace("Last message ", "")}</span></Item.Actions></Item.Root>)}</Item.Group>; }
export function LinkExample() { return <Item.Group role="list" aria-label="Item documentation">{[{title:"Basic usage",href:"/components/item#usage"},{title:"Item parts",href:"/components/item#structure"}].map(entry => <div key={entry.href} role="listitem"><Item.Root render={<Link href={entry.href} underline="hover" iconVisibility="always" />}><Item.Content><Item.Title>{entry.title}</Item.Title></Item.Content></Item.Root></div>)}</Item.Group>; }
export function OrientationExample() {
  const scroller = React.useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = React.useState(false);
  return <Tabs defaultValue="rows" variant="line" size="sm" width="full" className="four-item-orientation"
    data-scrolled={scrolled || undefined} onValueChange={() => { if (scroller.current) scroller.current.scrollTop = 0; setScrolled(false); }}>
    <Tabs.List aria-label="Entry orientation"><Tabs.Tab value="rows">Rows</Tabs.Tab><Tabs.Tab value="cards">Cards</Tabs.Tab></Tabs.List>
    <div ref={scroller} className="four-item-orientation-body" onScroll={event => setScrolled(event.currentTarget.scrollTop > 0)}>
      <Tabs.Panel value="rows"><EntryCollection entries={artifacts} label="Paintings" media="painting" /></Tabs.Panel>
      <Tabs.Panel value="cards"><ArtifactCollection grid /></Tabs.Panel>
    </div>
  </Tabs>;
}
export function FocusExample() { return <div className="four-item-preview"><ThreadCollection /></div>; }
export function DisabledExample() { return <div className="four-item-preview"><ThreadCollection disabledId="onboarding-review" /></div>; }
export function ActionsExample() { return <div className="four-item-preview"><ThreadCollection /></div>; }
export function GroupExample() { return <Item.Group role="list" aria-label="Recent conversations">{initialThreads.map((thread, index) => <React.Fragment key={thread.id}>{index > 0 && <Item.Separator aria-hidden="true" />}<Item.Root role="listitem"><Item.Content><Item.Title>{thread.title}</Item.Title><Item.Description>{thread.time}</Item.Description></Item.Content></Item.Root></React.Fragment>)}</Item.Group>; }
export function GridExample() { return <div className="four-item-artifact-gallery"><ArtifactCollection grid /></div>; }
export function OverflowExample() { return <div className="four-item-overflow-demo"><ThreadCollection longTitle /></div>; }
export function SkillCollectionExample() { return <EntryCollection entries={skills} label="Personal skills" mark={<FileText aria-hidden="true" />} />; }
export function AppCollectionExample() { return <MediaExample />; }
export function ArtifactCollectionExample() { return <div className="four-item-artifact-gallery"><ArtifactCollection /></div>; }
export function PromptCollectionExample() { return <div className="four-item-prompt-gallery"><PromptCollection /></div>; }
export function ChatCollectionExample() { return <div className="four-item-preview"><ThreadCollection /></div>; }
/* Main's component-check page and docs use these stable family names. */
export function SkillsExample() { return <SkillCollectionExample />; }
export function AppsExample() { return <AppCollectionExample />; }
export function ArtifactExample() { return <ArtifactCollectionExample />; }
export function ImagePromptExample() { return <PromptCollectionExample />; }
