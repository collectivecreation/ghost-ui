import * as React from "react";
import {
  columnFilteringFeature,
  columnPinningFeature,
  columnOrderingFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  createFilteredRowModel,
  createSortedRowModel,
  filterFn_includesString,
  globalFilteringFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type ColumnDef,
} from "@tanstack/react-table";
import { Check, ChevronDown, Hash, Plus, X } from "lucide-react";
import { Astroid } from "@/components/ui/internal/astroid";
import { Badge } from "@/components/ui/badge";
import { Button, IconButton } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DataGrid,
  type DataGridEditState,
  type DataGridSelection,
} from "@/components/ui/data-grid";
import { LayerCard } from "@/components/ui/layer-card";
import { Loader } from "@/components/ui/loader";
import { Select } from "@/components/ui/select";
import {
  DemoFilterChips,
  DemoFilters,
  matchesPredicates,
  predicatesKey,
  type DemoPredicate,
} from "./table-grid-filters";
import {
  acceptGenerated,
  acceptRunResult,
  acknowledgeStop,
  createRun,
  idleOutput,
  requestStop,
  retryFailed,
  type OutputCell,
  type RunSnapshot,
} from "./data-grid-run-state";
import { AICellEditor, type AITone, type AISummaryLength } from "./table-grid-ai-editor";
import { DataViewNotice, DataViewToolbar, type DataViewTableController } from "./table-grid-controls";

type Company = {
  id: string;
  name: string;
  domain: string;
  employees: number | null;
  stage: string;
  summary: string;
  summarySource?: string;
  summaryExcerpt?: string;
  summaryAt?: string;
};
const seedCompanies: Company[] = [
  {
    id: "northstar",
    name: "Northstar",
    domain: "northstar.example",
    employees: 124,
    stage: "Qualified",
    summary: "Northstar helps product teams understand how customers use software and improve key workflows.",
    summarySource: "https://northstar.example/about",
    summaryExcerpt:
      "Northstar helps product teams understand how customers use their software.",
    summaryAt: "18 Oct 2026, 09:40",
  },
  {
    id: "parallel",
    name: "Parallel",
    domain: "parallel.example",
    employees: 86,
    stage: "Contacted",
    summary: "Parallel gives product teams one shared workspace to plan launches, coordinate decisions, and keep project work moving.",
    summarySource: "https://parallel.example/about",
    summaryExcerpt: "Teams use Parallel to coordinate their product work.",
    summaryAt: "18 Oct 2026, 09:38",
  },
  {
    id: "orbit",
    name: "Orbit",
    domain: "orbit.example",
    employees: 52,
    stage: "Lead",
    summary: "Orbit builds developer tools that help growing engineering teams ship, monitor, and maintain software.",
    summarySource: "https://orbit.example/about",
    summaryExcerpt: "Orbit builds developer tooling for modern product teams.",
    summaryAt: "18 Oct 2026, 09:37",
  },
  {
    id: "forma",
    name: "Forma",
    domain: "forma.example",
    employees: 210,
    stage: "Qualified",
    summary: "Forma makes workflow software for operations teams managing approvals, handoffs, and recurring business processes.",
    summaryAt: "18 Oct 2026, 09:35",
  },
  {
    id: "arc",
    name: "Arc Studio",
    domain: "arc.example",
    employees: 34,
    stage: "Lead",
    summary: "Arc Studio partners with software teams to shape product strategy, design useful interfaces, and improve customer experiences.",
    summarySource: "https://arc.example/about",
    summaryExcerpt: "We design software with product teams.",
    summaryAt: "18 Oct 2026, 09:33",
  },
  {
    id: "kindred",
    name: "Kindred",
    domain: "kindred.example",
    employees: 68,
    stage: "Contacted",
    summary: "Kindred provides a shared research workspace where teams organize customer interviews, findings, and product insights.",
    summarySource: "https://kindred.example/about",
    summaryExcerpt: "A shared workspace for customer research.",
    summaryAt: "18 Oct 2026, 09:31",
  },
];
const features = tableFeatures({
  columnFilteringFeature,
  columnPinningFeature,
  columnOrderingFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  globalFilteringFeature,
  rowSortingFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  filterFns: { includesString: filterFn_includesString },
});
const columnLabels: Record<string, string> = {
  name: "Company",
  domain: "Domain",
  employees: "Employees",
  stage: "Stage",
  summary: "AI company summary",
  industry: "Industry",
};
const stageOptions = ["Lead", "Contacted", "Qualified"];
const viewSeeds = [
  {
    id: "all",
    name: "All companies",
    query: "",
    predicates: [] as readonly DemoPredicate[],
    sorting: [] as { id: string; desc: boolean }[],
    visible: ["select", "name", "domain", "employees", "stage", "summary", "industry"],
  },
  {
    id: "qualified",
    name: "Qualified accounts",
    query: "",
    predicates: [
      {
        id: "stage-qualified",
        field: "stage",
        operator: "is" as const,
        values: ["Qualified"],
      },
    ],
    sorting: [{ id: "employees", desc: true }],
    visible: ["select", "name", "domain", "employees", "stage", "summary", "industry"],
  },
];
const group: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: "var(--space-2)",
  flexWrap: "wrap",
};
const tools: React.CSSProperties = {
  ...group,
  justifyContent: "space-between",
  gap: "var(--space-3)",
};
const filterFields = [{ id: "stage", label: "Stage", options: stageOptions }];
const outputKey = (rowId: string, columnId: "industry" | "summary") =>
  columnId === "industry" ? rowId : `${rowId}:summary`;
