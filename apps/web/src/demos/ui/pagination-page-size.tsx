import { useState } from "react"
import { ChevronDown } from "lucide-react"
import { Pagination } from "@/components/ui/pagination"
import { Select } from "@/components/ui/select"

const totalItems = 148
const pageSizes = [10, 20, 50]

export default function PaginationPageSizeDemo() {
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const start = (page - 1) * pageSize
  return <div data-preview-wide style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "var(--space-3)", width: "100%", maxWidth: 720 }}>
      <span role="status" style={{ color: "var(--muted-foreground)" }}>{start + 1}–{Math.min(start + pageSize, totalItems)} of {totalItems}</span>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--space-2)" }}>
        <Select.Root items={pageSizes.map(value => ({ value, label: `${value} per page` }))} value={pageSize} onValueChange={value => {
          if (value !== null) { setPageSize(value); setPage(1) }
        }}>
          <Select.Trigger aria-label="Items per page"><Select.Value /><Select.Icon><ChevronDown aria-hidden="true" /></Select.Icon></Select.Trigger>
          <Select.Portal><Select.Positioner><Select.Popup>
            {pageSizes.map(value => <Select.Item key={value} value={value}><Select.ItemText>{value} per page</Select.ItemText><Select.ItemIndicator /></Select.Item>)}
          </Select.Popup></Select.Positioner></Select.Portal>
        </Select.Root>
        <Pagination page={page} pageCount={Math.ceil(totalItems / pageSize)} onPageChange={setPage} />
      </div>
  </div>
}
