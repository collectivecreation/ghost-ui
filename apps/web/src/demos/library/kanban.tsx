import { Fragment, useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Check, LockKeyhole, MoreHorizontal, Plus, Search, X } from "lucide-react";
import { Kanban, KanbanBoard, KanbanColumn, KanbanColumnHeader, KanbanColumnHandle, KanbanColumnDropIndicator, KanbanItems, KanbanItem, KanbanItemHandle, KanbanDropIndicator, applyKanbanMove, applyKanbanColumnMove, useKanban, type KanbanColumnStatus, type KanbanColumnValue, type KanbanMove, type KanbanMovePermission } from "@/components/ui/kanban";
import { Button, IconButton } from "@/components/ui/button";
import { InputGroup } from "@/components/ui/input-group";
import { Banner } from "@/components/ui/banner";
import { Avatar } from "@/components/ui/avatar";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { Loader } from "@/components/ui/loader";
import { Skeleton } from "@/components/ui/skeleton";
import "./kanban-demo.css";

interface Task { id: string; title: string; owner: string; initials?: string; agent?: boolean; detail?: string; note?: string; running?: boolean; priority?: string; group?: string }
interface Stage { id: string; label: string; itemIds: readonly string[]; status?: KanbanColumnStatus }
const tasks: readonly Task[] = [
  { id: "AG-128", title: "Add citations to answers", owner: "Maya", initials: "MC", detail: "Product", priority: "High", group: "Search quality" },
  { id: "AG-131", title: "Handle expired connections", owner: "Noah", initials: "NW", detail: "Engineering", priority: "Normal", group: "Source connections" },
  { id: "AG-135", title: "Test source permissions", owner: "Research agent", agent: true, detail: "Queued", priority: "Normal", group: "Source connections" },
  { id: "AG-124", title: "Improve search relevance", owner: "Code agent", agent: true, running: true, note: "Running checks", detail: "2m", priority: "High", group: "Search quality" },
  { id: "AG-126", title: "Review empty answer states", owner: "Sofia", initials: "SP", detail: "Design", priority: "Normal", group: "Source connections" },
  { id: "AG-121", title: "Show which sources were used", owner: "Maya", initials: "MC", detail: "4 comments", priority: "High", group: "Search quality" },
  { id: "AG-123", title: "Fix duplicate source results", owner: "Code agent", agent: true, detail: "PR #42", priority: "Normal", group: "Source connections" },
  { id: "AG-118", title: "Add keyboard shortcuts", owner: "Noah", initials: "NW", detail: "Today", priority: "Normal", group: "Search quality" },
];
const stages: readonly Stage[] = [
  { id: "ready", label: "Ready", itemIds: ["AG-128", "AG-131", "AG-135"], status: "not-started" },
  { id: "working", label: "In progress", itemIds: ["AG-124", "AG-126"], status: "ongoing" },
  { id: "review", label: "In review", itemIds: ["AG-121", "AG-123"], status: "pending" },
  { id: "done", label: "Done", itemIds: ["AG-118"], status: "success" },
];

