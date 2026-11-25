import * as React from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Plus,
  X,
} from "lucide-react";
import { Button, IconButton } from "@/components/ui/button";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { Select } from "@/components/ui/select";
import { Table } from "@/components/ui/table";
import {
  DemoFilterChips,
  DemoFilters,
  matchesPredicates,
  normalizePredicates,
  type DemoFilterField,
  type DemoFilterOperator,
  type DemoPredicate,
} from "./table-grid-filters";

type Account = {
  company: string;
  contact: string;
  stage: string;
  owner: string;
  region: string;
  employees: number;
};
const accounts: readonly Account[] = [
  {
    company: "Northstar Analytics",
    contact: "Maya Chen",
    stage: "Qualified",
    owner: "Jordan Lee",
    region: "North America",
    employees: 124,
  },
  {
    company: "Parallel Workspace",
    contact: "Noah Williams",
    stage: "Contacted",
    owner: "Avery Cole",
    region: "Europe",
    employees: 86,
  },
  {
    company: "Orbit Developer Tools",
    contact: "Priya Shah",
    stage: "Lead",
    owner: "Jordan Lee",
    region: "North America",
    employees: 52,
  },
  {
    company: "Forma Operations",
    contact: "Elena Ruiz",
    stage: "Qualified",
    owner: "Sam Rivera",
    region: "Europe",
    employees: 210,
  },
  {
    company: "Arc Studio",
    contact: "Theo Martin",
    stage: "Lead",
    owner: "Avery Cole",
    region: "Asia Pacific",
    employees: 34,
  },
  {
    company: "Kindred Research",
    contact: "Iris Tan",
    stage: "Contacted",
    owner: "Sam Rivera",
    region: "Asia Pacific",
    employees: 68,
  },
  {
    company: "Signal Harbor",
    contact: "Amir Patel",
    stage: "Qualified",
    owner: "Jordan Lee",
    region: "Europe",
    employees: 142,
  },
];
const fields: readonly DemoFilterField[] = [
  { id: "stage", label: "Stage", options: ["Lead", "Contacted", "Qualified"] },
  {
    id: "owner",
    label: "Owner",
    options: ["Jordan Lee", "Avery Cole", "Sam Rivera"],
  },
  {
    id: "region",
    label: "Region",
    options: ["North America", "Europe", "Asia Pacific"],
  },
];
const operators = [
  { label: "is", value: "is" },
  { label: "is any of", value: "is-any-of" },
  { label: "is not", value: "is-not" },
];
type SortState = {
  field: keyof Account;
  direction: "ascending" | "descending";
} | null;

function AccountRows({
  predicates,
  sort,
}: {
  predicates: readonly DemoPredicate[];
  sort: SortState;
}) {
  const normalized = normalizePredicates(predicates, fields);
  const visible = accounts.filter((account) =>
    matchesPredicates(account, normalized),
  );
  if (sort)
    visible.sort((a, b) => {
      const left = a[sort.field],
        right = b[sort.field];
      const result =
        typeof left === "number" && typeof right === "number"
          ? left - right
          : String(left).localeCompare(String(right));
      return sort.direction === "ascending" ? result : -result;
    });
  const columns: readonly { id: keyof Account; label: string }[] = [
    { id: "company", label: "Company" },
    { id: "contact", label: "Primary contact" },
    { id: "stage", label: "Stage" },
    { id: "owner", label: "Owner" },
    { id: "region", label: "Region" },
    { id: "employees", label: "Employees" },
  ];
  return (
    <Table.Root layout="scroll" aria-label="Filtered CRM accounts">
      <Table.Header>
        <Table.Row>
          {columns.map(({ id, label }) => (
            <Table.Head key={id} scope="col">
              {label}
            </Table.Head>
          ))}
        </Table.Row>
      </Table.Header>
      <Table.Body>
        {visible.map((account) => (
          <Table.Row key={account.company}>
            {columns.map(({ id }) => (
              <Table.Cell key={id}>{String(account[id])}</Table.Cell>
            ))}
          </Table.Row>
        ))}
        {!visible.length ? (
          <Table.EmptyRow colSpan={columns.length}>
            No accounts match these filters. Clear a condition to see accounts
            again.
          </Table.EmptyRow>
        ) : null}
      </Table.Body>
    </Table.Root>
  );
}
function AccountDemo({
  toolbar,
  predicates,
  sort = null,
}: {
  toolbar: React.ReactNode;
  predicates: readonly DemoPredicate[];
  sort?: SortState;
}) {
  return (
    <section style={{ display: "grid", gap: "var(--space-3)", minWidth: 0 }}>
      {toolbar}
      <AccountRows predicates={predicates} sort={sort} />
    </section>
  );
}

export function TableFilterCompactDemo() {
  const [predicates, setPredicates] = React.useState<readonly DemoPredicate[]>(
    [],
  );
  return (
    <AccountDemo
      predicates={predicates}
      toolbar={
        <DemoFilters
          fields={fields}
          value={predicates}
          onChange={setPredicates}
          showCount
        />
      }
    />
  );
}

