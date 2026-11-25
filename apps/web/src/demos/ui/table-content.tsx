import * as React from "react";
import {
  columnFilteringFeature,
  createFilteredRowModel,
  createPaginatedRowModel,
  filterFn_includesString,
  globalFilteringFeature,
  rowPaginationFeature,
  tableFeatures,
  useTable,
} from "@tanstack/react-table";
import { ChevronDown, ChevronRight, CircleAlert, CornerDownRight, Search, X } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge, BadgeGroup } from "@/components/ui/badge";
import { IconButton } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InputGroup } from "@/components/ui/input-group";
import { Pagination } from "@/components/ui/pagination";
import { Table } from "@/components/ui/table";
import { Tooltip, TooltipContent } from "@/components/ui/tooltip";

type Project = {
  id: string;
  name: string;
  description: string;
  owner: string;
  initials: string;
  tags: string[];
  amount: number;
  updated: string;
};
const projects: Project[] = [
  {
    id: "billing",
    name: "Mercury billing",
    description: "Automate recurring invoice collection",
    owner: "Maya Chen",
    initials: "MC",
    tags: ["Finance", "Q4"],
    amount: 24800,
    updated: "Today",
  },
  {
    id: "people",
    name: "Team directory",
    description: "Keep people and permissions in sync",
    owner: "Noah Williams",
    initials: "NW",
    tags: ["People", "Access", "Beta"],
    amount: 8400,
    updated: "Yesterday",
  },
  {
    id: "analytics",
    name: "Analytics workspace",
    description: "Make trends easier to explain to every team",
    owner: "Avery Johnson",
    initials: "AJ",
    tags: ["Growth", "Insights"],
    amount: 12900,
    updated: "Sep 28",
  },
];
const features = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  rowPaginationFeature,
  filteredRowModel: createFilteredRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  filterFns: { includesString: filterFn_includesString },
});

export function TableStackedDemo({ long = false, overflowTags = false }: { long?: boolean; overflowTags?: boolean }) {
  const data = React.useMemo(
    () =>
      long || overflowTags
        ? projects.map((project, index) =>
            index === 0
              ? {
                  ...project,
                  tags: [...project.tags, "Billing", "Automation"],
                  ...(long ? {
                    name: "Mercury billing and subscription lifecycle workspace",
                    description:
                      "Automate recurring invoice collection across regional teams, including exception handling, audit context and customer communications.",
                  } : {}),
                }
              : project,
          )
        : projects,
    [long, overflowTags],
  );
  const columns = [
    {
      accessorKey: "name",
      header: "Project",
      cell: ({ row }: { row: { original: Project } }) => (
        <span
          style={{
            display: "grid",
            gap: "var(--space-1)",
            minWidth: 180,
            maxWidth: long ? 400 : undefined,
            whiteSpace: long ? "normal" : undefined,
            paddingBlock: long ? "var(--space-2)" : undefined,
          }}
        >
          <span>{row.original.name}</span>
          <span
            style={{
              color: "var(--muted-foreground)",
              fontSize: "var(--font-size-xs)",
            }}
          >
            {row.original.description}
          </span>
        </span>
      ),
    },
    {
      accessorKey: "owner",
      header: "Owner",
      cell: ({ row }: { row: { original: Project } }) => (
        <span
          style={{
            display: "flex",
            alignItems: "center",
            gap: "var(--space-2)",
          }}
        >
          <Avatar name={row.original.owner} kind="human" aria-hidden="true" />
          <span>{row.original.owner}</span>
        </span>
      ),
    },
    {
      id: "tags",
      accessorFn: (row: Project) => row.tags.join(" "),
      header: "Tags",
      cell: ({ row }: { row: { original: Project } }) => (
        <BadgeGroup
          overflow={overflowTags}
          overflowLabel="More project tags"
          style={{ width: 128, maxWidth: "100%", flexWrap: overflowTags ? undefined : "wrap" }}
        >
          {row.original.tags.map((tag) => (
            <Badge key={tag} size="md">
              {tag}
            </Badge>
          ))}
        </BadgeGroup>
      ),
    },
    {
      accessorKey: "amount",
      header: "Amount",
      meta: { alignment: "numeric" as const },
      cell: ({ row }: { row: { original: Project } }) =>
        `$${row.original.amount.toLocaleString("en-US")}`,
    },
    { accessorKey: "updated", header: "Updated" },
  ];
  const table = useTable({
    features,
    columns,
    data,
    getRowId: (row) => row.id,
    globalFilterFn: "includesString",
  });
  return (
    <div style={{ display: "grid", gap: "var(--space-4)", minWidth: 0 }}>
      <InputGroup.Root style={{ width: 240, maxWidth: "100%" }}>
        <InputGroup.Addon>
          <Search />
        </InputGroup.Addon>
        <InputGroup.Control
          aria-label="Search projects"
          placeholder="Search projects"
          value={String(table.state.globalFilter ?? "")}
          onChange={(event) => table.setGlobalFilter(event.target.value)}
        />
      </InputGroup.Root>
      <Table
        aria-label="Projects"
        rowHeight={72}
      >
        <Table.Data table={table} />
      </Table>
      <span
        style={{
          color: "var(--muted-foreground)",
          fontSize: "var(--font-size-xs)",
        }}
      >
        {table.getRowModel().rows.length} records
      </span>
    </div>
  );
}

