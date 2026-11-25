"use client"

import * as React from "react"
import { ChevronLeft, ChevronRight, MoreHorizontal } from "lucide-react"

import { Button, IconButton, buttonVariants } from "./button"
import { Input } from "./input"
import { Link } from "./link"

import "./pagination.css"

export type PaginationVariant = "numbered" | "compact" | "previous-next"
export type PaginationItem = number | "ellipsis-start" | "ellipsis-end"
type PaginationLabels = { previous?: string; next?: string; navigation?: string }
type JumpSide = "start" | "end"

export interface PaginationAdjacentLink {
  href: string
  label: string
  render?: React.ReactElement
}

export interface PaginationNavigationProps extends Omit<React.ComponentPropsWithoutRef<"nav">, "className" | "aria-label"> {
  previous?: PaginationAdjacentLink
  next?: PaginationAdjacentLink
  className?: string
  "aria-label"?: string
}

/**
 * The range is intentionally capped. This keeps rendering O(window) even when
 * a caller supplies a billion-page result set or a very large window value.
 */
const MAX_RANGE_WINDOW = 100

export interface PaginationProps extends Omit<React.ComponentPropsWithoutRef<"nav">, "className"> {
  /** Current 1-based page. Invalid values normalize to the first page. */
  page: number
  /** A non-negative safe integer. Zero renders an empty navigation. */
  pageCount: number
  onPageChange?: (page: number) => void
  siblingCount?: number
  boundaryCount?: number
  disabled?: boolean
  loading?: boolean
  variant?: PaginationVariant
  className?: string
  labels?: PaginationLabels
}

function safeNonNegativeInteger(value: number, fallback: number, maximum = MAX_RANGE_WINDOW) {
  if (!Number.isSafeInteger(value) || value < 0) return fallback
  return Math.min(value, maximum)
}

function safePageCount(value: number) {
  return Number.isSafeInteger(value) && value >= 0 ? value : 0
}

function normalizePage(page: number, pageCount: number) {
  if (pageCount < 1) return 0
  const safePage = Number.isSafeInteger(page) ? page : 1
  return Math.min(Math.max(safePage, 1), pageCount)
}

/** Returns a unique, ordered O(window) range of 1-based page numbers. */
export function getPaginationRange(
  page: number,
  pageCount: number,
  siblingCount = 1,
  boundaryCount = 1,
): PaginationItem[] {
  const count = safePageCount(pageCount)
  if (count === 0) return []

  const current = normalizePage(page, count)
  const siblings = safeNonNegativeInteger(siblingCount, 1)
  const boundaries = safeNonNegativeInteger(boundaryCount, 1)
  const left = Math.max(current - siblings, boundaries + 1)
  // Compare before adding so a safe-integer page at the upper boundary does
  // not create an unsafe intermediate `current + siblings` value.
  const right = Math.min(current > count - siblings ? count - boundaries : current + siblings, count - boundaries)
  const pages = new Set<number>()

  for (let value = 1; value <= Math.min(boundaries, count); value += 1) pages.add(value)
  for (let value = Math.max(count - boundaries + 1, 1); value <= count; value += 1) pages.add(value)
  // Keep the controlled page visible even when both windows are zero.
  pages.add(current)
  for (let value = left; value <= right; value += 1) pages.add(value)

  const ordered = [...pages].sort((a, b) => a - b)
  const result: PaginationItem[] = []
  for (let index = 0; index < ordered.length; index += 1) {
    const value = ordered[index]
    const previous = ordered[index - 1]
    if (index > 0 && value - previous > 1) {
      // A one-page gap is rendered as the real page. Ellipsis represents only
      // a gap of two or more omitted pages.
      if (value - previous === 2) result.push(previous + 1)
      else result.push(value < current ? "ellipsis-start" : "ellipsis-end")
    }
    result.push(value)
  }
  return result
}

function join(...values: Array<string | undefined>) {
  return values.filter(Boolean).join(" ")
}

