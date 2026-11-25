import * as React from "react";
import { Brain, Bot, Sparkles, BookOpen, Folder, MessageSquare, Smile, Shapes, Palette, Check, SmilePlus } from "lucide-react";
import { Astroid } from "@/components/ui/internal/astroid";
import { BrainIcon } from "@phosphor-icons/react/dist/csr/Brain";
import { RobotIcon } from "@phosphor-icons/react/dist/csr/Robot";
import { SparkleIcon } from "@phosphor-icons/react/dist/csr/Sparkle";
import { FolderIcon } from "@phosphor-icons/react/dist/csr/Folder";
import { IconBrain, IconRobot, IconSparkles, IconFolder, IconBook, IconMessage } from "@tabler/icons-react";
import { RiBrainLine, RiRobot2Line, RiSparklingLine, RiFolderLine, RiBookOpenLine, RiChat3Line } from "@remixicon/react";
import { HugeiconsIcon } from "@hugeicons/react";
import Brain01Icon from "@hugeicons/core-free-icons/Brain01Icon";
import RoboticIcon from "@hugeicons/core-free-icons/RoboticIcon";
import SparklesIcon from "@hugeicons/core-free-icons/SparklesIcon";
import Folder01Icon from "@hugeicons/core-free-icons/Folder01Icon";
import BookOpen01Icon from "@hugeicons/core-free-icons/BookOpen01Icon";
import Message01Icon from "@hugeicons/core-free-icons/Message01Icon";
import { EmojiIconPicker, type EmojiIconItem, type EmojiIconSelection, type EmojiIconPickerRootProps, useEmojiIconPickerContext } from "@/components/ui/emoji-icon-picker";
import { createLucideEmojiIconProvider } from "@/components/ui/emoji-icon-picker-lucide";
import { createEmojiIconProvider, type CreatedEmojiIconProvider } from "@/components/ui/emoji-icon-picker-provider";
import { useEmojiIconCatalog } from "@/components/ui/emoji-icon-picker-state";
import { createEmojiIconCatalog, recordEmojiIconUsage, resolveEmojiIcon, type EmojiIconUsageRecord } from "@/lib/emoji-icon-picker";
import { Drawer } from "@/components/ui/drawer";
import { Popover } from "@/components/ui/popover";
import { Button, IconButton } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { Composer, ComposerInput, ComposerToolbar, ComposerSubmit } from "@/components/ui/composer";
import { Message, MessageBody, MessageContent, MessageFooter, MessageMeta, MessageReactions, MessageToolbar } from "@/components/ui/message";
import { MessageActions, MessageDelivery, MessageEdit } from "@/components/ui/message-actions";
import { Toolbar } from "@/components/ui/toolbar";
import "./emoji-icon-picker.css";

const orbit =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><rect x="1" y="1" width="30" height="30" rx="10" fill="#8C78EA"/><path d="M16 6l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="white"/></svg>',
  );
