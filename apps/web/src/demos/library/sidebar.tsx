import {useRef, useState, type ReactNode} from "react";
import {ChevronDown, Ellipsis, Folder, GripVertical, MessageCircle, PanelLeft, PanelRight, Pin, Plus, Search, X} from "lucide-react";
import {Avatar} from "@/components/ui/avatar";
import {Badge} from "@/components/ui/badge";
import {Button} from "@/components/ui/button";
import {Chat, ChatContent, ChatFooter} from "@/components/ui/chat";
import {Collapsible} from "@/components/ui/collapsible";
import {Composer, ComposerInput, ComposerSubmit, ComposerToolbar} from "@/components/ui/composer";
import {Drawer} from "@/components/ui/drawer";
import {DropdownMenu} from "@/components/ui/dropdown-menu";
import {Item} from "@/components/ui/item";
import {Message, MessageBody} from "@/components/ui/message";
import {Sidebar, type SidebarState} from "@/components/ui/sidebar";
import "./sidebar-demo.css";

const initialProjects = [
  {id:"launch", name:"Spring launch", created:"Nov 12", date:"2026-11-12", pinned:true},
  {id:"research", name:"Customer research", created:"Nov 9", date:"2026-11-09", pinned:true},
  {id:"editorial", name:"Editorial calendar", created:"Nov 5", date:"2026-11-05", pinned:false},
  {id:"studio", name:"Studio operations", created:"Oct 28", date:"2026-10-28", pinned:false},
];

const initialThreads = [
  {id:"brief", prompt:"Help me outline a launch brief", age:"2 days ago", answer:"Start with the audience, the problem, and the change you want them to make.", followup:"What should the first draft include?", detail:"Write a one-sentence goal, three talking points, and a short list of open questions."},
  {id:"notes", prompt:"Summarize the interview notes", age:"5 days ago", answer:"The requests cluster around setup, sharing, and finding past work.", followup:"Which theme came up most?", detail:"Setup came up most often. People want a clear first step and a way to return to it."},
  {id:"ideas", prompt:"Brainstorm ideas for the next newsletter", age:"10 days ago", answer:"Try a short case study, a walkthrough, or a behind-the-scenes note.", followup:"Which one works for a short issue?", detail:"Use the walkthrough. One screenshot and three steps are enough for a useful issue."},
];

type Project = (typeof initialProjects)[number];
type Thread = (typeof initialThreads)[number];
type Page = "home" | "projects" | "chats" | Thread;
function GhostWordmark() {
  return <span className="sidebar-demo__logo" aria-label="Ghost Chat">
    <picture><source media="(prefers-color-scheme: dark)" srcSet="/images/sidebar/ghost-mark-dark.svg"/><img src="/images/sidebar/ghost-mark.svg" width="24" height="24" alt=""/></picture>
    <Sidebar.ItemLabel>ghost<span> chat</span></Sidebar.ItemLabel>
  </span>;
}

function NavigationSection({label, icon, active, onSelect, count, children}: {
  label:string; icon:ReactNode; active:boolean; onSelect:()=>void; count?:number; children:ReactNode;
}) {
  return <Collapsible.Root variant="plain" defaultOpen>
    <div className="sidebar-demo__section">
      <Sidebar.Item href={label === "Projects" ? "#projects" : "#chats"} aria-current={active ? "page" : undefined} onClick={event => {event.preventDefault();onSelect();}}>
        {icon}<Sidebar.ItemLabel>{label}</Sidebar.ItemLabel>
        {count !== undefined && <Badge className="sidebar-demo__count" kind="counter" variant="subtle" size="sm" label={`${count} projects`}>{count}</Badge>}
      </Sidebar.Item>
      <Sidebar.ExpandedOnly className="sidebar-demo__section-end">
        <Collapsible.Trigger render={<Button variant="ghost" size="xs" shape="square"/>} aria-label={`Toggle ${label.toLowerCase()}`}><ChevronDown aria-hidden="true"/></Collapsible.Trigger>
      </Sidebar.ExpandedOnly>
    </div>
    <Sidebar.ExpandedOnly><Collapsible.Panel className="sidebar-demo__group">{children}</Collapsible.Panel></Sidebar.ExpandedOnly>
  </Collapsible.Root>;
}

