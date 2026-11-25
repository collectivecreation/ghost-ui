import * as React from "react";
import { ArrowDown, ArrowDownUp, ArrowUp, Check, ChevronRight, Columns3, Pin, PinOff, Search, X } from "lucide-react";
import { Button, IconButton } from "@/components/ui/button";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { InputGroup } from "@/components/ui/input-group";
import { Popover } from "@/components/ui/popover";
import { Banner, type BannerProps } from "@/components/ui/banner";
import "./table-grid-controls.css";

export type DataViewColumn = {
  id: string;
  label: string;
  visible: boolean;
  pinned?: "start" | "end" | false;
  canHide?: boolean;
  sortable?: boolean;
  utility?: boolean;
};
export type DataViewSort = { id: string; desc: boolean };
/** A small caller-owned bridge; table engines and business state stay outside this recipe. */
export type DataViewTableController = {
  columns: readonly DataViewColumn[];
  setColumnVisible: (id: string, visible: boolean) => void;
  moveColumn: (id: string, direction: -1 | 1) => void;
  setColumnPin: (id: string, side: "start" | "end" | false) => void;
  sorting: readonly DataViewSort[];
  setSorting: (sorting: readonly DataViewSort[]) => void;
};
export type DataViewToolbarProps = {
  controller: DataViewTableController;
  query: string;
  queryLabel: string;
  onQueryChange: (query: string) => void;
  viewMenu?: React.ReactNode;
  filter: React.ReactNode;
  chips?: React.ReactNode;
  addAction?: React.ReactNode;
  aiAction?: React.ReactNode;
};

export type DataViewNoticeProps = Pick<BannerProps, "tone" | "title" | "children" | "role"> & { actions?: React.ReactNode };
/** Inline feedback recipe for data views; caller owns message state and actions. */
export function DataViewNotice({ tone = "neutral", title, children, role = "status", actions }: DataViewNoticeProps) {
  return <Banner tone={tone} title={title} role={role} width="fill" actions={actions} className="ui-data-view-notice">{children}</Banner>;
}

export function DataViewFind({ query, queryLabel, onQueryChange }: Pick<DataViewToolbarProps, "query" | "queryLabel" | "onQueryChange">) {
  const [searchOpen, setSearchOpen] = React.useState(false);
  const searchTrigger = React.useRef<HTMLButtonElement | null>(null);
  const searchInput = React.useRef<HTMLInputElement | null>(null);
  return (
        <Popover.Root open={searchOpen} onOpenChange={(open) => {
          setSearchOpen(open);
          if (open) requestAnimationFrame(() => searchInput.current?.focus());
        }}>
          <Popover.Trigger ref={searchTrigger} render={<IconButton variant="ghost" size="icon-xs" icon={<Search aria-hidden="true" />} aria-label={query ? `Find; current search: ${query}` : "Find"} />}/>
          <Popover.Portal><Popover.Positioner align="end"><Popover.Popup className="ui-data-view-toolbar__search"><Popover.Arrow />
            <InputGroup.Root>
              <InputGroup.Addon aria-hidden="true"><Search /></InputGroup.Addon>
              <InputGroup.Control ref={searchInput} aria-label={queryLabel} placeholder={`Find ${queryLabel.toLowerCase()}`} value={query} autoFocus onChange={(event) => onQueryChange(event.target.value)} onKeyDown={(event) => { if (event.key === "Escape") { setSearchOpen(false); } }} />
              {query ? <InputGroup.Addon><IconButton variant="ghost" size="icon-xs" icon={<X aria-hidden="true" />} aria-label="Clear search" onClick={() => { onQueryChange(""); searchInput.current?.focus(); }} /></InputGroup.Addon> : null}
            </InputGroup.Root>
          </Popover.Popup></Popover.Positioner></Popover.Portal>
        </Popover.Root>
  );
}