const rows = [
  ["🔎", "Magnifying glass", "frequent", "mag", "#8aaab7"],
  ["🧠", "Brain", "frequent", "brain", "#d879a6"],
  ["✨", "Sparkles", "frequent", "sparkles", "#e5b832"],
  ["🤖", "Robot", "frequent", "robot", "#6aa3bb"],
  ["📚", "Books", "frequent", "books", "#4caa75"],
  ["💡", "Light bulb", "frequent", "bulb", "#e9bd38"],
  ["🔬", "Microscope", "frequent", "microscope", "#6c9cac"],
  ["🚀", "Rocket", "frequent", "rocket", "#ec6f50"],
  ["😀", "Grinning face", "smileys", "grinning"],
  ["😊", "Smiling face", "smileys", "blush"],
  ["😂", "Tears of joy", "smileys", "joy"],
  ["🥹", "Holding back tears", "smileys", "holding_back_tears"],
  ["😍", "Heart eyes", "smileys", "heart_eyes"],
  ["🤔", "Thinking face", "smileys", "thinking"],
  ["😎", "Sunglasses", "smileys", "sunglasses"],
  ["🥳", "Partying face", "smileys", "partying_face"],
  ["🤗", "Hugging face", "smileys", "hugs"],
  ["😌", "Relieved face", "smileys", "relieved"],
  ["🤩", "Star eyes", "smileys", "star_struck"],
  ["😅", "Grinning with sweat", "smileys", "sweat_smile"],
  ["👋", "Waving hand", "smileys", "wave"],
  ["👍", "Thumbs up", "smileys", "+1"],
  ["🙏", "Folded hands", "smileys", "pray"],
  ["💪", "Flexed biceps", "smileys", "muscle"],
  ["🎨", "Artist palette", "objects", "art"],
  ["📝", "Memo", "objects", "memo"],
  ["🌐", "Globe", "objects", "globe_with_meridians"],
  ["📊", "Bar chart", "objects", "bar_chart"],
  ["💬", "Speech balloon", "objects", "speech_balloon"],
  ["⭐", "Star", "objects", "star"],
  ["🎯", "Direct hit", "objects", "dart"],
  ["❤️", "Red heart", "reactions", "heart", "#e75b52"],
  ["🎉", "Party popper", "reactions", "tada", "#e5b832"],
  ["👀", "Eyes", "reactions", "eyes"],
] as const;
export const demoItems: readonly EmojiIconItem[] = rows.map((row) => ({
  id: row[3],
  label: row[1],
  content: { type: "emoji", text: row[0] },
  category: row[2],
  shortcodes: [row[3]],
  keywords: [
    row[1],
    row[3].replaceAll("_", " "),
    ...(row[3] === "microscope" ? ["science", "research"] : []),
  ],
  accent:
    row.length > 4 ? row[4] : row[2] === "smileys" ? "#e7b52b" : undefined,
  ...(["wave", "+1", "pray", "muscle"].includes(row[3])
    ? {
        variants: ["🏻", "🏼", "🏽", "🏾", "🏿"].map((modifier, index) => ({
          id: `tone-${index + 1}`,
          tone: (index + 1) as 1 | 2 | 3 | 4 | 5,
          content: { type: "emoji" as const, text: row[0] + modifier },
        })),
      }
    : {}),
}));
const workspaceItems: readonly EmojiIconItem[] = [
  ...demoItems.filter(
    (item) => item.category === "frequent" || item.category === "smileys",
  ),
  {
    id: "orbit",
    label: "Orbit",
    content: { type: "image", src: orbit },
    category: "objects",
    categories: ["custom"],
    shortcodes: ["orbit"],
    accent: "#8c78ea",
  },
  ...demoItems.filter((item) => item.category === "objects"),
];
export const demoCategories = [
  { id: "frequent", label: "Frequently used" },
  { id: "smileys", label: "Smileys & people" },
  { id: "objects", label: "Workspace" },
  { id: "custom", label: "Custom" },
  { id: "reactions", label: "Reactions" },
];
const tabLabels = {
  smileys: <Smile aria-hidden="true" />,
  objects: <Shapes aria-hidden="true" />,
  custom: <Astroid aria-hidden="true" />,
};
const initial = { id: "blush" };
const emptyPageIcon = <SmilePlus aria-hidden="true" />;
function exactSelection(value: EmojiIconSelection | null, item?: ReturnType<typeof resolveEmojiIcon>): EmojiIconSelection | null {
  return value && item?.variantId ? { id: value.id, variantId: item.variantId } : value;
}
function Example({ name, children, className }: { name: string; children: React.ReactNode; className?: string }) {
  return <div className={["web-emoji-icon-picker-example", className].filter(Boolean).join(" ")} data-emoji-icon-case={name}>{children}</div>;
}
function CompleteParts({ onRetry, searchPlacement = "top" }: { onRetry?: () => void; searchPlacement?: "top" | "bottom" } = {}) {
  const search = <EmojiIconPicker.Search><EmojiIconPicker.SkinTone /></EmojiIconPicker.Search>;
  const tabs = <EmojiIconPicker.Tabs categoryIds={["smileys", "objects", "custom"]} renderLabel={group => ({ smileys: "Smileys", objects: "Objects", custom: "Custom" })[group.id as "smileys" | "objects" | "custom"] ?? group.label} />;
  const grid = <EmojiIconPicker.CategoryPanel><EmojiIconPicker.Grid labels onRetry={onRetry} /></EmojiIconPicker.CategoryPanel>;
  return searchPlacement === "bottom" ? <><EmojiIconPicker.Preview />{grid}{tabs}{search}</> : <>{search}{tabs}{grid}<EmojiIconPicker.Preview /></>;
}
function Choice({ item, renderIcon }: { item: NonNullable<ReturnType<typeof resolveEmojiIcon>>; renderIcon?: EmojiIconPickerRootProps["renderIcon"] }) {
  const content = item.content;
  return content.type === "emoji" ? <>{content.text}</> : content.type === "image" ? <img src={content.src} alt="" width="22" height="22" /> : <>{renderIcon?.(content, item)}</>;
}
/** The page owns its selected icon; the picker owns selection interactions only. */
function PageIdentity({ renderIcon, emptyIcon }: { renderIcon?: EmojiIconPickerRootProps["renderIcon"]; emptyIcon?: React.ReactNode }) {
  const state = useEmojiIconPickerContext();
  return <div className="web-emoji-icon-picker-page">
    <EmojiIconPicker.Trigger aria-label="Change page icon" className="web-emoji-icon-picker-page-icon">{state.selected ? <Choice item={state.selected} renderIcon={renderIcon} /> : emptyIcon}</EmojiIconPicker.Trigger>
  </div>;
}
function Inline({ name, children, emptyIcon, popupSide, value: startingValue, ...options }: EmojiIconPickerRootProps & { name: string; children: React.ReactNode; emptyIcon?: React.ReactNode; popupSide?: "top" | "bottom" }) {
  const [value, setValue] = React.useState<EmojiIconSelection | null>(startingValue === undefined ? initial : startingValue);
  return <Example name={name}>
    <EmojiIconPicker.Root items={workspaceItems} categories={demoCategories} {...options} value={value} onValueChange={(next, item) => setValue(exactSelection(next, item))}>
      <PageIdentity renderIcon={options.renderIcon} emptyIcon={emptyIcon} />
      <EmojiIconPicker.Popup side={popupSide}>{children}</EmojiIconPicker.Popup>
    </EmojiIconPicker.Root>
  </Example>;
}
const iconCategories = [{ id: "ai", label: "AI" }, { id: "workspace", label: "Workspace" }];
function PreviewPickers() {
  return <div className="web-emoji-icon-picker-page web-emoji-icon-picker-dual">
    <EmojiIconPicker items={demoItems} categories={demoCategories} defaultValue={initial} triggerProps={{ "aria-label": "Choose an emoji" }} />
    <EmojiIconPicker items={lucide.items} categories={iconCategories} renderIcon={content => lucide.renderIcon(content, { size: 16, strokeWidth: 1.5 })} defaultValue={{ id: "lucide:smile" }} triggerProps={{ "aria-label": "Choose an icon" }} />
  </div>;
}
export default function PreviewDemo() { return <Example name="preview"><PreviewPickers /></Example>; }
export function Thumbnail() { return <div className="web-emoji-icon-picker-thumbnail"><Example name="thumbnail"><PreviewPickers /></Example></div>; }
export function DefaultDemo() { return <Inline name="default" emptyIcon={emptyPageIcon}><CompleteParts /></Inline>; }
export function BasicDemo() { return <Inline name="basic"><EmojiIconPicker.Grid /></Inline>; }
export function SearchDemo() { return <TypingDemo name="search" />; }
export function TabsDemo() { return <Inline name="tabs"><EmojiIconPicker.Tabs categoryIds={["smileys", "objects", "custom"]} /><EmojiIconPicker.CategoryPanel><EmojiIconPicker.Grid /></EmojiIconPicker.CategoryPanel></Inline>; }
export function LabelsDemo() { return <Inline name="labels"><EmojiIconPicker.Grid labels /></Inline>; }
export function FooterDemo() { return <Inline name="footer" popupSide="top"><EmojiIconPicker.Grid /><EmojiIconPicker.Preview /></Inline>; }
export function CustomEmojiDemo() { return <Inline name="custom" value={{ id: "orbit" }}><EmojiIconPicker.Grid /></Inline>; }
export function CustomCategoryIconDemo() { return <Inline name="category-icon" categoryIcons={tabLabels}><EmojiIconPicker.Tabs categoryIds={["smileys", "objects", "custom"]} /><EmojiIconPicker.CategoryPanel><EmojiIconPicker.Grid /></EmojiIconPicker.CategoryPanel></Inline>; }
export function AccentHoverDemo() { return <Inline name="accent-hover" hoverStyle="accent" emptyIcon={emptyPageIcon}><CompleteParts /></Inline>; }
export function AccentFooterDemo() { return <Inline name="accent-footer" previewStyle="gradient" value={{ id: "brain" }} emptyIcon={emptyPageIcon}><CompleteParts /></Inline>; }
export function EmptyPreviewDemo() { return <Inline name="preview-empty" value={null} emptyIcon={emptyPageIcon}><EmojiIconPicker.Grid /><EmojiIconPicker.Preview /></Inline>; }
export function NeutralFooterDemo() { return <Inline name="neutral-footer" previewStyle="neutral"><EmojiIconPicker.Grid /><EmojiIconPicker.Preview /></Inline>; }
export function ReverseDemo() { return <Inline name="reverse" searchPlacement="bottom" emptyIcon={emptyPageIcon}><CompleteParts searchPlacement="bottom" /></Inline>; }
export function LoadingDemo() { return <Example name="loading"><div className="web-emoji-icon-picker-page web-emoji-icon-picker-dual" role="status" aria-label="Loading emoji picker">{[0, 1].map(item => <div key={item} className="web-emoji-icon-picker-loading-trigger"><Skeleton aria-hidden="true" /></div>)}</div></Example>; }
export function ErrorDemo() { const [status, setStatus] = React.useState<"error" | "ready">("error"); return <Inline name="error" status={status} emptyIcon={emptyPageIcon}><CompleteParts onRetry={() => setStatus("ready")} /></Inline>; }
export function EmptyDemo() { return <Inline name="empty" defaultQuery="zzzzzz" emptyIcon={emptyPageIcon}><CompleteParts /></Inline>; }
export function DisabledDemo() { return <Inline name="disabled" disabled><CompleteParts /></Inline>; }
const loadFullCatalog = async (signal: AbortSignal) => {
  const data = await import("@/lib/emoji-icon-picker-data");
  if (signal.aborted) throw new DOMException("Aborted", "AbortError");
  return data.emojiIconPickerCatalog;
};
const fullCategories = [
  { id: "0", label: "Smileys & emotion" }, { id: "1", label: "People & body" }, { id: "3", label: "Animals & nature" }, { id: "4", label: "Food & drink" }, { id: "5", label: "Travel & places" }, { id: "6", label: "Activities" }, { id: "7", label: "Objects" }, { id: "8", label: "Symbols" }, { id: "9", label: "Flags" },
];
export function FullCatalogDemo() {
  const data = useEmojiIconCatalog(loadFullCatalog);
  return <Inline name="catalogue" catalog={data.catalog} items={[]} categories={fullCategories} value={{ id: "1f680" }} status={data.status} virtualized detectAccents emptyIcon={emptyPageIcon}>
    <EmojiIconPicker.Search><EmojiIconPicker.SkinTone /></EmojiIconPicker.Search><EmojiIconPicker.Tabs /><EmojiIconPicker.CategoryPanel><EmojiIconPicker.Grid labels onRetry={data.reload} /></EmojiIconPicker.CategoryPanel><EmojiIconPicker.Preview />
  </Inline>;
}
export function SkinToneDemo() {
  const data = useEmojiIconCatalog(loadFullCatalog);
  const catalog = React.useMemo(() => {
    const handshake = data.catalog?.get("1f91d");
    const single = demoItems.filter(item => item.variants?.length);
    return createEmojiIconCatalog(handshake ? [handshake, ...single] : single);
  }, [data.catalog]);
  return <Inline name="tone" catalog={catalog} categories={[]} value={{ id: "1f91d" }} status={data.status} emptyIcon={emptyPageIcon}>
    <EmojiIconPicker.Search><EmojiIconPicker.SkinTone /></EmojiIconPicker.Search><EmojiIconPicker.Grid /><EmojiIconPicker.Preview />
  </Inline>;
}

