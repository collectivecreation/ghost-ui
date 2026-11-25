import * as React from "react";
import {
  rowSelectionFeature,
  tableFeatures,
  useTable,
} from "@tanstack/react-table";
import { ChevronRight, MoreHorizontal, Search, X } from "lucide-react";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { IconButton } from "@/components/ui/button";
import type { HeaderContext, CellContext } from "@tanstack/react-table";
import { Checkbox } from "@/components/ui/checkbox";
import { InputGroup } from "@/components/ui/input-group";
import { Input } from "@/components/ui/input";
import { Table } from "@/components/ui/table";
import { Card } from "@/components/ui/card";
import { Drawer } from "@/components/ui/drawer";

type Work = { id: string; title: string; lane: string; hours: number };
const seed: Work[] = [
  { id: "website", title: "Website refresh", lane: "Design", hours: 8 },
  { id: "billing", title: "Billing handoff", lane: "Operations", hours: 5 },
  { id: "launch", title: "Launch checklist", lane: "Engineering", hours: 12 },
  { id: "research", title: "Research synthesis", lane: "Research", hours: 6 },
  { id: "partner", title: "Partner review", lane: "Marketing", hours: 4 },
];
const selectionFeatures = tableFeatures({ rowSelectionFeature });
const selectionColumns = [
  {
    id: "selection",
    header: ({
      table,
    }: HeaderContext<typeof selectionFeatures, Work, unknown>) => (
      <span
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <Checkbox.Root
          aria-label="Select all work items"
          checked={table.getIsAllRowsSelected()}
          indeterminate={
            !table.getIsAllRowsSelected() && table.getIsSomeRowsSelected()
          }
          onCheckedChange={(checked) => table.toggleAllRowsSelected(checked)}
        >
          <Checkbox.Indicator />
        </Checkbox.Root>
      </span>
    ),
    cell: ({ row }: CellContext<typeof selectionFeatures, Work, unknown>) => (
      <span
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <Checkbox.Root
          aria-label={"Select " + row.original.title}
          checked={row.getIsSelected()}
          onCheckedChange={(checked) => row.toggleSelected(checked)}
        >
          <Checkbox.Indicator />
        </Checkbox.Root>
      </span>
    ),
  },
  { accessorKey: "title", header: "Work item" },
  { accessorKey: "lane", header: "Lane" },
  {
    accessorKey: "hours",
    header: "Hours",
    meta: { alignment: "numeric" as const },
  },
];

export function TableSelectionDemo() {
  const table = useTable({
    features: selectionFeatures,
    columns: selectionColumns,
    data: seed,
    getRowId: (row) => row.id,
  });
  return (
    <Table aria-label="Selectable work items" headerFontSize={12}>
      <Table.Data
        table={table}
        getHeaderProps={(header) =>
          header.column.id === "selection" ? { alignment: "center" } : {}
        }
        getCellProps={(cell) =>
          cell.column.id === "selection" ? { alignment: "center" } : {}
        }
      />
    </Table>
  );
}