function ProjectDirectory({projects, togglePin, startDrag, drop}: {
  projects:Project[]; togglePin:(id:string)=>void; startDrag:(id:string)=>React.HTMLAttributes<HTMLElement>;
  drop:(id:string)=>React.HTMLAttributes<HTMLElement>;
}) {
  function row(project:Project) {
    return <Item.Root key={project.id} size="sm" className="sidebar-demo__directory-row" {...(project.pinned ? drop(project.id) : {})}>
      <Item.Media><span className="sidebar-demo__project-icon" aria-hidden="true" {...(project.pinned ? startDrag(project.id) : {})}><Folder/>{project.pinned && <GripVertical/>}</span></Item.Media>
      <Item.Content><Item.Title><Button className="sidebar-demo__destination" variant="ghost">{project.name}</Button></Item.Title></Item.Content>
      <Item.Actions>
        <time dateTime={project.date}>{project.created}</time>
        {project.pinned
          ? <Button variant="ghost" size="xs" shape="square" aria-label={`Unpin ${project.name}`} aria-pressed onClick={() => togglePin(project.id)}><Pin aria-hidden="true"/></Button>
          : <DropdownMenu.Root>
            <DropdownMenu.Trigger render={<Button variant="ghost" size="xs" shape="square"/>} aria-label={`Actions for ${project.name}`}><Ellipsis aria-hidden="true"/></DropdownMenu.Trigger>
            <DropdownMenu.Portal><DropdownMenu.Positioner align="end"><DropdownMenu.Popup>
              <DropdownMenu.Item onClick={() => togglePin(project.id)}><Pin aria-hidden="true"/>Pin project</DropdownMenu.Item>
            </DropdownMenu.Popup></DropdownMenu.Positioner></DropdownMenu.Portal>
          </DropdownMenu.Root>}
      </Item.Actions>
    </Item.Root>;
  }
  const pinned = projects.filter(project => project.pinned);
  return <div className="sidebar-demo__directory">
    {pinned.length > 0 && <section><h3>Pinned projects</h3><Item.Group>{pinned.map(row)}</Item.Group></section>}
    <section><h3>All projects</h3><Item.Group>{projects.map(row)}</Item.Group></section>
  </div>;
}

function ChatComposer({onSend, readOnly = false}: {onSend:(text:string)=>void; readOnly?:boolean}) {
  return <Composer label={readOnly ? "Archived conversation" : "Message Ghost Chat"} initialRows={1} maxRows={3} readOnly={readOnly} onSubmit={({text}) => onSend(text)}>
    <ComposerInput placeholder={readOnly ? "Read-only conversation" : "Ask anything"}/>
    <ComposerToolbar><ComposerSubmit aria-label="Send message"/></ComposerToolbar>
  </Composer>;
}

function Content({page, threads, onSend}: {page:Page; threads:Thread[]; onSend:(text:string)=>void}) {
  if (typeof page === "object") return <Chat label={page.prompt} className="sidebar-demo__transcript">
    <ChatContent>
      <Message actor="user"><MessageBody>{page.prompt}</MessageBody></Message>
      {page.answer && <>
        <Message actor="assistant"><MessageBody>{page.answer}</MessageBody></Message>
        <Message actor="user"><MessageBody>{page.followup}</MessageBody></Message>
        <Message actor="assistant"><MessageBody>{page.detail}</MessageBody></Message>
      </>}
    </ChatContent>
    <ChatFooter><ChatComposer readOnly onSend={onSend}/></ChatFooter>
  </Chat>;
  if (page === "chats") return <div className="sidebar-demo__directory">
    <ChatComposer onSend={onSend}/>
    <Item.Group>{threads.map(thread => <Item.Root key={thread.id} size="sm" className="sidebar-demo__directory-row">
      <Item.Content><Item.Title><Button variant="ghost" className="sidebar-demo__destination">{thread.prompt}</Button></Item.Title></Item.Content>
      <Item.Actions>{thread.age}</Item.Actions>
    </Item.Root>)}</Item.Group>
  </div>;
  return <div className="sidebar-demo__home"><h2>What can I help with?</h2><ChatComposer onSend={onSend}/></div>;
}

function PanelControls({side}: {side:"left"|"right"}) {
  const {peek, setPeek} = Sidebar.useSidebar();
  const PanelIcon = side === "right" ? PanelRight : PanelLeft;
  if (peek) return <>
    <Sidebar.Trigger aria-label="Keep sidebar open" targetState="expanded"><PanelIcon aria-hidden="true"/></Sidebar.Trigger>
    <Button variant="ghost" size="sm" shape="square" aria-label="Dismiss sidebar preview" onClick={() => setPeek(false)}><X aria-hidden="true"/></Button>
  </>;
  return <Sidebar.Trigger aria-label="Toggle navigation"><PanelIcon aria-hidden="true"/></Sidebar.Trigger>;
}