/** Append native emoji to the draft. SVG/image icons belong to page/message data. */
export function TypingDemo({ name = "typing" }: { name?: string } = {}) {
  const [draft, setDraft] = React.useState("Summarize these research notes");
  const [sent, setSent] = React.useState<readonly string[]>([]);
  const [open, setOpen] = React.useState(false);
  const input = React.useRef<HTMLTextAreaElement>(null);
  const pendingCaret = React.useRef(false);
  const restoreCaret = () => requestAnimationFrame(() => {
    if (!pendingCaret.current || !input.current) return;
    input.current.focus();
    input.current.setSelectionRange(input.current.value.length, input.current.value.length);
    pendingCaret.current = false;
  });
  return <Example name={name}><div className="web-emoji-icon-picker-conversation">
    {sent.map((text, index) => <Message key={index} actor="user"><MessageBody><MessageContent>{text}</MessageContent></MessageBody></Message>)}
    <Composer aria-label="Write a message" value={draft} onValueChange={setDraft} onSubmit={({ text }) => setSent(current => [...current, text])} attachmentContent={null}>
      <ComposerInput ref={input} aria-label="Message text" placeholder="Write a message…" />
      <ComposerToolbar>
        <ComposerToolbar.Start>
        <EmojiIconPicker.Root items={demoItems} categories={demoCategories} open={open} onOpenChange={next => { setOpen(next); if (!next) restoreCaret(); }} onValueChange={(_, item) => {
          if (item?.content.type !== "emoji") return;
          const text = item.content.text;
          setDraft(current => current + text);
          pendingCaret.current = true;
        }}>
          <EmojiIconPicker.Trigger aria-label="Insert emoji" className="web-emoji-icon-picker-compose-trigger"><Smile aria-hidden="true" /></EmojiIconPicker.Trigger>
          <EmojiIconPicker.Popup side="top"><EmojiIconPicker.Search /><EmojiIconPicker.Grid /></EmojiIconPicker.Popup>
        </EmojiIconPicker.Root>
        </ComposerToolbar.Start>
        <ComposerToolbar.End><ComposerSubmit /></ComposerToolbar.End>
      </ComposerToolbar>
    </Composer>
  </div></Example>;
}