export function TableActionsDemo() {
  const [notice, setNotice] = React.useState("");
  async function copyTitle(title: string) {
    try {
      await navigator.clipboard.writeText(title);
      setNotice(`Copied “${title}”.`);
    } catch {
      setNotice("Could not copy the title.");
    }
  }
  return (
    <div style={{ display: "grid", gap: "var(--space-2)" }}>
      <Table aria-label="Work item actions" headerFontSize={12}>
        <Table.Header>
          <Table.Row>
            <Table.Head>Work item</Table.Head>
            <Table.Head>Lane</Table.Head>
            <Table.Head>Actions</Table.Head>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {seed.map((item) => (
            <Table.Row key={item.id}>
              <Table.Head scope="row">{item.title}</Table.Head>
              <Table.Cell>{item.lane}</Table.Cell>
              <Table.Cell>
                <DropdownMenu.Root>
                  <DropdownMenu.Trigger
                    render={
                      <IconButton
                        variant="ghost"
                        size="icon-xs"
                        icon={<MoreHorizontal />}
                        aria-label={`Actions for ${item.title}`}
                      />
                    }
                  />
                  <DropdownMenu.Portal>
                    <DropdownMenu.Positioner
                      side="bottom"
                      align="end"
                      sideOffset={4}
                    >
                      <DropdownMenu.Popup
                        style={{
                          width: "max-content",
                          minWidth: 0,
                          maxWidth: "min(20rem, calc(100vw - 2rem))",
                        }}
                      >
                        <DropdownMenu.Item
                          onClick={() =>
                            setNotice(
                              `${item.title} · ${item.lane} · ${item.hours} planned hours`,
                            )
                          }
                        >
                          View details
                        </DropdownMenu.Item>
                        <DropdownMenu.Item
                          onClick={() => void copyTitle(item.title)}
                        >
                          Copy title
                        </DropdownMenu.Item>
                      </DropdownMenu.Popup>
                    </DropdownMenu.Positioner>
                  </DropdownMenu.Portal>
                </DropdownMenu.Root>
              </Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table>
      {notice ? (
        <p role="status" aria-live="polite" style={{ margin: 0 }}>
          {notice}
        </p>
      ) : null}
    </div>
  );
}

export function TableEditingDemo() {
  const [rows, setRows] = React.useState(seed);
  const [editing, setEditing] = React.useState<string | null>(null);
  const [draft, setDraft] = React.useState("");
  const [error, setError] = React.useState("");
  const input = React.useRef<HTMLInputElement>(null);
  const cellRefs = React.useRef(new Map<string, HTMLTableCellElement>());
  const ignoreClick = React.useRef(false);
  const lastEdited = React.useRef("");
  const restoreFocus = React.useRef(false);
  const errorId = React.useId();

  React.useLayoutEffect(() => {
    if (editing) input.current?.focus();
    else if (restoreFocus.current) {
      const cell = cellRefs.current.get(lastEdited.current);
      if (cell?.isConnected) cell.focus();
      restoreFocus.current = false;
    }
  }, [editing]);

  function begin(row: Work) {
    if (ignoreClick.current) return;
    lastEdited.current = row.id;
    setEditing(row.id);
    setDraft(row.title);
    setError("");
  }
  function finish(commit: boolean, restore = true) {
    if (commit && !draft.trim()) {
      setError("Enter a work item title.");
      input.current?.focus();
      return false;
    }
    if (commit)
      setRows((current) =>
        current.map((row) =>
          row.id === editing ? { ...row, title: draft.trim() } : row,
        ),
      );
    restoreFocus.current = restore;
    setError("");
    setEditing(null);
    return true;
  }

  return (
    <Table aria-label="Editable work item titles" headerFontSize={12}>
      <Table.Header>
        <Table.Row>
          <Table.Head>Work item</Table.Head>
          <Table.Head>Lane</Table.Head>
          <Table.Head alignment="numeric">Hours</Table.Head>
        </Table.Row>
      </Table.Header>
      <Table.Body>
        {rows.map((row) => {
          const isEditing = editing === row.id;
          const cellErrorId = errorId + "-" + row.id;
          return (
            <Table.Row key={row.id}>
              <Table.Cell
                ref={(node) => {
                  if (node) cellRefs.current.set(row.id, node);
                  else cellRefs.current.delete(row.id);
                }}
                data-editable="true"
                data-editing={isEditing || undefined}
                data-invalid={(isEditing && Boolean(error)) || undefined}
                tabIndex={0}
                aria-label={
                  "Work item: " + row.title + ". Press Enter or F2 to edit."
                }
                onClick={() => {
                  if (!isEditing) begin(row);
                }}
                onKeyDown={(event) => {
                  if (
                    !isEditing &&
                    (event.key === "Enter" || event.key === "F2")
                  ) {
                    event.preventDefault();
                    begin(row);
                  }
                }}
              >
                {isEditing ? (
                  <Input
                    ref={input}
                    variant="ghost"
                    data-slot="table-cell-editor"
                    aria-label={"Work item title for " + row.title}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? cellErrorId : undefined}
                    value={draft}
                    onClick={(event) => event.stopPropagation()}
                    onChange={(event) => {
                      setDraft(event.target.value);
                      if (error) setError("");
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        finish(true);
                      } else if (event.key === "Escape") {
                        event.preventDefault();
                        finish(false);
                      }
                    }}
                    onBlur={() => {
                      if (finish(true, false)) {
                        ignoreClick.current = true;
                        window.setTimeout(() => {
                          ignoreClick.current = false;
                        }, 0);
                      }
                    }}
                  />
                ) : (
                  row.title
                )}
                {isEditing && error ? (
                  <span id={cellErrorId} role="alert">
                    {error}
                  </span>
                ) : null}
              </Table.Cell>
              <Table.Cell>{row.lane}</Table.Cell>
              <Table.Cell alignment="numeric">{row.hours}</Table.Cell>
            </Table.Row>
          );
        })}
      </Table.Body>
    </Table>
  );
}

export function TableNativeSelectionDemo() {
  return (
    <Table aria-label="Selection control example" headerFontSize={12}>
      <Table.Header>
        <Table.Row>
          <Table.Head>Work item</Table.Head>
          <Table.Head>Selected</Table.Head>
        </Table.Row>
      </Table.Header>
      <Table.Body>
        {seed.map((item, index) => (
          <Table.Row key={item.id}>
            <Table.Head scope="row">{item.title}</Table.Head>
            <Table.Cell>
              <Checkbox.Root
                aria-label={`Select ${item.title}`}
                defaultChecked={index === 0}
              >
                <Checkbox.Indicator />
              </Checkbox.Root>
            </Table.Cell>
          </Table.Row>
        ))}
      </Table.Body>
    </Table>
  );
}

export function TableAggregateDemo() {
  return (
    <Table aria-label="Work hours with total" headerFontSize={12}>
      <Table.Header>
        <Table.Row>
          <Table.Head>Work item</Table.Head>
          <Table.Head>Lane</Table.Head>
          <Table.Head alignment="numeric">Hours</Table.Head>
        </Table.Row>
      </Table.Header>
      <Table.Body>
        {seed.map((item) => (
          <Table.Row key={item.id}>
            <Table.Head scope="row">{item.title}</Table.Head>
            <Table.Cell>{item.lane}</Table.Cell>
            <Table.Cell alignment="numeric">{item.hours}</Table.Cell>
          </Table.Row>
        ))}
      </Table.Body>
      <Table.Footer>
        <Table.Row>
          <Table.Head scope="row" colSpan={2}>
            Page total hours
          </Table.Head>
          <Table.Cell alignment="numeric">
            {seed.reduce((total, item) => total + item.hours, 0)}
          </Table.Cell>
        </Table.Row>
      </Table.Footer>
    </Table>
  );
}

type CrmAccount = {
  id: string;
  company: string;
  domain: string;
  contact: string;
  role: string;
  stage: string;
  owner: string;
  employees: number;
  lastContact: string;
  fitScore: number;
  nextStep: string;
  brief: string;
  source: string;
  recent: string;
};
const crmAccounts: CrmAccount[] = [
  { id: "northstar", company: "Northstar Health", domain: "northstarhealth.com", contact: "Maya Chen", role: "VP, Operations", stage: "Evaluation", owner: "Noah Williams", employees: 840, lastContact: "Today", fitScore: 94, nextStep: "Share security overview", brief: "Northstar is consolidating regional care operations and has a funded initiative to reduce scheduling delays.", source: "Call notes · 22 Oct 2026; company careers page", recent: "Maya asked for a security overview before the platform review." },
  { id: "parallel", company: "Parallel Systems", domain: "parallel.systems", contact: "Avery Johnson", role: "Head of Product", stage: "Qualified", owner: "Sofia Patel", employees: 210, lastContact: "Yesterday", fitScore: 88, nextStep: "Book workflow walkthrough", brief: "Parallel is expanding its logistics product into two new regions and is reviewing workflow automation tools.", source: "Discovery notes · 21 Oct 2026; public product page", recent: "Avery shared the operations team's current handoff map." },
  { id: "meridian", company: "Meridian Energy", domain: "meridian.energy", contact: "Noah Williams", role: "Director, IT", stage: "Proposal", owner: "Maya Chen", employees: 1260, lastContact: "20 Oct", fitScore: 91, nextStep: "Confirm pilot locations", brief: "Meridian has aligned IT and field operations around a limited pilot for asset inspection workflows.", source: "Account plan · 20 Oct 2026; discovery call", recent: "Noah requested a costed pilot outline for three service regions." },
  { id: "copperline", company: "Copperline Finance", domain: "copperline.finance", contact: "Sofia Patel", role: "COO", stage: "Discovery", owner: "Avery Johnson", employees: 430, lastContact: "17 Oct", fitScore: 82, nextStep: "Map approval process", brief: "Copperline is exploring a more consistent review process across its commercial lending teams.", source: "Discovery notes · 17 Oct 2026; company site", recent: "Sofia outlined the manual steps between application and approval." },
  { id: "fieldnote", company: "Fieldnote Labs", domain: "fieldnote.io", contact: "Liam Smith", role: "Founder", stage: "Evaluation", owner: "Noah Williams", employees: 76, lastContact: "16 Oct", fitScore: 79, nextStep: "Send team plan options", brief: "Fieldnote is growing its research team and wants shared customer context across product and support.", source: "Call notes · 16 Oct 2026; hiring page", recent: "Liam asked how teams can share research without duplicating records." },
  { id: "atlas", company: "Atlas Learning", domain: "atlaslearning.org", contact: "Priya Shah", role: "VP, Programs", stage: "Qualified", owner: "Sofia Patel", employees: 325, lastContact: "14 Oct", fitScore: 86, nextStep: "Invite program leads", brief: "Atlas is standardizing program reporting across a growing network of regional learning partners.", source: "Account brief · 14 Oct 2026; partner directory", recent: "Priya offered to bring two regional program leads to the next call." },
];

type CrmColumn = { key: keyof Pick<CrmAccount, "company" | "contact" | "stage" | "owner" | "employees" | "lastContact" | "fitScore" | "nextStep">; label: string; numeric?: boolean; value: (account: CrmAccount) => React.ReactNode };
const crmColumns: CrmColumn[] = [
  { key: "company", label: "Company", value: (account) => account.company },
  { key: "contact", label: "Primary contact", value: (account) => <span style={{ display: "grid", gap: 2 }}><span>{account.contact}</span><span style={{ color: "var(--muted-foreground)", fontSize: "var(--font-size-xs)" }}>{account.role}</span></span> },
  { key: "stage", label: "Stage", value: (account) => account.stage },
  { key: "owner", label: "Owner", value: (account) => account.owner },
  { key: "employees", label: "Employees", numeric: true, value: (account) => account.employees.toLocaleString("en-US") },
  { key: "lastContact", label: "Last contact", value: (account) => account.lastContact },
  { key: "fitScore", label: "Fit score", numeric: true, value: (account) => `${account.fitScore}%` },
  { key: "nextStep", label: "Next step", value: (account) => account.nextStep },
];

export function TableDetailsDemo({ retainedColumnCount = 2 }: { retainedColumnCount?: number } = {}) {
  const [activeId, setActiveId] = React.useState<string | null>(null);
  const [query, setQuery] = React.useState("");
  const [checked, setChecked] = React.useState<Set<string>>(() => new Set());
  const origin = React.useRef<HTMLElement | null>(null);
  const [tableHost, setTableHost] = React.useState<HTMLDivElement | null>(null);
  const [tableWidth, setTableWidth] = React.useState(0);
  const [smallWindow, setSmallWindow] = React.useState(false);
  const search = React.useRef<HTMLInputElement>(null);
  const drawerHandle = React.useMemo(() => Drawer.createHandle<CrmAccount>(), []);
  const safeRetainedCount = Number.isFinite(retainedColumnCount) ? Math.max(1, Math.min(crmColumns.length, Math.floor(retainedColumnCount))) : 2;
  const visible = crmAccounts.filter((account) =>
    `${account.company} ${account.domain} ${account.contact} ${account.role} ${account.stage} ${account.owner} ${account.nextStep}`
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  const active = crmAccounts.find((account) => account.id === activeId);
  const detailsOpen = Boolean(active);
  const shownColumns = detailsOpen ? crmColumns.slice(0, safeRetainedCount) : crmColumns;
  const inspectorWidth = Math.min(420, Math.max(320, Math.round(tableWidth * 0.42)));

  React.useEffect(() => {
    if (activeId && !visible.some((account) => account.id === activeId)) setActiveId(null);
  }, [activeId, visible]);

  React.useEffect(() => {
    const measure = () => {
      setSmallWindow(window.matchMedia("(max-width: 720px)").matches || Boolean(tableHost && tableHost.clientWidth > 0 && tableHost.clientWidth < 720));
      setTableWidth(tableHost?.clientWidth ?? 0);
    };
    measure();
    if (!tableHost) return;
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(tableHost);
    window.addEventListener("resize", measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [tableHost]);

  const closeFocusTarget = React.useCallback(() => {
    if (origin.current?.isConnected) return origin.current;
    return search.current;
  }, []);

  return (
    <div data-preview-wide style={{ display: "grid", gap: "var(--space-4)", width: "100%", minWidth: 0 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "var(--space-3)", flexWrap: "wrap" }}>
        <InputGroup.Root style={{ width: 320, maxWidth: "100%" }}>
          <InputGroup.Addon><Search /></InputGroup.Addon>
          <InputGroup.Control ref={search} aria-label="Search CRM accounts" placeholder="Search accounts or contacts" value={query} onChange={(event) => setQuery(event.target.value)} />
        </InputGroup.Root>
      </div>
      <div ref={setTableHost} style={{ position: "relative", width: "100%", minWidth: 0 }}>
        <Table
          style={{
            width: detailsOpen && !smallWindow ? `calc(100% - ${inspectorWidth}px - 16px)` : "100%",
            transition: "width var(--motion-standard) var(--motion-ease)",
          }}
          aria-label="CRM accounts"
          rowHeight={64}
          headerHeight={44}
          headerFontSize={12}
          layout="scroll"
        >
          <Table.Header><Table.Row>
            <Table.Head alignment="center" widthMode="fit" style={{ width: 44 }}>
              <Checkbox.Root aria-label="Select visible accounts" checked={visible.length > 0 && visible.every(account => checked.has(account.id))} indeterminate={visible.some(account => checked.has(account.id)) && !visible.every(account => checked.has(account.id))} onCheckedChange={(nextChecked) => setChecked(current => { const next = new Set(current); for (const account of visible) { if (nextChecked) next.add(account.id); else next.delete(account.id); } return next; })}><Checkbox.Indicator /></Checkbox.Root>
            </Table.Head>
            {shownColumns.map((column) => <Table.Head key={column.key} widthMode={column.key === "company" ? "fill" : "fit"} alignment={column.numeric ? "numeric" : undefined}>{column.label}</Table.Head>)}
            <Table.Head aria-label="Preview" widthMode="fit" style={{ width: 44, minWidth: 44 }} />
          </Table.Row></Table.Header>
          <Table.Body>
            {visible.length ? visible.map((account) => (
              <Table.Row key={account.id} selected={checked.has(account.id)} focused={activeId === account.id}>
                <Table.Cell alignment="center" widthMode="fit" style={{ width: 44 }} onClick={(event) => event.stopPropagation()}>
                  <Checkbox.Root aria-label={`Select ${account.company}`} checked={checked.has(account.id)} onClick={(event) => event.stopPropagation()} onCheckedChange={(nextChecked) => setChecked((current) => { const next = new Set(current); if (nextChecked) next.add(account.id); else next.delete(account.id); return next; })}><Checkbox.Indicator /></Checkbox.Root>
                </Table.Cell>
                {shownColumns.map((column) => (
                  <Table.Cell key={column.key} alignment={column.numeric ? "numeric" : undefined} style={{ whiteSpace: "nowrap" }}>
                    {column.value(account)}
                  </Table.Cell>
                ))}
                <Table.Cell alignment="center" widthMode="fit" style={{ width: 44, minWidth: 44 }}>
                  <Drawer.Trigger
                    handle={drawerHandle}
                    id={`crm-account-${account.id}`}
                    payload={account}
                    onClick={(event) => {
                      origin.current = event.currentTarget;
                      setActiveId(account.id);
                    }}
                    aria-label={`Preview account ${account.company}`}
                    aria-expanded={activeId === account.id}
                    render={<IconButton variant="ghost" size="icon-sm" aria-label={`Preview account ${account.company}`} icon={<ChevronRight />} />}
                  />
                </Table.Cell>
              </Table.Row>
            )) : <Table.EmptyRow colSpan={shownColumns.length + 2}>No accounts match this search.</Table.EmptyRow>}
          </Table.Body>
        </Table>
        {tableHost && (
          <Drawer.Root
            handle={drawerHandle}
            open={detailsOpen}
            triggerId={activeId ? `crm-account-${activeId}` : null}
            modal={smallWindow}
            swipeDirection={smallWindow ? "down" : "right"}
            disablePointerDismissal={!smallWindow}
            onOpenChange={(nextOpen) => { if (!nextOpen) setActiveId(null); }}
          >
            <Drawer.Portal container={tableHost}>
              <Drawer.Viewport
                className={smallWindow ? undefined : "ui-drawer-viewport--right ui-drawer-viewport--contained"}
                style={smallWindow ? undefined : { position: "absolute", inset: 0, overflow: "visible" }}
              >
                {smallWindow && <Drawer.Backdrop />}
                <Drawer.Popup
                  finalFocus={closeFocusTarget}
                  style={smallWindow
                    ? { width: "100%", maxWidth: "100%", maxHeight: "min(80vh, 620px)" }
                    : { width: inspectorWidth, maxWidth: "none", height: "100%", borderRadius: "var(--radius-lg)", boxShadow: "none", border: "1px solid var(--border)" }}
                >
                  {smallWindow && <Drawer.Grip />}
                  <Drawer.Content style={{ height: "100%", minHeight: 0, paddingTop: smallWindow ? "var(--space-4)" : undefined }}>
                    <Drawer.Header>
                      <div style={{ minWidth: 0 }}>
                        <Drawer.Title>{active?.company ?? "Account details"}</Drawer.Title>
                        {active && <Drawer.Description style={{ overflowWrap: "anywhere" }}>{active.domain}</Drawer.Description>}
                      </div>
                      <Drawer.Close
                        aria-label={`Close ${active?.company ?? "account"} details`}
                        render={<IconButton variant="ghost" aria-label={`Close ${active?.company ?? "account"} details`} icon={<X />} />}
                      />
                    </Drawer.Header>
                      <Drawer.Core style={{ minHeight: 0, overflow: "auto", marginTop: "var(--space-card-y)", paddingTop: 0, paddingBottom: "var(--space-4)" }}>
                      {active && (
                        <Card.Root variant="ghost" density="compact">
                          <Card.Content style={{ display: "grid", gap: "var(--space-4)" }}>
                            <dl style={{ display: "grid", gridTemplateColumns: "max-content minmax(0, 1fr)", gap: "var(--space-2) var(--space-4)", margin: 0, fontSize: "var(--font-size-sm)" }}>
                              <dt style={{ color: "var(--muted-foreground)" }}>Primary contact</dt><dd style={{ margin: 0 }}>{active.contact} · {active.role}</dd>
                              <dt style={{ color: "var(--muted-foreground)" }}>Stage</dt><dd style={{ margin: 0 }}>{active.stage}</dd>
                              <dt style={{ color: "var(--muted-foreground)" }}>Owner</dt><dd style={{ margin: 0 }}>{active.owner}</dd>
                              <dt style={{ color: "var(--muted-foreground)" }}>Employees</dt><dd style={{ margin: 0 }}>{active.employees.toLocaleString("en-US")}</dd>
                              <dt style={{ color: "var(--muted-foreground)" }}>Fit score</dt><dd style={{ margin: 0 }}>{active.fitScore}%</dd>
                            </dl>
                            <section style={{ display: "grid", gap: "var(--space-1)" }}><span>AI account brief</span><p style={{ margin: 0 }}>{active.brief}</p><span style={{ color: "var(--muted-foreground)", fontSize: "var(--font-size-xs)" }}>Sources: {active.source}</span></section>
                            <section style={{ display: "grid", gap: "var(--space-1)" }}><span>Next step</span><p style={{ margin: 0 }}>{active.nextStep}</p></section>
                            <section style={{ display: "grid", gap: "var(--space-1)" }}><span>Recent interaction</span><p style={{ margin: 0 }}>{active.recent}</p></section>
                          </Card.Content>
                        </Card.Root>
                      )}
                    </Drawer.Core>
                  </Drawer.Content>
                </Drawer.Popup>
              </Drawer.Viewport>
            </Drawer.Portal>
          </Drawer.Root>
        )}
      </div>
    </div>
  );
}

export default TableSelectionDemo;