type Work = {
  id: string;
  name: string;
  owner: string;
  lane: string;
  due: string;
  hours: number;
};
const work: Work[] = [
  {
    id: "website",
    name: "Website refresh",
    owner: "Maya Chen",
    lane: "Design",
    due: "Wed 07 Oct",
    hours: 8,
  },
  {
    id: "billing",
    name: "Billing handoff",
    owner: "Noah Williams",
    lane: "Operations",
    due: "Thu 08 Oct",
    hours: 5,
  },
  {
    id: "launch",
    name: "Launch checklist",
    owner: "Avery Johnson",
    lane: "Engineering",
    due: "Fri 09 Oct",
    hours: 12,
  },
  {
    id: "research",
    name: "Research synthesis",
    owner: "Sofia Patel",
    lane: "Research",
    due: "Mon 12 Oct",
    hours: 6,
  },
  {
    id: "partner",
    name: "Partner review",
    owner: "Liam Smith",
    lane: "Marketing",
    due: "Tue 13 Oct",
    hours: 4,
  },
];

export function TableNarrowDemo() {
  const columns = [
    { accessorKey: "name", header: "Work item" },
    { accessorKey: "owner", header: "Owner" },
    { accessorKey: "lane", header: "Lane" },
  ];
  const table = useTable({
    features,
    data: work,
    columns,
    getRowId: (row) => row.id,
    globalFilterFn: "includesString",
    initialState: { pagination: { pageIndex: 0, pageSize: 3 } },
  });
  return (
    <div
      style={{
        display: "grid",
        gap: "var(--space-4)",
        width: 390,
        maxWidth: "100%",
      }}
    >
      <InputGroup.Root>
        <InputGroup.Addon>
          <Search />
        </InputGroup.Addon>
        <InputGroup.Control
          aria-label="Search narrow work items"
          placeholder="Search"
          value={String(table.state.globalFilter ?? "")}
          onChange={(event) => {
            table.setGlobalFilter(event.target.value);
            table.setPageIndex(0);
          }}
        />
      </InputGroup.Root>
      <Table aria-label="Work item details">
        <Table.Header>
          <Table.Row>
            <Table.Head>Work item</Table.Head>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {table.getRowModel().rows.map((row) => (
            <Table.Row key={row.id}>
              <Table.Cell
                style={{ whiteSpace: "normal", paddingBlock: "var(--space-3)" }}
              >
                <span>{row.original.name}</span>
                <div
                  style={{
                    display: "grid",
                    gap: "var(--space-1)",
                    color: "var(--muted-foreground)",
                    fontSize: "var(--font-size-xs)",
                  }}
                >
                  <span>Owner · {row.original.owner}</span>
                  <span>Lane · {row.original.lane}</span>
                  <span>Due · {row.original.due}</span>
                  <span>Hours · {row.original.hours}</span>
                </div>
              </Table.Cell>
            </Table.Row>
          ))}
          {!table.getRowModel().rows.length && (
            <Table.EmptyRow colSpan={1}>No work items match.</Table.EmptyRow>
          )}
        </Table.Body>
      </Table>
      <Pagination
        variant="previous-next"
        page={table.state.pagination.pageIndex + 1}
        pageCount={Math.max(1, table.getPageCount())}
        onPageChange={(page) => table.setPageIndex(page - 1)}
        labels={{ navigation: "Narrow work item pages" }}
      />
    </div>
  );
}

