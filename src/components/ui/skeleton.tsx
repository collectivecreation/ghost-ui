import "./foundation.css";
import * as React from "react";
import "./skeleton.css";

export type SkeletonVariant = "text" | "square" | "circle" | "rectangle" | "pill";
export type SkeletonAnimation = "pulse" | "none";
export type SkeletonArrow = "start" | "end";
export type SkeletonCell = "line" | "square" | "circle" | "pill";
export type SkeletonTipShape = "tooltip" | "popover" | "badge";
export type SkeletonTipPlacement = "top" | "bottom" | "left" | "right";
export type SkeletonBarsShape = "row" | "circle";

export type SkeletonProps = React.ComponentPropsWithoutRef<"div"> & {
  variant?: SkeletonVariant;
  animation?: SkeletonAnimation;
  arrow?: SkeletonArrow;
};

const LINE_WIDTHS = [72, 56, 64, 80] as const;
const CELL_VARIANTS: Record<SkeletonCell, SkeletonVariant> = {
  line: "text",
  square: "square",
  circle: "circle",
  pill: "pill",
};
const BAR_HEIGHTS = [40, 65, 30, 80, 50, 95, 35, 70, 55, 85, 45, 60] as const;

const SkeletonBase = React.forwardRef<HTMLDivElement, SkeletonProps>(function Skeleton(
  { variant = "text", animation = "pulse", arrow, className, ...props },
  ref,
) {
  return (
    <div
      {...props}
      ref={ref}
      aria-hidden="true"
      data-variant={variant}
      data-animation={animation}
      data-arrow={arrow}
      className={`ui-skeleton${className ? ` ${className}` : ""}`}
    />
  );
});

export type SkeletonGridProps = Omit<SkeletonProps, "variant" | "arrow" | "children"> & {
  rows: number;
  columns: number;
  cell?: SkeletonCell;
  header?: boolean;
  frame?: boolean;
};

const SkeletonGrid = React.forwardRef<HTMLDivElement, SkeletonGridProps>(function SkeletonGrid(
  { rows, columns, cell = "line", header = false, frame = false, animation = "pulse", className, style, ...props },
  ref,
) {
  const cells: React.ReactNode[] = [];
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const variant: SkeletonVariant = header && row === 0 ? "text" : CELL_VARIANTS[cell];
      const width = variant === "text"
        ? `${LINE_WIDTHS[(row * columns + column) % LINE_WIDTHS.length]}%`
        : variant === "pill"
          ? "72%"
          : variant === "square"
            ? "min(100%, 32px)"
            : undefined;
      cells.push(
        <span className="ui-skeleton__cell" key={`${row}-${column}`}>
          <SkeletonBase variant={variant} animation={animation} style={width ? { width } : undefined} />
        </span>,
      );
    }
  }
  return (
    <div
      {...props}
      ref={ref}
      aria-hidden="true"
      data-animation={animation}
      data-header={header || undefined}
      data-frame={frame || undefined}
      className={`ui-skeleton__grid${className ? ` ${className}` : ""}`}
      style={{ ...style, "--ui-skeleton-columns": columns, "--ui-skeleton-rows": rows } as React.CSSProperties}
    >
      {cells}
    </div>
  );
});

export type SkeletonTipProps = Omit<SkeletonProps, "variant" | "arrow" | "children"> & {
  shape?: SkeletonTipShape;
  placement?: SkeletonTipPlacement;
};

const SkeletonTip = React.forwardRef<HTMLDivElement, SkeletonTipProps>(function SkeletonTip(
  { shape = "tooltip", placement = "bottom", animation = "pulse", className, ...props },
  ref,
) {
  return (
    <div
      {...props}
      ref={ref}
      aria-hidden="true"
      data-shape={shape}
      data-placement={placement}
      data-animation={animation}
      className={`ui-skeleton ui-skeleton__tip${className ? ` ${className}` : ""}`}
    />
  );
});

export type SkeletonBarsProps = Omit<SkeletonProps, "variant" | "arrow" | "children"> & {
  shape?: SkeletonBarsShape;
  count?: number;
  heights?: readonly number[];
};

const SkeletonBars = React.forwardRef<HTMLDivElement, SkeletonBarsProps>(function SkeletonBars(
  { shape = "row", count, heights, animation = "pulse", className, style, ...props },
  ref,
) {
  const total = count ?? heights?.length ?? BAR_HEIGHTS.length;
  const values = heights ?? Array.from({ length: total }, (_, index) => BAR_HEIGHTS[index % BAR_HEIGHTS.length]);
  return (
    <div
      {...props}
      ref={ref}
      aria-hidden="true"
      data-shape={shape}
      data-animation={animation}
      className={`ui-skeleton__bars${className ? ` ${className}` : ""}`}
      style={{ ...style, "--ui-skeleton-count": values.length } as React.CSSProperties}
    >
      {values.map((height, index) => {
        const bar = (
          <SkeletonBase
            variant="pill"
            animation={animation}
            className="ui-skeleton__bar"
            style={{ "--ui-skeleton-height": `${height}%` } as React.CSSProperties}
          />
        );
        return shape === "circle" ? (
          <span className="ui-skeleton__bar-slot" key={index} style={{ "--ui-skeleton-index": index } as React.CSSProperties}>{bar}</span>
        ) : (
          <React.Fragment key={index}>{bar}</React.Fragment>
        );
      })}
    </div>
  );
});

export const Skeleton = Object.assign(SkeletonBase, {
  Grid: SkeletonGrid,
  Tip: SkeletonTip,
  Bars: SkeletonBars,
});

export default Skeleton;