/** Compact table controls shared by table and grid examples. */
export function DataViewToolbar({ controller, query, queryLabel, onQueryChange, viewMenu, filter, chips, addAction, aiAction }: DataViewToolbarProps) {
  const columns = controller.columns.filter((column) => column.label.trim() && !column.utility);
  const sortable = columns.filter((column) => column.sortable !== false);
  const move = (id: string, direction: -1 | 1) => controller.moveColumn(id, direction);
  return (
    <>
    <div className="ui-data-view-toolbar">
      <div className="ui-data-view-toolbar__left">
        <DropdownMenu.Root>
          <DropdownMenu.Trigger render={<Button aria-label="Column" className="ui-data-view-toolbar__view" variant="subtle" size="xs" leadingIcon={<Columns3 aria-hidden="true" />}><span className="ui-data-view-toolbar__label">Column</span></Button>} />
          <DropdownMenu.Portal><DropdownMenu.Positioner align="start"><DropdownMenu.Popup>
            <DropdownMenu.Group>
              {columns.map((column) => (
                <DropdownMenu.SubmenuRoot key={column.id}>
                  <DropdownMenu.SubmenuTrigger>{column.label}<span className="ui-data-view-column-status">{column.pinned && <Pin role="img" aria-label="Pinned" />}<ChevronRight aria-hidden="true" /></span></DropdownMenu.SubmenuTrigger>
                  <DropdownMenu.Portal><DropdownMenu.Positioner><DropdownMenu.Popup>
                    <DropdownMenu.CheckboxItem closeOnClick={false} checked={column.visible} disabled={column.canHide === false} onCheckedChange={(visible) => controller.setColumnVisible(column.id, visible)}>
                      Show column<DropdownMenu.CheckboxItemIndicator><Check aria-hidden="true" /></DropdownMenu.CheckboxItemIndicator>
                    </DropdownMenu.CheckboxItem>
                    <DropdownMenu.Item disabled={columns[0]?.id === column.id} onClick={() => move(column.id, -1)}>Move left</DropdownMenu.Item>
                    <DropdownMenu.Item disabled={columns.at(-1)?.id === column.id} onClick={() => move(column.id, 1)}>Move right</DropdownMenu.Item>
                    <DropdownMenu.Separator />
                    <DropdownMenu.Item onClick={() => controller.setColumnPin(column.id, column.pinned === "start" ? false : "start")}>{column.pinned === "start" ? <>Unpin column<PinOff data-menu-trailing aria-hidden="true" /></> : "Pin left"}</DropdownMenu.Item>
                    <DropdownMenu.Item onClick={() => controller.setColumnPin(column.id, column.pinned === "end" ? false : "end")}>{column.pinned === "end" ? <>Unpin column<PinOff data-menu-trailing aria-hidden="true" /></> : "Pin right"}</DropdownMenu.Item>
                  </DropdownMenu.Popup></DropdownMenu.Positioner></DropdownMenu.Portal>
                </DropdownMenu.SubmenuRoot>
              ))}
            </DropdownMenu.Group>
          </DropdownMenu.Popup></DropdownMenu.Positioner></DropdownMenu.Portal>
        </DropdownMenu.Root>
        <DropdownMenu.Root>
          <DropdownMenu.Trigger render={<Button aria-label="Sort" className="ui-data-view-toolbar__sort" variant="subtle" size="xs" leadingIcon={<ArrowDownUp aria-hidden="true" />}><span className="ui-data-view-toolbar__label">Sort</span></Button>} />
          <DropdownMenu.Portal><DropdownMenu.Positioner align="start"><DropdownMenu.Popup>
            {sortable.map((column) => {
              const active = controller.sorting.find((sort) => sort.id === column.id);
              return <DropdownMenu.Item key={column.id} onClick={() => controller.setSorting(active ? active.desc ? [] : [{ id: column.id, desc: true }] : [{ id: column.id, desc: false }])}>
                <span>{column.label}</span>{active ? active.desc ? <ArrowDown data-menu-trailing aria-hidden="true" /> : <ArrowUp data-menu-trailing aria-hidden="true" /> : null}
              </DropdownMenu.Item>;
            })}
            {controller.sorting.length > 0 && <><DropdownMenu.Separator /><DropdownMenu.Item onClick={() => controller.setSorting([])}>Clear sort</DropdownMenu.Item></>}
          </DropdownMenu.Popup></DropdownMenu.Positioner></DropdownMenu.Portal>
        </DropdownMenu.Root>
        <div className="ui-data-view-toolbar__filters">
          {filter}
          {chips ? <div className="ui-data-view-toolbar__chips">{chips}</div> : null}
        </div>
      </div>
      <div className="ui-data-view-toolbar__actions">
        {viewMenu ? <div className="ui-data-view-toolbar__saved-view">{viewMenu}</div> : null}
        <DataViewFind query={query} queryLabel={queryLabel} onQueryChange={onQueryChange} />
        {addAction}
        {aiAction}
      </div>
    </div>
    </>
  );
}