function ItemActions({ task, columnId, labels, manualOrder, renderBlockedIcon }: { task: Task; columnId: string; labels: ReadonlyMap<string, string>; manualOrder: boolean; renderBlockedIcon?: () => ReactNode }) {
  const board = useKanban(), current = board.value.find(column => column.id === columnId)!;
  const index = current.itemIds.indexOf(task.id);
  const commands = [
    { label: "Move up", beforeId: current.itemIds[index - 1], disabled: index === 0 },
    { label: "Move down", beforeId: current.itemIds[index + 2] ?? null, disabled: index === current.itemIds.length - 1 },
    { label: "Move to first", beforeId: current.itemIds[0], disabled: index === 0 },
    { label: "Move to last", beforeId: null, disabled: index === current.itemIds.length - 1 },
  ];
  return <DropdownMenu.Root>
    <DropdownMenu.Trigger render={<IconButton icon={<MoreHorizontal />} size="icon-xs" variant="ghost" aria-label={`Actions for ${task.title}`} />} />
    <DropdownMenu.Portal><DropdownMenu.Positioner align="end"><DropdownMenu.Popup>
      <DropdownMenu.Group><DropdownMenu.GroupLabel>Move to</DropdownMenu.GroupLabel>
        {board.value.filter(column => labels.has(column.id)).map(column => {
          const move = { itemId: task.id, fromColumnId: columnId, toColumnId: column.id, beforeId: null };
          const permission = board.getMovePermission(move), selected = column.id === columnId;
          return <DropdownMenu.CheckboxItem key={column.id} checked={selected} disabled={selected || !permission.allowed} onClick={() => board.moveItem(move)}>
            <DropdownMenu.CheckboxItemIndicator><Check /></DropdownMenu.CheckboxItemIndicator>
            <span className="kanban-demo__menu-label">{labels.get(column.id)}{!permission.allowed && !selected && <span className="kanban-demo__menu-reason">{permission.reason}</span>}</span>
            {!permission.allowed && !selected && renderBlockedIcon?.()}
          </DropdownMenu.CheckboxItem>;
        })}
      </DropdownMenu.Group>
      <DropdownMenu.Separator />
      {commands.map(command => <DropdownMenu.Item key={command.label} disabled={!manualOrder || command.disabled} onClick={() => board.moveItem({ itemId: task.id, fromColumnId: columnId, toColumnId: columnId, beforeId: command.beforeId ?? null })}>{command.label}</DropdownMenu.Item>)}
    </DropdownMenu.Popup></DropdownMenu.Positioner></DropdownMenu.Portal>
  </DropdownMenu.Root>;
}

function TaskNotice({ error, onRetry, onDismiss }: { error?: string; onRetry: () => void; onDismiss: () => void }) {
  return <Banner className={error ? "kanban-demo__issue kanban-demo__recovery" : "kanban-demo__issue"} tone={error ? "danger" : "warning"} width="fill" icon={null} actionPosition="bottom" actions={error ? <><IconButton type="button" size="icon-sm" shape="square" variant="ghost" aria-label="Dismiss task notice" icon={<X />} onClick={onDismiss} /><Button type="button" size="sm" variant="ghost" onClick={onRetry}>Retry</Button></> : undefined} onDismiss={error ? undefined : onDismiss} dismissLabel="Dismiss task notice">{error || "Noah moved this task to In review."}</Banner>;
}

function taskDetails(task: Task, pending = false) {
  return {
    owner: <Avatar name={task.owner} kind={task.agent ? "agent" : "human"} className="kanban-demo__avatar" aria-hidden="true" />,
    note: (pending || task.note) && <div className="kanban-demo__note">{pending || task.running ? <Loader size="sm" /> : null}{pending ? "Saving move…" : task.note}</div>,
  };
}

function TaskCard({ task, manualOrder = true, compact = false, pending = false, unavailable = false, notice, actions, details }: {
  task: Task; manualOrder?: boolean; compact?: boolean; pending?: boolean; unavailable?: boolean; notice?: ReactNode; actions?: ReactNode; details?: ReturnType<typeof taskDetails>;
}) {
  return <KanbanItem value={task.id} textValue={task.title} draggable={manualOrder} pending={pending} disabled={unavailable} className={compact ? "kanban-demo__compact-card" : undefined}>
    {!compact && <div className="kanban-demo__reference"><span>{task.id}</span>{actions && <div className="kanban-demo__item-actions">{actions}</div>}</div>}
    {notice}
    <div className="kanban-demo__task-title">{task.title}</div>
    {details?.note}
    <div className="kanban-demo__metadata"><span className="kanban-demo__owner">{compact ? task.id : details?.owner}{compact ? null : task.owner}</span><span className={compact ? "kanban-demo__compact-owner" : undefined}>{compact ? task.owner : task.detail}</span></div>
    {compact && actions && <div className="kanban-demo__compact-actions">{actions}</div>}
  </KanbanItem>;
}

