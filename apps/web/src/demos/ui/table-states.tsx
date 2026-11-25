import * as React from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table } from "@/components/ui/table";
import { TableVariantDemo } from "./table-variants";

const rows = [
  {
    id: "launch",
    title: "Launch checklist",
    owner: "Avery Johnson",
    lane: "Engineering",
    hours: 12,
  },
  {
    id: "research",
    title: "Research synthesis",
    owner: "Maya Chen",
    lane: "Research",
    hours: 6,
  },
  {
    id: "billing",
    title: "Billing handoff",
    owner: "Noah Williams",
    lane: "Operations",
    hours: 5,
  },
  {
    id: "partner",
    title: "Partner review",
    owner: "Liam Smith",
    lane: "Marketing",
    hours: 4,
  },
  {
    id: "website",
    title: "Website refresh",
    owner: "Maya Chen",
    lane: "Design",
    hours: 8,
  },
];

export default function TableFrozenRowsDemo() {
  return (
    <Table
      aria-label="Frozen work items"
      style={{ maxHeight: 200, overflowY: "auto" }}
      headerFontSize={12}
    >
      <Table.Header>
        <Table.Row frozen="top" frozenOffset={0}>
          <Table.Head>Work item</Table.Head>
          <Table.Head>Owner</Table.Head>
          <Table.Head>Lane</Table.Head>
          <Table.Head alignment="numeric">Hours</Table.Head>
        </Table.Row>
      </Table.Header>
      <Table.Body>
        {rows.map((row, index) => (
          <Table.Row
            key={row.id}
            frozen={
              index === 0
                ? "top"
                : index === rows.length - 1
                  ? "bottom"
                  : undefined
            }
            frozenOffset={index === 0 ? 40 : 0}
          >
            <Table.Head scope="row">{row.title}</Table.Head>
            <Table.Cell>{row.owner}</Table.Cell>
            <Table.Cell>{row.lane}</Table.Cell>
            <Table.Cell alignment="numeric">{row.hours}</Table.Cell>
          </Table.Row>
        ))}
      </Table.Body>
    </Table>
  );
}

export function TableLoadingDemo() {
  return (
    <Table aria-label="Loading work items" aria-busy="true" headerFontSize={12}>
      <Table.Header>
        <Table.Row>
          <Table.Head>Work item</Table.Head>
          <Table.Head>Owner</Table.Head>
        </Table.Row>
      </Table.Header>
      <Table.Body>
        {[0, 1, 2].map((index) => (
          <Table.Row key={index} hover={false}>
            <Table.Cell>
              <Skeleton style={{ width: "70%", height: 12 }} />
            </Table.Cell>
            <Table.Cell>
              <Skeleton style={{ width: 96, height: 12 }} />
            </Table.Cell>
          </Table.Row>
        ))}
      </Table.Body>
    </Table>
  );
}

export function TableErrorDemo() {
  const [state, setState] = React.useState("error");
  React.useEffect(() => {
    if (state !== "loading") return;
    const timer = setTimeout(() => setState("ready"), 700);
    return () => clearTimeout(timer);
  }, [state]);
  if (state === "loading") return <TableLoadingDemo />;
  if (state === "ready") return <TableVariantDemo />;
  return (
    <Table aria-label="Work items with loading error" headerFontSize={12}>
      <Table.Header>
        <Table.Row>
          <Table.Head>Work item</Table.Head>
          <Table.Head>Owner</Table.Head>
        </Table.Row>
      </Table.Header>
      <Table.Body>
        <Table.EmptyRow role="alert" colSpan={2}>
          Could not load work items.{" "}
          <Button size="sm" variant="ghost" onClick={() => setState("loading")}>
            Retry
          </Button>
        </Table.EmptyRow>
      </Table.Body>
    </Table>
  );
}