const reactionHistory: readonly EmojiIconUsageRecord[] = /* @__PURE__ */ ["robot", "brain", "microscope", "sparkles", "rocket", "books", "globe_with_meridians", "memo", "heart", "+1"].map((id, index) => ({ id, count: 10 - index, lastUsedAt: 100 - index }));
type Reaction = { selection: EmojiIconSelection; count: number };
function ReactionExample({ presentation, count = 6, size = "base", metadata = false, deliveryInBubble = false, footerPosition, actionsReveal = true, metadataAtRest = true }: { presentation: "drawer" | "popup"; count?: number; size?: "base" | "lg" | "touch"; metadata?: boolean; deliveryInBubble?: boolean; footerPosition?: "inline" | "floating"; actionsReveal?: boolean; metadataAtRest?: boolean }) {
  const [quickOpen, setQuickOpen] = React.useState(false);
  const fullRequested = React.useRef(false);
  const [open, setOpen] = React.useState(false);
  const [keyboardOpen, setKeyboardOpen] = React.useState(false);
  const message = React.useRef<HTMLElement>(null);
  const origin = React.useRef<HTMLButtonElement | null>(null);
  // The summary stays visible when hover-only message actions disappear.
  const summary = React.useRef<HTMLButtonElement | null>(null);
  const [usage, setUsage] = React.useState<readonly EmojiIconUsageRecord[]>(presentation === "popup" ? reactionHistory : []);
  const [reactions, setReactions] = React.useState<readonly Reaction[]>(presentation === "drawer" ? [] : [
    { selection: { id: "+1" }, count: 3 }, { selection: { id: "sparkles" }, count: 2 },
  ]);
  const [messageText, setMessageText] = React.useState(deliveryInBubble ? "The review covered the delivery estimate, regional handoff, and the final two checks. I’ve updated the timing after confirming the carrier window." : footerPosition ? "Can we move the rollout review to Friday?" : "I found 6 sources for the launch plan.");
  const [editing, setEditing] = React.useState(false);
  const items = React.useMemo(() => [...demoItems, workspaceItems.find(item => item.id === "orbit")!], []);
  const catalog = React.useMemo(() => createEmojiIconCatalog(items), [items]);
  const pick = (value: EmojiIconSelection | null, item?: ReturnType<typeof resolveEmojiIcon>) => {
    const selection = exactSelection(value, item);
    if (!selection) return;
    setUsage(current => recordEmojiIconUsage(current, selection.id));
    setReactions(current => {
      const matches = (reaction: Reaction) => reaction.selection.id === selection.id && reaction.selection.variantId === selection.variantId;
      const existing = current.find(matches);
      if (!existing) return [...current, { selection, count: 1 }];
      return current.map(reaction => matches(reaction) ? { ...reaction, count: reaction.count + 1 } : reaction);
    });
    setQuickOpen(false);
  };
  const reactionTotal = reactions.reduce((sum, reaction) => sum + reaction.count, 0);
  const reactionLabels = reactions.map(reaction => (resolveEmojiIcon(catalog, reaction.selection)?.label ?? "Reaction") + ": " + reaction.count).join(", ");
  const exampleName = footerPosition ? `footer-${footerPosition}-${actionsReveal ? "interaction" : "persistent"}` : metadata ? "floating-metadata" : presentation === "drawer" ? "simple" : "simple-count";
  if (metadata && editing) return <Example name={exampleName}><MessageEdit defaultValue={messageText} originalText={messageText} originalAuthor="Rina" submitLabel="Save changes" onCancel={() => setEditing(false)} onSubmit={async text => { setMessageText(text); setEditing(false); }} /></Example>;
  const footer = <MessageToolbar>
    {!deliveryInBubble && <><Toolbar.Group aria-label="Message metadata"><MessageMeta><time dateTime="2026-11-09T10:24:00+07:00">10:24</time>{metadata && <MessageDelivery delivery={{ status: "read", recipients: [{ id: "marta", name: "Marta Chen", sentAt: "2026-11-09T10:20:00+07:00", deliveredAt: "2026-11-09T10:20:02+07:00", readAt: "2026-11-09T10:23:00+07:00" }] }} />}</MessageMeta></Toolbar.Group><Toolbar.Separator /></>}
    <Toolbar.Group aria-label="Message actions">
      <MessageActions text={messageText} onEdit={metadata ? () => setEditing(true) : undefined} />
      <Popover.Trigger render={<Toolbar.Button render={<IconButton variant="ghost" size="icon-sm" aria-label="Add reaction" icon={<SmilePlus />} />} />} />
    </Toolbar.Group>
    {reactions.length > 0 && <Toolbar.Separator />}
    {reactions.length > 0 && <><Toolbar.Group aria-label="Saved reactions">
      <MessageReactions aria-label="Message reactions" data-reaction-total={reactionTotal}>
        <Popover.Trigger ref={summary} render={<Toolbar.Button render={<Button type="button" variant="ghost" size="sm" className="web-emoji-icon-picker-applied" aria-label={`Choose a reaction. ${reactionLabels}; ${reactionTotal} total reactions`} title="Choose a reaction" />} />}>
          <span className="web-emoji-icon-picker-applied-stack" aria-hidden="true">{reactions.map(reaction => {
            const item = resolveEmojiIcon(catalog, reaction.selection);
            return <span key={reaction.selection.id + ":" + (reaction.selection.variantId ?? "")}>{item ? <Choice item={item} /> : null}</span>;
          })}</span>
          <Badge kind="counter" size="sm" className="web-emoji-icon-picker-applied-count" aria-hidden="true">{reactionTotal}</Badge>
        </Popover.Trigger>
      </MessageReactions>
    </Toolbar.Group></>}
  </MessageToolbar>;
  return <Example name={exampleName}>
    <Message ref={message} actor="user" actionsReveal={actionsReveal} metadataAtRest={metadataAtRest} className="web-emoji-icon-picker-reaction-message">
      <Popover.Root open={quickOpen} onOpenChange={(next, details) => {
        if (next && details.trigger instanceof HTMLButtonElement) origin.current = details.trigger;
        setQuickOpen(next);
      }} onOpenChangeComplete={next => {
        if (!next && fullRequested.current) {
          fullRequested.current = false;
          setOpen(true);
        }
      }}>
        <MessageContent><MessageBody appearance="subtle">{messageText}{deliveryInBubble && metadata && <MessageMeta placement="inline"><time dateTime="2026-11-09T09:45:00+07:00">9:45 AM</time><MessageDelivery delivery={{ status: "read", recipients: [{ id: "marta", name: "Marta Chen", sentAt: "2026-11-09T09:42:00+07:00", deliveredAt: "2026-11-09T09:42:02+07:00", readAt: "2026-11-09T09:44:00+07:00" }] }} /></MessageMeta>}</MessageBody>{footerPosition === "inline" && <MessageFooter>{footer}</MessageFooter>}</MessageContent>
        {footerPosition === "floating" ? footer : !footerPosition ? footer : null}
        <Popover.Portal><Popover.Positioner side="bottom" align={presentation === "popup" ? "end" : "start"} sideOffset={8} collisionAvoidance={{ side: "none", align: "shift" }}><Popover.Popup className="web-emoji-icon-picker-quick-popup" finalFocus={() => fullRequested.current || open ? false : origin.current}>
          <Popover.Arrow />
          <div className={presentation === "popup" ? "web-emoji-icon-picker-reaction-narrow" : undefined} onKeyDownCapture={() => setKeyboardOpen(true)} onPointerDownCapture={() => setKeyboardOpen(false)}>
            <EmojiIconPicker.Simple surface="inline" items={items} categories={demoCategories} size={size} usage={usage} count={count} order="recent" onValueChange={pick} onMore={() => {
                fullRequested.current = true;
                setQuickOpen(false);
              }} />
          </div>
        </Popover.Popup></Popover.Positioner></Popover.Portal>
      </Popover.Root>
    </Message>
    {presentation === "popup" && <EmojiIconPicker.Root open={open} onOpenChange={setOpen} items={items} categories={demoCategories} size={size} columns={6} onValueChange={pick}>
      <EmojiIconPicker.Popup aria-label="Choose a reaction" align="end" positionerProps={{ anchor: () => summary.current ?? origin.current }} finalFocus={() => summary.current ?? origin.current}>
        <CompleteParts />
      </EmojiIconPicker.Popup>
    </EmojiIconPicker.Root>}
    {presentation === "drawer" && <Drawer.Root open={open} onOpenChange={setOpen} swipeDirection="down">
      <Drawer.Portal><Drawer.Backdrop className={keyboardOpen ? "web-emoji-icon-picker-no-motion" : undefined} /><Drawer.Viewport>
        <Drawer.Popup className="web-emoji-icon-picker-sheet" data-instant={keyboardOpen || undefined} finalFocus={() => origin.current}>
          <Drawer.Grip />
          <Drawer.Title className="web-emoji-icon-picker-sr-only">Choose a reaction</Drawer.Title>
          <Drawer.Content><EmojiIconPicker.Content surface="inline" items={items} categories={demoCategories} searchPlacement="bottom" columns={6} onValueChange={(selection, item) => { pick(selection, item); setOpen(false); }}><CompleteParts searchPlacement="bottom" /></EmojiIconPicker.Content></Drawer.Content>
        </Drawer.Popup>
      </Drawer.Viewport></Drawer.Portal>
    </Drawer.Root>}
  </Example>;
}
export function SimpleDemo() { return <ReactionExample presentation="drawer" />; }
export function SimpleCountDemo() { return <ReactionExample presentation="popup" count={10} />; }
export function MessageFooterRecipeDemo({ position, actionsReveal, metadataAtRest = true, deliveryInBubble = false }: { position: "inline" | "floating"; actionsReveal: boolean; metadataAtRest?: boolean; deliveryInBubble?: boolean }) { return <ReactionExample presentation="popup" count={6} metadata deliveryInBubble={deliveryInBubble} footerPosition={position} actionsReveal={actionsReveal} metadataAtRest={metadataAtRest} />; }
export function MessageFooterCombinedDemo() { return <MessageFooterRecipeDemo position="floating" actionsReveal metadataAtRest />; }
export function FloatingMetadataDemo() { return <MessageFooterCombinedDemo />; }
export function SimpleSizesDemo() { return <Example name="simple-sizes"><div style={{ display: "grid", gap: "var(--space-4)" }}>{(["base", "lg", "touch"] as const).map(size => <EmojiIconPicker.Simple key={size} size={size} items={demoItems} categories={demoCategories} presetIds={["+1", "heart", "sparkles"]} aria-label={`${size} reaction size`} />)}</div></Example>; }
/** Compatibility exports; documentation shows only the two distinct message recipes. */
export const SimpleHistoryDemo = SimpleCountDemo;
export const DrawerReactionDemo = SimpleDemo;
export const MixedToneDemo = SkinToneDemo;

