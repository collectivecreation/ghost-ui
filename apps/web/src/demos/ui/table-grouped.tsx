import * as React from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { Collapsible } from "@/components/ui/collapsible";
import { Table } from "@/components/ui/table";

const groups = [
  { id: "design", label: "Design", items: [{ title: "Website refresh", owner: "Maya Chen", hours: 8 }] },
  { id: "engineering", label: "Engineering", items: [{ title: "Launch checklist", owner: "Avery Johnson", hours: 12 }] },
] as const;

export default function TableGroupedDemo() {
  const [open, setOpen] = React.useState<Set<string>>(() => new Set(groups.map((group) => group.id)));
  return <Table aria-label="Grouped work items" headerFontSize={12}>
    <Table.Header><Table.Row><Table.Head>Work item</Table.Head><Table.Head>Owner</Table.Head><Table.Head alignment="numeric">Hours</Table.Head></Table.Row></Table.Header>
    {groups.map((group) => <Collapsible.Root key={group.id} variant="plain" expandedBackground={false} open={open.has(group.id)} onOpenChange={(nextOpen) => setOpen((current) => { const next = new Set(current); if (nextOpen) next.add(group.id); else next.delete(group.id); return next; })} render={<Table.Body />}>
      <Table.Row hover={false} data-slot="table-group-row">
        <Table.Head scope="rowgroup" colSpan={3}>
          <Collapsible.Trigger aria-label={`${open.has(group.id) ? "Collapse" : "Expand"} ${group.label} group`} render={<button type="button" data-slot="table-group-trigger" aria-expanded={open.has(group.id)} style={{ display: "inline-flex", alignItems: "center", gap: "var(--space-2)", minHeight: 28, padding: 0, border: 0, background: "transparent", color: "var(--muted-foreground)", font: "inherit", cursor: "pointer" }} />}>
            {open.has(group.id) ? <ChevronDown size={14} aria-hidden="true" /> : <ChevronRight size={14} aria-hidden="true" />}{group.label}
          </Collapsible.Trigger>
        </Table.Head>
      </Table.Row>
      <Collapsible.Panel render={<Table.Row hover={false} data-slot="table-group-panel-row" />}>
        <Table.Head scope="row">{group.items[0].title}</Table.Head><Table.Cell>{group.items[0].owner}</Table.Cell><Table.Cell alignment="numeric">{group.items[0].hours}</Table.Cell>
      </Collapsible.Panel>
    </Collapsible.Root>)}
  </Table>;
}