type Account = {
  id: string;
  name: string;
  q2: number;
  q3: number;
  children?: Account[];
};
const accounts: Account[] = [
  {
    id: "expenses",
    name: "Operating expenses",
    q2: 42000,
    q3: 45000,
    children: [
      { id: "salaries", name: "Salaries", q2: 22000, q3: 25000, children: [
        { id: "wages", name: "Wages", q2: 19000, q3: 21500 },
        { id: "benefits", name: "Benefits", q2: 3000, q3: 3500 },
      ] },
      { id: "workspace", name: "Workspace", q2: 12000, q3: 13000 },
      { id: "tools", name: "Tools", q2: 8000, q3: 7000 },
    ],
  },
  { id: "revenue", name: "Revenue", q2: 68000, q3: 72000 },
];
type TreePosition = "start" | "end";

function AccountTree({ position, expandedBackground = false }: { position: TreePosition; expandedBackground?: boolean }) {
  const [expanded, setExpanded] = React.useState<Set<string>>(
    () => new Set(["expenses", "salaries"]),
  );
  function toggle(id: string) {
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }
  function rows(items: Account[], depth = 0): React.ReactNode[] {
    return items.flatMap((account) => {
      const hasChildren = Boolean(account.children?.length);
      const isExpanded = expanded.has(account.id);
      const disclosure = hasChildren ? (
        <button
          type="button"
          data-slot="table-tree-trigger"
          aria-label={`${isExpanded ? "Collapse" : "Expand"} ${account.name}`}
          aria-expanded={isExpanded}
          onClick={() => toggle(account.id)}
          style={{
            display: "grid",
            placeItems: "center",
            width: 20,
            height: 24,
            padding: 0,
            border: 0,
            borderRadius: 0,
            background: "transparent",
            color: "inherit",
            cursor: "pointer",
          }}
        >
          {isExpanded ? <ChevronDown size={14} aria-hidden="true" /> : <ChevronRight size={14} aria-hidden="true" />}
        </button>
      ) : <span data-slot="table-tree-disclosure-slot" aria-hidden="true" style={{ width: 20, height: 24 }} />;
      const row = (
        <Table.Row key={account.id} data-tree-expanded={expandedBackground && hasChildren && isExpanded || undefined}>
          <Table.Cell>
            <span
              style={{
                display: "flex",
                paddingInlineStart: depth * 28,
                gap: "var(--space-2)",
                alignItems: "center",
                minHeight: 24,
              }}
            >
              {position === "start" ? disclosure : <span aria-hidden="true" style={{ display: "inline-flex", flex: "0 0 20px", height: 24, alignItems: "center", justifyContent: "flex-start" }}>
                {depth > 0 ? <CornerDownRight data-slot="table-tree-connector" size={12} style={{ marginInlineEnd: 8 }} /> : null}
              </span>}
              {position === "end" ? <span style={{ display: "inline-flex", alignItems: "center", gap: 4, minWidth: 0 }}>
                <span data-slot="table-tree-label" style={{ minWidth: 0 }}>{account.name}</span>
                {hasChildren ? disclosure : null}
              </span> : <span data-slot="table-tree-label" style={{ flex: "1 1 0%", minWidth: 0 }}>{account.name}</span>}
            </span>
          </Table.Cell>
          <Table.Cell alignment="numeric">${account.q2.toLocaleString("en-US")}</Table.Cell>
          <Table.Cell alignment="numeric">${account.q3.toLocaleString("en-US")}</Table.Cell>
          <Table.Cell alignment="numeric">{account.q3 - account.q2 < 0 ? "−" : "+"}${Math.abs(account.q3 - account.q2).toLocaleString("en-US")}</Table.Cell>
        </Table.Row>
      );
      return hasChildren && isExpanded
        ? [row, ...rows(account.children!, depth + 1)]
        : [row];
    });
  }
  return (
    <Table aria-label={position === "start" ? "Account variance with leading disclosure" : "Account variance with trailing disclosure"}>
      <Table.Header><Table.Row><Table.Head>Account</Table.Head><Table.Head alignment="numeric">Q2</Table.Head><Table.Head alignment="numeric">Q3</Table.Head><Table.Head alignment="numeric">Variance</Table.Head></Table.Row></Table.Header>
      <Table.Body>{rows(accounts)}</Table.Body>
    </Table>
  );
}

