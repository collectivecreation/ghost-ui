import { useState } from "react"
import { Pagination } from "@/components/ui/pagination"

export default function PaginationDemo() {
  const [page, setPage] = useState(2)
  return <Pagination page={page} pageCount={8} onPageChange={setPage} />
}

export function PaginationNumberedDemo() {
  return <PaginationDemo />
}

export function PaginationCompactDemo() {
  const [page, setPage] = useState(2)
  return <Pagination page={page} pageCount={8} onPageChange={setPage} variant="compact" />
}

export function PaginationPreviousNextDemo() {
  const [page, setPage] = useState(2)
  return <Pagination page={page} pageCount={8} onPageChange={setPage} variant="previous-next" />
}

export function PaginationNavigationDemo() {
  return <Pagination.Navigation previous={{ href: "/components/table-of-contents", label: "Table of contents" }} next={{ href: "/components/tree-view", label: "Tree View" }} />
}