function Workspace({defaultState = "expanded", collapseTo = "hidden", outside = false, peek = false, side = "left", thumbnail = false, swipe = false,
  mobilePresentation = "inline", mobileSize = "full", mobileBreakpoint = 639, minWidth = 200, maxWidth = 400, allowHide = true}: {
  defaultState?:SidebarState; collapseTo?:"hidden"|"collapsed"; outside?:boolean; peek?:boolean;
  side?:"left"|"right"; thumbnail?:boolean; swipe?:boolean; mobilePresentation?:"drawer"|"inline";
  mobileSize?:"full"|"peek"; mobileBreakpoint?:number; minWidth?:number; maxWidth?:number; allowHide?:boolean;
}) {
  const [state, setState] = useState<SidebarState>(defaultState);
  const [page, setPage] = useState<Page>("home");
  const [projects, setProjects] = useState(initialProjects);
  const [threads, setThreads] = useState(initialThreads);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [dragging, setDragging] = useState<string>();
  const [dropTarget, setDropTarget] = useState<{id:string; after:boolean}>();
  const drag = useRef<string | null>(null);
  const pointerDrag = useRef<{row:HTMLElement; startY:number; target?:string; after:boolean} | undefined>(undefined);
  const host = useRef<HTMLDivElement>(null);
  const PanelIcon = side === "right" ? PanelRight : PanelLeft;
  const docked = state === "expanded";
  const outsideControl = outside;

  function navigate(next:Page) {
    setPage(next);
    setDrawerOpen(false);
    if (mobilePresentation === "drawer" && typeof window !== "undefined" && window.matchMedia?.(`(max-width: ${mobileBreakpoint}px)`).matches) setState("hidden");
  }
  function send(text:string) {
    const thread = {id:crypto.randomUUID(), prompt:text, age:"Just now", answer:"", followup:"", detail:""};
    setThreads(current => [thread, ...current]);
    navigate(thread);
  }
  function togglePin(id:string) {
    setProjects(current => current.map(project => project.id === id ? {...project, pinned:!project.pinned} : project));
  }
  function releaseDrag() {
    pointerDrag.current?.row.style.removeProperty("transform");
    pointerDrag.current = undefined;
    drag.current = null;
    setDragging(undefined);
    setDropTarget(undefined);
  }
  function startDrag(id:string): React.HTMLAttributes<HTMLElement> {
    return {
      draggable: true,
      onPointerDown: event => {
        if (event.button !== 0 || event.pointerType === "touch") return;
        const row = event.currentTarget.closest<HTMLElement>("[data-project-row]");
        if (!row) return;
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = id;
        pointerDrag.current = {row, startY:event.clientY, after:false};
        setDragging(id);
      },
      onPointerMove: event => {
        const active = pointerDrag.current;
        if (!active || drag.current !== id) return;
        active.row.style.transform = `translateY(${event.clientY - active.startY}px)`;
        const candidates = Array.from(active.row.parentElement?.children ?? []) as HTMLElement[];
        const target = candidates.find(row => row !== active.row && event.clientY >= row.getBoundingClientRect().top && event.clientY <= row.getBoundingClientRect().bottom);
        active.target = target?.dataset.projectRow;
        if (target) {
          const bounds = target.getBoundingClientRect();
          active.after = event.clientY > bounds.top + bounds.height / 2;
          setDropTarget({id:active.target!, after:active.after});
        } else setDropTarget(undefined);
      },
      onPointerUp: () => {
        const active = pointerDrag.current;
        if (active?.target) moveProject(id, active.target, active.after);
        releaseDrag();
      },
      onPointerCancel: releaseDrag,
      onDragStart: event => {
        if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
          event.preventDefault();
          return;
        }
        drag.current = id;
        setDragging(id);
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", id);
        const row = event.currentTarget.closest<HTMLElement>("[data-project-row]");
        if (row) {
          const bounds = row.getBoundingClientRect();
          event.dataTransfer.setDragImage(row, event.clientX - bounds.left, event.clientY - bounds.top);
        }
      },
      onDragEnd: releaseDrag,
    };
  }
  function moveProject(source:string, target:string, after:boolean) {
    setProjects(current => {
      const next = [...current];
      const from = next.findIndex(project => project.id === source);
      if (from < 0 || source === target) return current;
      const [moved] = next.splice(from, 1);
      const to = next.findIndex(project => project.id === target);
      if (to < 0) return current;
      next.splice(to + (after ? 1 : 0), 0, moved);
      return next;
    });
  }
  function drop(id:string): React.HTMLAttributes<HTMLElement> {
    return {
      "data-project-row": id,
      "data-dragging": dragging === id || undefined,
      "data-drop-position": dropTarget?.id === id ? (dropTarget.after ? "after" : "before") : undefined,
      onDragOver: event => {
        if (!drag.current || drag.current === id) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        const bounds = event.currentTarget.getBoundingClientRect();
        setDropTarget({id, after:event.clientY > bounds.top + bounds.height / 2});
      },
      onDrop: event => {
        const source = drag.current;
        if (!source || source === id) return;
        event.preventDefault();
        moveProject(source, id, dropTarget?.after ?? false);
        releaseDrag();
      },
    } as React.HTMLAttributes<HTMLElement>;
  }

  const projectShortcuts = projects.slice(0, 3);
  const chatLinks = threads.slice(0, 4);
  const navigation = <Sidebar.Navigation aria-label="Ghost Chat">
    <Sidebar.Item href="#new-chat" title="New chat" aria-current={page === "home" ? "page" : undefined} onClick={event => {event.preventDefault();navigate("home");}}><Plus aria-hidden="true"/><Sidebar.ItemLabel>New chat</Sidebar.ItemLabel></Sidebar.Item>
    <NavigationSection label="Projects" icon={<Folder aria-hidden="true"/>} count={projects.length} active={page === "projects"} onSelect={() => navigate("projects")}>
      <Sidebar.List>{projectShortcuts.map(project => <li key={project.id} {...drop(project.id)}>
        <div className="sidebar-demo__project-shortcut">
          <Button variant="ghost" size="xs" className="sidebar-demo__shortcut-button">
            <span className="sidebar-demo__shortcut-label">{project.name}</span>
          </Button>
          <span className="sidebar-demo__shortcut-grip" aria-hidden="true" {...startDrag(project.id)}><GripVertical/></span>
        </div>
      </li>)}</Sidebar.List>
    </NavigationSection>
    <NavigationSection label="Recent chats" icon={<MessageCircle aria-hidden="true"/>} active={page === "chats"} onSelect={() => navigate("chats")}>
      <Sidebar.List>{chatLinks.map(thread => <li key={thread.id}>
        <Sidebar.Item href="#conversation" aria-current={typeof page === "object" && page.id === thread.id ? "page" : undefined} onClick={event => {event.preventDefault();navigate(thread);}}><Sidebar.ItemLabel>{thread.prompt}</Sidebar.ItemLabel></Sidebar.Item>
      </li>)}</Sidebar.List>
    </NavigationSection>
  </Sidebar.Navigation>;

  const panelContents = (controls:ReactNode) => <>
    <Sidebar.Header className="sidebar-demo__header">
      <GhostWordmark/>
      <Sidebar.ExpandedOnly className="sidebar-demo__header-actions">
        <Button variant="ghost" size="xs" shape="square" aria-label="Search chats"><Search aria-hidden="true"/></Button>
        {controls}
      </Sidebar.ExpandedOnly>
    </Sidebar.Header>
    <Sidebar.Core>{navigation}</Sidebar.Core>
    <Sidebar.Footer className="sidebar-demo__account">
      {allowHide && <Sidebar.Trigger className="sidebar-demo__footer-hide" shape="square" targetState="hidden" aria-label="Hide navigation"><X aria-hidden="true"/></Sidebar.Trigger>}
      <div className="sidebar-demo__account-row"><Avatar name="Alex Morgan" kind="human" seed="sidebar-alex" size="sm"/><Sidebar.ItemLabel>{thumbnail ? "Alex" : "Alex Morgan"}</Sidebar.ItemLabel></div>
    </Sidebar.Footer>
  </>;

  const sidebar = <Sidebar.Panel aria-label="Ghost Chat navigation" className={`sidebar-demo__panel sidebar-demo__panel--${side}`}>{panelContents(<PanelControls side={side}/>)}</Sidebar.Panel>;
  const openingControl = swipe && !docked
    ? <Drawer.Trigger render={<Button variant="ghost" size="sm" shape="square"/>} aria-label="Open navigation"><PanelIcon aria-hidden="true"/></Drawer.Trigger>
    : <Sidebar.Trigger aria-label="Toggle navigation"><PanelIcon aria-hidden="true"/></Sidebar.Trigger>;
  const title = typeof page === "object" ? page.prompt : page === "projects" ? "Projects" : page === "chats" ? "Chats" : "";
  const content = <Sidebar.Inset className="sidebar-demo__page">
    <header className="sidebar-demo__toolbar">{(!docked || outsideControl) && openingControl}{title && <h2>{title}</h2>}</header>
    {page === "projects" ? <ProjectDirectory projects={projects} togglePin={togglePin} startDrag={startDrag} drop={drop}/> : <Content key={typeof page === "object" ? page.id : page} page={page} threads={threads} onSend={send}/>}
  </Sidebar.Inset>;

  return <Sidebar.Root ref={host} state={state} collapseTo={collapseTo} side={side} mobilePresentation={mobilePresentation} mobileSize={mobileSize} mobileBreakpoint={mobileBreakpoint} minWidth={minWidth} maxWidth={maxWidth}
    onStateChange={next => setState(!allowHide && next === "hidden" ? "collapsed" : next)}
    className={`sidebar-demo${thumbnail ? " sidebar-demo--thumbnail" : ""}${collapseTo === "collapsed" ? " sidebar-demo--resizable" : ""}`}>
    {swipe ? <Drawer.Root open={drawerOpen} onOpenChange={setDrawerOpen} swipeDirection="left">
      {sidebar}{content}
      {!docked && <Drawer.SwipeArea className="sidebar-demo__swipe-area" aria-label="Swipe right to open navigation"/>}
      <Drawer.Portal container={host}><Drawer.Viewport className="ui-drawer-viewport--left ui-drawer-viewport--contained sidebar-demo__drawer-viewport">
        <Drawer.Backdrop/>
        <Drawer.Popup grip={false} className="sidebar-demo__drawer">
          <Drawer.Title className="ui-sr-only">Ghost Chat navigation</Drawer.Title>
          <Sidebar.Root>
            <div className="sidebar-demo__panel sidebar-demo__drawer-panel">{panelContents(<>
              <Button variant="ghost" size="sm" shape="square" aria-label="Keep sidebar open" onClick={() => {setDrawerOpen(false);setState("expanded");}}><PanelIcon aria-hidden="true"/></Button>
              <Drawer.Close render={<Button variant="ghost" size="sm" shape="square"/>} aria-label="Close navigation"><X aria-hidden="true"/></Drawer.Close>
            </>)}</div>
          </Sidebar.Root>
        </Drawer.Popup>
      </Drawer.Viewport></Drawer.Portal>
    </Drawer.Root> : <>
      {sidebar}{content}
      {peek && !docked && <Sidebar.EdgeTrigger aria-label={`Reveal ${side} navigation`}/>}
    </>}
  </Sidebar.Root>;
}