export function TableFilterTagsDemo() {
  const [predicates, setPredicates] = React.useState<readonly DemoPredicate[]>([
    {
      id: "stage",
      field: "stage",
      operator: "is-any-of",
      values: ["Qualified"],
    },
    { id: "region", field: "region", operator: "is", values: ["Europe"] },
  ]);
  return (
    <AccountDemo
      predicates={predicates}
      toolbar={
        <div style={{ display: "flex", alignItems: "center", gap: "var(--space-2)", minWidth: 0, overflowX: "auto", overflowY: "hidden" }}>
          <DemoFilters
            fields={fields}
            value={predicates}
            onChange={setPredicates}
          />
          <DemoFilterChips
            fields={fields}
            value={predicates}
            onChange={setPredicates}
          />
        </div>
      }
    />
  );
}

export function TableFilterGroupedDemo() {
  const [predicates, setPredicates] = React.useState<readonly DemoPredicate[]>(
    [],
  );
  return (
    <AccountDemo
      predicates={predicates}
      toolbar={
        <DemoFilters
          fields={fields}
          value={predicates}
          onChange={setPredicates}
        />
      }
    />
  );
}

export function TableFilterNestedDemo() {
  const [predicates, setPredicates] = React.useState<readonly DemoPredicate[]>([
    { id: "stage", field: "stage", operator: "is", values: ["Qualified"] },
  ]);
  return (
    <AccountDemo
      predicates={predicates}
      toolbar={
        <div style={{ display: "flex", alignItems: "center", gap: "var(--space-2)", minWidth: 0, overflowX: "auto", overflowY: "hidden" }}>
          <DemoFilters
            layout="nested"
            fields={fields}
            value={predicates}
            onChange={setPredicates}
            showCount
          />
          <DemoFilterChips
            fields={fields}
            value={predicates}
            onChange={setPredicates}
          />
        </div>
      }
    />
  );
}

function IntegratedCondition({
  field,
  predicate,
  onChange,
  onRemove,
}: {
  field: DemoFilterField;
  predicate: DemoPredicate;
  onChange: (next: DemoPredicate) => void;
  onRemove: () => void;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        flexWrap: "nowrap",
        minHeight: 24,
        flex: "none",
        gap: 0,
        padding: 0,
        border: 0,
        background: "var(--secondary)",
        color: "var(--muted-foreground)",
        borderRadius: "var(--radius-control-xs)",
        minWidth: 0,
        height: 24,
      }}
    >
      <span style={{ fontSize: 13, color: "var(--muted-foreground)", paddingInline: "var(--space-2)" }}>
        {field.label}
      </span>
      <Select.Root
        items={operators}
        value={predicate.operator}
        onValueChange={(operator) =>
          operator &&
          onChange({ ...predicate, operator: operator as DemoFilterOperator })
        }
      >
        <Select.Trigger
          compact
          variant="ghost"
          aria-label={`${field.label} operator`}
          style={{ width: "max-content", minWidth: 0, height: 24, minHeight: 24, padding: "0 6px", border: 0, fontSize: "var(--font-size-sm)", lineHeight: "18px" }}
        >
          <Select.Value />
          <Select.Icon>
            <ChevronDown />
          </Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner>
            <Select.Popup>
              {operators.map((item) => (
                <Select.Item key={item.value} value={item.value}>
                  <Select.ItemText>{item.label}</Select.ItemText>
                  <Select.ItemIndicator />
                </Select.Item>
              ))}
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
      <Select.Root
        multiple
        items={field.options.map((value) => ({ label: value, value }))}
        value={[...predicate.values]}
        onValueChange={(values) => onChange({ ...predicate, values })}
      >
        <Select.Trigger
          compact
          variant="ghost"
          aria-label={`${field.label} values`}
          aria-description={predicate.values.join(", ") || "No values selected"}
          style={{ width: "max-content", minWidth: 0, maxWidth: "100%", height: 24, minHeight: 24, padding: "0 6px", border: 0, fontSize: "var(--font-size-sm)", lineHeight: "18px" }}
        >
          <Select.Value placeholder="Choose values">
            {() =>
              predicate.values.length
                ? `${predicate.values[0]}${predicate.values.length > 1 ? ` +${predicate.values.length - 1}` : ""}`
                : "Choose values"
            }
          </Select.Value>
          <Select.Icon>
            <ChevronDown />
          </Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner>
            <Select.Popup>
              {field.options.map((value) => (
                <Select.Item key={value} value={value}>
                  <Select.ItemText>{value}</Select.ItemText>
                  <Select.ItemIndicator />
                </Select.Item>
              ))}
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
      <IconButton
        variant="ghost"
        size="icon-xs"
        aria-label={`Remove ${field.label} condition`}
        onClick={onRemove}
        icon={<X aria-hidden="true" />}
      />
    </div>
  );
}

