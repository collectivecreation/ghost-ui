import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Check, ChevronDown, ChevronRight, Code2, Copy, Download, FileText, Globe, MoreHorizontal, Trash2, Type } from "lucide-react";
import { Button, IconButton } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import { Skeleton } from "@/components/ui/skeleton";
import "./dropdown-menu-examples.css";

const RESPONSE = "The release is ready for review. The remaining work is documentation and accessibility checks.";

function useCopy() {
  const [feedback, setFeedback] = useState("");
  const [failed, setFailed] = useState(false);
  const copy = async (text: string) => {
    try { await navigator.clipboard.writeText(text); setFailed(false); setFeedback("Copied"); }
    catch { setFailed(true); setFeedback("Could not copy. Try again."); }
  };
  return { copy, feedback: feedback ? <span className="dropdown-demo__feedback" role={failed ? "alert" : "status"}>{feedback}</span> : null };
}

function Shell({ children, label, finalFocus }: { children: ReactNode; label: string; finalFocus?: boolean }) {
  return <DropdownMenu.Portal><DropdownMenu.Positioner><DropdownMenu.Popup aria-label={label} finalFocus={finalFocus}>{children}</DropdownMenu.Popup></DropdownMenu.Positioner></DropdownMenu.Portal>;
}
function CheckMark() { return <DropdownMenu.CheckboxItemIndicator><Check aria-hidden="true" /></DropdownMenu.CheckboxItemIndicator>; }
function SingleChoiceMark() { return <DropdownMenu.RadioItemIndicator><Check aria-hidden="true" /></DropdownMenu.RadioItemIndicator>; }
function Preference({ children, checked, onCheckedChange }: { children: ReactNode; checked: boolean; onCheckedChange: (checked: boolean) => void }) {
  return <DropdownMenu.CheckboxItem checked={checked} closeOnClick={false} onCheckedChange={onCheckedChange}>{children}<CheckMark /></DropdownMenu.CheckboxItem>;
}
function SingleChoice({ value, children }: { value: string; children: ReactNode }) {
  return <DropdownMenu.RadioItem value={value}>{children}<SingleChoiceMark /></DropdownMenu.RadioItem>;
}

export function MenuPreview() {
  const { copy, feedback } = useCopy();
  return <div className="dropdown-demo__stack"><DropdownMenu.Root>
    <DropdownMenu.Trigger render={<Button variant="outline" />}>Response actions<ChevronDown aria-hidden="true" /></DropdownMenu.Trigger>
    <Shell label="Response actions"><DropdownMenu.Item onClick={() => copy(RESPONSE)}>Copy response</DropdownMenu.Item><DropdownMenu.Item>Export text</DropdownMenu.Item></Shell>
  </DropdownMenu.Root>{feedback}</div>;
}
export function GroupLabels() {
  return <DropdownMenu.Root>
    <DropdownMenu.Trigger render={<IconButton variant="ghost" icon={<MoreHorizontal aria-hidden="true" />} aria-label="Open actions" />} />
    <Shell label="Actions">
      <DropdownMenu.Group><DropdownMenu.GroupLabel>Actions</DropdownMenu.GroupLabel>
        <DropdownMenu.Item>Rename</DropdownMenu.Item><DropdownMenu.Item>Duplicate</DropdownMenu.Item><DropdownMenu.Item>Archive</DropdownMenu.Item>
      </DropdownMenu.Group>
      <DropdownMenu.Separator />
      <DropdownMenu.Group><DropdownMenu.GroupLabel>Share</DropdownMenu.GroupLabel>
        <DropdownMenu.Item>Copy link</DropdownMenu.Item><DropdownMenu.Item>Export</DropdownMenu.Item>
      </DropdownMenu.Group>
    </Shell>
  </DropdownMenu.Root>;
}