export default function Demo() {return <Workspace collapseTo="collapsed"/>;}
export function Thumbnail() {return <Workspace thumbnail/>;}
export function ClosedDemo() {return <Workspace defaultState="hidden"/>;}
export function CollapsedDemo() {return <Workspace defaultState="collapsed" collapseTo="collapsed"/>;}
export function ExpandedDemo() {return <Workspace outside/>;}
export function InsideTriggerDemo() {return <Workspace collapseTo="collapsed"/>;}
export function HoverDemo() {return <Workspace defaultState="hidden" peek/>;}
export function RightHoverDemo() {return <Workspace defaultState="hidden" peek side="right"/>;}
export function SwipeDemo() {return <Workspace defaultState="hidden" swipe/>;}
export function ResizableDemo() {return <Workspace collapseTo="collapsed" minWidth={240} maxWidth={360}/>;}

export function ResponsiveDemo({mobileSize = "full"}: {mobileSize?: "full" | "peek"}) {
  return <Workspace defaultState="hidden" collapseTo="collapsed" mobilePresentation="drawer" mobileSize={mobileSize} mobileBreakpoint={959}/>;
}

export function ResponsivePeekDemo() { return <ResponsiveDemo mobileSize="peek"/>; }

export function ExpandedCollapsedDemo() {return <Workspace collapseTo="collapsed" allowHide={false}/>;}
export function ThreeStateDemo() {return <Workspace collapseTo="collapsed"/>;}
