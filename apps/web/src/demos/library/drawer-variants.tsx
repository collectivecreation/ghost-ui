import * as React from "react";
import {
  Check,
  ChevronDown,
  Folder,
  Images,
  LayoutDashboard,
  MessageCircle,
  Menu,
  Plus,
  Settings,
  X,
} from "lucide-react";
import { Button, IconButton } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { AlertDialog } from "@/components/ui/alert-dialog";
import {
  Composer,
  ComposerInput,
  ComposerSubmit,
  ComposerToolbar,
} from "@/components/ui/composer";
import { Conversation, ConversationContent, ConversationItem, ConversationScrollButton } from "@/components/ui/conversation";
import { Message, MessageBody } from "@/components/ui/message";
import { Skeleton } from "@/components/ui/skeleton";
import { Drawer } from "@/components/ui/drawer";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Item } from "@/components/ui/item";
import FilterDemo from "./drawer-filters";
import "./drawer-demo.css";

const directions = {
  bottom: "down",
  right: "right",
  left: "left",
  top: "up",
} as const;
type Side = keyof typeof directions;
function Panel({
  side = "bottom",
  title,
  children,
  backdrop = true,
  footer,
  description,
  container,
  contained = false,
  grip,
  headerAction,
}: {
  side?: Side;
  title: string;
  children: React.ReactNode;
  backdrop?: boolean;
  footer?: React.ReactNode;
  description?: string;
  container?: HTMLElement | null;
  contained?: boolean;
  grip?: boolean;
  headerAction?: React.ReactNode;
}) {
  return (
    <Drawer.Portal container={container}>
      <Drawer.Viewport
        className={[
          side === "bottom" ? "" : `ui-drawer-viewport--${side}`,
          contained ? "ui-drawer-viewport--contained" : "",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        {backdrop && <Drawer.Backdrop />}
        <Drawer.Popup grip={grip}>
          <Drawer.Content>
            <Drawer.Header>
              {grip && <Drawer.Grip />}
              <div>
                <Drawer.Title>{title}</Drawer.Title>
                {description && (
                  <Drawer.Description>{description}</Drawer.Description>
                )}
              </div>
              {headerAction}
            </Drawer.Header>
            <Drawer.Core>{children}</Drawer.Core>
            {footer && <Drawer.Footer>{footer}</Drawer.Footer>}
          </Drawer.Content>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  );
}

function CloseablePanel(props: Omit<React.ComponentProps<typeof Panel>, "headerAction">) {
  return <Panel {...props} headerAction={<Drawer.Close render={
    <IconButton variant="ghost" aria-label={`Close ${props.title.toLowerCase()}`} icon={<X />} />
  } />} />;
}
const documents = {
  brief: {
    title: "Trailpack launch brief",
    file: "Trailpack launch brief.pdf",
    facts: [
      ["File", "PDF · 8 pages · 1.4 MB"],
      ["Updated", "16 Oct 2026"],
      ["Owner", "Nora Nguyen"],
    ],
    sections: [
      {
        title: "Campaign brief",
        text: "Introduce the 14L Trailpack to people who walk to work and head out for day hikes on weekends. Show one pack moving between both settings.",
      },
      {
        title: "Deliverables",
        items: [
          "Landing page hero and three product detail blocks",
          "Launch emails for subscribers and first-time buyers",
          "Six image crops for web, email, and social",
        ],
      },
      {
        title: "Product facts",
        items: [
          "14L capacity and 520g empty weight",
          "Recycled nylon shell with a water-resistant finish",
          "Padded 13-inch laptop sleeve and two bottle pockets",
        ],
      },
      {
        title: "Image direction",
        text: "Create landscape background plates with morning trail light and quiet colors. Leave room for a product cutout and a short headline. Do not generate the pack or its logo.",
      },
    ],
  },
  images: {
    title: "Campaign image direction",
    file: "Campaign image direction.md",
    facts: [
      ["File", "Markdown · 3 KB"],
      ["Updated", "16 Oct 2026"],
      ["Owner", "Nora Nguyen"],
    ],
    sections: [
      {
        title: "Background plates",
        text: "Create quiet trail landscapes for the Trailpack launch. These images sit behind approved product photography; they must not invent a pack, logo, or product feature.",
      },
      {
        title: "Required crops",
        items: [
          "Web hero: 16:9 with open space on the left for the headline",
          "Email: 3:2 with the center kept clear for the product cutout",
          "Social: 4:5 with a simple foreground and no lettering",
        ],
      },
      {
        title: "Keep consistent",
        items: [
          "Early morning light and subdued greens",
          "A credible walking trail, with no dramatic summit pose",
          "Room around the product; avoid busy high-contrast foliage",
        ],
      },
      {
        title: "Review before use",
        text: "Check horizons, tree edges, reflections, and shadows at full size. Use the approved product cutout for the final composite.",
      },
    ],
  },
} satisfies Record<
  string,
  {
    title: string;
    file: string;
    facts: string[][];
    sections: { title: string; text?: string; items?: string[] }[];
  }
>;
type DocumentKey = keyof typeof documents;
function SourceDocument({ document = "brief" }: { document?: DocumentKey }) {
  const source = documents[document];
  return (
    <article className="drawer-document">
      <dl className="ui-details">
        {source.facts.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {source.sections.map((section) => (
        <section key={section.title}>
          <h3>{section.title}</h3>
          {"text" in section && <p>{section.text}</p>}
          {"items" in section && (
            <ul>
              {section.items?.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </article>
  );
}

export function StateDemo({ side = "right" }: { side?: Side } = {}) {
  const [open, setOpen] = React.useState(false);
  const [reading, setReading] = React.useState(false);
  return (
    <div className="ui-stack">
      <Drawer.Root
        open={open}
        onOpenChange={setOpen}
        swipeDirection={directions[side]}
      >
        <Drawer.Trigger render={<Button variant="outline" />}>
          Open launch brief
        </Drawer.Trigger>
        <CloseablePanel
          side={side}
          title="Trailpack launch brief"
          description="Fieldwork · Spring 2027"
          footer={
            <>
              <Button
                variant="solid"
                onClick={() => {
                  setReading(true);
                  setOpen(false);
                }}
              >
                Open document
              </Button>
              <Drawer.Close render={<Button variant="outline" />}>
                Cancel
              </Drawer.Close>
            </>
          }
        >
          <SourceDocument />
        </CloseablePanel>
      </Drawer.Root>
      {reading && (
        <article className="drawer-reading-result">
          <h3>Trailpack launch brief</h3>
          <SourceDocument />
        </article>
      )}
    </div>
  );
}

export function PositionDemo() {
  return (
    <div className="ui-stack">
      <FilterDemo />
      <MobileNavigationDemo />
      <TopPlacementDemo />
      <StateDemo side="bottom" />
    </div>
  );
}

const savedPrompts = [
  {
    title: "Launch email",
    instructions:
      "Write a launch email from the approved brief. Lead with one customer benefit. End with a clear invitation.",
  },
  {
    title: "Compare messages",
    instructions:
      "Compare these two drafts for clarity, evidence and tone. Explain the changes that matter.",
  },
  {
    title: "Turn notes into a brief",
    instructions:
      "Turn these research notes into a creative brief. Keep confirmed facts separate from assumptions.",
  },
];

export function TopPlacementDemo() {
  const [open, setOpen] = React.useState(false);
  const [selected, setSelected] = React.useState(savedPrompts[0].title);
  const [draft, setDraft] = React.useState("");
  const prompt = savedPrompts.find((entry) => entry.title === selected);
  return (
    <div className="ui-stack">
      <Drawer.Root open={open} onOpenChange={setOpen} swipeDirection="up">
        <Drawer.Trigger render={<Button variant="solid" />}>Saved prompts</Drawer.Trigger>
        <CloseablePanel
          side="top"
          title="Saved prompts"
          description="Fieldwork · Spring campaign"
          footer={
            <>
              <Button
                variant="solid"
                disabled={!prompt}
                onClick={() => {
                  if (prompt) setDraft(prompt.instructions);
                  setOpen(false);
                }}
              >
                Insert prompt
              </Button>
              <Drawer.Close render={<Button variant="outline" />}>Cancel</Drawer.Close>
            </>
          }
        >
          <Item.Group aria-label="Saved prompts" className="drawer-prompt-list">
            {savedPrompts.map((entry) => (
              <Item.Root
                key={entry.title}
                render={
                  <button
                    type="button"
                    aria-pressed={selected === entry.title}
                    onClick={() => setSelected(entry.title)}
                  />
                }
                variant={selected === entry.title ? "outline" : "ghost"}
              >
                <Item.Content>
                  <Item.Title>{entry.title}</Item.Title>
                  <Item.Description>{entry.instructions}</Item.Description>
                </Item.Content>
                <Item.Actions style={{ width: 16 }}>
                  {selected === entry.title && <Check size={14} aria-hidden="true" />}
                </Item.Actions>
              </Item.Root>
            ))}
          </Item.Group>
        </CloseablePanel>
      </Drawer.Root>
      <Textarea
        aria-label="Inserted prompt instructions"
        rows={3}
        value={draft}
        readOnly
        placeholder="Inserted instructions appear here"
      />
    </div>
  );
}

function PreviewSkeleton() {
  return <div className="drawer-placeholder" aria-hidden="true">
    <Skeleton style={{ width: "40%", height: 18 }} />
    <Skeleton style={{ width: "85%" }} />
    <Skeleton style={{ width: "68%" }} />
  </div>;
}

export function OptionalGripDemo() {
  return (
    <div className="drawer-workspace">
      <PreviewSkeleton />
      <div className="ui-row">
        {(["top", "bottom", "left", "right"] as const).map((side) => (
          <Drawer.Root key={side} swipeDirection={directions[side]}>
            <Drawer.Trigger render={<Button variant="outline" />}>{side === "top" || side === "bottom" ? "Default" : "Optional"} {side} grip</Drawer.Trigger>
            <CloseablePanel
              side={side}
              title="Trailpack launch brief"
              grip={side === "left" || side === "right" ? true : undefined}
              footer={
                <Drawer.Close render={<Button variant="outline" />}>
                  Done
                </Drawer.Close>
              }
            >
              <PreviewSkeleton />
            </CloseablePanel>
          </Drawer.Root>
        ))}
      </div>
    </div>
  );
}

const settingsTitles = [
  "Preferences",
  "Security settings",
  "Session settings",
  "Trusted device",
] as const;

function NestedSettings({ side, level = 0 }: { side: Side; level?: number }) {
  const title = settingsTitles[level];
  return (
    <Drawer.Root swipeDirection={directions[side]}>
      <Drawer.Trigger
        render={<Button variant={level === 0 ? "outline" : "solid"} />}
      >
        {level === 0 ? `Open ${side} settings` : title}
      </Drawer.Trigger>
      <CloseablePanel
        side={side}
        title={title}
        backdrop={level === 0}
        footer={
          <>
            {level < settingsTitles.length - 1 && (
              <NestedSettings side={side} level={level + 1} />
            )}
            <Drawer.Close render={<Button variant="outline" />}>
              {level === 0 ? "Done" : "Back"}
            </Drawer.Close>
          </>
        }
      >
        {level === 0 && (
          <div className="drawer-document">
            <p>
              Manage access and defaults for the Fieldwork campaign workspace.
            </p>
            <dl className="ui-details">
              <div>
                <dt>Workspace</dt>
                <dd>Fieldwork</dd>
              </div>
              <div>
                <dt>Members</dt>
                <dd>6 members</dd>
              </div>
              <div>
                <dt>Data region</dt>
                <dd>Singapore</dd>
              </div>
            </dl>
            <section>
              <h3>Workspace defaults</h3>
              <p>
                New conversations use the team voice: direct, specific, and
                grounded in the attached source files. Generated images stay
                private until a member adds them to the shared campaign.
              </p>
            </section>
          </div>
        )}
        {level === 1 && (
          <>
            <p>
              Review how members sign in to Fieldwork and which devices can keep
              a session open.
            </p>
            <dl className="ui-details">
              <div>
                <dt>Passkeys</dt>
                <dd>Enabled</dd>
              </div>
              <div>
                <dt>Signed-in devices</dt>
                <dd>3 devices</dd>
              </div>
              <div>
                <dt>Member invites</dt>
                <dd>Admin approval</dd>
              </div>
            </dl>
            <section className="drawer-document">
              <h3>Workspace policy</h3>
              <p>
                Admins use a passkey to sign in. New members can view campaign
                files only after an admin accepts their invite. Session changes
                apply the next time a member signs in.
              </p>
            </section>
          </>
        )}
        {level === 2 && (
          <Field.Root>
            <Field.Label>Session length</Field.Label>
            <Select.Root
              defaultValue="30"
              items={[
                { value: "30", label: "30 days" },
                { value: "7", label: "7 days" },
              ]}
            >
              <Select.Trigger>
                <Select.Value />
                <Select.Icon>
                  <ChevronDown size={14} />
                </Select.Icon>
              </Select.Trigger>
              <Select.Portal>
                <Select.Positioner>
                  <Select.Popup>
                    {[
                      ["30", "30 days"],
                      ["7", "7 days"],
                    ].map(([value, label]) => (
                      <Select.Item key={value} value={value}>
                        <Select.ItemText>{label}</Select.ItemText>
                        <Select.ItemIndicator>
                          <Check aria-hidden="true" />
                        </Select.ItemIndicator>
                      </Select.Item>
                    ))}
                  </Select.Popup>
                </Select.Positioner>
              </Select.Portal>
            </Select.Root>
          </Field.Root>
        )}
        {level === 3 && (
          <div className="drawer-document">
            <dl className="ui-details">
              <div>
                <dt>Device</dt>
                <dd>MacBook Pro</dd>
              </div>
              <div>
                <dt>Location</dt>
                <dd>Jakarta, Indonesia</dd>
              </div>
              <div>
                <dt>Last active</dt>
                <dd>Active now</dd>
              </div>
            </dl>
            <section>
              <h3>Recent sessions</h3>
              <ul className="drawer-session-list">
                {["Today, 09:41", "Yesterday, 18:05", "15 Oct, 08:23"].map(
                  (when) => (
                    <li key={when}>
                      <span>Chrome on macOS</span>
                      <small>{when} · Jakarta</small>
                    </li>
                  ),
                )}
              </ul>
            </section>
          </div>
        )}
      </CloseablePanel>
    </Drawer.Root>
  );
}
export function NestedDemo() {
  return (
    <div className="ui-row">
      {(["bottom", "top", "right", "left"] as const).map((side) => (
        <NestedSettings key={side} side={side} />
      ))}
    </div>
  );
}

const images = [
  { id: "1", name: "Gardener’s House at Antibes", alt: "A house near the blue Mediterranean shore" },
  { id: "2", name: "Low Tide at Pourville", alt: "A beach at low tide below a blue and pink sky" },
  { id: "3", name: "Spring Flowers", alt: "A cluster of spring flowers in a vase" },
  { id: "4", name: "Water Lilies", alt: "Water lilies and reflections in a blue pond" },
  { id: "5", name: "The Red Kerchief", alt: "A figure in a red kerchief outside a winter window" },
  { id: "6", name: "Villerville Seen from Le Ratier", alt: "A coastal landscape with fields and distant buildings" },
];
export function SnapDemo() {
  const [added, setAdded] = React.useState(["1", "2"]);
  const [used, setUsed] = React.useState<string[]>([]);
  const selected = added.flatMap((id) => {
    const image = images.find((image) => image.id === id);
    return image ? [image] : [];
  });
  const toggle = (id: string) =>
    setAdded((current) =>
      current.includes(id)
        ? current.filter((value) => value !== id)
        : [...current, id],
    );
  return (
    <div className="drawer-workspace drawer-workspace--gallery">
      <Drawer.Root
        snapPoints={["400px", 1]}
        modal={false}
        disablePointerDismissal
      >
        <div className="drawer-media-toolbar">
          <div className="drawer-placeholder" aria-hidden="true" style={{ width: 240 }}>
            <Skeleton style={{ width: "85%", height: 18 }} />
            <Skeleton style={{ width: "65%" }} />
          </div>
          <Drawer.Trigger render={<Button variant="outline" />}>
            Selected images ({added.length})
          </Drawer.Trigger>
        </div>
        <div className="drawer-browse-grid">
          {images.map((image) => (
            <div className="drawer-gallery-card" key={image.id}>
              <img
                src={`/examples/drawer/landscape-${image.id}.jpg`}
                alt={image.alt}
              />
              <IconButton
                size="icon-xs"
                className="drawer-image-action ui-button-on-media"
                variant="ghost"
                data-appearance="glass"
                aria-label={`${added.includes(image.id) ? "Remove" : "Add"} ${image.name}`}
                aria-pressed={added.includes(image.id)}
                icon={added.includes(image.id) ? <Check /> : <Plus />}
                onClick={() => toggle(image.id)}
              />
            </div>
          ))}
        </div>
        <Drawer.Portal>
          <Drawer.Viewport className="ui-drawer-viewport--nonmodal">
            <Drawer.Popup className="ui-drawer--snap">
              <Drawer.Content>
                <Drawer.Header>
                  <Drawer.Grip />
                  <div>
                    <Drawer.Title>Selected images</Drawer.Title>
                    <Drawer.Description>
                      {added.length} images · Fieldwork campaign
                    </Drawer.Description>
                  </div>
                  <Drawer.Close
                    render={
                      <IconButton
                        variant="ghost"
                        aria-label="Close selected images"
                        icon={<X />}
                      />
                    }
                  />
                </Drawer.Header>
                <Drawer.Core>
                  {selected.length ? (
                    <div className="drawer-media-grid">
                      {selected.map((image) => (
                        <Item.Root
                          key={image.id}
                          className="drawer-media-option"
                          variant="outline"
                        >
                          <div className="drawer-media-photo">
                            <img
                              src={`/examples/drawer/landscape-${image.id}.jpg`}
                              alt={image.alt}
                            />
                            <IconButton
                              className="drawer-image-action ui-button-on-media"
                              size="icon-xs"
                              variant="ghost"
                              data-appearance="glass"
                              aria-label={`Remove ${image.name} from collection`}
                              icon={<X />}
                              onClick={() => toggle(image.id)}
                            />
                          </div>
                        </Item.Root>
                      ))}
                    </div>
                  ) : (
                    <p>No images selected. Add images from the gallery.</p>
                  )}
                </Drawer.Core>
                <Drawer.Footer>
                  <Drawer.Close
                    disabled={!added.length}
                    onClick={() => setUsed([...added])}
                    render={<Button variant="solid" />}
                  >
                    Use in campaign
                  </Drawer.Close>
                  <Drawer.Close render={<Button variant="outline" />}>
                    Keep browsing
                  </Drawer.Close>
                </Drawer.Footer>
              </Drawer.Content>
            </Drawer.Popup>
          </Drawer.Viewport>
        </Drawer.Portal>
      </Drawer.Root>
      {!!used.length && (
        <>
          <p role="status">{used.length} images added to the campaign</p>
          <div className="drawer-media-grid">
            {used.map((id) => (
              <img
                key={id}
                className="drawer-media-result"
                src={`/examples/drawer/landscape-${id}.jpg`}
                alt={images.find((image) => image.id === id)!.alt}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export function IndentDemo() {
  const [scene, setScene] = React.useState<HTMLDivElement | null>(null);
  return (
    <Drawer.Provider>
      <div className="ui-drawer-indent-scene" ref={setScene}>
        <Drawer.IndentBackground />
        <Drawer.Indent>
          <Drawer.Root modal={false}>
            <div className="drawer-scene-page">
              <PreviewSkeleton />
              <Drawer.Trigger render={<Button variant="outline" />}>
                Open indented drawer
              </Drawer.Trigger>
            </div>
            {scene && (
              <Panel
                title="Source details"
                description="Trailpack launch brief.pdf"
                container={scene}
                contained
                grip
                footer={
                  <Drawer.Close render={<Button variant="solid" />}>
                    Done
                  </Drawer.Close>
                }
              >
                <dl className="ui-details">
                  <div><dt>File</dt><dd>PDF · 8 pages · 1.4 MB</dd></div>
                  <div><dt>Updated</dt><dd>16 Oct 2026</dd></div>
                  <div><dt>Owner</dt><dd>Nora</dd></div>
                </dl>
              </Panel>
            )}
          </Drawer.Root>
        </Drawer.Indent>
      </div>
    </Drawer.Provider>
  );
}

export function NonModalDemo() {
  const [email, setEmail] = React.useState("Subject: Meet your everyday trail companion\n\nHi Alex,\n\nMeet Trailpack, our lightweight 14L daypack for your morning commute and the long way home. Made with recycled nylon, it keeps your essentials close without weighing you down.\n\nTake a look at the new collection.\n\nNora");
  const [draft, setDraft] = React.useState("");
  const [messages, setMessages] = React.useState<{ id: string; actor: "user" | "assistant"; text: string }[]>([
    { id: "email-user", actor: "user", text: "Help me make this launch email more concise." },
    { id: "email-assistant", actor: "assistant", text: "Try a shorter opening: “Meet Trailpack. A lightweight 14L daypack for your commute and the long way home.” Keep one clear invitation at the end." },
  ]);
  const nextTurn = React.useRef(1);
  return (
    <div className="drawer-workspace">
      <Textarea
        variant="ghost"
        aria-label="Launch email"
        rows={12}
        value={email}
        onChange={(event) => setEmail(event.target.value)}
      />
      <Drawer.Root swipeDirection="right" modal={false} disablePointerDismissal>
        <Drawer.Trigger render={<Button variant="outline" />}>
          Open writing assistant
        </Drawer.Trigger>
        <Drawer.Portal>
          <Drawer.Viewport className="ui-drawer-viewport--right ui-drawer-viewport--nonmodal">
            <Drawer.Popup>
              <Drawer.Content>
                <Drawer.Header>
                  <Drawer.Title>Writing assistant</Drawer.Title>
                  <Drawer.Close render={<IconButton variant="ghost" aria-label="Close writing assistant" icon={<X />} />} />
                </Drawer.Header>
                <Drawer.Core className="drawer-assistant">
                  <Conversation label="Writing assistant conversation" className="drawer-assistant-conversation">
                    <ConversationContent style={{ alignContent: "start" }}>
                      {messages.map((message) => <ConversationItem key={message.id} id={message.id}>
                        <Message actor={message.actor}>
                          <MessageBody>{message.text}</MessageBody>
                        </Message>
                      </ConversationItem>)}
                    </ConversationContent>
                    <ConversationScrollButton />
                  </Conversation>
                  <Composer
                    value={draft}
                    onValueChange={setDraft}
                    onSubmit={({ text }) => {
                      if (!text.trim()) return;
                      const turn = nextTurn.current++;
                      setMessages((current) => [...current,
                        { id: `email-request-${turn}`, actor: "user", text },
                        { id: `email-reply-${turn}`, actor: "assistant", text: `Here is a concise version of your current draft:\n\n${email.split("\n").filter(Boolean).slice(0, 3).join("\n\n")}\n\nExplore the new collection.` },
                      ]);
                      setDraft("");
                    }}
                  >
                    <ComposerInput aria-label="Message writing assistant" placeholder="Ask for a revision…" />
                    <ComposerToolbar>
                      <ComposerSubmit aria-label="Send message" />
                    </ComposerToolbar>
                  </Composer>
                </Drawer.Core>
              </Drawer.Content>
            </Drawer.Popup>
          </Drawer.Viewport>
        </Drawer.Portal>
      </Drawer.Root>
    </div>
  );
}

const workspaceLinks = [
  { name: "Campaigns", icon: LayoutDashboard },
  { name: "Assets", icon: Images },
  { name: "Conversations", icon: MessageCircle },
  { name: "Settings", icon: Settings },
];
export function MobileNavigationDemo() {
  const [view, setView] = React.useState("Campaigns");
  return (
    <div className="drawer-workspace">
      <Drawer.Root swipeDirection="left">
        <Drawer.Trigger render={<Button variant="outline" />}>
          <Menu aria-hidden="true" /> Open menu
        </Drawer.Trigger>
        <Drawer.Portal>
          <Drawer.Viewport className="ui-drawer-viewport--left">
            <Drawer.Backdrop />
            <Drawer.Popup style={{ "--drawer-width": "280px" } as React.CSSProperties}>
              <Drawer.Content>
                <Drawer.Header>
                  <div>
                    <Drawer.Title>Fieldwork</Drawer.Title>
                    <Drawer.Description>Team workspace</Drawer.Description>
                  </div>
                  <Drawer.Close
                    render={
                      <IconButton
                        variant="ghost"
                        icon={<X />}
                        aria-label="Close workspace menu"
                      />
                    }
                  />
                </Drawer.Header>
                <Drawer.Core>
                  <nav className="drawer-nav" aria-label="Workspace">
                    {workspaceLinks.map(({ name, icon: Icon }) => (
                        <Drawer.Close
                          key={name}
                          onClick={() => setView(name)}
                          render={
                            <Button
                              variant="ghost"
                              className="drawer-nav-link"
                              aria-current={view === name ? "page" : undefined}
                            />
                          }
                        >
                          <span className="drawer-nav-icon" aria-hidden="true">
                            <Icon size={16} />
                          </span>
                          {name}
                        </Drawer.Close>
                    ))}
                  </nav>
                  <div className="drawer-document">
                    <h3>Recent campaigns</h3>
                    <nav className="drawer-nav" aria-label="Recent campaigns">
                      {["Trailpack spring launch", "Autumn layers"].map(
                        (name) => (
                          <Drawer.Close
                            key={name}
                            onClick={() => setView(name)}
                            render={
                              <Button
                                variant="ghost"
                                className="drawer-nav-link"
                                aria-current={view === name ? "page" : undefined}
                              />
                            }
                          >
                            <span className="drawer-nav-icon" aria-hidden="true">
                              <Folder size={16} />
                            </span>
                            {name}
                          </Drawer.Close>
                        ),
                      )}
                    </nav>
                  </div>
                </Drawer.Core>
                <Drawer.Footer>
                  <Drawer.Close render={<Button variant="outline" />}>
                    Close
                  </Drawer.Close>
                </Drawer.Footer>
              </Drawer.Content>
            </Drawer.Popup>
          </Drawer.Viewport>
        </Drawer.Portal>
      </Drawer.Root>
      <PreviewSkeleton />
    </div>
  );
}

export function SwipeOpenDemo() {
  const [scene, setScene] = React.useState<HTMLDivElement | null>(null);
  return (
    <div className="ui-drawer-swipe-scene" ref={setScene}>
      <Drawer.Root swipeDirection="right" modal={false}>
        <div className="drawer-scene-page">
          <PreviewSkeleton />
          <Drawer.Trigger render={<Button variant="outline" />}>
            Swipe to open
          </Drawer.Trigger>
        </div>
        <Drawer.SwipeArea aria-label="Open source details from right edge" />
        {scene && (
          <CloseablePanel
            side="right"
            title="Source details"
            description="Trailpack launch brief.pdf"
            container={scene}
            contained
          >
            <SourceDocument />
          </CloseablePanel>
        )}
      </Drawer.Root>
    </div>
  );
}

export function KeyboardDraftDemo() {
  const [draft, setDraft] = React.useState("");
  return (
    <Drawer.Root>
      <Drawer.Trigger render={<Button variant="outline" />}>
        Reply to note
      </Drawer.Trigger>
      <Drawer.VirtualKeyboardProvider>
        <CloseablePanel
          title="Reply"
          footer={
            <Drawer.Close render={<Button variant="outline" />}>
              Done
            </Drawer.Close>
          }
        >
          <Field.Root>
            <Field.Label>Your reply</Field.Label>
            <Input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
            />
          </Field.Root>
        </CloseablePanel>
      </Drawer.VirtualKeyboardProvider>
    </Drawer.Root>
  );
}

export function CloseConfirmationDemo() {
  const [open, setOpen] = React.useState(false);
  const [confirm, setConfirm] = React.useState(false);
  const [draft, setDraft] = React.useState("");
  const [saved, setSaved] = React.useState("");
  return (
    <div className="ui-stack">
      <Drawer.Root
        open={open}
        onOpenChange={(next, details) => {
          if (!next && draft !== saved) {
            details.cancel();
            setConfirm(true);
          } else setOpen(next);
        }}
      >
        <Drawer.Trigger render={<Button variant="outline" />}>
          Write a message
        </Drawer.Trigger>
        <Drawer.Portal>
          <Drawer.Viewport>
            <Drawer.Backdrop />
            <Drawer.Popup>
              <Drawer.Content>
                <Drawer.Header>
                  <Drawer.Title>New message</Drawer.Title>
                  <Drawer.Close
                    aria-label="Close editor"
                    render={
                      <IconButton
                        variant="ghost"
                        aria-label="Close editor"
                        icon={<X size={16} />}
                      />
                    }
                  />
                </Drawer.Header>
                <Drawer.Core>
                  <Field.Root>
                    <Field.Label>Message</Field.Label>
                    <Input
                      value={draft}
                      onChange={(event) => setDraft(event.target.value)}
                    />
                  </Field.Root>
                </Drawer.Core>
                <Drawer.Footer>
                  <Button
                    variant="solid"
                    disabled={!draft.trim()}
                    onClick={() => {
                      setSaved(draft);
                      setOpen(false);
                    }}
                  >
                    Save draft
                  </Button>
                </Drawer.Footer>
                <AlertDialog.Root open={confirm} onOpenChange={setConfirm}>
                  <AlertDialog.Portal>
                    <AlertDialog.Backdrop />
                    <AlertDialog.Popup>
                      <AlertDialog.Header><AlertDialog.Title>Discard this draft?</AlertDialog.Title>
                      <AlertDialog.Description>
                        The message has not been saved.
                      </AlertDialog.Description></AlertDialog.Header>
                      <AlertDialog.Footer>
                        <AlertDialog.Close
                          render={<Button variant="outline" />}
                        >
                          Keep editing
                        </AlertDialog.Close>
                        <Button
                          variant="destructive"
                          onClick={() => {
                            setConfirm(false);
                            setDraft("");
                            setOpen(false);
                          }}
                        >
                          Discard
                        </Button>
                      </AlertDialog.Footer>
                    </AlertDialog.Popup>
                  </AlertDialog.Portal>
                </AlertDialog.Root>
              </Drawer.Content>
            </Drawer.Popup>
          </Drawer.Viewport>
        </Drawer.Portal>
      </Drawer.Root>
      {saved && <p role="status">Saved draft: {saved}</p>}
    </div>
  );
}

export function ActionSheetDemo() {
  const [open, setOpen] = React.useState(false);
  const [favorite, setFavorite] = React.useState(false);
  const [archived, setArchived] = React.useState(false);
  const [feedback, setFeedback] = React.useState("");
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(
        new URL("/components/drawer#action-sheet", window.location.origin).href,
      );
      setFeedback("Link copied");
      setOpen(false);
    } catch {
      setFeedback("Could not copy the link. Try again.");
      setOpen(false);
    }
  };
  return (
    <div className="ui-stack">
      <Drawer.Root open={open} onOpenChange={setOpen}>
        <Drawer.Trigger render={<Button variant="outline" />}>
          Conversation actions
        </Drawer.Trigger>
        <Drawer.Portal>
          <Drawer.Viewport>
            <Drawer.Backdrop />
            <Drawer.Popup
              className="ui-drawer--action-sheet"
              grip={false}
              aria-label="Conversation actions"
            >
              <Drawer.Content>
                <ButtonGroup
                  orientation="vertical"
                  aria-label="Conversation actions"
                >
                  <ButtonGroup
                    orientation="vertical"
                    aria-label="Share and organize"
                  >
                    <Button
                      variant="outline"
                      onClick={() => {
                        void copyLink();
                      }}
                    >
                      Copy link
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setFavorite(!favorite);
                        setFeedback(
                          favorite
                            ? "Removed from favorites"
                            : "Added to favorites",
                        );
                        setOpen(false);
                      }}
                    >
                      {favorite ? "Remove from favorites" : "Add to favorites"}
                    </Button>
                  </ButtonGroup>
                  <ButtonGroup
                    orientation="vertical"
                    aria-label="Conversation management"
                  >
                    <Button
                      variant="outline"
                      onClick={() => {
                        setArchived(!archived);
                        setFeedback(
                          archived
                            ? "Conversation restored"
                            : "Conversation archived",
                        );
                        setOpen(false);
                      }}
                    >
                      {archived
                        ? "Restore conversation"
                        : "Archive conversation"}
                    </Button>
                  </ButtonGroup>
                  <ButtonGroup
                    orientation="vertical"
                    aria-label="Dismiss actions"
                  >
                    <Drawer.Close render={<Button variant="outline" />}>
                      Cancel
                    </Drawer.Close>
                  </ButtonGroup>
                </ButtonGroup>
              </Drawer.Content>
            </Drawer.Popup>
          </Drawer.Viewport>
        </Drawer.Portal>
      </Drawer.Root>
      {feedback && !open && (
        <p role={feedback.startsWith("Could not") ? "alert" : "status"}>
          {feedback}
        </p>
      )}
    </div>
  );
}

const detached = Drawer.createHandle<{ document: DocumentKey }>();
export function DetachedDemo() {
  return (
    <>
      <div className="ui-row">
        {(
          Object.entries(documents) as [
            DocumentKey,
            (typeof documents)[DocumentKey],
          ][]
        ).map(([key, source]) => (
          <Drawer.Trigger
            key={key}
            handle={detached}
            payload={{ document: key }}
            render={<Button variant="outline" />}
          >
            {source.title}
          </Drawer.Trigger>
        ))}
      </div>
      <Drawer.Root handle={detached} swipeDirection="right">
        {({ payload }) => (
          <CloseablePanel
            side="right"
            title={documents[payload?.document ?? "brief"].title}
            description="Fieldwork · Spring 2027"
            footer={
              <Drawer.Close render={<Button variant="outline" />}>
                Done
              </Drawer.Close>
            }
          >
            <SourceDocument document={payload?.document ?? "brief"} />
          </CloseablePanel>
        )}
      </Drawer.Root>
    </>
  );
}

export function ResponsiveDemo() {
  const [narrow, setNarrow] = React.useState(false);
  React.useEffect(() => {
    const query = window.matchMedia("(max-width: 600px)");
    const update = () => setNarrow(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  const side = narrow ? "bottom" : "right";
  return (
    <Drawer.Root swipeDirection={narrow ? "down" : "right"}>
      <Drawer.Trigger render={<Button variant="outline" />}>
        Open responsive details
      </Drawer.Trigger>
      <CloseablePanel
        side={side}
        title="Trailpack launch brief"
        description="Fieldwork · Spring 2027"
      >
        <SourceDocument />
      </CloseablePanel>
    </Drawer.Root>
  );
}