export function TableFilterConditionsDemo() {
  const [predicates, setPredicates] = React.useState<readonly DemoPredicate[]>([
    {
      id: "stage",
      field: "stage",
      operator: "is-any-of",
      values: ["Qualified", "Lead"],
    },
    {
      id: "region",
      field: "region",
      operator: "is-not",
      values: ["Asia Pacific"],
    },
  ]);
  const [sort, setSort] = React.useState<SortState>(null);
  const used = new Set(predicates.map((predicate) => predicate.field));
  const addable = fields.filter((field) => !used.has(field.id));
  const sortOptions = [
    "company",
    "contact",
    "stage",
    "owner",
    "region",
    "employees",
  ].map((id) => ({
    label:
      id === "company"
        ? "Company"
        : id === "contact"
          ? "Contact"
          : id === "employees"
            ? "Employees"
            : (fields.find((field) => field.id === id)?.label ?? id),
    value: id,
  }));
  const sortName = sort
    ? sortOptions.find((option) => option.value === sort.field)?.label
    : undefined;
  return (
    <AccountDemo
      predicates={predicates}
      sort={sort}
      toolbar={
        <div style={{ display: "grid", gap: "var(--space-2)", minWidth: 0 }}>
          <div
            aria-label="Sort and filter conditions"
            style={{
              display: "flex",
              alignItems: "center",
              gap: "var(--space-2)",
              flexWrap: "nowrap",
              minWidth: 0,
              overflowX: "auto",
              overflowY: "hidden",
            }}
          >
            <DropdownMenu.Root>
              <DropdownMenu.Trigger
                render={
                  <Button
                    variant="subtle"
                    size="xs"
                    style={{ flex: "none" }}
                    trailingIcon={
                      sort ? (
                        sort.direction === "ascending" ? (
                          <ArrowUp />
                        ) : (
                          <ArrowDown />
                        )
                      ) : (
                        <ChevronDown />
                      )
                    }
                  />
                }
              >
                {sort ? `Sort: ${sortName}` : "Sort"}
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Positioner>
                  <DropdownMenu.Popup>
                    {sortOptions.map((option) => (
                      <DropdownMenu.SubmenuRoot key={option.value}>
                        <DropdownMenu.SubmenuTrigger>
                          {option.label}
                          <ChevronRight aria-hidden="true" />
                        </DropdownMenu.SubmenuTrigger>
                        <DropdownMenu.Portal>
                          <DropdownMenu.Positioner>
                            <DropdownMenu.Popup>
                              <DropdownMenu.Item
                                onClick={() =>
                                  setSort({
                                    field: option.value as keyof Account,
                                    direction: "ascending",
                                  })
                                }
                              >
                                Ascending
                              </DropdownMenu.Item>
                              <DropdownMenu.Item
                                onClick={() =>
                                  setSort({
                                    field: option.value as keyof Account,
                                    direction: "descending",
                                  })
                                }
                              >
                                Descending
                              </DropdownMenu.Item>
                            </DropdownMenu.Popup>
                          </DropdownMenu.Positioner>
                        </DropdownMenu.Portal>
                      </DropdownMenu.SubmenuRoot>
                    ))}
                    <DropdownMenu.Separator />
                    <DropdownMenu.Item
                      disabled={!sort}
                      onClick={() => setSort(null)}
                    >
                      Clear sort
                    </DropdownMenu.Item>
                  </DropdownMenu.Popup>
                </DropdownMenu.Positioner>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
            {predicates.map((predicate) => {
              const field = fields.find((item) => item.id === predicate.field);
              return field ? (
                <IntegratedCondition
                  key={field.id}
                  field={field}
                  predicate={predicate}
                  onChange={(next) =>
                    setPredicates((current) => current.map((item) =>
                      item.field === field.id ? next : item,
                    ))
                  }
                  onRemove={() =>
                    setPredicates((current) =>
                      current.filter((item) => item.field !== field.id),
                    )
                  }
                />
              ) : null;
            })}
            <DropdownMenu.Root>
              <DropdownMenu.Trigger
                render={
                  <Button
                    variant="ghost"
                    size="xs"
                    leadingIcon={<Plus aria-hidden="true" />}
                    disabled={!addable.length}
                  >
                    Add filter
                  </Button>
                }
              />
              <DropdownMenu.Portal>
                <DropdownMenu.Positioner>
                  <DropdownMenu.Popup>
                    {addable.map((field) => (
                      <DropdownMenu.Item
                        key={field.id}
                        onClick={() =>
                          setPredicates((current) => [
                            ...current,
                            {
                              id: field.id,
                              field: field.id,
                              operator: "is-any-of",
                              values: [],
                            },
                          ])
                        }
                      >
                        {field.label}
                      </DropdownMenu.Item>
                    ))}
                  </DropdownMenu.Popup>
                </DropdownMenu.Positioner>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
            {sort ? (
              <span
                aria-live="polite"
                style={{
                  position: "absolute",
                  width: 1,
                  height: 1,
                  overflow: "hidden",
                  clip: "rect(0,0,0,0)",
                }}
              >
                Sorted by {sortName}, {sort.direction}.
              </span>
            ) : null}
          </div>

        </div>
      }
    />
  );
}