/** The host owns the Popover; inline picker content contributes no second surface. */
export function ControlledDemo() {
  const [value, setValue] = React.useState<EmojiIconSelection | null>(initial);
  const [open, setOpen] = React.useState(false);
  const catalog = React.useMemo(() => createEmojiIconCatalog(workspaceItems), []);
  const selected = value ? resolveEmojiIcon(catalog, value) : null;
  return <Example name="controlled"><div className="web-emoji-icon-picker-page">
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger render={<IconButton variant="ghost" size="icon" aria-label="Change page icon" className="web-emoji-icon-picker-page-icon" icon={selected ? <Choice item={selected} /> : emptyPageIcon} />} />
      <Popover.Portal><Popover.Positioner align="center"><Popover.Popup className="web-emoji-icon-picker-popover"><Popover.Arrow />
        <EmojiIconPicker.Content surface="inline" items={workspaceItems} categories={demoCategories} value={value} onValueChange={(next, item) => { setValue(exactSelection(next, item)); setOpen(false); }}><CompleteParts /></EmojiIconPicker.Content>
      </Popover.Popup></Popover.Positioner></Popover.Portal>
    </Popover.Root>
  </div></Example>;
}
export function KeepOpenDemo() {
  const [value, setValue] = React.useState<EmojiIconSelection | null>(initial);
  return <Example name="keep-open"><div className="web-emoji-icon-picker-page">
    <EmojiIconPicker items={workspaceItems} categories={demoCategories} value={value} onValueChange={(next, item) => setValue(exactSelection(next, item))} closeOnSelect={false} triggerProps={{ "aria-label": "Change page icon, keep picker open" }}><CompleteParts /></EmojiIconPicker>
  </div></Example>;
}

