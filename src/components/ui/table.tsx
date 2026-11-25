import "./foundation.css";
import * as React from "react";
import type {
  Cell,
  Column,
  CellData,
  Header,
  Row,
  RowData,
  TableFeatures,
} from "@tanstack/react-table";
import type { ReactTable } from "@tanstack/react-table";
import { SharedBackground } from "./shared-background";
import { TableResizeHandle } from "./table-resize-handle";
import "./table.css";

// Local class join (no @/lib/utils import): src/components/ui/* must stay
// importable from apps/web, whose docs masters use relative imports (see
// src/components/ui/breadcrumb.tsx). Only custom ui-table classes merge
// here, so plain join matches cn behavior for this file.
function joinClass(...parts: Array<string | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

export type TableVariant = "ghost" | "outline" | "zebra";
export type TableDensity = "dense" | "default" | "relaxed";
export type TableAlignment = "start" | "center" | "end" | "numeric";
export type TablePinned = "left" | "right";
export type TableLayout = "scroll" | "wrap";
export type TableColumnWidthMode = "fit" | "fill";

export interface TableColumnMeta {
  alignment?: TableAlignment;
  /** Fit content, or fill available space. Authored TanStack sizes take precedence. */
  widthMode?: TableColumnWidthMode;
}

declare module "@tanstack/table-core" {
  interface ColumnMeta<
    in out TFeatures extends TableFeatures,
    in out TData extends RowData,
    TValue extends CellData = CellData,
  > extends TableColumnMeta {}
}

export interface TableRootProps extends Omit<
  React.ComponentPropsWithRef<"div">,
  "className" | "children"
> {
  variant?: TableVariant;
  /** Visual treatment for rows. Ghost is the quiet default. */
  density?: TableDensity;
  /** Header height for this composition. Defaults to 40px. */
  headerHeight?: number | string;
  /** Body row height for this composition. Defaults to 40px. */
  rowHeight?: number | string;
  /** Horizontal cell inset for this composition. Defaults to 16px. */
  cellPaddingInline?: number | string;
  /** Heading text size for this composition. Defaults to 12px. */
  headerFontSize?: number | string;
  /** Heading font weight for this composition. Defaults to 400. */
  headerFontWeight?: number;
  /** Fills the host width, including inside prose. Controls narrow cells; the default scrolls. */
  layout?: TableLayout;
  className?: string;
  /** Host class for the inner <table> (wrapper keeps `className`). */
  tableClassName?: string;
  /** Native table attributes and ref. These are applied to the inner `<table>`. */
  tableProps?: React.ComponentPropsWithRef<"table">;
  children?: React.ReactNode;
}

export interface TableHeadProps extends Omit<
  React.ComponentPropsWithRef<"th">,
  "className" | "children"
> {
  scope?: "col" | "row" | "colgroup" | "rowgroup";
  alignment?: TableAlignment;
  widthMode?: TableColumnWidthMode;
  pinned?: TablePinned;
  /** Logical offset for this pinned cell, in pixels. */
  pinnedOffset?: number;
  /** Mark the outer edge of a frozen block for its 1px boundary. */
  frozenEdge?: "start" | "end";
  className?: string;
  children?: React.ReactNode;
}

type TableSectionProps<
  T extends "thead" | "tbody" | "tfoot" | "tr" | "td" | "caption",
> = Omit<React.ComponentPropsWithRef<T>, "className" | "children"> & {
  className?: string;
  children?: React.ReactNode;
};

export interface TableCellProps extends Omit<
  React.ComponentPropsWithRef<"td">,
  "className" | "children"
> {
  alignment?: TableAlignment;
  widthMode?: TableColumnWidthMode;
  pinned?: TablePinned;
  /** Logical offset for this pinned cell, in pixels. */
  pinnedOffset?: number;
  /** Mark the outer edge of a frozen block for its 1px boundary. */
  frozenEdge?: "start" | "end";
  className?: string;
  children?: React.ReactNode;
}

export interface TableRowProps extends Omit<
  React.ComponentPropsWithRef<"tr">,
  "className" | "children" | "aria-selected"
> {
  /** Checked row state, independent of the row whose details are open. */
  selected?: boolean;
  /** Outline the row currently shown in a caller-owned detail view. */
  focused?: boolean;
  /** Disable the default row hover treatment for this row. */
  hover?: boolean;
  /** Explicit height for this native row. */
  height?: number | string;
  /** Stick this row to the top or bottom of the table scrollport. */
  frozen?: "top" | "bottom";
  /** Sticky inset in pixels. Defaults to 0. */
  frozenOffset?: number;
  className?: string;
  children?: React.ReactNode;
}

export interface TableEmptyRowProps extends Omit<
  React.ComponentPropsWithRef<"tr">,
  "className" | "children"
> {
  className?: string;
  /** Status role for the empty row; override only with an equally exposed role. */
  role?: string;
  /** Columns the single empty cell spans. */
  colSpan?: number;
  children?: React.ReactNode;
}

function TableEmptyRow({
  className,
  role = "status",
  colSpan = 2,
  children = "No rows to show.",
  ...props
}: TableEmptyRowProps) {
  return (
    <tr
      data-slot="table-empty-row"
      className={joinClass("ui-table__empty-row", className)}
      {...props}
    >
      <td colSpan={colSpan}>
        <span role={role}>{children}</span>
      </td>
    </tr>
  );
}

function TableHeader({
  className,
  children,
  ...props
}: TableSectionProps<"thead">) {
  return (
    <thead
      data-slot="table-header"
      className={joinClass("ui-table__header", className)}
      {...props}
    >
      {children}
    </thead>
  );
}

function TableBody({
  className,
  children,
  ...props
}: TableSectionProps<"tbody">) {
  return (
    <tbody
      data-slot="table-body"
      className={joinClass("ui-table__body", className)}
      {...props}
    >
      {children}
    </tbody>
  );
}

function TableRow({
  className,
  children,
  selected,
  focused,
  hover = true,
  height,
  frozen,
  frozenOffset = 0,
  style,
  ...rowProps
}: TableRowProps) {
  return (
    <tr
      data-slot="table-row"
      data-selected={selected ? "true" : undefined}
      data-focused={focused ? "true" : undefined}
      data-hover={hover ? "true" : undefined}
      data-frozen={frozen}
      aria-selected={selected === undefined ? undefined : selected}
      className={joinClass("ui-table__row", className)}
      style={{
        ...style,
        ...(height === undefined ? {} : {
          height: typeof height === "number" ? `${height}px` : height,
          "--ui-table-row-height": typeof height === "number" ? `${height}px` : height,
        }),
        ...(frozen ? { position: "sticky", [frozen]: `${Number.isFinite(frozenOffset) ? frozenOffset : 0}px`, zIndex: 2 } : {}),
      } as React.CSSProperties}
      {...rowProps}
    >
      {children}
    </tr>
  );
}

function pinnedStyle(
  pinned: TablePinned | undefined,
  offset: number | undefined,
  style: React.CSSProperties | undefined,
): React.CSSProperties | undefined {
  if (!pinned || offset === undefined) return style;
  return {
    ...style,
    [pinned === "left" ? "insetInlineStart" : "insetInlineEnd"]: `${offset}px`,
  };
}

function TableHead({
  scope = "col",
  alignment,
  widthMode,
  pinned,
  pinnedOffset,
  frozenEdge,
  className,
  children,
  style,
  ...props
}: TableHeadProps) {
  return (
    <th
      data-slot="table-head"
      data-align={alignment}
      data-width-mode={widthMode}
      data-pinned={pinned}
      data-frozen-edge={frozenEdge}
      scope={scope}
      className={joinClass("ui-table__head", className)}
      style={pinnedStyle(pinned, pinnedOffset, style)}
      {...props}
    >
      {children}
      {frozenEdge ? <span aria-hidden="true" className="ui-table__frozen-edge" /> : null}
    </th>
  );
}

function TableCell({
  alignment,
  widthMode,
  pinned,
  pinnedOffset,
  frozenEdge,
  className,
  children,
  style,
  ...props
}: TableCellProps) {
  return (
    <td
      data-slot="table-cell"
      data-align={alignment}
      data-width-mode={widthMode}
      data-pinned={pinned}
      data-frozen-edge={frozenEdge}
      className={joinClass("ui-table__cell", className)}
      style={pinnedStyle(pinned, pinnedOffset, style)}
      {...props}
    >
      {children}
      {frozenEdge ? <span aria-hidden="true" className="ui-table__frozen-edge" /> : null}
    </td>
  );
}

function TableFooter({
  className,
  children,
  ...props
}: TableSectionProps<"tfoot">) {
  return (
    <tfoot
      data-slot="table-footer"
      className={joinClass("ui-table__footer", className)}
      {...props}
    >
      {children}
    </tfoot>
  );
}

function TableCaption({
  className,
  children,
  ...props
}: TableSectionProps<"caption">) {
  return (
    <caption
      data-slot="table-caption"
      className={joinClass("ui-table__caption", className)}
      {...props}
    >
      {children}
    </caption>
  );
}

/**
 * Quiet data table. The default `ghost` variant draws row dividers only —
 * no grid, no box. The root owns the horizontal-overflow wrapper so long
 * content scrolls instead of breaking layout; the wrapper is a labelled
 * scroll region (`tabIndex={0}`, `role="region"`) so keyboard users can
 * reach overflow. An empty body renders an empty `<tbody>` (docs adapters
 * own the honest empty copy); `Table.EmptyRow` renders the default
 * `role="status"` empty row when the caller wants one.
 *
 * @example
 * ```tsx
 * <Table>
 *   <Table.Caption>Quarterly totals</Table.Caption>
 *   <Table.Header>
 *     <Table.Row>
 *       <Table.Head>Plan</Table.Head>
 *       <Table.Head>Seats</Table.Head>
 *     </Table.Row>
 *   </Table.Header>
 *   <Table.Body>
 *     <Table.Row>
 *       <Table.Head scope="row">Starter</Table.Head>
 *       <Table.Cell>5</Table.Cell>
 *     </Table.Row>
 *   </Table.Body>
 * </Table>
 * ```
 */
const TableRoot = React.forwardRef<HTMLDivElement, TableRootProps>(
  function TableRoot(
    {
      variant = "ghost",
      density = "default",
      layout = "scroll",
      headerHeight,
      rowHeight,
      cellPaddingInline,
      headerFontSize,
      headerFontWeight,
      className,
      tableClassName,
      tableProps,
      children,
      tabIndex = 0,
      role = "region",
      "aria-label": ariaLabel,
      "aria-labelledby": ariaLabelledBy,
      ...props
    },
    ref,
  ) {
    const [dataWidth, setDataWidth] = React.useState<number>();
    const wrapperRef = React.useRef<HTMLDivElement>(null);
    const [pinSuspended, setPinSuspended] = React.useState(false);
    React.useImperativeHandle(ref, () => wrapperRef.current!, []);
    React.useLayoutEffect(() => {
      const wrapper = wrapperRef.current,
        table = wrapper?.querySelector("table");
      if (!wrapper || !table) return;
      const measure = () => {
        const heads = Array.from(
          table.querySelectorAll<HTMLTableCellElement>(
            "thead tr:last-child th",
          ),
        );
        const pinnedHeads = heads.filter((head) => head.dataset.pinned);
        if (!pinnedHeads.length) { setPinSuspended(false); return; }
        const pinned = pinnedHeads
          .reduce(
            (total, head) => total + head.getBoundingClientRect().width,
            0,
          );
        const free = heads
          .filter((head) => !head.dataset.pinned)
          .map((head) => head.getBoundingClientRect().width)
          .filter((width) => width > 0);
        setPinSuspended(
          pinned > 0 &&
            free.length > 0 &&
            wrapper.clientWidth > 0 &&
            // A wide scrollable middle column need not fit in full beside pins.
            // Suspend only when there is no useful strip left to inspect it.
            pinned + Math.min(96, ...free) > wrapper.clientWidth,
        );
      };
      let frame = 0;
      const schedule = () => {
        if (!frame) frame = requestAnimationFrame(() => { frame = 0; measure(); });
      };
      measure();
      if (typeof ResizeObserver === "undefined") return;
      const observer = new ResizeObserver(schedule);
      const mutations = new MutationObserver(schedule);
      observer.observe(wrapper);
      observer.observe(table);
      mutations.observe(table, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-pinned"] });
      return () => { cancelAnimationFrame(frame); observer.disconnect(); mutations.disconnect(); };
    }, []);

    const {
      ref: tableRef,
      className: nativeTableClassName,
      children: nativeTableChildren,
      style: nativeTableStyle,
      ...nativeTableProps
    } = tableProps ?? {};
    const tableStyle = {
      ...(dataWidth === undefined
        ? {}
        : { width: dataWidth, minWidth: 0, tableLayout: "fixed" as const }),
      ...(headerHeight === undefined
        ? {}
        : {
            "--ui-table-header-height":
              typeof headerHeight === "number"
                ? `${headerHeight}px`
                : headerHeight,
          }),
      ...(rowHeight === undefined
        ? {}
        : {
            "--ui-table-row-height":
              typeof rowHeight === "number" ? `${rowHeight}px` : rowHeight,
          }),
      ...(cellPaddingInline === undefined
        ? {}
        : {
            "--ui-table-cell-padding-inline":
              typeof cellPaddingInline === "number"
                ? `${cellPaddingInline}px`
                : cellPaddingInline,
          }),
      ...(headerFontSize === undefined
        ? {}
        : {
            "--ui-table-header-font-size":
              typeof headerFontSize === "number"
                ? `${headerFontSize}px`
                : headerFontSize,
          }),
      ...(headerFontWeight === undefined
        ? {}
        : { "--ui-table-header-font-weight": String(headerFontWeight) }),
      ...nativeTableStyle,
    } as React.CSSProperties;
    return (
      <TableSizingContext.Provider value={setDataWidth}>
        <div
          data-slot="table-wrapper"
          data-variant={variant}
          data-density={density}
          className={joinClass(
            "ui-table-wrap",
            layout !== "scroll" ? "ui-table-wrap--wrap" : undefined,
            className,
          )}
          data-layout={layout}
          data-pin-suspended={pinSuspended || undefined}
          tabIndex={tabIndex}
          role={role}
          aria-label={ariaLabelledBy ? undefined : (ariaLabel ?? "Table")}
          aria-labelledby={ariaLabelledBy}
          ref={wrapperRef}
          {...props}
        >
          <SharedBackground
            className="ui-table__feedback"
            targetSelector='tbody > tr[data-hover="true"]:not([data-selected="true"]):not(:has([data-editing]))'
            surface="secondary"
            inset={0}
          >
            <table
              data-slot="table"
              className={joinClass(
                "ui-table",
                tableClassName,
                nativeTableClassName,
              )}
              ref={tableRef}
              style={tableStyle}
              {...nativeTableProps}
            >
              {nativeTableChildren}
              {children}
            </table>
          </SharedBackground>
        </div>
      </TableSizingContext.Provider>
    );
  },
);

const TableSizingContext = React.createContext<
  ((width: number | undefined) => void) | null
>(null);
function TableSizing({ width }: { width: number | undefined }) {
  const setWidth = React.useContext(TableSizingContext);
  React.useLayoutEffect(() => {
    setWidth?.(width);
    return () => setWidth?.(undefined);
  }, [setWidth, width]);
  return null;
}

export interface TableDataProps<
  TFeatures extends TableFeatures,
  TData extends RowData,
> {
  table: ReactTable<TFeatures, TData, unknown>;
  className?: string;
  /** Empty message or renderer. It spans all currently visible leaf columns. */
  emptyContent?: React.ReactNode;
  /** Render footer groups when the configured column definitions provide them. */
  showFooter?: boolean;
  getRowProps?: (row: Row<TFeatures, TData>) => Partial<TableRowProps>;
  getHeaderProps?: (
    header: Header<TFeatures, TData, unknown>,
  ) => Partial<Omit<TableHeadProps, "pinned" | "pinnedOffset">>;
  getCellProps?: (
    cell: Cell<TFeatures, TData, unknown>,
  ) => Partial<Omit<TableCellProps, "pinned" | "pinnedOffset">>;
}

function columnGeometry<TFeatures extends TableFeatures, TData extends RowData>(
  column: Column<TFeatures, TData, unknown>,
) {
  const sized = column as typeof column & {
    getSize?: () => number;
    getStart?: (side?: "start" | "end") => number;
    getAfter?: (side?: "start" | "end") => number;
    getIsPinned?: () => "start" | "end" | false;
  };
  const side = sized.getIsPinned?.();
  return {
    pinned: (side === "start"
      ? "left"
      : side === "end"
        ? "right"
        : undefined) as TablePinned | undefined,
    offset:
      side === "start"
        ? sized.getStart?.("start")
        : side === "end"
          ? sized.getAfter?.("end")
          : undefined,
    width: sized.getSize?.(),
  };
}

/** Render a caller-owned TanStack v9 table instance with the canonical Table parts. */
function TableData<TFeatures extends TableFeatures, TData extends RowData>({
  table,
  className,
  emptyContent = "No rows to show.",
  showFooter = false,
  getRowProps,
  getHeaderProps,
  getCellProps,
}: TableDataProps<TFeatures, TData>) {
  return (
    <table.Subscribe selector={(state) => state}>
      {(state) => {
        const headerGroups = table.getHeaderGroups();
        const rows = table.getRowModel().rows;
        const visibilityTable = table as typeof table & {
          getVisibleLeafColumns?: () => Column<TFeatures, TData, unknown>[];
        };
        const visibleColumns =
          visibilityTable.getVisibleLeafColumns?.() ??
          visibilityTable
            .getAllLeafColumns()
            .filter((column) => (column as typeof column & { getIsVisible?: () => boolean }).getIsVisible?.() !== false);
        // The library's 150px fallback is not an authored width. Only actual
        // definitions or caller sizing state opt a column into pixel geometry.
        const authored = new Set<string>();
        const collect = (definitions: ReadonlyArray<{ id?: string; accessorKey?: unknown; header?: unknown; size?: number; columns?: unknown }>): void => {
          for (const definition of definitions) {
            if (definition.columns) collect(definition.columns as Parameters<typeof collect>[0]);
            if (typeof definition.size === "number" && Number.isFinite(definition.size)) {
              const id = definition.id ?? (typeof definition.accessorKey === "string" ? definition.accessorKey.replaceAll(".", "_") : typeof definition.header === "string" ? definition.header : undefined);
              if (id) authored.add(id);
            }
          }
        };
        collect(table.options.columns as Parameters<typeof collect>[0]);
        const sizingState = (state as { columnSizing?: Record<string, number> }).columnSizing;
        const defaultSize = (table.options.defaultColumn as { size?: number } | undefined)?.size;
        const numericWidth = (column: Column<TFeatures, TData, unknown>) => {
          const hasSize = authored.has(column.id) || Number.isFinite(sizingState?.[column.id]) || Number.isFinite(defaultSize);
          return hasSize ? columnGeometry(column).width ?? (column.columnDef as { size?: number }).size : undefined;
        };
        const firstDataColumn = visibleColumns.find(column => column.accessorFn)?.id;
        const visibleIds = new Set(visibleColumns.map(column => column.id));
        const pinning = (state as { columnPinning?: { start?: string[]; end?: string[] } }).columnPinning;
        const lastStart = pinning?.start?.filter(id => visibleIds.has(id)).at(-1);
        const firstEnd = pinning?.end?.find(id => visibleIds.has(id));
        // Boundary detection must work without the optional ordering feature.
        const edge = (column: Column<TFeatures, TData, unknown>) =>
          column.id === lastStart ? "start" as const : column.id === firstEnd ? "end" as const : undefined;
        const mode = (column: Column<TFeatures, TData, unknown>) =>
          (column.columnDef.meta as TableColumnMeta | undefined)?.widthMode ?? (column.id === firstDataColumn ? "fill" : "fit");
        const dataWidth = visibleColumns.length && visibleColumns.every(column => numericWidth(column) !== undefined)
          ? visibleColumns.reduce((sum, column) => sum + numericWidth(column)!, 0)
          : undefined;
        return (
          <>
            <TableSizing width={dataWidth || undefined} />
            <TableHeader className={className}>
              {headerGroups.map((group) => (
                <TableRow key={group.id}>
                  {group.headers.map((header) => {
                    const meta = header.column.columnDef.meta as
                      | TableColumnMeta
                      | undefined;
                    const props =
                      getHeaderProps?.(
                        header as Header<TFeatures, TData, unknown>,
                      ) ?? {};
                    const { pinned, offset } = columnGeometry(
                      header.column,
                    );
                    const width = numericWidth(header.column);
                    return (
                      <TableHead
                        key={header.id}
                        colSpan={header.colSpan}
                        scope={header.colSpan > 1 ? "colgroup" : "col"}
                        {...props}
                        aria-sort={
                          props["aria-sort"] ??
                          ((
                            header.column as typeof header.column & {
                              getIsSorted?: () => false | "asc" | "desc";
                            }
                          ).getIsSorted?.() === "asc"
                            ? "ascending"
                            : (
                                  header.column as typeof header.column & {
                                    getIsSorted?: () => false | "asc" | "desc";
                                  }
                                ).getIsSorted?.() === "desc"
                              ? "descending"
                              : undefined)
                        }
                        alignment={props.alignment ?? meta?.alignment}
                        widthMode={props.widthMode ?? mode(header.column)}
                        pinned={pinned}
                        pinnedOffset={offset}
                        frozenEdge={props.frozenEdge ?? edge(header.column)}
                        style={{
                          ...props.style,
                          ...(width === undefined ? {} : { width }),
                        }}
                      >
                        {props.children !== undefined ? props.children : header.isPlaceholder ? null : (
                          <table.FlexRender header={header} />
                        )}
                      </TableHead>
                    );
                  })}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableEmptyRow colSpan={Math.max(1, visibleColumns.length)}>
                  {emptyContent}
                </TableEmptyRow>
              ) : (
                rows.map((row) => {
                  const props = getRowProps?.(row) ?? {};
                  const rowWithFeatures = row as typeof row & {
                    getIsSelected?: () => boolean;
                    getVisibleCells?: () => Cell<TFeatures, TData, unknown>[];
                  };
                  return (
                    <TableRow
                      key={row.id}
                      selected={
                        props.selected ?? rowWithFeatures.getIsSelected?.()
                      }
                      {...props}
                    >
                      {(
                        rowWithFeatures.getVisibleCells?.() ?? row.getAllCells()
                      ).map((cell) => {
                        const meta = cell.column.columnDef.meta as
                          | TableColumnMeta
                          | undefined;
                        const cellProps =
                          getCellProps?.(
                            cell as Cell<TFeatures, TData, unknown>,
                          ) ?? {};
                        const { pinned, offset } = columnGeometry(
                          cell.column,
                        );
                        const width = numericWidth(cell.column);
                        return (
                          <TableCell
                            key={cell.id}
                            {...cellProps}
                            alignment={cellProps.alignment ?? meta?.alignment}
                            widthMode={cellProps.widthMode ?? mode(cell.column)}
                            pinned={pinned}
                            pinnedOffset={offset}
                            frozenEdge={cellProps.frozenEdge ?? edge(cell.column)}
                            style={{
                              ...cellProps.style,
                              ...(width === undefined ? {} : { width }),
                            }}
                          >
                            {cellProps.children ?? <table.FlexRender cell={cell} />}
                          </TableCell>
                        );
                      })}
                    </TableRow>
                  );
                })
              )}
            </TableBody>
            {showFooter ? (
              <TableFooter>
                {table.getFooterGroups().map((group) => (
                  <TableRow key={group.id}>
                    {group.headers.map((header) => (
                      <TableCell
                        key={header.id}
                        colSpan={header.colSpan}
                        alignment={
                          (
                            header.column.columnDef.meta as
                              | TableColumnMeta
                              | undefined
                          )?.alignment
                        }
                      >
                        {header.isPlaceholder ? null : (
                          <table.FlexRender footer={header} />
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableFooter>
            ) : null}
          </>
        );
      }}
    </table.Subscribe>
  );
}

export const Table = Object.assign(TableRoot, {
  Root: TableRoot,
  Header: TableHeader,
  Body: TableBody,
  Row: TableRow,
  Head: TableHead,
  Cell: TableCell,
  Footer: TableFooter,
  Data: TableData,
  Caption: TableCaption,
  EmptyRow: TableEmptyRow,
  ResizeHandle: TableResizeHandle,
});

export {
  TableRoot,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  TableFooter,
  TableCaption,
  TableEmptyRow,
  TableData,
  TableResizeHandle,
};
export type { TableResizeHandleProps } from "./table-resize-handle";
