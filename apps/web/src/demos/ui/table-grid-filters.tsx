import * as React from "react";
import { Check, ChevronRight, Filter, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { TagItem } from "@/components/ui/tag-item";

export type DemoFilterOperator = "is" | "is-any-of" | "is-not";
export type DemoPredicate = {
  id: string;
  field: string;
  operator: DemoFilterOperator;
  values: readonly string[];
};
export type DemoFilterField = {
  id: string;
  label: string;
  options: readonly string[];
};
export type DemoFilterProps = {
  fields: readonly DemoFilterField[];
  value: readonly DemoPredicate[];
  onChange: (value: readonly DemoPredicate[]) => void;
  layout?: "grouped" | "nested";
  showCount?: boolean;
  applyMode?: "instant" | "deferred";
};

const validOperators = new Set<DemoFilterOperator>([
  "is",
  "is-any-of",
  "is-not",
]);
export function normalizePredicates(
  value: readonly DemoPredicate[],
  fields: readonly DemoFilterField[],
): DemoPredicate[] {
  const known = new Map(fields.map((field) => [field.id, field]));
  const byField = new Map<
    string,
    { operator: DemoFilterOperator; values: string[] }
  >();
  for (const predicate of value) {
    const field = known.get(predicate.field);
    if (!field) continue;
    const operator = validOperators.has(predicate.operator)
      ? predicate.operator
      : "is-any-of";
    const entry = byField.get(field.id) ?? { operator, values: [] };
    if (entry.values.length === 0) entry.operator = operator;
    for (const option of predicate.values) {
      if (field.options.includes(option) && !entry.values.includes(option))
        entry.values.push(option);
    }
    byField.set(field.id, entry);
  }
  return fields.flatMap((field) => {
    const entry = byField.get(field.id);
    if (!entry?.values.length) return [];
    return [
      {
        id: field.id,
        field: field.id,
        operator: entry.operator,
        values: entry.values,
      },
    ];
  });
}
export function matchesPredicates(
  record: Record<string, unknown>,
  predicates: readonly DemoPredicate[],
) {
  const grouped = new Map<string, DemoPredicate[]>();
  for (const predicate of predicates)
    grouped.set(predicate.field, [
      ...(grouped.get(predicate.field) ?? []),
      predicate,
    ]);
  return [...grouped].every(([field, group]) => {
    const values = [...new Set(group.flatMap((predicate) => predicate.values))];
    if (!values.length) return true;
    const actual = String(record[field] ?? "");
    const contains = values.includes(actual);
    return group[0]?.operator === "is-not" ? !contains : contains;
  });
}
export function predicatesKey(value: readonly DemoPredicate[]) {
  const grouped = new Map<
    string,
    { field: string; operator: DemoFilterOperator; values: Set<string> }
  >();
  for (const predicate of value) {
    if (!predicate.values.length) continue;
    const operator = validOperators.has(predicate.operator)
      ? predicate.operator
      : "is-any-of";
    const key = `${predicate.field}\u0000${operator}`;
    const entry = grouped.get(key) ?? {
      field: predicate.field,
      operator,
      values: new Set<string>(),
    };
    for (const option of predicate.values) entry.values.add(option);
    grouped.set(key, entry);
  }
  return JSON.stringify(
    [...grouped.values()]
      .map(({ field, operator, values }) => ({
        field,
        operator,
        values: [...values].sort(),
      }))
      .sort(
        (a, b) =>
          a.field.localeCompare(b.field) ||
          a.operator.localeCompare(b.operator),
      ),
  );
}
export function appliedPredicateCount(
  value: readonly DemoPredicate[],
  fields: readonly DemoFilterField[],
) {
  return normalizePredicates(value, fields).filter(
    (predicate) => predicate.values.length > 0,
  ).length;
}

function clone(
  value: readonly DemoPredicate[],
  fields: readonly DemoFilterField[],
) {
  return normalizePredicates(value, fields).map((predicate) => ({
    ...predicate,
    values: [...predicate.values],
  }));
}
function replaceField(
  current: readonly DemoPredicate[],
  field: DemoFilterField,
  values: readonly string[],
  operator?: DemoFilterOperator,
) {
  const next = current.filter((predicate) => predicate.field !== field.id);
  if (values.length)
    next.push({
      id: field.id,
      field: field.id,
      operator: operator ?? current.find((predicate) => predicate.field === field.id)?.operator ?? (values.length === 1 ? "is" : "is-any-of"),
      values: [...values],
    });
  return next;
}

export function DemoFilters({
  fields,
  value,
  onChange,
  showCount = false,
  applyMode = "instant",
}: DemoFilterProps) {
  const [open, setOpen] = React.useState(false);
  const [draft, setDraft] = React.useState<DemoPredicate[]>(() =>
    clone(value, fields),
  );
  const count = appliedPredicateCount(value, fields);
  const begin = (next: boolean) => {
    if (next) setDraft(clone(value, fields));
    setOpen(next);
  };
  const update = (next: readonly DemoPredicate[]) => {
    const normalized = clone(next, fields);
    setDraft(normalized);
    if (applyMode === "instant") onChange(normalized);
  };
  const clear = () => update([]);
  const apply = () => {
    onChange(clone(draft, fields));
    setOpen(false);
  };
  const cancel = () => setOpen(false);
  const trigger = (
    <Button variant="subtle" size="xs" style={{ justifySelf: "start", alignSelf: "center", width: "fit-content", flex: "none" }} leadingIcon={<Filter aria-hidden="true" />}>
      Filter
      {showCount && count > 0 ? (
        <Badge size="md" label={`${count} applied filters`}>{count}</Badge>
      ) : null}
    </Button>
  );

  return (
      <DropdownMenu.Root open={open} onOpenChange={begin}>
        <DropdownMenu.Trigger render={trigger} />
        <DropdownMenu.Portal>
          <DropdownMenu.Positioner align="start">
            <DropdownMenu.Popup>
              {fields.map((field) => {
                const selected =
                  draft.find((predicate) => predicate.field === field.id)
                    ?.values ?? [];
                return (
                  <DropdownMenu.SubmenuRoot key={field.id}>
                    <DropdownMenu.SubmenuTrigger>
                      <span style={{ flex: "1 1 auto", minWidth: 0 }}>{field.label}</span>
                      {selected.length ? (
                        <Badge size="md" variant="outline" style={{ flex: "none", fontVariantNumeric: "tabular-nums" }}>{selected.length}</Badge>
                      ) : null}
                      <ChevronRight aria-hidden="true" style={{ marginInlineStart: 0, flexShrink: 0 }} />
                    </DropdownMenu.SubmenuTrigger>
                    <DropdownMenu.Portal>
                      <DropdownMenu.Positioner>
                        <DropdownMenu.Popup>
                          {field.options.map((option) => (
                            <DropdownMenu.CheckboxItem
                              key={option}
                              closeOnClick={false}
                              checked={selected.includes(option)}
                              onCheckedChange={(checked) =>
                                update(
                                  replaceField(
                                    draft,
                                    field,
                                    checked
                                      ? [...selected, option]
                                      : selected.filter(
                                          (item) => item !== option,
                                        ),
                                  ),
                                )
                              }
                            >
                              {option}
                              <DropdownMenu.CheckboxItemIndicator>
                                <Check aria-hidden="true" />
                              </DropdownMenu.CheckboxItemIndicator>
                            </DropdownMenu.CheckboxItem>
                          ))}
                        </DropdownMenu.Popup>
                      </DropdownMenu.Positioner>
                    </DropdownMenu.Portal>
                  </DropdownMenu.SubmenuRoot>
                );
              })}
              <DropdownMenu.Separator />
              <DropdownMenu.Item closeOnClick={false} onClick={clear}>
                Clear filters
              </DropdownMenu.Item>
              {applyMode === "deferred" ? <>
                <DropdownMenu.Item onClick={cancel}>Cancel</DropdownMenu.Item>
                <DropdownMenu.Item onClick={apply}>Apply filters</DropdownMenu.Item>
              </> : null}
            </DropdownMenu.Popup>
          </DropdownMenu.Positioner>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    );

}

export function DemoFilterChips({ fields, value, onChange }: DemoFilterProps) {
  const normalized = normalizePredicates(value, fields);
  if (!normalized.length) return null;
  return (
    <div
      role="group"
      aria-label="Applied filters"
      tabIndex={0}
      style={{ display: "flex", alignItems: "center", gap: "var(--space-1)", flexWrap: "nowrap", flex: "1 1 auto", minWidth: 0, overflowX: "auto", overflowY: "hidden", scrollbarWidth: "none" }}
    >
      {normalized.map((predicate) => {
        const label =
          fields.find((field) => field.id === predicate.field)?.label ??
          predicate.field;
        const operator = predicate.operator === "is-not" ? "is not" : "is";
        return (
      <TagItem key={predicate.id} size="sm" variant="filled" removeVisibility="always" style={{ height: 24, minHeight: 24, maxWidth: "none", flex: "none", whiteSpace: "nowrap", color: "var(--muted-foreground)", borderColor: "transparent" }}>
            {label} {operator} {predicate.values.join(" or ")}
            <TagItem.Remove
              aria-label={`Remove ${label} filter`}
              onClick={() =>
                onChange(normalized.filter((item) => item.id !== predicate.id))
              }
            >
              <X aria-hidden="true" />
            </TagItem.Remove>
          </TagItem>
        );
      })}
    </div>
  );
}