const colors = [{ value: "currentColor", label: "Theme" }, { value: "#2563eb", label: "Blue" }, { value: "#7c3aed", label: "Violet" }, { value: "#c2410c", label: "Orange" }, { value: "#15803d", label: "Green" }];
function IconColor({ value, onChange }: { value: string; onChange: (color: string) => void }) {
  return <DropdownMenu.Root><DropdownMenu.Trigger aria-label="Icon color" render={<IconButton variant="ghost" size="icon-sm" aria-label="Icon color" icon={<Palette style={{ color: value }} />} />} />
    <DropdownMenu.Portal><DropdownMenu.Positioner align="end"><DropdownMenu.Popup><DropdownMenu.RadioGroup value={value} onValueChange={onChange}>
      {colors.map(color => <DropdownMenu.RadioItem key={color.value} value={color.value} closeOnClick><span className="ui-menu-item-icon web-emoji-icon-picker-color" style={{ backgroundColor: color.value }} aria-hidden="true" /><span>{color.label}</span><DropdownMenu.RadioItemIndicator><Check aria-hidden="true" /></DropdownMenu.RadioItemIndicator></DropdownMenu.RadioItem>)}
    </DropdownMenu.RadioGroup></DropdownMenu.Popup></DropdownMenu.Positioner></DropdownMenu.Portal>
  </DropdownMenu.Root>;
}
const astroid = /* @__PURE__ */ createLucideEmojiIconProvider([{ name: "astroid", label: "Astroid", icon: Astroid, categories: ["ai"] }]);

