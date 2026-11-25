import * as React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table } from "@/components/ui/table";

export default function EmptyTableDemo() {
  const [invites, setInvites] = React.useState<string[]>([]);
  const [adding, setAdding] = React.useState(false);
  const [email, setEmail] = React.useState("");
  return (
    <Table aria-label="Pending invitations" headerFontSize={12}>
      <Table.Header>
        <Table.Row>
          <Table.Head>Email</Table.Head>
          <Table.Head>Role</Table.Head>
        </Table.Row>
      </Table.Header>
      <Table.Body>
        {invites.map((email) => (
          <Table.Row key={email}>
            <Table.Head scope="row">{email}</Table.Head>
            <Table.Cell>Editor</Table.Cell>
          </Table.Row>
        ))}
        {!invites.length && (
          <Table.EmptyRow colSpan={2}>
            {adding ? (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  if (email.trim()) {
                    setInvites([email.trim()]);
                    setAdding(false);
                  }
                }}
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "var(--space-2)",
                }}
              >
                <Input
                  type="email"
                  required
                  aria-label="Teammate email"
                  placeholder="teammate@example.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
                <Button type="submit" size="sm" variant="solid">
                  Invite
                </Button>
              </form>
            ) : (
              <span>
                No pending invitations.{" "}
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setAdding(true)}
                >
                  Invite teammate
                </Button>
              </span>
            )}
          </Table.EmptyRow>
        )}
      </Table.Body>
    </Table>
  );
}