export function TableTreeDemo({
  disclosurePosition = "start",
  expandedBackground = false,
}: { disclosurePosition?: TreePosition; expandedBackground?: boolean } = {}) {
  return <AccountTree position={disclosurePosition} expandedBackground={expandedBackground} />;
}

export function TableTreeTrailingDemo() {
  return <AccountTree position="end" />;
}

export function TableHoursEditingDemo() {
  const [rows, setRows] = React.useState(work);
  const [editing, setEditing] = React.useState<string | null>(null);
  const [draft, setDraft] = React.useState("");
  const [error, setError] = React.useState("");
  const input = React.useRef<HTMLInputElement>(null);
  const cells = React.useRef(new Map<string, HTMLTableCellElement>());
  const errorId = React.useId();
  React.useLayoutEffect(() => {
    if (editing) input.current?.focus();
  }, [editing]);
  function finish(save: boolean) {
    if (
      save &&
      (!draft.trim() || !Number.isFinite(Number(draft)) || Number(draft) < 0)
    ) {
      setError("Enter a number of 0 or more.");
      return;
    }
    if (save)
      setRows((current) =>
        current.map((row) =>
          row.id === editing ? { ...row, hours: Number(draft) } : row,
        ),
      );
    const id = editing;
    setEditing(null);
    setError("");
    requestAnimationFrame(() => id && cells.current.get(id)?.focus());
  }
  return (
    <Table aria-label="Editable planned hours">
      <Table.Header>
        <Table.Row>
          <Table.Head>Work item</Table.Head>
          <Table.Head>Owner</Table.Head>
          <Table.Head>Lane</Table.Head>
          <Table.Head>Due</Table.Head>
          <Table.Head alignment="numeric">Hours</Table.Head>
        </Table.Row>
      </Table.Header>
      <Table.Body>
        {rows.map((row) => {
          const cellErrorId = `${errorId}-${row.id}`;
          return <Table.Row key={row.id}>
            <Table.Head scope="row">{row.name}</Table.Head>
            <Table.Cell>{row.owner}</Table.Cell>
            <Table.Cell>{row.lane}</Table.Cell>
            <Table.Cell>{row.due}</Table.Cell>
          <Table.Cell
              ref={(node) => {
                if (node) cells.current.set(row.id, node);
                else cells.current.delete(row.id);
              }}
              alignment="numeric"
              tabIndex={0}
              data-editable="true"
              data-editing={editing === row.id || undefined}
              data-invalid={(editing === row.id && Boolean(error)) || undefined}
              aria-label={`Planned hours for ${row.name}`}
              onClick={() => {
                if (editing !== row.id) {
                  setEditing(row.id);
                  setDraft(String(row.hours));
                  setError("");
                }
              }}
              onKeyDown={(event) => {
                if (
                  editing !== row.id &&
                  (event.key === "Enter" || event.key === "F2")
                ) {
                  event.preventDefault();
                  setEditing(row.id);
                  setDraft(String(row.hours));
                  setError("");
                }
              }}
            >
              {editing === row.id ? (
                <span data-slot="table-cell-editor-wrap">
                  <Input
                    ref={input}
                    variant="ghost"
                    data-slot="table-cell-editor"
                    aria-label={`Edit planned hours for ${row.name}`}
                    aria-invalid={Boolean(error)}
                    aria-describedby={cellErrorId}
                    value={draft}
                    onClick={(event) => event.stopPropagation()}
                    onChange={(event) => {
                      setDraft(event.target.value);
                      setError("");
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === "Escape") {
                        event.preventDefault();
                        finish(event.key === "Enter");
                      }
                    }}
                  />
                  {error ? (
                    <Tooltip.Root>
                      <Tooltip.Trigger
                        render={<button type="button" aria-label="Hours value error" data-slot="table-cell-error-trigger" />}
                      >
                        <CircleAlert size={14} aria-hidden="true" />
                      </Tooltip.Trigger>
                      <TooltipContent side="top">{error}</TooltipContent>
                    </Tooltip.Root>
                  ) : null}
                </span>
              ) : (
                row.hours
              )}
              <span id={cellErrorId} role="alert" style={{ position: "absolute", width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden", clip: "rect(0, 0, 0, 0)", whiteSpace: "nowrap", border: 0 }}>{editing === row.id ? error : ""}</span>
            </Table.Cell>
          </Table.Row>
        })}
      </Table.Body>
      <Table.Footer>
        <Table.Row>
          <Table.Head scope="row" colSpan={4}>
            Page total hours
          </Table.Head>
          <Table.Cell alignment="numeric">
            {rows.reduce((sum, row) => sum + row.hours, 0)}
          </Table.Cell>
        </Table.Row>
      </Table.Footer>
    </Table>
  );
}

export function TableToolbarDemo() {
  const [query, setQuery] = React.useState("");
  const searchInput = React.useRef<HTMLInputElement>(null);
  const count = work.filter(row => row.name.toLowerCase().includes(query.toLowerCase())).length;
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        flexWrap: "wrap",
        gap: "var(--space-3)",
      }}
    >
      <InputGroup.Root style={{ width: 260, maxWidth: "100%" }}>
        <InputGroup.Addon>
          <Search />
        </InputGroup.Addon>
        <InputGroup.Control
          ref={searchInput}
          aria-label="Search work items"
          placeholder="Search work items"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        {query ? <InputGroup.Addon>
          <IconButton variant="ghost" size="icon-xs" icon={<X aria-hidden="true" />} aria-label="Clear search" onClick={() => { setQuery(""); searchInput.current?.focus(); }} />
        </InputGroup.Addon> : null}
      </InputGroup.Root>
      <span role="status" style={{ color: "var(--muted-foreground)" }}>
        {count} work item{count === 1 ? "" : "s"}
      </span>
    </div>
  );
}

export function TableWrappingDemo() {
  return (
    <div style={{ maxWidth: 640 }}>
      <Table layout="wrap" aria-label="Research sources">
        <Table.Header>
          <Table.Row>
            <Table.Head>Source</Table.Head>
            <Table.Head>Summary</Table.Head>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          <Table.Row>
            <Table.Head scope="row">Customer interviews</Table.Head>
            <Table.Cell>
              The research summary keeps the complete context, including
              exceptions and follow-up questions, when the available width is
              small.
            </Table.Cell>
          </Table.Row>
          <Table.Row>
            <Table.Head scope="row">API reference</Table.Head>
            <Table.Cell>
              https://docs.example.com/workspaces/very-long-unbroken-reference-identifier-with-release-context
            </Table.Cell>
          </Table.Row>
        </Table.Body>
      </Table>
    </div>
  );
}