function ProviderExample({ name, provider }: { name: string; provider: Pick<CreatedEmojiIconProvider, "items" | "renderIcon"> }) {
  const [color, setColor] = React.useState("currentColor");
  return <Inline name={name} items={[...provider.items.slice(0, 2), ...astroid.items, ...provider.items.slice(2)]} categories={[{ id: "ai", label: "AI" }, { id: "workspace", label: "Workspace" }]} value={{ id: provider.items[0].id }} emptyIcon={emptyPageIcon} renderIcon={content => content.type === "icon" && content.provider === "lucide" && content.name === "astroid" ? astroid.renderIcon(content, { color, size: 20, strokeWidth: 1.5 }) : provider.renderIcon(content, { color, size: 20 })}>
    <EmojiIconPicker.Search placeholder="Search icons…"><IconColor value={color} onChange={setColor} /></EmojiIconPicker.Search>
    <EmojiIconPicker.Tabs categoryIds={["ai", "workspace"]} /><EmojiIconPicker.CategoryPanel><EmojiIconPicker.Grid labels /></EmojiIconPicker.CategoryPanel><EmojiIconPicker.Preview />
  </Inline>;
}
// Geometry stays creator-owned. Source families keep their actual path/weight/style.
const lucide = /* @__PURE__ */ createLucideEmojiIconProvider([
  { name: "smile", label: "Smile", icon: Smile, categories: ["ai"] },
  { name: "brain", label: "Brain", icon: Brain, categories: ["ai"], tags: ["mind", "research"] },
  { name: "bot", label: "Robot", icon: Bot, categories: ["ai"] },
  { name: "sparkles", label: "Sparkles", icon: Sparkles, categories: ["ai"] },
  { name: "folder", label: "Folder", icon: Folder, categories: ["workspace"] },
  { name: "book", label: "Book", icon: BookOpen, categories: ["workspace"] },
  { name: "message", label: "Message", icon: MessageSquare, categories: ["workspace"] },
]);
const phosphor = /* @__PURE__ */ createEmojiIconProvider({ id: "phosphor", capabilities: { weights: ["light"] }, definitions: [
  { name: "brain", label: "Brain", categories: ["ai"], weight: "light", render: props => <BrainIcon {...props} weight="light" /> },
  { name: "robot", label: "Robot", categories: ["ai"], weight: "light", render: props => <RobotIcon {...props} weight="light" /> },
  { name: "sparkle", label: "Sparkle", categories: ["ai"], weight: "light", render: props => <SparkleIcon {...props} weight="light" /> },
  { name: "folder", label: "Folder", categories: ["workspace"], weight: "light", render: props => <FolderIcon {...props} weight="light" /> },
] });
const tabler = /* @__PURE__ */ createEmojiIconProvider({ id: "tabler", capabilities: { strokeWidth: true, styles: ["outline"] }, definitions: [
  { name: "brain", label: "Brain", categories: ["ai"], render: props => <IconBrain {...props} stroke={1.5} /> },
  { name: "robot", label: "Robot", categories: ["ai"], render: props => <IconRobot {...props} stroke={1.5} /> },
  { name: "sparkles", label: "Sparkles", categories: ["ai"], render: props => <IconSparkles {...props} stroke={1.5} /> },
  { name: "folder", label: "Folder", categories: ["workspace"], render: props => <IconFolder {...props} stroke={1.5} /> },
  { name: "book", label: "Book", categories: ["workspace"], render: props => <IconBook {...props} stroke={1.5} /> },
  { name: "message", label: "Message", categories: ["workspace"], render: props => <IconMessage {...props} stroke={1.5} /> },
] });
const remix = /* @__PURE__ */ createEmojiIconProvider({ id: "remix", capabilities: { styles: ["line"] }, definitions: [
  { name: "brain", label: "Brain", categories: ["ai"], style: "line", render: props => <RiBrainLine {...props} /> },
  { name: "robot", label: "Robot", categories: ["ai"], style: "line", render: props => <RiRobot2Line {...props} /> },
  { name: "sparkles", label: "Sparkles", categories: ["ai"], style: "line", render: props => <RiSparklingLine {...props} /> },
  { name: "folder", label: "Folder", categories: ["workspace"], style: "line", render: props => <RiFolderLine {...props} /> },
  { name: "book", label: "Book", categories: ["workspace"], style: "line", render: props => <RiBookOpenLine {...props} /> },
  { name: "message", label: "Message", categories: ["workspace"], style: "line", render: props => <RiChat3Line {...props} /> },
] });
const hugeicons = /* @__PURE__ */ createEmojiIconProvider({ id: "hugeicons", capabilities: { strokeWidth: true, styles: ["stroke"], corners: ["round"] }, definitions: [
  { name: "brain", label: "Brain", categories: ["ai"], style: "stroke", corners: "round", render: props => <HugeiconsIcon {...props} icon={Brain01Icon} strokeWidth={1.5} /> },
  { name: "robot", label: "Robot", categories: ["ai"], style: "stroke", corners: "round", render: props => <HugeiconsIcon {...props} icon={RoboticIcon} strokeWidth={1.5} /> },
  { name: "sparkles", label: "Sparkles", categories: ["ai"], style: "stroke", corners: "round", render: props => <HugeiconsIcon {...props} icon={SparklesIcon} strokeWidth={1.5} /> },
  { name: "folder", label: "Folder", categories: ["workspace"], style: "stroke", corners: "round", render: props => <HugeiconsIcon {...props} icon={Folder01Icon} strokeWidth={1.5} /> },
  { name: "book", label: "Book", categories: ["workspace"], style: "stroke", corners: "round", render: props => <HugeiconsIcon {...props} icon={BookOpen01Icon} strokeWidth={1.5} /> },
  { name: "message", label: "Message", categories: ["workspace"], style: "stroke", corners: "round", render: props => <HugeiconsIcon {...props} icon={Message01Icon} strokeWidth={1.5} /> },
] });
export function LucideIconsDemo() { return <ProviderExample name="lucide" provider={{ ...lucide, renderIcon: (content, props) => lucide.renderIcon(content, { ...props, strokeWidth: 1.5 }) }} />; }
export function PhosphorIconsDemo() { return <ProviderExample name="phosphor" provider={phosphor} />; }
export function TablerIconsDemo() { return <ProviderExample name="tabler" provider={tabler} />; }
export function RemixIconsDemo() { return <ProviderExample name="remix" provider={remix} />; }
export function HugeiconsDemo() { return <ProviderExample name="hugeicons" provider={hugeicons} />; }