function Arrow({ direction }: { direction: "previous" | "next" }) {
  return direction === "previous" ? <ChevronLeft aria-hidden="true" /> : <ChevronRight aria-hidden="true" />
}

/** A semantic adjacent-page composition for callers that own route links. */
export function PaginationNavigation({ previous, next, className, "aria-label": ariaLabel = "Adjacent pages", ...props }: PaginationNavigationProps) {
  if (!previous && !next) return null
  return (
    <nav className={join("ui-pagination", "ui-pagination--navigation", className)} aria-label={ariaLabel} {...props}>
      {previous ? <Link href={previous.href} render={previous.render} variant="plain" icon={false} className={buttonVariants({variant:"ghost",size:"base"})} aria-label={`Previous: ${previous.label}`}><ChevronLeft aria-hidden="true" />{previous.label}</Link> : <span aria-hidden="true" />}
      {next ? <Link href={next.href} render={next.render} variant="plain" icon={false} className={buttonVariants({variant:"ghost",size:"base"})} aria-label={`Next: ${next.label}`}>{next.label}<ChevronRight aria-hidden="true" /></Link> : <span aria-hidden="true" />}
    </nav>
  )
}

const PaginationBase = React.forwardRef<HTMLElement, PaginationProps>(function Pagination(
  {
    page,
    pageCount,
    onPageChange,
    siblingCount = 1,
    boundaryCount = 1,
    disabled = false,
    loading = false,
    variant = "numbered",
    className,
    labels,
    ...props
  },
  ref,
) {
  const count = safePageCount(pageCount)
  const current = normalizePage(page, count)
  const readOnly = !onPageChange
  const blocked = disabled || loading || readOnly || count < 2
  const [jumpSide, setJumpSide] = React.useState<JumpSide | null>(null)
  const [jumpValue, setJumpValue] = React.useState("")
  const [jumpError, setJumpError] = React.useState("")
  const jumpRef = React.useRef<HTMLElement | null>(null)
  const ellipsisStartRef = React.useRef<HTMLButtonElement | null>(null)
  const ellipsisEndRef = React.useRef<HTMLButtonElement | null>(null)
  const jumpErrorId = `pagination-jump-error-${React.useId()}`
  const jumpInputId = `pagination-jump-input-${React.useId()}`

  React.useEffect(() => {
    if (jumpSide !== null) jumpRef.current?.focus()
  }, [jumpSide])

  // A controlled update invalidates an in-progress editor. This prevents a
  // stale jump value from being submitted after the result set changes.
  React.useEffect(() => {
    if (jumpSide === null) return
    setJumpSide(null)
    setJumpValue("")
    setJumpError("")
  }, [page, count, loading, disabled, readOnly, variant])

  const change = (next: number) => {
    if (blocked || next < 1 || next > count || next === current) return
    onPageChange?.(next)
  }

  const openJump = (side: JumpSide) => {
    if (blocked) return
    setJumpSide(side)
    setJumpValue("")
    setJumpError("")
  }

  const cancelJump = (restoreFocus = false) => {
    const side = jumpSide
    setJumpSide(null)
    setJumpValue("")
    setJumpError("")
    if (restoreFocus && typeof window !== "undefined") {
      window.requestAnimationFrame(() => {
        const target = side === "start" ? ellipsisStartRef.current : ellipsisEndRef.current
        target?.focus()
      })
    }
  }

  const confirmJump = () => {
    const next = Number(jumpValue)
    if (!/^\d+$/.test(jumpValue) || !Number.isSafeInteger(next) || next < 1 || next > count) {
      setJumpError(`Enter a page from 1 to ${count}.`)
      return
    }
    cancelJump()
    change(next)
  }

  const previousDisabled = blocked || current <= 1
  const nextDisabled = blocked || current >= count
  const previousLabel = labels?.previous ?? "Previous page"
  const nextLabel = labels?.next ?? "Next page"
  const range = getPaginationRange(current, count, siblingCount, boundaryCount)

  if (count === 0) {
    return <nav ref={ref} className={join("ui-pagination", "ui-pagination--empty", className)} aria-label={labels?.navigation ?? "Pagination"} {...props} />
  }

  return (
    <nav ref={ref} className={join("ui-pagination", `ui-pagination--${variant}`, className)} aria-label={labels?.navigation ?? "Pagination"} aria-busy={loading || undefined} {...props}>
      <span className="ui-pagination__items">
        {variant === "compact" && (
          <Button type="button" variant="ghost" size="base" leadingIcon={<Arrow direction="previous" />} disabled={previousDisabled} onClick={() => change(current - 1)} aria-label={previousLabel}>
            {variant === "compact" ? "Previous" : null}
          </Button>
        )}
        {variant !== "compact" && (
          <IconButton type="button" variant="ghost" size="icon" icon={<Arrow direction="previous" />} disabled={previousDisabled} onClick={() => change(current - 1)} aria-label={previousLabel} />
        )}
        {variant === "compact" && <span className="ui-pagination__summary" aria-live="polite">Page {current} of {count}</span>}
        {variant === "numbered" && range.map((item) => {
          if (typeof item === "number") {
            return <Button key={item} type="button" className="ui-pagination__page" variant="ghost" size="base" shape={String(item).length <= 2 ? "square" : undefined} aria-current={item === current ? "page" : undefined} aria-label={`Page ${item}`} disabled={blocked} onClick={() => change(item)}><span className="ui-pagination__number">{item}</span></Button>
          }

          const side: JumpSide = item === "ellipsis-start" ? "start" : "end"
          const open = jumpSide === side
          return open ? (
            <span key={item} className="ui-pagination__jump" data-side={side}>
              <span className="ui-pagination__jump-control">
                <Input
                  ref={jumpRef}
                  id={jumpInputId}
                  className="ui-pagination__jump-input"
                  value={jumpValue}
                  onChange={(event) => {
                    const value = event.target.value
                    if (/^\d*$/.test(value)) { setJumpValue(value); setJumpError("") }
                  }}
                  onPaste={(event) => {
                    if (!/^\d*$/.test(event.clipboardData.getData("text"))) event.preventDefault()
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") { event.preventDefault(); confirmJump() }
                    if (event.key === "Escape") { event.preventDefault(); cancelJump(true) }
                  }}
                  inputMode="numeric"
                  pattern="[0-9]*"
                  placeholder="Page"
                  aria-label="Jump to page"
                  aria-invalid={jumpError ? "true" : undefined}
                  aria-describedby={jumpError ? jumpErrorId : undefined}
                  autoComplete="off"
                />
              </span>
            </span>
          ) : (
            <IconButton
              key={item}
              ref={side === "start" ? ellipsisStartRef : ellipsisEndRef}
              type="button"
              variant="ghost"
              size="icon"
              icon={<MoreHorizontal aria-hidden="true" />}
              aria-label={side === "start" ? "Jump to an earlier page" : "Jump to a later page"}
              aria-expanded={false}
              disabled={blocked}
              onClick={() => openJump(side)}
            />
          )
        })}
        {variant !== "compact" && <IconButton type="button" variant="ghost" size="icon" icon={<Arrow direction="next" />} disabled={nextDisabled} onClick={() => change(current + 1)} aria-label={nextLabel} />}
        {variant === "compact" && <Button type="button" variant="ghost" size="base" trailingIcon={<Arrow direction="next" />} disabled={nextDisabled} onClick={() => change(current + 1)} aria-label={nextLabel}>Next</Button>}
      </span>
      {jumpError && <span id={jumpErrorId} className="ui-pagination__error" role="alert">{jumpError}</span>}
    </nav>
  )
})

PaginationBase.displayName = "Pagination"
export const Pagination = Object.assign(PaginationBase, { Navigation: PaginationNavigation })