function TaskActions({ task, columnId, labels, manualOrder, renderBlockedIcon }: Parameters<typeof ItemActions>[0]) {
  return <>{manualOrder && <KanbanItemHandle />}<ItemActions task={task} columnId={columnId} labels={labels} manualOrder={manualOrder} renderBlockedIcon={renderBlockedIcon} /></>;
}

function StageActions({ id, label }: { id: string; label: string }) {
  const board = useKanban(), index = board.value.findIndex(column => column.id === id);
  return <DropdownMenu.Root><DropdownMenu.Trigger render={<IconButton size="icon-xs" variant="ghost" aria-label={`Actions for ${label}`} icon={<MoreHorizontal />} />} /><DropdownMenu.Portal><DropdownMenu.Positioner align="end"><DropdownMenu.Popup>
    <DropdownMenu.Item disabled={index === 0} onClick={() => board.moveColumn({ columnId: id, beforeColumnId: board.value[index - 1].id })}>Move left</DropdownMenu.Item>
    <DropdownMenu.Item disabled={index === board.value.length - 1} onClick={() => board.moveColumn({ columnId: id, beforeColumnId: board.value[index + 2]?.id ?? null })}>Move right</DropdownMenu.Item>
  </DropdownMenu.Popup></DropdownMenu.Positioner></DropdownMenu.Portal></DropdownMenu.Root>;
}

function CreateTask({ columnId, onAdd, onCancel }: { columnId: string; onAdd: (columnId: string, title: string) => void; onCancel: () => void }) {
  const [title, setTitle] = useState(""), [invalid, setInvalid] = useState(false), errorId = useId();
  const input = useRef<HTMLTextAreaElement>(null);
  return <li className="kanban-demo__editor"><form onSubmit={event => { event.preventDefault(); if (!title.trim()) { setInvalid(true); input.current?.focus(); return; } onAdd(columnId, title.trim()); }}>
    <InputGroup.Root layout="floating" style={{ resize: "none" }}>
      <InputGroup.Multiline ref={input} rows={3} style={{ resize: "none", height: "calc(3lh + var(--space-10))" }} autoFocus value={title} onChange={event => { setTitle(event.target.value); setInvalid(false); }} aria-label="Task title" placeholder="Task title" aria-invalid={invalid || undefined} aria-describedby={invalid ? errorId : undefined} onKeyDown={event => { if (event.key === "Escape" && !event.nativeEvent.isComposing) { event.preventDefault(); onCancel(); } }} />
      <InputGroup.Addon className="kanban-demo__editor-actions kanban-demo__editor-actions--cancel"><IconButton type="button" size="icon-sm" shape="square" variant="ghost" aria-label="Cancel new task" icon={<X />} onClick={onCancel} /></InputGroup.Addon>
      <InputGroup.Addon className="kanban-demo__editor-actions"><IconButton type="submit" size="icon-sm" shape="square" variant="solid" aria-label="Submit task" icon={<ArrowUp />} /></InputGroup.Addon>
    </InputGroup.Root>
    {invalid && <span id={errorId} className="kanban-demo__error">Enter a task title.</span>}
  </form></li>;
}

interface ExampleProps {
  variant?: "subtle" | "ghost"; compact?: boolean; readOnly?: boolean; workLimit?: number; reorderColumns?: boolean;
  initialState?: "ready" | "empty" | "error" | "loading";
  initialColumnState?: "ready" | "error";
  initialQuery?: string; initialSort?: "manual" | "priority"; saveMode?: "normal" | "failure" | "conflict";
  initialTasks?: readonly Task[]; initialStages?: readonly Stage[]; title?: string; hideCreation?: boolean;
}

