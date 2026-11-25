import { useState } from "react"
import { Button } from "@/components/ui/button"

const totalItems = 148
const batchSize = 20

export default function PaginationLoadMoreDemo() {
  const [visibleCount, setVisibleCount] = useState(40)
  return <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "var(--space-2)" }}>
    <Button variant="ghost" disabled={visibleCount === totalItems} onClick={() => setVisibleCount(count => Math.min(count + batchSize, totalItems))}>
      Load more
    </Button>
    <span role="status" style={{ color: "var(--muted-foreground)" }}>{visibleCount} of {totalItems}</span>
  </div>
}
