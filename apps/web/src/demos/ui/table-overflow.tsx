import { Table } from "@/components/ui/table";

export default function OverflowTableDemo() {
  return (
    <Table aria-label="Project access" headerFontSize={12}>
      <Table.Header>
        <Table.Row><Table.Head>Name</Table.Head><Table.Head>Workspace ID</Table.Head><Table.Head>Role</Table.Head></Table.Row>
      </Table.Header>
      <Table.Body>
        <Table.Row><Table.Head scope="row">Maya Chen</Table.Head><Table.Cell><code style={{ whiteSpace: "nowrap" }}>workspace_design_review_southeast_asia_primary_2026</code></Table.Cell><Table.Cell>Owner</Table.Cell></Table.Row>
        <Table.Row><Table.Head scope="row">Sam Lee</Table.Head><Table.Cell><code style={{ whiteSpace: "nowrap" }}>workspace_product_launch_southeast_asia_primary_2026</code></Table.Cell><Table.Cell>Editor</Table.Cell></Table.Row>
      </Table.Body>
    </Table>
  );
}