function BoardExample({ variant = "subtle", compact = false, readOnly = false, workLimit, reorderColumns = false, initialState = "ready", initialColumnState = "ready", initialQuery = "", initialSort = "manual", saveMode = "normal", initialTasks = tasks, initialStages = stages, title = "Agent backlog", hideCreation = false }: ExampleProps) {
  const [data, setData] = useState(initialTasks);
  const [value, setValue] = useState<readonly KanbanColumnValue[]>(initialStages.map(column => ({ id: column.id, itemIds: initialState === "empty" ? [] : column.itemIds })));
  const [query, setQuery] = useState(initialQuery), [sort, setSort] = useState(initialSort), [loadState, setLoadState] = useState(initialState);
  const [columnState, setColumnState] = useState<"ready" | "error" | "loading">(initialColumnState), [conflict, setConflict] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null), [message, setMessage] = useState("");
  const [pending, setPending] = useState<string | null>(null), [failed, setFailed] = useState<KanbanMove | null>(null), [undo, setUndo] = useState<readonly KanbanColumnValue[] | null>(null);
  const root = useRef<HTMLDivElement>(null), timer = useRef<ReturnType<typeof setTimeout> | null>(null), generation = useRef(0), nextId = useRef(140);
  useEffect(() => () => { generation.current++; if (timer.current) clearTimeout(timer.current); }, []);
  const byId = new Map(data.map(task => [task.id, task]));
  const labels = new Map(initialStages.map(column => [column.id, column.label]));
  const statuses = new Map(initialStages.map(column => [column.id, column.status]));
  const manualOrder = sort === "manual" && !query.trim();
  const total = value.reduce((sum, column) => sum + column.itemIds.length, 0);
  const visible = (column: KanbanColumnValue) => column.itemIds.filter(id => byId.get(id)?.title.toLowerCase().includes(query.toLowerCase().trim())).sort((a, b) => sort === "priority" ? (byId.get(a)?.priority === "High" ? 0 : 1) - (byId.get(b)?.priority === "High" ? 0 : 1) : 0);
  const shown = value.reduce((sum, column) => sum + visible(column).length, 0);
  const permission = (move: KanbanMove): KanbanMovePermission => {
    if (pending) return { allowed: false, reason: "Wait for the current move to save." };
    if (columnState !== "ready" && (move.fromColumnId === "working" || move.toColumnId === "working")) return { allowed: false, reason: "Refresh In progress before moving its tasks." };
    if (!manualOrder && move.fromColumnId === move.toColumnId) return { allowed: false, reason: "Clear the filter and use manual order to reorder tasks." };
    if (workLimit && move.toColumnId === "working" && move.fromColumnId !== "working" && (value.find(column => column.id === "working")?.itemIds.length ?? 0) >= workLimit) return { allowed: false, reason: `At limit · ${workLimit} tasks allowed` };
    return { allowed: true };
  };
  const requestMove = (move: KanbanMove, retry = false) => {
    if (pending) return;
    const previous = value, next = applyKanbanMove(value, move);
    if (next === value) return;
    setUndo(null); setFailed(null); setConflict(null); setMessage("");
    if (saveMode === "normal" || retry) { setValue(next); setUndo(previous); setMessage(`${byId.get(move.itemId)?.title} moved to ${labels.get(move.toColumnId)}.`); return; }
    setValue(next); setPending(move.itemId); const token = ++generation.current;
    // The demo models a local save result; transport and reconciliation stay in the app.
    timer.current = setTimeout(() => {
      if (token !== generation.current) return;
      setPending(null);
      if (saveMode === "conflict") {
        setValue(current => {
          const from = current.find(column => column.itemIds.includes(move.itemId));
          return from ? applyKanbanMove(current, { ...move, fromColumnId: from.id, toColumnId: "review", beforeId: null }) : current;
        });
        setConflict(move.itemId);
      } else {
        const original = previous.find(column => column.id === move.fromColumnId)!;
        const nextId = original.itemIds[original.itemIds.indexOf(move.itemId) + 1] ?? null;
        setValue(current => {
          const from = current.find(column => column.itemIds.includes(move.itemId));
          const to = current.find(column => column.id === move.fromColumnId);
          return from && to ? applyKanbanMove(current, { itemId: move.itemId, fromColumnId: from.id, toColumnId: to.id, beforeId: nextId && to.itemIds.includes(nextId) ? nextId : null }) : current;
        });
        setFailed(move);
      }
    }, 900);
  };
  const addTask = (columnId: string, name: string) => {
    if (!value.some(column => column.id === columnId)) return;
    if (workLimit && columnId === "working" && (value.find(column => column.id === columnId)?.itemIds.length ?? 0) >= workLimit) { setMessage("In progress is full. Choose another stage."); return; }
    const id = `AG-${nextId.current++}`;
    setData(current => [...current, { id, title: name, owner: "Maya", initials: "MC", detail: "Product" }]);
    setValue(current => current.map(column => column.id === columnId ? { ...column, itemIds: [...column.itemIds, id] } : column));
    setLoadState("ready"); setEditing(null); setQuery(""); setMessage(`Added ${name}.`); setUndo(null);
    requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(`.ui-kanban__item[data-value="${id}"]`)?.focus());
  };
  const scrollTo = (id: string) => Array.from(root.current?.querySelectorAll<HTMLElement>(".ui-kanban__column") ?? []).find(node => node.dataset.value === id)?.scrollIntoView({ block: "nearest", inline: "start", behavior: "auto" });
  const startTask = () => { setQuery(""); scrollTo(initialStages[0].id); setEditing(initialStages[0].id); };
  const retryLoad = (scope: "board" | "column") => {
    if (pending) return;
    const token = ++generation.current;
    if (scope === "board") setLoadState("loading"); else setColumnState("loading");
    timer.current = setTimeout(() => { if (token === generation.current) { if (scope === "board") setLoadState("ready"); else setColumnState("ready"); } }, 600);
  };
  const canCreate = !readOnly && !hideCreation;
  const canRetryBoard = initialState === "error", canRetryColumn = initialColumnState === "error";
  const renderBlockedIcon = (workLimit || canRetryColumn || saveMode !== "normal") ? () => <LockKeyhole aria-hidden="true" /> : undefined;
  const loading = initialState === "loading" || (canRetryBoard && loadState === "loading");
  const unavailable = loading || (canRetryBoard && loadState === "error"), empty = !total && !unavailable, noMatches = total > 0 && !shown;
  return <div data-preview-wide className="kanban-demo" ref={root}>
    <div className="kanban-demo__toolbar"><div className="kanban-demo__name"><span>{title}</span><span className="kanban-demo__count">{loading ? "Loading…" : unavailable ? "" : query ? `${shown} of ${total} tasks` : `${total} tasks`}</span></div>
      <div className="kanban-demo__tools">{!unavailable && !empty && <InputGroup.Root className="kanban-demo__search"><InputGroup.Addon><Search aria-hidden="true" /></InputGroup.Addon><InputGroup.Control enterKeyHint="search" value={query} onChange={event => setQuery(event.target.value)} aria-label="Search tasks" placeholder="Search tasks" /></InputGroup.Root>}
        {initialSort === "priority" && <DropdownMenu.Root><DropdownMenu.Trigger render={<Button variant="outline" trailingIcon={<ArrowDown />}>{sort === "manual" ? "Manual order" : "Priority"}</Button>} /><DropdownMenu.Portal><DropdownMenu.Positioner><DropdownMenu.Popup><DropdownMenu.RadioGroup value={sort} onValueChange={next => setSort(next as typeof sort)}>{["manual", "priority"].map(option => <DropdownMenu.RadioItem key={option} value={option}><DropdownMenu.RadioItemIndicator><Check /></DropdownMenu.RadioItemIndicator>{option === "manual" ? "Manual order" : "Priority"}</DropdownMenu.RadioItem>)}</DropdownMenu.RadioGroup></DropdownMenu.Popup></DropdownMenu.Positioner></DropdownMenu.Portal></DropdownMenu.Root>}
        {readOnly ? <span className="kanban-demo__readonly"><LockKeyhole />Read only</span> : canCreate && !unavailable && !empty && <Button variant="solid" leadingIcon={<Plus />} onClick={startTask}>Add task</Button>}
      </div>
    </div>
    {canRetryBoard && loadState === "error" && <Banner tone="danger" width="fill" title="Could not refresh tasks" actions={<Button variant="ghost" onClick={() => retryLoad("board")}>Retry</Button>}>Your saved tasks are still shown.</Banner>}
    {noMatches && !unavailable && <div className="kanban-demo__empty-result" role="status"><span>{`No tasks match “${query}”`}</span><Button variant="ghost" onClick={() => setQuery("")}>Clear search</Button></div>}
    {(!noMatches || unavailable) && <Kanban value={value} variant={variant} size={compact ? "sm" : "base"} readOnly={readOnly || unavailable} onMove={requestMove} getMovePermission={permission} onColumnMove={!readOnly && !unavailable ? move => { setValue(current => applyKanbanColumnMove(current, move)); setUndo(null); } : undefined}>
      <div className="kanban-demo__surface"><KanbanBoard>
        {value.map(column => {
          const count = column.itemIds.length, ids = visible(column), capped = !!workLimit && column.id === "working";
          const columnUnavailable = canRetryColumn && column.id === "working" && columnState !== "ready", columnLoading = loading || columnUnavailable && columnState === "loading";
          return <Fragment key={column.id}>{reorderColumns && <KanbanColumnDropIndicator beforeColumnId={column.id} label={`Move stage before ${labels.get(column.id)}`} />}<KanbanColumn value={column.id} aria-busy={columnLoading || undefined}>
            <KanbanColumnHeader label={labels.get(column.id)} status={statuses.get(column.id)}><span className="kanban-demo__count" data-cap={capped && count >= workLimit! || undefined}>{columnLoading ? "–" : capped ? `${count} / ${workLimit}` : query ? `${ids.length} / ${count}` : count}</span>{capped && count >= workLimit! && <span className="kanban-demo__limit">{count > workLimit! ? "Over limit" : "At limit"}</span>}{reorderColumns && <KanbanColumnHandle aria-label={`Move ${labels.get(column.id)} stage`} />}{!readOnly && !unavailable && !columnUnavailable && <StageActions id={column.id} label={labels.get(column.id)!} />}</KanbanColumnHeader>
            {columnUnavailable && columnState === "error" && <Banner className="kanban-demo__issue" tone="danger" width="fill" actionPosition="bottom" icon={null} actions={<Button size="sm" variant="ghost" onClick={() => retryLoad("column")}>Retry</Button>}>Could not refresh this stage.</Banner>}
            {columnLoading ? <div className="kanban-demo__skeletons" aria-hidden="true">{[0, 1].map(index => <div className="kanban-demo__skeleton" key={index}><Skeleton animation="none" /><Skeleton animation="none" /><Skeleton animation="none" /></div>)}</div> : <KanbanItems>
              {ids.map(id => { const task = byId.get(id)!; return <Fragment key={id}>{manualOrder && !readOnly && <KanbanDropIndicator beforeId={id} label={`Move before ${task.title} in ${labels.get(column.id)}`} />}<TaskCard task={sort === "priority" ? { ...task, detail: task.priority } : task} manualOrder={manualOrder} actions={!readOnly && !unavailable && !columnUnavailable && <TaskActions task={task} columnId={column.id} labels={labels} manualOrder={manualOrder} renderBlockedIcon={renderBlockedIcon} />} compact={compact} pending={pending === id} details={compact ? undefined : taskDetails(task, pending === id)} unavailable={columnUnavailable} notice={saveMode !== "normal" && (failed?.itemId === id || conflict === id) && <TaskNotice error={failed?.itemId === id ? `Could not move to ${labels.get(failed.toColumnId)}.` : undefined} onRetry={() => failed && requestMove(failed, true)} onDismiss={() => { setFailed(null); setConflict(null); }} />} /></Fragment>; })}
              {manualOrder && !readOnly && <KanbanDropIndicator label={`Move to the end of ${labels.get(column.id)}`} />}
              {canCreate && editing === column.id && <CreateTask columnId={column.id} onAdd={addTask} onCancel={() => { setEditing(null); requestAnimationFrame(() => Array.from(root.current?.querySelectorAll<HTMLButtonElement>("[data-kanban-create]") ?? []).find(button => button.dataset.kanbanCreate === column.id)?.focus()); }} />}
            </KanbanItems>}
            {!count && !unavailable && !columnUnavailable && !query && editing !== column.id && <p className="kanban-demo__empty-note">No tasks yet</p>}
            {canCreate && !unavailable && !columnUnavailable && !noMatches && editing !== column.id && <Button data-kanban-create={column.id} variant="ghost" leadingIcon={<Plus />} disabled={capped && count >= workLimit!} onClick={() => setEditing(column.id)}>Add task</Button>}
          </KanbanColumn></Fragment>;
        })}
        {reorderColumns && <KanbanColumnDropIndicator label="Move stage to last position" />}
      </KanbanBoard>
      </div>
    </Kanban>}
    {message && <div className={undo ? "kanban-demo__feedback" : "ui-kanban__announcement"} role="status"><span>{message}</span>{undo && <Button size="sm" variant="outline" onClick={() => { setValue(undo); setUndo(null); setMessage("Move undone."); }}>Undo</Button>}</div>}
    {saveMode !== "normal" && <span className="kanban-demo__fixture-note">This example uses a local save simulation.</span>}
  </div>;
}

