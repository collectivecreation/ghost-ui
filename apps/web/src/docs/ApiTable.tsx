import { createContext, useContext } from "react";
import { Table } from "../../../../src/components/ui/table";
import "./prose-table.css";

// B3 docs-only API table: a typed adapter over the public Table
// variant="ghost". Callers pass data rows (never raw <table> markup);
// cells render name/type/default as readable code, and an empty row set
// renders honest copy instead of an empty grid.
export interface ApiTableRow {
  name: string;
  type: string;
  default?: string;
  description: string;
  required?: boolean;
}

export interface ApiTableProps {
  rows: ApiTableRow[];
  caption?: string;
}
export const ApiTableCompactContext = createContext(false);

export function ApiTable({ rows, caption }: ApiTableProps) {
  const compact = useContext(ApiTableCompactContext);
  if (!Array.isArray(rows) || rows.length === 0) {
    return (
      <p className="web-note web-apitable-empty">
        No properties to document yet.
      </p>
    );
  }
  return (
    <div
      className={`web-apitable not-typeset${compact ? " web-apitable--compact" : ""}`}
    >
      <Table
        variant="ghost"
        layout="wrap"
        className="web-prose-table"
        tableProps={{
          "aria-label": caption ?? "Properties",
          children: (
            <colgroup>
              {(compact ? [30, 70] : [24, 26, 15, 35]).map((width, index) => (
                <col key={index} style={{ width: `${width}%` }} />
              ))}
            </colgroup>
          ),
        }}
      >
        <Table.Header>
          <Table.Row>
            <Table.Head scope="col">Prop</Table.Head>
            {compact ? (
              <Table.Head scope="col">Details</Table.Head>
            ) : (
              <>
                <Table.Head scope="col">Type</Table.Head>
                <Table.Head scope="col">Default</Table.Head>
                <Table.Head scope="col">Description</Table.Head>
              </>
            )}
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {rows.map((row) => (
            <Table.Row key={row.name}>
              <Table.Head scope="row">
                <code>{row.name}</code>
                {row.required ? (
                  <span className="web-apitable-req">required</span>
                ) : null}
              </Table.Head>
              {compact ? (
                <Table.Cell>
                  <code>{row.type}</code>
                  {row.default != null && row.default !== "" && (
                    <span className="web-api-default">
                      Default: <code>{row.default}</code>
                    </span>
                  )}
                  <p>{row.description}</p>
                </Table.Cell>
              ) : (
                <>
                  <Table.Cell>
                    <code>{row.type}</code>
                  </Table.Cell>
                  <Table.Cell>
                    {row.default != null && row.default !== "" ? (
                      <code>{row.default}</code>
                    ) : (
                      <span aria-hidden="true">—</span>
                    )}
                  </Table.Cell>
                  <Table.Cell>{row.description}</Table.Cell>
                </>
              )}
            </Table.Row>
          ))}
        </Table.Body>
      </Table>
    </div>
  );
}