const fingerprintFor = (row: Company, columnId: "industry" | "summary") =>
  JSON.stringify(columnId === "summary" ? [row.name, row.domain, row.summary] : [row.name, row.domain]);
const stopCheckboxEvents = (event: React.SyntheticEvent) =>
  event.stopPropagation();

function SelectionCheckbox({
  checked,
  label,
  onChange,
  disabled,
}: {
  checked: boolean | "indeterminate";
  label: string;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <Checkbox.Root
      aria-label={label}
      checked={checked === true}
      indeterminate={checked === "indeterminate"}
      disabled={disabled}
      onCheckedChange={(value) => onChange(value === true)}
      onPointerDown={stopCheckboxEvents}
      onClick={stopCheckboxEvents}
      onKeyDown={stopCheckboxEvents}
      onFocus={stopCheckboxEvents}
    >
      <Checkbox.Indicator>
        <Check />
      </Checkbox.Indicator>
    </Checkbox.Root>
  );
}

export default function DataGridEnrichmentDemo({
  thumbnail = false,
}: {
  thumbnail?: boolean;
}) {
  const [rows, setRows] = React.useState(seedCompanies);
  const [outputs, setOutputs] = React.useState<Record<string, OutputCell>>(
    () => ({
      northstar: {
        ...idleOutput(),
        generated: {
          value: "Product analytics",
          sourceUrl: "https://northstar.example/industries",
          excerpt: "Northstar builds analytics software for product teams.",
          generatedAt: "18 Oct 2026, 09:40",
        },
        execution: "completed",
        review: "needs-review",
      },
    }),
  );
  const [checked, setChecked] = React.useState<ReadonlySet<string>>(new Set());
  const [query, setQuery] = React.useState("");
  const [predicates, setPredicates] = React.useState<readonly DemoPredicate[]>(
    [],
  );
  const [viewId, setViewId] = React.useState("all");
  const [savedViews, setSavedViews] = React.useState(viewSeeds);
  const [sorting, setSorting] = React.useState<{ id: string; desc: boolean }[]>(
    [],
  );
  const [hidden, setHidden] = React.useState<ReadonlySet<string>>(new Set());
  const [reviewId, setReviewId] = React.useState<string | null>(null);
  const [reviewColumn, setReviewColumn] = React.useState<"industry" | "summary">("industry");
  const [editing, setEditing] = React.useState<DataGridEditState | null>(null);
  const [selection, setSelection] = React.useState<DataGridSelection | null>(
    null,
  );
  const [run, setRun] = React.useState<RunSnapshot | null>(null);
  const [employeeSummary, setEmployeeSummary] = React.useState("average");
  const runRef = React.useRef<RunSnapshot | null>(run);
  runRef.current = run;
  const timers = React.useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const serial = React.useRef(0);
  const gridRef = React.useRef<HTMLDivElement | null>(null);
  const trigger = React.useRef<HTMLButtonElement | null>(null);
  const currentRun = React.useRef<RunSnapshot | null>(null);
  const outputRef = React.useRef(outputs);
  outputRef.current = outputs;
  const checkedRef = React.useRef(checked);
  checkedRef.current = checked;
  React.useEffect(() => {
    currentRun.current = run;
  }, [run]);
  React.useEffect(
    () => () => {
      timers.current.forEach(clearTimeout);
      timers.current.clear();
      currentRun.current = null;
    },
    [],
  );

  const currentScope = rows
    .filter((row) => checked.has(row.id))
    .map((row) => row.id);
  const nonterminal = run?.phase === "running" || run?.phase === "stopping";
  function updateOutput(id: string, next: OutputCell) {
    setOutputs((current) => ({ ...current, [id]: next }));
    outputRef.current = { ...outputRef.current, [id]: next };
  }
  function clearChecked() {
    setChecked(new Set());
  }
  function schedule(
    id: string,
    runId: string,
    delay: number,
    result: "success" | "failure",
  ) {
    const key = `${runId}:${id}`;
    timers.current.set(
      key,
      setTimeout(() => {
        timers.current.delete(key);
        const active = currentRun.current;
        const cellId = outputKey(id, active?.outputColumnId ?? "industry");
        const output = outputRef.current[cellId];
        if (
          !active ||
          active.id !== runId ||
          active.phase === "stopped" ||
          !output ||
          output.runId !== runId
        )
          return;
        const company = rowsRef.current.find((row) => row.id === id);
        if (!company) return;
        const fingerprint = fingerprintFor(company, active.outputColumnId);
        const fingerprintChanged = active.fingerprints?.[id] !== fingerprint;
        const instruction = active.instruction.trim();
        const requestedFocus = instruction
          .replace(/^(please\s+)?(rewrite|summarize|describe|make|write|create|classify)\s+/i, "")
          .replace(/[.!?].*$/, "")
          .trim()
          .split(/\s+/)
          .slice(0, 5)
          .join(" ");
        const description = company.summary.split(/\s+/);
        const wordLimit = active.length === "concise" ? 12 : active.length === "detailed" ? 34 : 22;
        const excerpt = description.slice(0, wordLimit).join(" ");
        const tonePrefix = active.tone === "friendly" ? "Meet " : active.tone === "confident" ? "A proven partner: " : "";
        const focusSuffix = requestedFocus ? ` Focus: ${requestedFocus}.` : "";
        const generated =
          result === "failure" || fingerprintChanged
            ? new Error(fingerprintChanged ? "Source changed during generation; retry this cell." : "Rate limit reached")
            : {
                value: active.outputColumnId === "summary"
                  ? `${tonePrefix}${excerpt}${focusSuffix}`
                  : id === "northstar"
                    ? "Product analytics"
                    : id === "parallel"
                      ? "Customer collaboration"
                      : "Business software",
                sourceUrl: `https://${company.domain}/${active.outputColumnId === "summary" ? "about" : "industries"}`,
                excerpt: `${company.name}: ${company.summary}${focusSuffix}`,
                generatedAt: "22 Oct 2026, 10:00",
                fingerprint,
              };
        const transition = acceptRunResult(active, id, output, generated);
        if (!transition.accepted) return;
        setRun(transition.run);
        currentRun.current = transition.run;
        setOutputs((current) => ({ ...current, [cellId]: transition.output }));
        outputRef.current = { ...outputRef.current, [cellId]: transition.output };
        const nextId = active.rowIds
          .slice(active.rowIds.indexOf(id) + 1)
          .find((rowId) => rowsRef.current.some((row) => row.id === rowId));
        if (nextId && transition.run.phase === "running") {
          const nextCellId = outputKey(nextId, active.outputColumnId);
          const nextOutput = outputRef.current[nextCellId] ?? idleOutput();
          const queued = {
            ...nextOutput,
            execution: "running" as const,
            runId,
            instruction: active.instruction,
            tone: active.tone,
            length: active.length,
          };
          setOutputs((current) => ({ ...current, [nextCellId]: queued }));
          outputRef.current = { ...outputRef.current, [nextCellId]: queued };
          schedule(
            nextId,
            runId,
            600,
            nextId === "orbit" ? "failure" : "success",
          );
        }
      }, delay),
    );
  }
  const rowsRef = React.useRef(rows);
  React.useEffect(() => {
    rowsRef.current = rows;
    const valid = new Set(rows.map((row) => row.id));
    setChecked(
      (current) => new Set([...current].filter((id) => valid.has(id))),
    );
    const retainedOutputs = Object.fromEntries(
      Object.entries(outputRef.current).filter(([key]) => valid.has(key.split(":")[0]!)),
    );
    outputRef.current = retainedOutputs;
    setOutputs(retainedOutputs);
    const active = currentRun.current;
    if (
      active &&
      (active.phase === "running" || active.phase === "stopping") &&
      active.rowIds.some((id) => {
        const row = rows.find((item) => item.id === id);
        return !valid.has(id) || !row || fingerprintFor(row, active.outputColumnId) !== active.fingerprints?.[id];
      })
    ) {
      timers.current.forEach(clearTimeout);
      timers.current.clear();
      const canceled = acknowledgeStop(requestStop(active), retainedOutputs);
      currentRun.current = canceled.run;
      setRun(canceled.run);
      outputRef.current = canceled.outputs;
      setOutputs(canceled.outputs);
    }
    for (const [key, timer] of timers.current) {
      const rowId = key.split(":")[1];
      if (rowId && rowId !== "stop-ack" && !valid.has(rowId)) {
        clearTimeout(timer);
        timers.current.delete(key);
      }
    }
  }, [rows]);
  function startRun(
    scope: readonly string[],
    text: string,
    onlyFailed = false,
    outputColumnId: RunSnapshot["outputColumnId"] = "summary",
    tone: AITone = "neutral",
    length: AISummaryLength = "standard",
  ) {
    if (
      currentRun.current?.phase === "running" ||
      currentRun.current?.phase === "stopping"
    )
      return;
    const id = `run-${++serial.current}`;
    const created =
      onlyFailed && run
        ? retryFailed(
            id,
            run,
            rowsRef.current.map((row) => row.id),
          )
        : createRun(id, scope.filter((rowId) => rowsRef.current.some((row) => row.id === rowId)), text, {
            outputColumnId,
            tone,
            length,
            fingerprints: Object.fromEntries(scope.flatMap((rowId) => {
              const row = rowsRef.current.find((item) => item.id === rowId);
              return row ? [[rowId, fingerprintFor(row, outputColumnId)]] : [];
            })),
          });
    if (!created || nonterminal) return;
    const first = created.rowIds[0];
    const queuedOutputs = { ...outputRef.current };
    const cellIds = Object.fromEntries(created.rowIds.map((rowId) => [rowId, outputKey(rowId, created.outputColumnId)]));
    created.rowIds.forEach((rowId) => {
      const cellId = cellIds[rowId]!;
      queuedOutputs[cellId] = {
        ...(queuedOutputs[cellId] ?? idleOutput()),
        execution: rowId === first ? "running" : "queued",
        error: undefined,
        runId: created.id,
        instruction: created.instruction,
        tone: created.tone,
        length: created.length,
      };
    });
    setOutputs(queuedOutputs);
    outputRef.current = queuedOutputs;
    setRun(created);
    currentRun.current = created;
    setChecked(new Set());
    schedule(
      first,
      created.id,
      600,
      onlyFailed ? "success" : first === "orbit" ? "failure" : "success",
    );
  }
  function addCompany() {
    const id = `company-${++serial.current}`;
    setQuery("");
    setPredicates([]);
    setChecked(new Set());
    setRows((current) => [...current, {
      id,
      name: "",
      domain: "",
      employees: null,
      stage: "Lead",
      summary: "",
    }]);
    return id;
  }
  function stopRun() {
    const active = currentRun.current;
    if (!active || active.phase !== "running") return;
    const stopping = requestStop(active);
    setRun(stopping);
    currentRun.current = stopping;
    const key = `${active.id}:stop-ack`;
    timers.current.set(
      key,
      setTimeout(() => {
        timers.current.delete(key);
        const latest = currentRun.current;
        if (!latest || latest.id !== active.id || latest.phase !== "stopping")
          return;
        const result = acknowledgeStop(latest, outputRef.current);
        setRun(result.run);
        currentRun.current = result.run;
        setOutputs(result.outputs);
        outputRef.current = result.outputs;
      }, 300),
    );
  }
  function retryFailedRun() {
    if (run && !nonterminal) startRun([], run.instruction, true);
  }
  function applyFilter(next: readonly DemoPredicate[]) {
    setPredicates(next);
    clearChecked();
  }
  function applyView(nextId: string) {
    const view = savedViews.find((item) => item.id === nextId) ?? savedViews[0];
    if (!view) return;
    setViewId(view.id);
    setQuery(view.query);
    setPredicates(view.predicates);
    setSorting(view.sorting);
    setHidden(
      new Set(
        [
          "select",
          "name",
          "domain",
          "employees",
          "stage",
          "summary",
          "industry",
        ].filter((id) => !view.visible.includes(id)),
      ),
    );
    clearChecked();
  }
  const dirtyView = React.useMemo(() => {
    const saved = savedViews.find((view) => view.id === viewId);
    if (!saved) return false;
    return (
      JSON.stringify([
        query,
        predicatesKey(predicates),
        sorting,
        [...hidden].sort(),
      ]) !==
      JSON.stringify([
        saved.query,
        predicatesKey(saved.predicates),
        saved.sorting,
        [
          "select",
          "name",
          "domain",
          "employees",
          "stage",
          "summary",
          "industry",
        ]
          .filter((id) => !saved.visible.includes(id))
          .sort(),
      ])
    );
  }, [query, predicates, sorting, hidden, viewId, savedViews]);
  function saveView() {
    setSavedViews((current) =>
      current.map((view) =>
        view.id === viewId
          ? {
              ...view,
              query,
              predicates,
              sorting,
              visible: [
                "select",
                "name",
                "domain",
                "employees",
                "stage",
                "summary",
                "industry",
              ].filter((id) => !hidden.has(id)),
            }
          : view,
      ),
    );
  }
  const columns = React.useMemo<ColumnDef<typeof features, Company>[]>(
    () => [
      {
        id: "select",
        header: () => {
          const visible = table.getRowModel().rows;
          const count = visible.filter((row) =>
            checkedRef.current.has(row.id),
          ).length;
          return (
            <SelectionCheckbox
              label="Select all visible companies"
              disabled={!visible.length}
              checked={
                count === visible.length && count > 0
                  ? true
                  : count > 0
                    ? "indeterminate"
                    : false
              }
              onChange={(next) =>
                setChecked(
                  next ? new Set(visible.map((row) => row.id)) : new Set(),
                )
              }
            />
          );
        },
        size: 44,
        minSize: 44,
        maxSize: 44,
        enableSorting: false,
        cell: ({ row }) => (
          <SelectionCheckbox
            label={`Select ${row.original.name}`}
            checked={checkedRef.current.has(row.id)}
            onChange={(next) =>
              setChecked((current) => {
                const result = new Set(current);
                next ? result.add(row.id) : result.delete(row.id);
                return result;
              })
            }
          />
        ),
      },
      {
        id: "name",
        accessorKey: "name",
        header: "Company",
        size: 152,
        minSize: 120,
        enableSorting: false,
        meta: {
          dataGrid: {
            editable: true,
            validate: (value) =>
              value.trim() ? undefined : "Enter a company name.",
          },
        },
      },
      {
        id: "domain",
        accessorKey: "domain",
        header: "Domain",
        size: 148,
        minSize: 140,
        enableSorting: false,
      },
      {
        id: "employees",
        accessorKey: "employees",
        header: () => (
          <>
            <Hash aria-hidden="true" />
            <span>Employees</span>
          </>
        ),
        size: 180,
        minSize: 96,
        meta: {
          dataGrid: {
            ariaLabel: "Employees",
            editable: true,
            align: "end",
            validate: (value) =>
              value.trim() &&
              Number.isInteger(Number(value)) &&
              Number(value) >= 0
                ? undefined
                : "Enter a whole number of 0 or more.",
          },
        },
      },
      {
        id: "stage",
        accessorKey: "stage",
        header: "Stage",
        size: 100,
        minSize: 96,
        enableSorting: false,
        cell: ({ row }) => <Badge size="sm">{row.original.stage}</Badge>,
      },
      {
        id: "summary",
        accessorFn: (row) => {
          const output = outputRef.current[outputKey(row.id, "summary")];
          return output?.accepted?.value ?? output?.generated?.value ?? row.summary;
        },
        header: "AI company summary",
        size: 300,
        minSize: 180,
        enableSorting: false,
        meta: {
          dataGrid: {
            editable: true,
            wrap: true,
            validate: () => undefined,
            isAIAffected: (row: { id: string }) => {
              const output = outputRef.current[outputKey(row.id, "summary")];
              return Boolean(output?.generated || output?.accepted);
            },
            render: (_value: unknown, row: { id: string; data: Company }) => {
              const output = outputRef.current[outputKey(row.id, "summary")] ?? idleOutput();
              const display = output.accepted?.value ?? output.generated?.value ?? row.data.summary;
              return (
                <div style={{ display: "flex", alignItems: "center", gap: "var(--space-1)", minWidth: 0 }}>
                  <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{display || "Add a company summary"}</span>
                  <span className="ui-data-grid__cell-actions ui-data-grid__cell-actions--end">
                    <AICellEditor
                      outputLabel="Company summary"
                      disabled={runRef.current?.phase === "running" || runRef.current?.phase === "stopping"}
                      defaultInstruction="Rewrite this company summary for prospective customers."
                      trigger={<IconButton variant="ghost" size="icon-xs" icon={<Astroid aria-hidden="true" />} aria-label={`Improve summary for ${row.data.name || "new company"}`} />}
                      onRun={(instruction, tone, length) => startRun([row.id], instruction, false, "summary", tone, length)}
                    />
                  </span>
                  {output.execution === "running" && <Loader size={14} />}
                  {output.execution === "failed" && <span role="alert" style={{ color: "var(--destructive)", fontSize: "var(--font-size-xs)" }}>{output.error ?? "Generation failed"}</span>}
                  {output.execution === "failed" && (
                    <Button size="xs" variant="ghost" onClick={() => startRun([row.id], output.instruction ?? "Rewrite this company summary for prospective customers.", false, "summary", output.tone, output.length)}>Retry</Button>
                  )}
                  {output.generated && output.review === "needs-review" && (
                    <Button size="xs" variant="subtle" className="ui-data-action--ai" onClick={() => { trigger.current = document.activeElement as HTMLButtonElement; setReviewColumn("summary"); setReviewId(row.id); }}>Review</Button>
                  )}
                  {output.review === "accepted" && <Badge size="sm" tone="success">Accepted</Badge>}
                </div>
              );
            },
          },
        },
      },
      {
        id: "industry",
        accessorFn: (row) =>
          outputRef.current[row.id]?.accepted?.value ??
          outputRef.current[row.id]?.generated?.value ??
          "",
        header: "Industry",
        size: 248,
        minSize: 150,
        enableSorting: false,
        meta: {
          dataGrid: {
            isAIAffected: (row: { id: string }) => {
              const output = outputRef.current[outputKey(row.id, "industry")];
              return Boolean(output?.generated || output?.accepted);
            },
          },
        },
        cell: ({ row }) => {
          const output = outputRef.current[outputKey(row.id, "industry")] ?? idleOutput();
          const value =
            output.execution === "running" ? (
              <span style={group}>
                <Loader size={14} />
                Running…
              </span>
            ) : output.execution === "queued" ? (
              "Queued"
            ) : output.execution === "failed" ? (
              <span style={{ color: "var(--destructive)" }}>
                {output.error}
              </span>
            ) : output.execution === "stopped" ? (
              "Stopped"
            ) : (
              (output.accepted?.value ?? output.generated?.value ?? "Not run")
            );
          return (
            <span
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                minWidth: 0,
              }}
            >
              <span
                style={{
                  minWidth: 0,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {value}
              </span>
              {output.review === "accepted" &&
                output.execution === "completed" && (
                  <Badge size="sm" tone="success" style={{ flexShrink: 0 }}>
                    Accepted
                  </Badge>
                )}
              {output.generated && output.review === "needs-review" && (
                <Button
                  size="xs"
                  variant="subtle"
                  className="ui-data-action--ai"
                  onClick={(event) => {
                    trigger.current = event.currentTarget;
                    setReviewColumn("industry");
                    setReviewId(row.id);
                  }}
                >
                  Review
                </Button>
              )}
              <span className="ui-data-grid__cell-actions ui-data-grid__cell-actions--end">
                <AICellEditor
                  outputLabel="Industry"
                  presets={false}
                  disabled={runRef.current?.phase === "running" || runRef.current?.phase === "stopping"}
                  defaultInstruction="Classify this company by its primary product industry."
                  trigger={<IconButton variant="ghost" size="icon-xs" icon={<Astroid aria-hidden="true" />} aria-label={`Classify industry for ${row.original.name || "new company"}`} />}
                  onRun={(instruction) => startRun([row.id], instruction, false, "industry")}
                />
              </span>
            </span>
          );
        },
      },
    ],
    [],
  );
  const table = useTable({
    features,
    columns,
    data: rows.filter((row) => matchesPredicates(row, predicates)),
    getRowId: (row) => row.id,
    globalFilterFn: "includesString",
    initialState: { columnPinning: { start: ["select", "name"], end: [] } },
    state: {
      sorting,
      globalFilter: query,
      columnVisibility: Object.fromEntries(
        [...hidden].map((id) => [id, false]),
      ),
    },
    onSortingChange: (next) => {
      setSorting((current) =>
        typeof next === "function" ? next(current) : next,
      );
      clearChecked();
    },
  });
  const toolbarController: DataViewTableController = {
    get columns() { return table.getAllLeafColumns().map((column): DataViewTableController["columns"][number] => {
      const pin = table.state.columnPinning;
      const header = column.columnDef.header;
      return {
        id: column.id,
        label: typeof header === "string" ? header : columnLabels[column.id] ?? column.id,
        visible: column.getIsVisible(),
        pinned: pin?.start.includes(column.id) ? "start" : pin?.end.includes(column.id) ? "end" : false,
        canHide: column.id !== "select" && column.id !== "name",
        sortable: column.getCanSort() && column.id !== "select",
        utility: column.id === "select",
      };
    }); },
    setColumnVisible: (id, visible) => table.getColumn(id)?.toggleVisibility(visible),
    moveColumn: (id, direction) => {
      const ids = table.getAllLeafColumns().map((column) => column.id);
      const index = ids.indexOf(id);
      const next = index + direction;
      if (index < 0 || next < 0 || next >= ids.length) return;
      [ids[index], ids[next]] = [ids[next]!, ids[index]!];
      table.setColumnOrder(ids);
    },
    setColumnPin: (id, side) => {
      const current = table.state.columnPinning;
      const start = (current?.start ?? []).filter((columnId) => columnId !== id);
      const end = (current?.end ?? []).filter((columnId) => columnId !== id);
      if (side === "start") start.push(id);
      if (side === "end") end.push(id);
      table.setColumnPinning({ start, end });
    },
    get sorting() { return sorting; },
    setSorting: (next) => {
      setSorting([...next]);
      clearChecked();
    },
  };
  const displayed = table.getRowModel().rows.map((row) => row.original);
  const checkedPageCount = displayed.filter((row) =>
    checked.has(row.id),
  ).length;
  const review = rows.find((row) => row.id === reviewId);
  const reviewOutput = review ? outputs[outputKey(review.id, reviewColumn)] : undefined;
  const selectedValues =
    selection?.cells.flatMap((cell) =>
      cell.columnId === "employees"
        ? displayed
            .filter((row) => row.id === cell.rowId)
            .flatMap((row) => typeof row.employees === "number" ? [row.employees] : [])
        : [],
    ) ?? [];
  const sum = selectedValues.reduce((total, value) => total + value, 0);
  const visibleReviewCount = displayed.filter(
    (row) => (outputs[outputKey(row.id, "industry")] ?? idleOutput()).review === "needs-review" || (outputs[outputKey(row.id, "summary")] ?? idleOutput()).review === "needs-review",
  ).length;
  const employeeValues = displayed.flatMap((row) => typeof row.employees === "number" && Number.isFinite(row.employees) ? [row.employees] : []);
  const employeeTotal = employeeValues.reduce((total, value) => total + value, 0);
  const employeeResult = employeeSummary === "count" ? String(employeeValues.length)
    : !employeeValues.length ? "—"
    : employeeSummary === "sum" ? String(employeeTotal)
    : employeeSummary === "min" ? String(Math.min(...employeeValues))
    : employeeSummary === "max" ? String(Math.max(...employeeValues))
    : (employeeTotal / employeeValues.length).toFixed(2);
  const summaryOptions = [{ value: "count", label: "Count" }, { value: "sum", label: "Sum" }, { value: "min", label: "Min" }, { value: "max", label: "Max" }, { value: "average", label: "Average" }];
  const footerCells = {
    name: `Count ${displayed.filter(row => row.name.trim()).length}`,
    employees: <div className="ui-data-grid__summary" data-align="end"><Select.Root value={employeeSummary} items={summaryOptions} onValueChange={value => value && setEmployeeSummary(value)}><Select.Trigger variant="ghost" compact aria-label="Employees summary"><Select.Value /><span data-slot="summary-result">{employeeResult}</span><Select.Icon><ChevronDown size={14} aria-hidden="true" /></Select.Icon></Select.Trigger><Select.Portal><Select.Positioner><Select.Popup>{summaryOptions.map(option => <Select.Item key={option.value} value={option.value}><Select.ItemText>{option.label}</Select.ItemText><Select.ItemIndicator /></Select.Item>)}</Select.Popup></Select.Positioner></Select.Portal></Select.Root></div>,
    summary: `Count ${displayed.filter(row => (outputs[outputKey(row.id, "summary")]?.accepted?.value ?? outputs[outputKey(row.id, "summary")]?.generated?.value ?? row.summary).trim()).length}`,
  };

  return (
      <div
        data-preview-wide
        style={{ display: "grid", gap: "var(--space-4)", minWidth: 0 }}
      >
        {!thumbnail && (
          <DataViewToolbar
            controller={toolbarController}
            query={query}
            queryLabel="Search companies"
            onQueryChange={(value) => { setQuery(value); clearChecked(); }}
            viewMenu={<span style={group}>
              <Select.Root
                value={viewId}
                items={savedViews.map((view) => ({
                  value: view.id,
                  label: view.name,
                }))}
                onValueChange={(value) => value && applyView(value)}
              >
                <Select.Trigger aria-label="Saved view">
                  <Select.Value />
                  <Select.Icon>
                    <ChevronDown />
                  </Select.Icon>
                </Select.Trigger>
                <Select.Portal>
                  <Select.Positioner>
                    <Select.Popup>
                      {savedViews.map((view) => (
                        <Select.Item key={view.id} value={view.id}>
                          <Select.ItemText>{view.name}</Select.ItemText>
                          <Select.ItemIndicator />
                        </Select.Item>
                      ))}
                    </Select.Popup>
                  </Select.Positioner>
                </Select.Portal>
              </Select.Root>
              {dirtyView && (
                <>
                  <Badge tone="warning" size="sm">
                    Modified
                  </Badge>
                  <Button size="base" variant="ghost" onClick={saveView}>
                    Save view
                  </Button>
                </>
              )}
            </span>}
            filter={<DemoFilters fields={filterFields} value={predicates} onChange={applyFilter} />}
            chips={<DemoFilterChips fields={filterFields} value={predicates} onChange={applyFilter} />}
            aiAction={<AICellEditor
              disabled={!currentScope.length || !!nonterminal}
              outputLabel={`${currentScope.length} selected companies`}
              defaultInstruction="Rewrite the selected company summaries for prospective customers."
              trigger={<IconButton variant="ghost" size="icon-xs" className="ui-data-action--ai" icon={<Astroid aria-hidden="true" />} aria-label={`Generate summaries for ${currentScope.length} selected companies`} />}
              onRun={(instruction, tone, length) => startRun(currentScope, instruction, false, "summary", tone, length)}
            />}
            addAction={<IconButton variant="ghost" size="icon-xs" icon={<Plus aria-hidden="true" />} aria-label="Add company" onClick={() => gridRef.current?.querySelector<HTMLButtonElement>('[data-slot="data-grid-add-row"]')?.click()} />}
          />
        )}
        {!thumbnail && checkedPageCount > 0 && (
          <DataViewNotice tone="neutral" role="status" actions={<Button size="xs" variant="ghost" onClick={() => {
                setRows((current) =>
                  current.map((row) =>
                    checked.has(row.id) ? { ...row, stage: "Contacted" } : row,
                  ),
                );
                clearChecked();
              }}>Mark contacted</Button>}>{checkedPageCount} selected on this page</DataViewNotice>
        )}
        {run && !thumbnail && (
          <DataViewNotice tone={run.phase === "failed" ? "warning" : "neutral"} actions={<span style={group}>
              {run.phase === "running" && (
                <Button size="xs" variant="ghost" onClick={stopRun}>
                  Stop
                </Button>
              )}
              {run.phase === "failed" && run.failedIds.length > 0 && (
                <Button
                  size="xs"
                  variant="ghost"
                  disabled={!!nonterminal}
                  onClick={retryFailedRun}
                >
                  Retry failed ({run.failedIds.length})
                </Button>
              )}
            </span>}>
            {run.phase === "stopping"
                ? "Stopping…"
                : run.phase === "stopped"
                  ? "Stopped"
                  : run.phase === "failed"
                    ? "Run finished with failures"
                    : run.phase === "completed"
                      ? "Run completed"
                      : `${run.outputColumnId === "summary" ? "Company summary" : "Industry"} · ${run.completedIds.length}/${run.rowIds.length} completed`}
          </DataViewNotice>
        )}
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            gap: "var(--space-4)",
            minWidth: 0,
            flexWrap: "wrap",
          }}
        >
          <div
            style={{
              flex: review ? "1 1 640px" : "1 1 100%",
              minWidth: 0,
              maxWidth: "100%",
            }}
          >
            <DataGrid
              ref={gridRef}
              table={table}
              ariaLabel="Company enrichment"
              rowHeight={44}
              headerHeight={40}
              rowHeaderWidth={44}
              minColumnWidth={44}
              rowNumbers={false}
              footerCells={thumbnail ? undefined : footerCells}
              onSort={(columnId) => {
                setSorting((current) => {
                  const currentSort = current[0];
                  return currentSort?.id === columnId
                    ? currentSort.desc
                      ? []
                      : [{ id: columnId, desc: true }]
                    : [{ id: columnId, desc: false }];
                });
                clearChecked();
              }}
              onCellEdit={(change) => {
                if (change.columnId === "summary") updateOutput(outputKey(change.rowId, "summary"), idleOutput());
                setRows((current) => current.map((row) => row.id !== change.rowId ? row : change.columnId === "employees" ? { ...row, employees: change.value.trim() ? Number(change.value) : null } : change.columnId === "summary" ? { ...row, summary: change.value } : { ...row, name: change.value }));
              }}
              onEditStateChange={setEditing}
              onSelectionChange={setSelection}
              showAddRow={!thumbnail}
              addRowLabel="Add company"
              onAddRow={addCompany}
              emptyContent={
                <span>
                  {rows.length ? "No companies match. " : "No companies yet. "}
                  {rows.length > 0 && (
                    <Button
                      size="base"
                      variant="ghost"
                      onClick={() => {
                        setQuery("");
                        applyFilter([]);
                      }}
                    >
                      Clear filters
                    </Button>
                  )}
                </span>
              }
            />
          </div>
          {review && reviewOutput && (
            <LayerCard
              variant="compact"
              primarySurface="card"
              aria-label={`${review.name} AI result`}
              style={{ flex: "0 1 408px", maxWidth: "100%", minWidth: 0 }}
            >
              <LayerCard.Primary>
                <div style={{ display: "grid", gap: "var(--space-4)" }}>
                  <header style={tools}>
                    <span>
                      {reviewColumn === "summary" ? "Company summary" : "Industry result"}
                    </span>
                    <IconButton
                      variant="ghost"
                      size="icon-xs"
                      icon={<X />}
                      aria-label="Close result"
                      onClick={() => {
                        setReviewId(null);
                        requestAnimationFrame(
                          () =>
                            trigger.current?.isConnected &&
                            trigger.current.focus(),
                        );
                      }}
                    />
                  </header>
                  <div style={tools}>
                    <span>{review.name}</span>
                    <Badge
                      tone={
                        reviewOutput.review === "accepted"
                          ? "success"
                          : "warning"
                      }
                      size="sm"
                    >
                      {reviewOutput.review === "accepted"
                        ? "Accepted"
                        : "Needs review"}
                    </Badge>
                  </div>
                  <section>
                    <span
                      style={{
                        color: "var(--muted-foreground)",
                        fontSize: "var(--font-size-xs)",
                      }}
                    >
                      Generated value
                    </span>
                    <p>{reviewOutput.generated?.value}</p>
                  </section>
                  <section style={{ display: "grid", gap: "var(--space-2)" }}>
                    <span
                      style={{
                        color: "var(--muted-foreground)",
                        fontSize: "var(--font-size-xs)",
                      }}
                    >
                      Source
                    </span>
                    {reviewOutput.generated?.sourceUrl ? (
                      <a
                        href={reviewOutput.generated?.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {reviewOutput.generated?.sourceUrl?.replace(
                          "https://",
                          "",
                        )}
                      </a>
                    ) : (
                      <span>Source unavailable</span>
                    )}
                    <span
                      style={{
                        color: "var(--muted-foreground)",
                        fontSize: "var(--font-size-xs)",
                      }}
                    >
                      Generated ·{" "}
                      {reviewOutput.generated?.generatedAt ??
                        "time unavailable"}
                    </span>
                  </section>
                  <section>
                    <span
                      style={{
                        color: "var(--muted-foreground)",
                        fontSize: "var(--font-size-xs)",
                      }}
                    >
                      Source excerpt
                    </span>
                    <p>
                      {reviewOutput.generated?.excerpt ?? "Excerpt unavailable"}
                    </p>
                  </section>
                  <footer style={tools}>
                    <Button
                      size="base"
                      variant="ghost"
                      onClick={() => {
                        setReviewId(null);
                        requestAnimationFrame(
                          () =>
                            trigger.current?.isConnected &&
                            trigger.current.focus(),
                        );
                      }}
                    >
                      Dismiss
                    </Button>
                    {reviewOutput.generated &&
                      reviewOutput.review !== "accepted" && (
                        <Button
                          size="base"
                          variant="solid"
                          onClick={() => {
                            updateOutput(
                              outputKey(review.id, reviewColumn),
                              acceptGenerated(
                                reviewOutput,
                                "22 Oct 2026, 10:05",
                              ),
                            );
                            setReviewId(null);
                            requestAnimationFrame(
                              () =>
                                trigger.current?.isConnected &&
                                trigger.current.focus(),
                            );
                          }}
                        >
                          Accept value
                        </Button>
                    )}
                    {reviewOutput.generated && reviewOutput.review !== "accepted" && (
                      <Button size="xs" variant="ghost" onClick={() => {
                        updateOutput(outputKey(review.id, reviewColumn), { ...reviewOutput, generated: undefined, review: "none" });
                        setReviewId(null);
                        requestAnimationFrame(() => trigger.current?.isConnected && trigger.current.focus());
                      }}>Discard suggestion</Button>
                    )}
                  </footer>
                </div>
              </LayerCard.Primary>
            </LayerCard>
          )}
        </div>
        {!thumbnail && (editing || (selection && selection.count > 1)) && (
          <footer
            style={{
              ...tools,
              justifyContent: "flex-end",
              color: "var(--muted-foreground)",
              fontSize: "var(--font-size-xs)",
            }}
          >
            <span role="status">
              {editing
                ? `${editing.error ? "Invalid change" : "Editing"} · saved values unchanged`
                : selection && selection.count > 1
                  ? `Range ${selection.count} cells · Sum ${Number.isFinite(sum) ? sum : "out of range"}`
                  : run
                    ? `${run.completedIds.length}/${run.rowIds.length} ${run.outputColumnId === "summary" ? "Summary" : "Industry"} complete`
                    : `${visibleReviewCount} needs review`}
            </span>
          </footer>
        )}
      </div>
  );
}