export default function Demo() { return <BoardExample />; }
export function GhostExample() { return <BoardExample variant="ghost" />; }
export function CompactExample() { return <BoardExample compact title="Sprint tasks" initialStages={stages.slice(0, 3).map(column => column.id === "ready" ? { ...column, itemIds: ["AG-128", "AG-131"] } : column)} />; }
export function WorkLimitsExample() { return <BoardExample workLimit={2} />; }
export function SortedExample() { return <BoardExample initialSort="priority" />; }
export function ColumnOrderExample() { return <BoardExample reorderColumns />; }
export function EmptyExample() { return <BoardExample initialState="empty" />; }
export function FilteredExample() { return <BoardExample initialQuery="audit log" />; }
export function LoadingExample() { return <BoardExample initialState="loading" />; }
export function ErrorExample() { return <BoardExample initialState="error" />; }
export function ColumnErrorExample() { return <BoardExample initialColumnState="error" />; }
export function SaveFailureExample() { return <BoardExample saveMode="failure" />; }
export function ConflictExample() { return <BoardExample saveMode="conflict" />; }
export function ReadOnlyExample() { return <BoardExample readOnly />; }
export function LongContentExample() { return <BoardExample initialTasks={tasks.map(task => task.id === "AG-128" ? { ...task, title: "Let workspace owners set source access for people outside their team" } : task.id === "AG-131" ? { ...task, title: "source_permissions_preflight_connection_integrations_workspace" } : task)} />; }
export function NarrowExample() { return <div className="kanban-demo__narrow"><BoardExample /></div>; }

