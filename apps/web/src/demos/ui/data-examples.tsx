import { useState } from "react";
import { DataGrid, type DataGridColumn, type DataGridRow } from "@/components/ui/data-grid";

type Source = { name: string; owner: string };
const columns: DataGridColumn<Source>[] = [
  { id: "name", label: "Source", editable: true },
  { id: "owner", label: "Owner", editable: true },
];

export function MinimalDataGrid() {
  const [rows, setRows] = useState<DataGridRow<Source>[]>([
    { id: "handbook", data: { name: "Handbook.pdf", owner: "Mira" } },
    { id: "help", data: { name: "Help center", owner: "Noah" } },
  ]);
  return <DataGrid ariaLabel="Sources" columns={columns} rows={rows} onCellEdit={({ rowId, columnId, value }) => {
    setRows(current => current.map(row => row.id === rowId ? { ...row, data: { ...row.data, [columnId]: value } } : row));
  }} />;
}