export function IconsShortcuts() {
  const { copy, feedback } = useCopy();
  const [open, setOpen] = useState(false);
  const copyResponse = () => { void copy(RESPONSE); setOpen(false); };
  const exportText = () => setOpen(false);
  return <div className="dropdown-demo__stack"><DropdownMenu.Root open={open} onOpenChange={setOpen}>
    <DropdownMenu.Trigger>Response actions<ChevronDown aria-hidden="true" /></DropdownMenu.Trigger>
    <DropdownMenu.Portal><DropdownMenu.Positioner><DropdownMenu.Popup aria-label="Response actions" onKeyDown={event => {
      if (!event.repeat && !event.nativeEvent.isComposing && !event.altKey && !event.shiftKey && (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "c") { event.preventDefault(); copyResponse(); }
      if (!event.repeat && !event.nativeEvent.isComposing && !event.altKey && (event.metaKey || event.ctrlKey) && event.shiftKey && event.key.toLowerCase() === "e") { event.preventDefault(); exportText(); }
    }}>
      <DropdownMenu.Item aria-keyshortcuts="Meta+c Control+c" onClick={copyResponse}><Copy aria-hidden="true" />Copy response<KbdGroup><Kbd variant="plain" keyName="Command" /><Kbd variant="plain">C</Kbd></KbdGroup></DropdownMenu.Item>
      <DropdownMenu.Item aria-keyshortcuts="Meta+Shift+e Control+Shift+e" onClick={exportText}><Download aria-hidden="true" />Export text<KbdGroup><Kbd variant="plain" keyName="Shift" /><Kbd variant="plain" keyName="Command" /><Kbd variant="plain">E</Kbd></KbdGroup></DropdownMenu.Item>
    </DropdownMenu.Popup></DropdownMenu.Positioner></DropdownMenu.Portal>
  </DropdownMenu.Root>{feedback}</div>;
}

export function CheckboxPreferences() {
  const [sources, setSources] = useState(true); const [timestamps, setTimestamps] = useState(false); const [follow, setFollow] = useState(true);
  return <DropdownMenu.Root><DropdownMenu.Trigger render={<Button variant="outline" />}>View<ChevronDown aria-hidden="true" /></DropdownMenu.Trigger>
    <Shell label="Response display"><Preference checked={sources} onCheckedChange={setSources}>Show sources</Preference><Preference checked={timestamps} onCheckedChange={setTimestamps}>Show timestamps</Preference><Preference checked={follow} onCheckedChange={setFollow}>Auto-scroll</Preference></Shell>
  </DropdownMenu.Root>;
}
export function CheckboxesWithIcons() {
  const [web, setWeb] = useState(true); const [code, setCode] = useState(false); const [files, setFiles] = useState(true);
  return <DropdownMenu.Root><DropdownMenu.Trigger render={<Button variant="outline" />}>Tools<ChevronDown aria-hidden="true" /></DropdownMenu.Trigger>
    <Shell label="Available tools"><Preference checked={web} onCheckedChange={setWeb}><Globe aria-hidden="true" />Web search</Preference><Preference checked={code} onCheckedChange={setCode}><Code2 aria-hidden="true" />Code execution</Preference><Preference checked={files} onCheckedChange={setFiles}><FileText aria-hidden="true" />Workspace files</Preference></Shell>
  </DropdownMenu.Root>;
}
export function RadioGroup() {
  const [value, setValue] = useState("balanced");
  return <DropdownMenu.Root><DropdownMenu.Trigger render={<Button variant="outline" />}>Response style<ChevronDown aria-hidden="true" /></DropdownMenu.Trigger>
    <Shell label="Response style"><DropdownMenu.RadioGroup value={value} onValueChange={setValue}><SingleChoice value="concise">Concise</SingleChoice><SingleChoice value="balanced">Balanced</SingleChoice><SingleChoice value="detailed">Detailed</SingleChoice></DropdownMenu.RadioGroup></Shell>
  </DropdownMenu.Root>;
}
export function RadioGroupWithIcons() {
  const [value, setValue] = useState("markdown");
  return <DropdownMenu.Root><DropdownMenu.Trigger render={<Button variant="outline" />}>Output format<ChevronDown aria-hidden="true" /></DropdownMenu.Trigger>
    <Shell label="Output format"><DropdownMenu.RadioGroup value={value} onValueChange={setValue}><SingleChoice value="text"><Type aria-hidden="true" />Plain text</SingleChoice><SingleChoice value="markdown"><FileText aria-hidden="true" />Markdown</SingleChoice><SingleChoice value="json"><Code2 aria-hidden="true" />JSON</SingleChoice></DropdownMenu.RadioGroup></Shell>
  </DropdownMenu.Root>;
}

export function NestedMenus() {
  const [destination, setDestination] = useState("Research");
  const { copy, feedback } = useCopy();
  return <div className="dropdown-demo__stack"><DropdownMenu.Root><DropdownMenu.Trigger render={<Button variant="outline" />}>Actions<ChevronDown aria-hidden="true" /></DropdownMenu.Trigger>
    <Shell label="Response actions"><DropdownMenu.Item onClick={() => copy(RESPONSE)}>Copy response</DropdownMenu.Item>
      <DropdownMenu.SubmenuRoot><DropdownMenu.SubmenuTrigger>Move to<ChevronRight aria-hidden="true" /></DropdownMenu.SubmenuTrigger>
        <DropdownMenu.Portal><DropdownMenu.Positioner><DropdownMenu.Popup aria-label="Move destination">
          <DropdownMenu.RadioGroup value={destination} onValueChange={setDestination}>
            <SingleChoice value="Product">Product</SingleChoice><SingleChoice value="Research">Research</SingleChoice><SingleChoice value="Archive">Archive</SingleChoice>
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Popup></DropdownMenu.Positioner></DropdownMenu.Portal>
      </DropdownMenu.SubmenuRoot>
    </Shell>
  </DropdownMenu.Root>{feedback}</div>;
}
export function DetachedTrigger() {
  const handle = useMemo(() => DropdownMenu.createHandle(), []);
  const { copy, feedback } = useCopy();
  return <div className="dropdown-demo__stack"><DropdownMenu.Trigger handle={handle} render={<Button variant="outline" />}>Response actions<ChevronDown aria-hidden="true" /></DropdownMenu.Trigger>
    <DropdownMenu.Root handle={handle}><Shell label="Response actions"><DropdownMenu.Item onClick={() => copy(RESPONSE)}>Copy response</DropdownMenu.Item><DropdownMenu.Item>Export text</DropdownMenu.Item></Shell></DropdownMenu.Root>
    {feedback}
  </div>;
}
export function MultipleTriggers() {
  const handle = useMemo(() => DropdownMenu.createHandle<{ id: number }>(), []);
  return <div className="dropdown-demo__rows">
    {["60%", "45%"].map((width, index) => <div key={width} className="dropdown-demo__row">
      <div className="dropdown-demo__subject"><Skeleton animation="none" style={{ width }} /></div>
      <DropdownMenu.Trigger handle={handle} payload={{ id: index + 1 }} render={<IconButton variant="ghost" icon={<MoreHorizontal aria-hidden="true" />} aria-label={`Open actions for item ${index + 1}`} />} />
    </div>)}
    <DropdownMenu.Root handle={handle}>{({ payload }) => payload ? <Shell label={`Item ${payload.id} actions`}>
      <DropdownMenu.Item>Rename</DropdownMenu.Item><DropdownMenu.Item>Duplicate</DropdownMenu.Item><DropdownMenu.Item>Archive</DropdownMenu.Item>
    </Shell> : null}</DropdownMenu.Root>
  </div>;
}

export function ArrowExample() {
  const { copy, feedback } = useCopy();
  return <div className="dropdown-demo__stack"><DropdownMenu.Root><DropdownMenu.Trigger render={<Button variant="outline" />}>Response actions<ChevronDown aria-hidden="true" /></DropdownMenu.Trigger>
    <DropdownMenu.Portal><DropdownMenu.Positioner align="center" sideOffset={10} arrowPadding={12}><DropdownMenu.Popup aria-label="Response actions">
      <DropdownMenu.Arrow />
      <DropdownMenu.Viewport><DropdownMenu.Item onClick={() => copy(RESPONSE)}>Copy response</DropdownMenu.Item><DropdownMenu.Item>Export text</DropdownMenu.Item></DropdownMenu.Viewport>
    </DropdownMenu.Popup></DropdownMenu.Positioner></DropdownMenu.Portal>
  </DropdownMenu.Root>{feedback}</div>;
}

function WorkspaceMenu() {
  const [workspace, setWorkspace] = useState("Design team");
  const [panel, setPanel] = useState<"settings" | "members" | null>(null); const [draft, setDraft] = useState(workspace);
  const [members, setMembers] = useState(["demo@example.com", "maya@example.com"]); const [email, setEmail] = useState("");
  const triggerRef = useRef<HTMLButtonElement>(null);
  const settings = () => { setDraft(workspace); setPanel("settings"); };
  return <>
    <DropdownMenu.Root><DropdownMenu.Trigger ref={triggerRef} openOnHover render={<Button variant="outline" />}>{workspace}<ChevronDown aria-hidden="true" /></DropdownMenu.Trigger>
      <Shell label={`${workspace} options`} finalFocus={panel === null}>
        <DropdownMenu.Item onClick={settings}>Workspace settings</DropdownMenu.Item><DropdownMenu.Item onClick={() => setPanel("members")}>Manage members</DropdownMenu.Item>
      </Shell>
    </DropdownMenu.Root>
    <Dialog.Root open={panel !== null} onOpenChange={open => { if (!open) setPanel(null); }}><Dialog.Portal><Dialog.Backdrop /><Dialog.Viewport><Dialog.Popup finalFocus={triggerRef}>
      <Dialog.Title>{panel === "members" ? "Members" : "Workspace settings"}</Dialog.Title>
      {panel === "members" ? <><ul className="dropdown-demo__members">{members.map(member => <li key={member}>{member}</li>)}</ul>
        <form className="dropdown-demo__form" onSubmit={event => { event.preventDefault(); const next = email.trim(); if (next && !members.includes(next)) setMembers(old => [...old, next]); setEmail(""); }}>
          <Field.Root><Field.Label>Email</Field.Label><Input type="email" required value={email} onValueChange={setEmail} /></Field.Root><Button type="submit">Add member</Button>
        </form></> : <form className="dropdown-demo__form" onSubmit={event => { event.preventDefault(); if (draft.trim()) { setWorkspace(draft.trim()); setPanel(null); } }}>
        <Field.Root><Field.Label>Workspace name</Field.Label><Input required value={draft} onValueChange={setDraft} /></Field.Root><Button type="submit">Save changes</Button>
      </form>}
      <Dialog.Close render={<Button variant="ghost" />}>Close</Dialog.Close>
    </Dialog.Popup></Dialog.Viewport></Dialog.Portal></Dialog.Root>
  </>;
}
export function HoverActions() { return <WorkspaceMenu />; }

export function DestructiveCommand() {
  const [deleted, setDeleted] = useState(false); const host = useRef<HTMLDivElement>(null);
  const didDelete = useRef(false);
  useEffect(() => { if (didDelete.current) { didDelete.current = false; host.current?.querySelector<HTMLButtonElement>("button")?.focus(); } }, [deleted]);
  return <div ref={host} className="dropdown-demo__rows">{deleted ? <Button variant="ghost" onClick={() => { didDelete.current = true; setDeleted(false); }}>Undo deletion</Button> : <DropdownMenu.Root>
    <div className="dropdown-demo__row"><span className="dropdown-demo__subject">Planning the release</span><DropdownMenu.Trigger render={<IconButton variant="ghost" icon={<MoreHorizontal aria-hidden="true" />} aria-label="Open conversation actions" />} /></div>
    <Shell label="Conversation actions"><DropdownMenu.Item>Export</DropdownMenu.Item><DropdownMenu.Separator /><DropdownMenu.Item data-variant="destructive" onClick={() => { didDelete.current = true; setDeleted(true); }}><Trash2 aria-hidden="true" />Delete conversation</DropdownMenu.Item></Shell>
  </DropdownMenu.Root>}</div>;
}

const examples = {
  preview: MenuPreview,
  "icons-shortcuts": IconsShortcuts, "checkbox-preferences": CheckboxPreferences,
  "checkbox-icons": CheckboxesWithIcons, "radio-group": RadioGroup, "radio-icons": RadioGroupWithIcons, "group-labels": GroupLabels,
  submenu: NestedMenus, "hover-actions": HoverActions, "detached-trigger": DetachedTrigger, "multiple-triggers": MultipleTriggers,
  arrow: ArrowExample, destructive: DestructiveCommand,
};
export default function Demo({ example = "preview" }: { example?: keyof typeof examples }) { const Component = examples[example]; return <Component />; }
