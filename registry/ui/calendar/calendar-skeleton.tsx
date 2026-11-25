import { YEAR_HEIGHT_PX } from './calendar.constants'
import { cn } from '@/lib/utils'

interface CalendarSkeletonProps {
  yearCount: number
  className?: string
}

export function CalendarSkeleton({ yearCount, className }: CalendarSkeletonProps) {
  const totalHeight = yearCount * YEAR_HEIGHT_PX

  return (
    <div
      className={cn(
        'border rounded-sm py-8 px-4 max-sm:py-4 max-sm:px-2 bg-muted',
        className,
      )}
    >
      <div className="flex">
        <div className="shrink-0 w-10 relative" style={{ height: totalHeight }}>
          {Array.from({ length: yearCount + 1 }).map((_, i) => (
            <div
              key={i}
              className="absolute left-0 right-0 flex items-center"
              style={{ top: i * YEAR_HEIGHT_PX, transform: 'translateY(-50%)' }}
            >
              <div className="h-2.5 w-8 bg-muted rounded animate-pulse" />
            </div>
          ))}
        </div>
        <div className="flex-1 relative pl-4" style={{ height: totalHeight }}>
          {Array.from({ length: yearCount + 1 }).map((_, i) => (
            <div
              key={`line-${i}`}
              className="absolute h-px bg-border"
              style={{ top: i * YEAR_HEIGHT_PX, left: 0, right: 0 }}
            />
          ))}
          <div className="absolute top-0 bottom-0 left-4 right-0">
            <div
              className="absolute rounded-sm bg-muted animate-pulse"
              style={{ top: 8, left: 0, right: 56, height: Math.min(totalHeight * 0.3, 80) }}
            />
            <div
              className="absolute rounded-sm bg-muted animate-pulse"
              style={{ top: Math.min(totalHeight * 0.35, 96), left: 0, width: '60%', height: Math.min(totalHeight * 0.25, 64) }}
            />
            <div
              className="absolute rounded-sm bg-muted animate-pulse"
              style={{ top: Math.min(totalHeight * 0.2, 48), right: 0, width: 48, height: Math.min(totalHeight * 0.5, 120) }}
            />
            <div
              className="absolute rounded-sm bg-muted animate-pulse"
              style={{ top: Math.min(totalHeight * 0.45, 112), right: 56, width: 64, height: 16 }}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