const runTasks: readonly Task[] = [
  { id: "RUN-51", title: "Check source permissions", owner: "Research agent", agent: true, note: "Waiting for a worker", detail: "Queued" },
  { id: "RUN-49", title: "Improve answer citations", owner: "Code agent", agent: true, running: true, note: "Running tests", detail: "3m 12s" },
  { id: "RUN-48", title: "Read private Drive files", owner: "Research agent", agent: true, note: "Access not granted" },
  { id: "RUN-46", title: "Fix stale source links", owner: "Code agent", agent: true, note: "Ready for human review", detail: "PR #42" },
];
export function AgentRunsExample() { return <BoardExample title="Agent runs" readOnly hideCreation initialTasks={runTasks} initialStages={[{ id: "queued", label: "Queued", itemIds: ["RUN-51"], status: "not-started" }, { id: "running", label: "Running", itemIds: ["RUN-49"], status: "ongoing" }, { id: "approval", label: "Needs approval", itemIds: ["RUN-48"], status: "blocked" }, { id: "output", label: "Output ready", itemIds: ["RUN-46"], status: "success" }]} />; }

export function SwimlanesExample() {
  const groups = ["Search quality", "Source connections"];
  const [value, setValue] = useState<readonly KanbanColumnValue[]>(groups.flatMap((group, index) => stages.map(stage => ({ id: `${index}:${stage.id}`, itemIds: stage.itemIds.filter(id => tasks.find(task => task.id === id)?.group === group) }))));
  const labels = new Map(value.map(column => [column.id, stages.find(stage => stage.id === column.id.split(":")[1])!.label]));
  return <div data-preview-wide className="kanban-demo"><div className="kanban-demo__name">Product work<span className="kanban-demo__count">8 tasks</span></div><Kanban style={{ "--ui-kanban-column-height": "180px" } as CSSProperties} value={value} onMove={move => setValue(current => applyKanbanMove(current, move))} getMovePermission={move => move.fromColumnId.split(":")[0] === move.toColumnId.split(":")[0] ? { allowed: true } : { allowed: false, reason: "Keep this task in its group." }}><KanbanBoard style={{ display: "block" }}><div className="kanban-demo__lanes">{groups.map((group, index) => <section key={group} className="kanban-demo__lane"><h3>{group}</h3><div className="kanban-demo__lane-stages">{value.filter(column => column.id.startsWith(`${index}:`)).map(column => <KanbanColumn key={column.id} value={column.id}><KanbanColumnHeader label={labels.get(column.id)} status={stages.find(stage => stage.id === column.id.split(":")[1])!.status}><span className="kanban-demo__count">{column.itemIds.length}</span></KanbanColumnHeader><KanbanItems>{column.itemIds.map(id => { const task = tasks.find(item => item.id === id)!; return <Fragment key={id}><KanbanDropIndicator beforeId={id} label={`Move before ${task.title}`} /><TaskCard task={task} details={taskDetails(task)} actions={<TaskActions task={task} columnId={column.id} labels={new Map([...labels].filter(([id]) => id.startsWith(`${index}:`)))} manualOrder />} /></Fragment>; })}<KanbanDropIndicator label={`Move to the end of ${labels.get(column.id)} in ${group}`} /></KanbanItems></KanbanColumn>)}</div></section>)}</div></KanbanBoard></Kanban></div>;
}

const thumbnailStages: readonly Stage[] = [{ id: "ready", label: "Ready", itemIds: ["cite", "sync"], status: "not-started" }, { id: "building", label: "Building", itemIds: ["quality"], status: "ongoing" }, { id: "review", label: "Review", itemIds: ["answer"], status: "pending" }];
const thumbnailTitles: Record<string, string> = { cite: "Add citations", sync: "Fix sync", quality: "Search quality", answer: "Answer states" };
export function Thumbnail() {
  return <div className="kanban-demo-thumbnail"><div className="kanban-demo-thumbnail__title">Agent backlog</div><Kanban value={thumbnailStages} readOnly size="sm" style={{ "--ui-kanban-column-height": "190px" } as CSSProperties}><KanbanBoard>{thumbnailStages.map(column => <KanbanColumn key={column.id} value={column.id}><KanbanColumnHeader label={column.label} status={column.status}><span className="kanban-demo__count">{column.itemIds.length}</span></KanbanColumnHeader><KanbanItems>{column.itemIds.map(id => <KanbanItem key={id} value={id} textValue={thumbnailTitles[id]}>{thumbnailTitles[id]}</KanbanItem>)}</KanbanItems></KanbanColumn>)}</KanbanBoard></Kanban></div>;
}
