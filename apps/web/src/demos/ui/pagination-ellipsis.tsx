import { useState } from "react"
import { Pagination } from "@/components/ui/pagination"

export default function PaginationEllipsisDemo() {
  const [page, setPage] = useState(2)
  return <Pagination page={page} pageCount={48} onPageChange={setPage} />
}
